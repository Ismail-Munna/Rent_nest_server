import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status";
import config from "../config/index";
import { prisma } from "../lib/prisma";
import { jwtUtils } from "../utils/jwt";
import { ApiError } from "../utils/ApiError";

interface ITokenPayload {
  id?: string;
}

const extractAccessToken = (req: Request): string | undefined => {
  const tokenFromCookie = req.cookies?.accessToken;

  if (typeof tokenFromCookie === "string" && tokenFromCookie.trim()) {
    return tokenFromCookie.trim();
  }

  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const tokenFromHeader = authHeader.slice(7).trim();
    return tokenFromHeader || undefined;
  }

  return undefined;
};

const authenticate = async (
  req: Request,
  _res: Response,
  next: NextFunction
) => {
  try {
    const token = extractAccessToken(req);

    if (!token) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "Authentication token is required");
    }

    const verifiedToken = jwtUtils.verifyToken(token, config.jwt_access_secret);

    if (
      !verifiedToken.success ||
      typeof verifiedToken.data !== "object" ||
      verifiedToken.data === null
    ) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid or expired token");
    }

    const { id } = verifiedToken.data as ITokenPayload;

    if (!id) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid token payload");
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
      },
    });

    if (!user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not found");
    }

    if (user.status === "BANNED") {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Your account has been blocked. Please contact support."
      );
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    next();
  } catch (error) {
    next(error);
  }
};

const authorizeRoles = (...allowedRoles: string[]) => {
  const normalizedAllowedRoles = allowedRoles.map((role) => role.toUpperCase());

  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        throw new ApiError(httpStatus.UNAUTHORIZED, "Authentication token is required");
      }

      const currentRole = req.user.role?.toUpperCase();
      if (!currentRole || !normalizedAllowedRoles.includes(currentRole)) {
        throw new ApiError(
          httpStatus.FORBIDDEN,
          "You are not authorized to access this resource"
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

export { authenticate, authorizeRoles };