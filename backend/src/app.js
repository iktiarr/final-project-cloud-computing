const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./config/swagger');
const db = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const lombaRoutes = require('./routes/lombaRoutes');
const pendaftaranRoutes = require('./routes/pendaftaranRoutes');
const vmRoutes = require('./routes/vmRoutes');

const app = express();

// Middlewares - CORS
const allowedOrigins = [
  process.env.CLIENT_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Swagger UI Interactive API Documentation (CDN HTML agar 100% stabil di Vercel Serverless maupun Lokal)
const SWAGGER_CDN = 'https://unpkg.com/swagger-ui-dist@5.18.2';
app.get('/api-docs/swagger.json', (req, res) => {
  res.json(swaggerDocument);
});

const renderSwaggerHtml = (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MyTicket Backend API Docs</title>
  <link rel="stylesheet" href="${SWAGGER_CDN}/swagger-ui.css" />
  <style>
    body { margin: 0; background: #fafafa; }
    .swagger-ui .topbar { display: none; }
  </style>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="${SWAGGER_CDN}/swagger-ui-bundle.js" crossorigin></script>
  <script src="${SWAGGER_CDN}/swagger-ui-standalone-preset.js" crossorigin></script>
  <script>
    window.onload = function () {
      window.ui = SwaggerUIBundle({
        url: '/api-docs/swagger.json',
        dom_id: '#swagger-ui',
        deepLinking: true,
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        layout: 'StandaloneLayout'
      });
    };
  </script>
</body>
</html>`);
};

app.get('/api-docs', renderSwaggerHtml);
app.get('/api-docs/', renderSwaggerHtml);

// Root Landing Redirect / Info
app.get('/', (req, res) => {
  res.json({
    service: 'MyTicket Cloud Backend API',
    status: 'Running',
    documentation: '/api-docs',
    health_check: '/api/health',
  });
});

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
    message: 'Welcome to MyTicket Backend REST API',
    docs: '/api-docs',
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
app.use('/api/vm', vmRoutes);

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
