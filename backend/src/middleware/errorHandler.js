// Central error handler — always returns { success:false, message }.
function errorHandler(err, req, res, next) {
  // eslint-disable-next-line no-unused-vars
  const _next = next;
  console.error(err);
  const status = err.status || err.statusCode || 500;
  const message = err.message || 'Internal server error';
  // Don't leak DB internals to clients.
  const safeMessage = status >= 500 ? 'Internal server error' : message;
  res.status(status).json({ success: false, message: safeMessage });
}

function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

module.exports = { errorHandler, notFound };
