const express = require('express');
const asyncHandler = require('../middleware/async.middleware');
const { query } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const emailService = require('../services/email.service');

const router = express.Router();

const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

function broadcastEmail(name, subject, body) {
  const safeName = escapeHtml(name);
  const safeSubject = escapeHtml(subject);
  const safeBody = body.replace(/\n/g, '<br>');
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light only">
    <title>${safeSubject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#f4f0e9;color:#28231f;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;">
    <div style="display:none;font-size:1px;color:#f4f0e9;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">
      ${safeSubject}&nbsp;&#847;&nbsp;&#847;&nbsp;&#847;
    </div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#f4f0e9;width:100%;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
            <tr>
              <td align="center" style="padding:4px 20px 24px;">
                <div style="font-family:Georgia,'Times New Roman',serif;font-size:21px;line-height:26px;letter-spacing:3px;color:#672f38;font-weight:bold;">CHÂTEAU<span style="color:#b58a50;">254</span></div>
                <div style="padding-top:5px;font-size:9px;line-height:14px;letter-spacing:2.5px;color:#84796f;">DINING · WINE · MOMENTS</div>
              </td>
            </tr>
            <tr>
              <td style="background-color:#672f38;padding:30px 38px 32px;border-radius:8px 8px 0 0;">
                <div style="font-size:10px;line-height:15px;letter-spacing:2px;text-transform:uppercase;color:#e2c393;">From Château254</div>
                <h1 style="margin:10px 0 0;font-family:Georgia,'Times New Roman',serif;font-size:30px;line-height:37px;font-weight:normal;color:#fffaf3;">${safeSubject}</h1>
              </td>
            </tr>
            <tr>
              <td style="background-color:#fffdf9;padding:34px 38px 38px;border:1px solid #e9e1d6;border-top:0;border-radius:0 0 8px 8px;">
                <p style="margin:0 0 17px;font-size:15px;line-height:25px;color:#514a44;">Dear ${safeName},</p>
                <div style="font-size:15px;line-height:25px;color:#514a44;">${safeBody}</div>
                <p style="margin:0 0 17px;font-size:15px;line-height:25px;color:#514a44;">Thank you for being part of Château254.</p>
              </td>
            </tr>
            <tr>
              <td align="center" style="padding:22px 20px 4px;color:#857b72;font-size:12px;line-height:19px;">
                <div style="font-family:Georgia,'Times New Roman',serif;font-size:14px;color:#672f38;">Your table awaits.</div>
                <div style="padding-top:7px;">Château254 · Nairobi, Kenya</div>
                <div style="padding-top:3px;color:#a1988f;">This is an automated message. Please do not reply to this email.</div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

/* GET /api/communications/customers — list all customers with emails for broadcast targeting. */
router.get('/customers', authenticate, requireRole('admin'), asyncHandler(async (req, res) => {
  const result = await query(
    'SELECT id, full_name, email, phone, loyalty_points, created_at FROM users WHERE email IS NOT NULL AND email <> \'\' ORDER BY created_at DESC',
  );
  res.json({ customers: result.rows });
}));

/* POST /api/communications/broadcast — send a custom email to every customer with an email on file. */
router.post('/broadcast', authenticate, requireRole('admin'), asyncHandler(async (req, res) => {
  const { subject, message } = req.body || {};
  if (!subject || !subject.trim()) return res.status(400).json({ error: 'Subject is required' });
  if (!message || !message.trim()) return res.status(400).json({ error: 'Message is required' });

  const customerResult = await query(
    'SELECT id, full_name, email FROM users WHERE email IS NOT NULL AND email <> \'\' ORDER BY created_at DESC',
  );
  const customers = customerResult.rows;

  const results = { sent: 0, failed: 0, errors: [] };

  for (const customer of customers) {
    try {
      const html = broadcastEmail(customer.full_name || 'Valued Customer', subject.trim(), message.trim());
      const sendResult = await emailService.send(customer.email, subject.trim(), html);
      if (sendResult && sendResult.data) {
        results.sent += 1;
      } else {
        results.failed += 1;
        results.errors.push({ email: customer.email, error: 'No data returned from Resend' });
      }
    } catch (err) {
      results.failed += 1;
      results.errors.push({ email: customer.email, error: err.message });
    }
  }

  res.json({
    total: customers.length,
    sent: results.sent,
    failed: results.failed,
    errors: results.errors.slice(0, 10),
  });
}));

module.exports = router;
