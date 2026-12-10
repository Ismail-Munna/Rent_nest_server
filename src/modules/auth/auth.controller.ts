import { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { ApiError } from "../../utils/ApiError";
import { authService } from "./auth.service";

const ONE_DAY_IN_MS = 1000 * 60 * 60 * 24;

const getAccessTokenCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? ("none" as const) : ("lax" as const),
    maxAge: ONE_DAY_IN_MS,
  };
};

const loginUser = catchAsync(async (req: Request, res: Response) => {
  const { accessToken, user } = await authService.loginUser(req.body);

  res.cookie("accessToken", accessToken, getAccessTokenCookieOptions());

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "User logged in successfully",
    data: { accessToken, user },
  });
});

const registerUser = catchAsync(async (req: Request, res: Response) => {
  const user = await authService.registerUser(req.body);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "User registered successfully",
    data: { user },
  });
});

const getMe = catchAsync(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Authentication token is required");
  }

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "User profile fetched successfully",
    data: { user: req.user },
  });
});

export const authController = {
  loginUser,
  registerUser,
  getMe,
};