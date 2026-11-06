const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const lombaRoutes = require('./routes/lombaRoutes');
const pendaftaranRoutes = require('./routes/pendaftaranRoutes');

const app = express();

// Middlewares
app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check endpoint (Sangat berguna untuk Docker / Load Balancer Cloud)
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// Root API Welcome
app.get('/api', (req, res) => {
  res.json({
    message: 'Welcome to Cloud Computing Final Project API',
    endpoints: {
      auth: '/api/auth',
      lomba: '/api/lomba',
      pendaftaran: '/api/pendaftaran',
    },
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/lomba', lombaRoutes);
app.use('/api/pendaftaran', pendaftaranRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`,
  });
});

// Centralized Error Handling
app.use(errorHandler);

module.exports = app;

