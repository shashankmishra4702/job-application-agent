function errorHandler(err, req, res, next) {
  console.error(`[${new Date().toISOString()}] Unhandled error: ${err.stack || err.message}`)

  if (res.headersSent) return next(err)

  res.status(err.status || 500).json({
    success: false,
    error: err.message || 'Internal Server Error'
  })
}

module.exports = errorHandler
