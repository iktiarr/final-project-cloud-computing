// Centralized error handler
const errorHandler = (err, req, res, next) => {
  console.error(`[Error] ${req.method} ${req.url}:`, err);

  const isDbOffline =
    err.code === 'ECONNREFUSED' ||
    err.code === 'ETIMEDOUT' ||
    err.code === 'ENOTFOUND' ||
    /ECONNREFUSED|timeout|Connection terminated/i.test(err.message || '');

  if (isDbOffline) {
    return res.status(503).json({
      success: false,
      code: 'DB_OFFLINE',
      message: 'Server database sedang mati atau masih dalam proses menyala. Silakan nyalakan server atau tunggu 1-2 menit.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Terjadi kesalahan internal pada server.';

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
