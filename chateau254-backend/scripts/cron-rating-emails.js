/*
 * Château254 — Rating Email Cron Checker
 *
 * Sends rating request emails 24 hours after:
 *   1. An order containing wine items is completed
 *   2. A completed reservation / booking dining time has passed
 *
 * Runs idempotently: a rating_emails_sent tracking table prevents duplicate sends.
 *
 * Scheduling (add to server crontab or a process manager):
 *   # Every hour — checks for orders/bookings ready for rating emails
 *   0 * * * * cd /path/to/chateau254-backend && node scripts/cron-rating-emails.js >> logs/cron-rating.log 2>&1
 *
 * Environment required:
 *   RESEND_API_KEY      — Resend API key
 *   DB_MODE             — local (default) or neon
 *   LOCAL_DATABASE_URL  — postgres connection string for local mode
 *   DATABASE_URL        — postgres connection string for neon mode
 */

require('dotenv').config();

if (!process.env.RESEND_API_KEY) {
  throw new Error('RESEND_API_KEY is not set. Set it in Railway variables or your .env file before running this script.');
}

const { query, initializePool, closeDatabase } = require('../config/db');
const { send, wineRatingEmail, diningRatingEmail } = require('../services/email.service');

const TRACKING_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS rating_emails_sent (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    target_type VARCHAR(20) NOT NULL CHECK (target_type IN ('order_wine', 'booking_dining')),
    target_id UUID NOT NULL,
    email_sent_to VARCHAR(255) NOT NULL,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (target_type, target_id)
  );
`;

const NOW = new Date();
const ONE_DAY_AGO = new Date(Date.now() - 24 * 60 * 60 * 1000);
const WINDOW_START = new Date(Date.now() - 30 * 60 * 60 * 1000); // 30h ago (buffer)

async function ensureTrackingTable() {
  await query(TRACKING_TABLE_SQL);
}

async function alreadySent(targetType, targetId) {
  const result = await query(
    'SELECT 1 FROM rating_emails_sent WHERE target_type = $1 AND target_id = $2 LIMIT 1',
    [targetType, targetId],
  );
  return result.rowCount > 0;
}

async function markSent(targetType, targetId, email) {
  await query(
    `INSERT INTO rating_emails_sent (target_type, target_id, email_sent_to)
     VALUES ($1, $2, $3)
     ON CONFLICT (target_type, target_id) DO UPDATE SET email_sent_to = EXCLUDED.email_sent_to, sent_at = NOW()`,
    [targetType, targetId, email],
  );
}

async function sendWineRatingEmails() {
  /*
   * Find completed orders from ~24h ago that contain at least one wine item
   * (order_items.menu_item_id resolving to the wines table).
   */
  const result = await query(`
    SELECT DISTINCT o.id, o.user_id, o.total_amount, o.created_at, o.updated_at,
           COALESCE(u.full_name, cu.full_name) AS customer_name,
           COALESCE(u.email, cu.email) AS customer_email,
           MIN(w.id::text) AS wine_id,
           MIN(w.name) AS wine_name
    FROM orders o
    LEFT JOIN users u ON u.id = o.user_id
    LEFT JOIN chateau_users cu ON cu.id = o.user_id
    JOIN order_items oi ON oi.order_id = o.id
    JOIN wines w ON w.id = oi.menu_item_id
    WHERE o.status = 'completed'
      AND o.updated_at >= $1
      AND o.updated_at <= $2
      AND COALESCE(u.email, cu.email) IS NOT NULL
    GROUP BY o.id, o.user_id, o.total_amount, o.created_at, o.updated_at, customer_name, customer_email
  `, [WINDOW_START, ONE_DAY_AGO]);

  let sent = 0;
  for (const order of result.rows) {
    if (await alreadySent('order_wine', order.id)) continue;
    if (!order.customer_email) continue;

    try {
      const ratingLink = `${process.env.LIVE_URL_COKE || 'https://chateau254.co.ke'}/item/${order.wine_id}`;
      const html = wineRatingEmail(order.customer_name || 'Valued Customer', order.wine_name || 'your wine', ratingLink);
      const res = await send(order.customer_email, 'Tell us about your wine — Château254', html);
      if (res && res.data) {
        await markSent('order_wine', order.id, order.customer_email);
        sent += 1;
        console.log(`[rating-cron] wine rating email sent → ${order.customer_email} (order ${order.id})`);
      }
    } catch (e) {
      console.error(`[rating-cron] failed to send wine rating email for order ${order.id}:`, e.message);
    }
  }
  console.log(`[rating-cron] wine rating emails sent: ${sent}`);
}

async function sendDiningRatingEmails() {
  /*
   * Find completed bookings whose dining_time was ~24h ago (attended),
   * with a customer email on file.
   */
  const result = await query(`
    SELECT b.id, b.user_id, b.customer_name, b.customer_phone, b.dining_time, b.party_size,
           COALESCE(u.email, cu.email) AS customer_email
    FROM bookings b
    LEFT JOIN users u ON u.id = b.user_id
    LEFT JOIN chateau_users cu ON cu.id = b.user_id
    WHERE b.status = 'completed'
      AND b.dining_time >= $1
      AND b.dining_time <= $2
      AND COALESCE(u.email, cu.email) IS NOT NULL
  `, [WINDOW_START, ONE_DAY_AGO]);

  let sent = 0;
  for (const booking of result.rows) {
    if (await alreadySent('booking_dining', booking.id)) continue;
    if (!booking.customer_email) continue;

    try {
      const diningTimeStr = new Date(booking.dining_time).toLocaleString('en-KE', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit',
      });
      const html = diningRatingEmail(
        booking.customer_name || 'Valued Customer',
        (booking.id || '').slice(0, 8),
        `${process.env.LIVE_URL_COKE || 'https://chateau254.co.ke'}/wines`,
      );
      const res = await send(
        booking.customer_email,
        'Tell us about your dining — Château254',
        html,
      );
      if (res && res.data) {
        await markSent('booking_dining', booking.id, booking.customer_email);
        sent += 1;
        console.log(`[rating-cron] dining rating email sent → ${booking.customer_email} (booking ${booking.id})`);
      }
    } catch (e) {
      console.error(`[rating-cron] failed to send dining rating email for booking ${booking.id}:`, e.message);
    }
  }
  console.log(`[rating-cron] dining rating emails sent: ${sent}`);
}

(async () => {
  let exitCode = 0;
  try {
    await initializePool();
    await ensureTrackingTable();
    console.log(`[rating-cron] started at ${NOW.toISOString()}`);
    await sendWineRatingEmails();
    await sendDiningRatingEmails();
    console.log('[rating-cron] finished');
  } catch (err) {
    console.error('[rating-cron] fatal error:', err.message);
    exitCode = 1;
  } finally {
    await closeDatabase().catch(() => {});
    process.exit(exitCode);
  }
})();
