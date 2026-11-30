import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma";
import { Errors } from "../utils/errors";
import { signToken } from "../utils/jwt";

const SALT_ROUNDS = 12;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface UpdateProfileInput {
  name?: string;
  email?: string;
  currentPassword?: string;
  newPassword?: string;
}

export async function registerUser(input: RegisterInput) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    throw Errors.conflict("An account with this email already exists");
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      settings: {
        create: {},
      },
    },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      settings: true,
    },
  });

  const token = signToken({
    sub: user.id,
    email: user.email,
    name: user.name,
  });

  return { user, token };
}

export async function loginUser(input: LoginInput) {
  const userRecord = await prisma.user.findUnique({
    where: { email: input.email },
    include: { settings: true },
  });

  if (!userRecord) {
    throw Errors.unauthorized("Invalid email or password");
  }

  const isMatch = await bcrypt.compare(input.password, userRecord.passwordHash);
  if (!isMatch) {
    throw Errors.unauthorized("Invalid email or password");
  }

  const token = signToken({
    sub: userRecord.id,
    email: userRecord.email,
    name: userRecord.name,
  });

  return {
    user: {
      id: userRecord.id,
      name: userRecord.name,
      email: userRecord.email,
      createdAt: userRecord.createdAt,
      settings: userRecord.settings,
    },
    token,
  };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      settings: true,
    },
  });

  if (!user) {
    throw Errors.notFound("User not found");
  }

  return user;
}

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput
) {
  const userRecord = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!userRecord) {
    throw Errors.notFound("User not found");
  }

  const updateData: {
    name?: string;
    email?: string;
    passwordHash?: string;
  } = {};

  if (input.name !== undefined) {
    updateData.name = input.name;
  }

  if (input.email !== undefined && input.email !== userRecord.email) {
    const emailTaken = await prisma.user.findUnique({
      where: { email: input.email },
    });
    if (emailTaken) {
      throw Errors.conflict("That email address is already in use");
    }
    updateData.email = input.email;
  }

  if (input.newPassword) {
    if (!input.currentPassword) {
      throw Errors.badRequest(
        "Current password is required to set a new password"
      );
    }
    const valid = await bcrypt.compare(
      input.currentPassword,
      userRecord.passwordHash
    );
    if (!valid) {
      throw Errors.unauthorized("Current password is incorrect");
    }
    updateData.passwordHash = await bcrypt.hash(input.newPassword, SALT_ROUNDS);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      settings: true,
    },
  });

  return updated;
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });

  // Always return neutral confirmation to prevent email enumeration
  if (!user) {
    return {
      message:
        "If an account exists for that email, a password reset link has been prepared.",
    };
  }

  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken: tokenHash,
      resetTokenExpiry: expiry,
    },
  });

  // In development/local MVP without an SMTP provider, return devResetToken only outside production
  return {
    message:
      "If an account exists for that email, a password reset link has been prepared.",
    ...(process.env.NODE_ENV !== "production" ? { devResetToken: rawToken } : {}),
  };
}

export async function resetUserPassword(token: string, newPassword: string) {
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const user = await prisma.user.findFirst({
    where: {
      resetToken: tokenHash,
      resetTokenExpiry: { gt: new Date() },
    },
  });

  if (!user) {
    throw Errors.badRequest("Reset token is invalid or has expired");
  }

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash,
      resetToken: null,
      resetTokenExpiry: null,
    },
  });

  return { message: "Password has been reset successfully." };
}
