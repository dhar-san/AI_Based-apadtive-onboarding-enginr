function notFoundHandler(req, res) {
  return res.status(404).json({ error: "Not found" });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error("[backend] Error:", err?.message || err);
  const status = err.statusCode || err.status || 500;
  return res.status(status).json({
    error: err.expose ? err.message : "Internal server error",
    message: err.expose ? err.message : undefined,
  });
}

module.exports = { notFoundHandler, errorHandler };

