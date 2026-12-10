import bcrypt from "bcryptjs";
import httpStatus from "http-status";
import config from "../../config/index";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../utils/ApiError";
import { jwtUtils } from "../../utils/jwt";
import { userService } from "../user/user.service";
import { ILoginUser } from "./auth.interface";

type UserRole = "TENANT" | "LANDLORD" | "ADMIN";

interface IRegisterUserPayload {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role?: UserRole;
}

const sanitizeUser = (user: {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
}) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
});

const loginUser = async (payload: ILoginUser) => {
  const email = payload.email?.trim().toLowerCase();
  const password = payload.password;

  if (!email || !password) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email and password are required");
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      name: true,
      email: true,
      password: true,
      role: true,
      status: true,
    },
  });

  if (!user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid email or password");
  }

  if (user.status === "BANNED") {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Your account has been blocked. Please contact support."
    );
  }

  const isPasswordMatched = await bcrypt.compare(password, user.password);

  if (!isPasswordMatched) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid email or password");
  }

  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };

  const accessToken = jwtUtils.createToken(
    jwtPayload,
    config.jwt_access_secret,
    config.jwt_access_expires_in
  );

  return {
    accessToken,
    user: sanitizeUser(user),
  };
};

const registerUser = async (payload: IRegisterUserPayload) => {
  const normalizedPayload: IRegisterUserPayload = {
    ...payload,
    email: payload.email.trim().toLowerCase(),
  };

  return userService.registerUserIntoDB(normalizedPayload);
};

export const authService = {
  loginUser,
  registerUser,
};