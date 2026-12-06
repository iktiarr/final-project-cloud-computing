const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();

const app = require('./app');

const PORT = process.env.PORT || 5000;

// Hanya jalankan app.listen() saat berjalan secara lokal / container mandiri (bukan di Vercel Serverless)
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[Backend] Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
    console.log(`[Backend] Database Target: ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);
    console.log(`[Backend] Swagger UI Docs available at http://localhost:${PORT}/api-docs`);
    console.log(`[Backend] Health check available at http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;
