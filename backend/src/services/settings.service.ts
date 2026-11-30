import { Difficulty, ThemePreference } from "@prisma/client";
import { prisma } from "../config/prisma";

export interface UpdateSettingsInput {
  defaultDifficulty?: Difficulty;
  preferredInitialDurationMs?: number;
  speedReductionMs?: number;
  minDurationMs?: number;
  maxRounds?: number;
  theme?: ThemePreference;
}

export async function getUserSettings(userId: string) {
  const settings = await prisma.userSettings.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });

  return settings;
}

export async function updateUserSettings(
  userId: string,
  input: UpdateSettingsInput
) {
  const current = await getUserSettings(userId);

  const nextInitial =
    input.preferredInitialDurationMs ?? current.preferredInitialDurationMs;
  const nextMin = input.minDurationMs ?? current.minDurationMs;

  const safeMin = Math.min(nextMin, nextInitial);

  const updated = await prisma.userSettings.update({
    where: { userId },
    data: {
      ...(input.defaultDifficulty !== undefined
        ? { defaultDifficulty: input.defaultDifficulty }
        : {}),
      ...(input.preferredInitialDurationMs !== undefined
        ? { preferredInitialDurationMs: input.preferredInitialDurationMs }
        : {}),
      ...(input.speedReductionMs !== undefined
        ? { speedReductionMs: input.speedReductionMs }
        : {}),
      minDurationMs: safeMin,
      ...(input.maxRounds !== undefined ? { maxRounds: input.maxRounds } : {}),
      ...(input.theme !== undefined ? { theme: input.theme } : {}),
    },
  });

  return updated;
}
