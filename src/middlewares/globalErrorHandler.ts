import { ErrorRequestHandler } from "express";
import httpStatus from "http-status";
import { ApiError } from "../utils/ApiError";

interface IErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  error: string;
  stack?: string;
}

export const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  const isProduction = process.env.NODE_ENV === "production";

  let statusCode: number = httpStatus.INTERNAL_SERVER_ERROR;
  let message = "Something went wrong!";
  let errorMessage =
    typeof err?.message === "string" && err.message.trim()
      ? err.message
      : "Internal Server Error";

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errorMessage = err.message;
  } else if (err?.code === "P2002") {
    statusCode = httpStatus.CONFLICT;
    message = "Duplicate entry error";
    errorMessage = "A record with this field already exists.";
  } else if (err?.code === "P2025") {
    statusCode = httpStatus.NOT_FOUND;
    message = "Record not found";
    errorMessage = "The requested record was not found.";
  } else if (err?.name === "JsonWebTokenError" || err?.name === "TokenExpiredError") {
    statusCode = httpStatus.UNAUTHORIZED;
    message = "Invalid or expired token";
    errorMessage = err.message || "Invalid or expired token";
  } else if (err instanceof Error) {
    message = err.message || "Something went wrong!";
    errorMessage = err.message || "Internal Server Error";
  }

  if (!isProduction) {
    console.error("[GLOBAL_ERROR_HANDLER]:", err);
  }

  const responsePayload: IErrorResponse = {
    success: false,
    statusCode,
    message,
    error: errorMessage,
  };

  if (!isProduction && err?.stack) {
    responsePayload.stack = err.stack;
  }

  res.status(statusCode).json(responsePayload);
};