import { RequestHandler } from "express";
import httpStatus from "http-status";

export const notFoundHandler: RequestHandler = (req, res) => {
  const statusCode = httpStatus.NOT_FOUND;
  const routePath = `${req.method} ${req.originalUrl}`;

  res.status(statusCode).json({
    success: false,
    statusCode,
    message: `API Route Not Found: ${routePath}`,
    error: `The requested endpoint (${routePath}) does not exist on this server.`,
  });
};