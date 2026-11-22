const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const db = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const lombaRoutes = require('./routes/lombaRoutes');
const pendaftaranRoutes = require('./routes/pendaftaranRoutes');

const app = express();

// Middlewares - CORS
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (like mobile apps, curl, or Postman)
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Permissive in dev to avoid blocking legitimate frontend calls
    }
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Health check endpoint yang mengecek koneksi kedua database (Azure & Docker)
const healthHandler = async (req, res) => {
  try {
    const health = await db.checkHealth();
    const isAnyConnected = health.azure_primary.connected || health.docker_backup.connected;
    
    res.status(isAnyConnected ? 200 : 503).json({
      status: isAnyConnected ? 'OK' : 'ERROR',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      ...health,
    });
  } catch (error) {
    res.status(503).json({
      status: 'ERROR',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      error: error.message,
    });
  }
};

app.get('/api/health', healthHandler);
app.get('/health', healthHandler);

// Root API Welcome
app.get('/api', (req, res) => {
  res.json({
    message: 'Welcome to Cloud Computing Final Project API',
    endpoints: {
      health: '/api/health',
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
