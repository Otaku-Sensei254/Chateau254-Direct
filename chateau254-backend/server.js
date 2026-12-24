const express = require('express');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const { createServer } = require('http');
const { Server } = require('socket.io');
const env = require('./config/env');
const { closeDatabase, initializePool } = require('./config/db');
const healthRoutes = require('./routes/health.routes');
const authRoutes = require('./routes/auth.routes');
const menuRoutes = require('./routes/menu.routes');
const ordersRoutes = require('./routes/orders.routes');
const customersRoutes = require('./routes/customers.routes');
const ridersRoutes = require('./routes/riders.routes');
const bookingsRoutes = require('./routes/bookings.routes');
const tablesRoutes = require('./routes/tables.routes');
const feedRoutes = require('./routes/feed.routes');
const promotionsRoutes = require('./routes/promotions.routes');
const reportsRoutes = require('./routes/reports.routes');
const pesapalRoutes = require('./routes/pesapal.routes');
const mpesaRoutes = require('./routes/mpesa.routes');
const cellarRoutes = require('./routes/cellar.routes');
const staffRoutes = require('./routes/staff.routes');
const settingsRoutes = require('./routes/settings.routes');
const communicationsRoutes = require('./routes/communications.routes');
const { notFound, errorHandler } = require('./middleware/error.middleware');

const app = express();
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'chateau254', time: new Date().toISOString() }));
const httpServer = createServer(app);

let server = null;

const addWww = (url) => {
  if (!url) return null;
  const variants = [url];
  if (url.includes('://www.')) variants.push(url.replace('://www.', '://'));
  else if (/^https?:\/\//.test(url)) variants.push(url.replace('://', '://www.'));
  return variants;
};

const allowedOrigins = [
  ...addWww(env.frontendUrl),
  ...addWww(env.liveUrlCoKe),
  'https://chateau254.vercel.app',
].filter(Boolean);

/* The cors package invokes origin functions in callback style —
   origin(originHeader, cb) — and never reads a return value. A1-arg
   function here makes cors wait forever for cb, hanging EVERY request. */
const isAllowedOrigin = (origin, callback) => {
  const allowed = !origin
    || allowedOrigins.includes(origin)
    || /^https:\/\/chateau254-git-(main|develop|staging)\.vercel\.app$/.test(origin);
  callback(null, allowed);
};

const io = new Server(httpServer, {
  cors: {
    origin: isAllowedOrigin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(helmet());
app.use(cors({ origin: isAllowedOrigin, credentials: true }));
/* verify records the first bytes of every JSON body. body-parser's parse error
   does not carry the raw payload, so without this there is no way to tell a
   genuinely malformed JSON request from a multipart upload that was mislabelled
   as JSON. The error handler uses it to return an actionable message. */
app.use(express.json({
  limit: '2mb',
  verify: (req, res, buf) => { req.rawBodyPrefix = buf.subarray(0, 16).toString('latin1'); },
}));
app.use(express.urlencoded({ extended: false }));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

app.get('/', (req, res) => {
  res.json({ name: 'Château254 API', version: '1.0.0', docs: '/api/health' });
});
app.use('/api/health', healthRoutes);
const authLimiter = rateLimit({ windowMs: 15*60*1000, max: 20, standardHeaders: true, legacyHeaders: false });
const uploadLimiter = rateLimit({ windowMs: 15*60*1000, max: 30, standardHeaders: true, legacyHeaders: false });
const paymentLimiter = rateLimit({ windowMs: 15*60*1000, max: 10, standardHeaders: true, legacyHeaders: false });
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/payments/pesapal', paymentLimiter, pesapalRoutes);
app.use('/api/payments/mpesa', paymentLimiter, mpesaRoutes);
app.use('/api/promotions', uploadLimiter, promotionsRoutes);
app.use('/api/feed', uploadLimiter, feedRoutes);
const generalLimiter = rateLimit({ windowMs: 15*60*1000, max: 100, standardHeaders: true, legacyHeaders: false });
app.use('/api/menu', generalLimiter, menuRoutes);
app.use('/api/orders', generalLimiter, ordersRoutes);
app.use('/api/customers', generalLimiter, customersRoutes);
app.use('/api/riders', generalLimiter, ridersRoutes);
app.use('/api/bookings', generalLimiter, bookingsRoutes);
app.use('/api/tables', generalLimiter, tablesRoutes);
app.use('/api/cellar', generalLimiter, cellarRoutes);
app.use('/api/staff', generalLimiter, staffRoutes);
app.use('/api/reports', generalLimiter, reportsRoutes);
app.use('/api/settings', generalLimiter, settingsRoutes);
app.use('/api/communications', generalLimiter, communicationsRoutes);
app.use('/api/payments/pesapal', pesapalRoutes);
app.use('/api/payments/mpesa', mpesaRoutes);
app.use('/api/cellar', cellarRoutes);
app.use('/api/staff', staffRoutes);

app.use(notFound);
app.use(errorHandler);

const jwt = require('jsonwebtoken');

// Socket.io: authenticate handshake via JWT (Bearer token in auth.token or query).
io.use((socket, next) => {
  const token = socket.handshake.auth?.token || socket.handshake.query?.token;
  if (!token) return next(); // anonymous allowed for public rooms; role gating below
  try {
    socket.user = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch (e) {
    socket.user = null;
  }
  next();
});

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  socket.on('join_room', (room) => {
    // Gate privileged rooms by authenticated role.
    if (room === 'admin') {
      const roles = socket.user?.roles || (socket.user?.role ? [socket.user.role] : []);
      if (!roles.includes('admin')) {
        socket.emit('error', { message: 'Not authorized to join admin room' });
        return;
      }
    }
    socket.join(room);
    console.log(`Socket ${socket.id} joined room: ${room}`);
  });

  socket.on('leave_room', (room) => {
    socket.leave(room);
    console.log(`Socket ${socket.id} left room: ${room}`);
  });

  socket.on('rider:location_update', (data) => {
    const { riderId, latitude, longitude, status } = data;
    if (riderId && latitude && longitude) {
      io.to(`rider:${riderId}`).emit('rider:location_updated', { riderId, latitude, longitude, status });
      io.to('admin').emit('rider:location_updated', { riderId, latitude, longitude, status });
    }
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

app.set('io', io);

const startServer = async () => {
  /* Without this, a busy port emits an unhandled 'error' event and Node dumps a
     raw net stack trace that says nothing about which process is holding it. */
  httpServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${env.port} is already in use — another copy of the server is probably still running.`);
      console.error('Stop it with: pkill -f "node server.js"   (or use PORT=<other> npm run local)');
    } else if (err.code === 'EACCES') {
      console.error(`Not permitted to bind port ${env.port}. Try a port above 1024, e.g. PORT=5097.`);
    } else {
      console.error('Server error:', err.message);
    }
    process.exit(1);
  });

  try {
    await initializePool();
    await feedRoutes.ensureFeedTable();
    await pesapalRoutes.ensurePaymentSchema();
    await settingsRoutes.ensureSettingsTable();
    server = httpServer.listen(env.port, () => {
      console.log(`Château254 API listening on port ${env.port}`);
    });
  } catch (err) {
    console.error('Failed to initialize database:', err.message);
    process.exit(1);
  }
};

startServer();

/* Graceful shutdown.
   `server.close()` alone only stops *new* connections; it waits on existing
   keep-alive sockets to drain on their own, which never happens for a browser
   holding one open. The process then hangs on Ctrl+C and every further press
   re-enters this handler -- which is what produced the repeated
   "SIGINT received. Closing server..." lines and the MaxListeners warning about
   close listeners piling up on the same Server.

   closeIdleConnections() releases sockets between requests and
   closeAllConnections() severs the rest, so close() can actually complete.
   The exit deadline is the backstop for anything still holding the loop open. */
let shuttingDown = false;

const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received. Closing server...`);

  /* Never let a stuck socket hold the process open indefinitely. */
  const exitTimer = setTimeout(() => {
    console.error('Shutdown timed out; forcing exit.');
    process.exit(1);
  }, 10000);
  exitTimer.unref();

  let finished = false;
  const done = async () => {
    if (finished) return;
    finished = true;
    await closeDatabase().catch(() => {});
    clearTimeout(exitTimer);
    process.exit(0);
  };

  /* SIGINT can arrive before listen() has assigned `server`. */
  if (!server) return done();

  try {
    server.closeIdleConnections?.();
    server.closeAllConnections?.();
  } catch { /* older Node: the exit timer is the backstop */ }

  /* Socket.io wraps this same http server and keeps its own engine.io
     transports, which would otherwise keep close() from ever completing. Both
     callbacks funnel through done(), so whichever lands first wins. */
  io.close(() => done());
  server.close(() => done());
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

module.exports = app;
