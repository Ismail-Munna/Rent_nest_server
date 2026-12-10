import bcrypt from "bcryptjs";
import httpStatus from "http-status";
import config from "../../config/index";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../utils/ApiError";
import { RegisteredUserPayload } from "./user.interface";

const VALID_ROLES = ["TENANT", "LANDLORD", "ADMIN"] as const;
type UserRole = (typeof VALID_ROLES)[number];

const DEFAULT_BCRYPT_SALT_ROUNDS = 10;

const resolveUserRole = (role?: string): UserRole => {
  if (!role) {
    return "TENANT";
  }

  const normalizedRole = role.trim().toUpperCase() as UserRole;

  if (!VALID_ROLES.includes(normalizedRole)) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `Invalid role: ${role}. Valid roles are ${VALID_ROLES.join(", ")}`
    );
  }

  return normalizedRole;
};

const getSaltRounds = (): number => {
  const parsed = Number(config.bcrypt_salt_rounds);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_BCRYPT_SALT_ROUNDS;
};

const registerUserIntoDB = async (payload: RegisteredUserPayload) => {
  const name = payload.name?.trim();
  const email = payload.email?.trim().toLowerCase();
  const password = payload.password;
  const phone = payload.phone?.trim();

  if (!name || !email || !password) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Name, email, and password are required");
  }

  const userRole = resolveUserRole(payload.role);

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existingUser) {
    throw new ApiError(httpStatus.CONFLICT, "User with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, getSaltRounds());

  const createdUser = await prisma.user.create({
    data: {
      name,
      email,
      phone: phone || null,
      password: hashedPassword,
      role: userRole,
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return createdUser;
};

export const userService = {
  registerUserIntoDB,
};