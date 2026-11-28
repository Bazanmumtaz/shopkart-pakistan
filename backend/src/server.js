require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const { testConnection, isDbAvailable } = require('./config/db');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();
const PORT = Number(process.env.PORT || 5000);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
// Uploaded product images (admin multer uploads).
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Health — reports live DB status; never 500s just because MySQL is down.
app.get('/api/health', async (req, res) => {
  const connected = await testConnection();
  res.json({
    success: true,
    db: connected ? 'connected' : 'unavailable',
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime_seconds: Math.round(process.uptime()),
  });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/categories', require('./routes/categories'));
app.use('/api/products', require('./routes/products'));
app.use('/api/cart', require('./routes/cart'));
app.use('/api/wishlist', require('./routes/wishlist'));
app.use('/api/addresses', require('./routes/addresses'));
app.use('/api/coupons', require('./routes/coupons'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/admin', require('./routes/admin'));

app.use(notFound);
app.use(errorHandler);

async function start() {
  const connected = await testConnection();
  if (connected) {
    console.log('[db] MySQL connected');
  } else {
    console.warn(
      '[db] WARNING: MySQL connection failed — server will still start, but /api/* routes that need the database will return errors until MySQL is available. ' +
      'Check DB_HOST/DB_PORT/DB_USER/DB_PASSWORD/DB_NAME in .env and that MySQL is running, then run database/schema.sql + database/seed.sql.'
    );
  }
  app.listen(PORT, () => {
    console.log(`[server] ShopKart backend listening on port ${PORT} (db: ${isDbAvailable() ? 'connected' : 'unavailable'})`);
  });
}

// Last-resort safety net: a rejected DB promise must never take the whole
// server down (the app is designed to run degraded when MySQL is away).
process.on('unhandledRejection', (err) => {
  console.error('[server] unhandled rejection (server stays up):', err && err.message ? err.message : err);
});

if (require.main === module) {
  start().catch((err) => {
    console.error('[server] Failed to start:', err);
    process.exit(1);
  });
}

module.exports = app;
