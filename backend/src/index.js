require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`[Backend] Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
  console.log(`[Backend] Health check available at http://localhost:${PORT}/health`);
});

