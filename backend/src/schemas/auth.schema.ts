import { z } from "zod";

export const registerSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
    email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
    password: z.string().min(1, "Password is required"),
  }),
});

export const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(80).optional(),
    email: z.string().trim().email("Please enter a valid email address").toLowerCase().optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z.string().min(8, "New password must be at least 8 characters").max(128).optional(),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    token: z.string().trim().min(10, "Invalid reset token"),
    newPassword: z.string().min(8, "Password must be at least 8 characters").max(128),
  }),
});
