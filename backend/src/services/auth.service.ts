import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "../config/prisma";
import { Errors } from "../utils/errors";
import { signToken } from "../utils/jwt";
import { env } from "../config/env";

const SALT_ROUNDS = 12;
// Precomputed valid bcrypt hash used to equalize timing when email is not found
const DUMMY_PASSWORD_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKcEeO1aX2m2n3R7B2l9k9z5K7hQ3m8N5v5qK";

const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  createdAt: true,
  settings: true,
} as const;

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
    select: { id: true },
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
      settings: { create: {} },
    },
    select: { ...PUBLIC_USER_SELECT, tokenVersion: true },
  });

  const token = signToken({
    sub: user.id,
    email: user.email,
    name: user.name,
    ver: user.tokenVersion,
  });

  const { tokenVersion: _ver, ...publicUser } = user;
  return { user: publicUser, token };
}

export async function loginUser(input: LoginInput) {
  const userRecord = await prisma.user.findUnique({
    where: { email: input.email },
    include: { settings: true },
  });

  const hashToVerify = userRecord?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const isMatch = await bcrypt.compare(input.password, hashToVerify);

  if (!userRecord || !isMatch) {
    throw Errors.unauthorized("Invalid email or password");
  }

  const token = signToken({
    sub: userRecord.id,
    email: userRecord.email,
    name: userRecord.name,
    ver: userRecord.tokenVersion,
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

export async function revokeUserTokens(userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  });
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: PUBLIC_USER_SELECT,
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
    tokenVersion?: { increment: number };
  } = {};

  if (input.name !== undefined) {
    updateData.name = input.name;
  }

  if (input.email !== undefined && input.email !== userRecord.email) {
    const emailTaken = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (emailTaken) {
      throw Errors.conflict("That email address is already in use");
    }
    updateData.email = input.email;
  }

  let rotatedToken: string | undefined;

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
    updateData.tokenVersion = { increment: 1 };
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: { ...PUBLIC_USER_SELECT, tokenVersion: true },
  });

  if (input.newPassword) {
    rotatedToken = signToken({
      sub: updated.id,
      email: updated.email,
      name: updated.name,
      ver: updated.tokenVersion,
    });
  }

  const { tokenVersion: _ver, ...publicUser } = updated;
  return { user: publicUser, rotatedToken };
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  // Always return a neutral message to prevent email enumeration
  if (!user) {
    return {
      message:
        "If an account exists for that email, a password reset link has been prepared.",
    };
  }

  const rawToken = crypto.randomBytes(24).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const expiry = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetToken: tokenHash,
      resetTokenExpiry: expiry,
    },
  });

  return {
    message:
      "If an account exists for that email, a password reset link has been prepared.",
    ...(!env.isProd ? { devResetToken: rawToken } : {}),
  };
}

export async function resetUserPassword(token: string, newPassword: string) {
  const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

  const user = await prisma.user.findFirst({
    where: {
      resetToken: tokenHash,
      resetTokenExpiry: { gt: new Date() },
    },
    select: { id: true },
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
      tokenVersion: { increment: 1 },
    },
  });

  return { message: "Password has been reset successfully." };
}
