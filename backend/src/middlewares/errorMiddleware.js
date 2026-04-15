export const errorMiddleware = (error, _req, res, _next) => {
  const statusCode = error.statusCode || 500;
  const message = error.message || "Internal server error";

  if (statusCode >= 500) {
    console.error("[error]", error);
  }

  res.status(statusCode).json({
    success: false,
    message,
    details: error.details || null
  });
};
