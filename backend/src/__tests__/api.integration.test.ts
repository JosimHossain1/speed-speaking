import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import http from "http";
import { createApp } from "../app";
import { prisma } from "../config/prisma";

let server: http.Server;
let baseUrl: string;
const testEmail = `test-${Date.now()}@speedspeaking.dev`;
let authToken = "";
let userId = "";
let firstTopicId = "";
let customSentenceId = "";
let sessionId = "";

async function request(
  path: string,
  options: { method?: string; body?: unknown; token?: string } = {}
) {
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  const json = await res.json();
  return { status: res.status, json };
}

describe("Speed Speaking REST API integration", () => {
  beforeAll(async () => {
    const app = createApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        if (addr && typeof addr !== "string") {
          baseUrl = `http://127.0.0.1:${addr.port}/api`;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    if (userId) {
      await prisma.user.deleteMany({ where: { id: userId } });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("responds to health check", async () => {
    const { status, json } = await request("/health");
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data.status).toBe("ok");
  });

  it("lists seeded topics and sentences for guests", async () => {
    const { status, json } = await request("/topics");
    expect(status).toBe(200);
    expect(json.data.length).toBe(10);
    firstTopicId = json.data[0].id;

    const sentencesRes = await request(`/topics/${firstTopicId}/sentences`);
    expect(sentencesRes.status).toBe(200);
    expect(sentencesRes.json.data.sentences.length).toBeGreaterThanOrEqual(10);
  });

  it("registers, logs in, and fetches current user", async () => {
    const reg = await request("/auth/register", {
      method: "POST",
      body: {
        name: "Test Speaker",
        email: testEmail,
        password: "securePassword123",
      },
    });
    expect(reg.status).toBe(201);
    expect(reg.json.data.token).toBeTruthy();
    authToken = reg.json.data.token;
    userId = reg.json.data.user.id;

    const me = await request("/auth/me", { token: authToken });
    expect(me.status).toBe(200);
    expect(me.json.data.user.email).toBe(testEmail);
  });

  it("creates, updates, and deletes a custom sentence", async () => {
    const create = await request("/sentences", {
      method: "POST",
      token: authToken,
      body: {
        topicId: firstTopicId,
        text: "Speaking smoothly at higher speeds builds natural vocal confidence.",
        difficulty: "INTERMEDIATE",
      },
    });
    expect(create.status).toBe(201);
    customSentenceId = create.json.data.id;
    expect(create.json.data.wordCount).toBe(9);

    const update = await request(`/sentences/${customSentenceId}`, {
      method: "PUT",
      token: authToken,
      body: {
        text: "Speaking smoothly builds real confidence.",
        difficulty: "BEGINNER",
      },
    });
    expect(update.status).toBe(200);
    expect(update.json.data.wordCount).toBe(5);
  });

  it("creates and completes a practice session and reflects in statistics", async () => {
    const start = await request("/practice/sessions", {
      method: "POST",
      token: authToken,
      body: {
        topicId: firstTopicId,
        userSentenceId: customSentenceId,
        sentenceText: "Speaking smoothly builds real confidence.",
        initialDurationMs: 2000,
        reductionMs: 100,
        minDurationMs: 500,
        maxRounds: 10,
        difficulty: "INTERMEDIATE",
      },
    });
    expect(start.status).toBe(201);
    sessionId = start.json.data.id;

    const complete = await request(`/practice/sessions/${sessionId}/complete`, {
      method: "POST",
      token: authToken,
      body: {
        completedRounds: 3,
        totalWordsDisplayed: 15,
        fastestIntervalMs: 1800,
        totalDurationMs: 28500,
        status: "COMPLETED",
        rounds: [
          { roundNumber: 1, wordDurationMs: 2000, wordsDisplayed: 5, completed: true, durationMs: 10000 },
          { roundNumber: 2, wordDurationMs: 1900, wordsDisplayed: 5, completed: true, durationMs: 9500 },
          { roundNumber: 3, wordDurationMs: 1800, wordsDisplayed: 5, completed: true, durationMs: 9000 },
        ],
      },
    });
    expect(complete.status).toBe(200);
    expect(complete.json.data.fastestIntervalMs).toBe(1800);

    const overview = await request("/statistics/overview", { token: authToken });
    expect(overview.status).toBe(200);
    expect(overview.json.data.totalSessions).toBe(1);
    expect(overview.json.data.totalCompletedRounds).toBe(3);
    expect(overview.json.data.bestAchievedSpeedMs).toBe(1800);

    const progress = await request("/statistics/progress", { token: authToken });
    expect(progress.status).toBe(200);
    expect(progress.json.data.speedProgression.length).toBe(1);
  });

  it("reads and updates user settings", async () => {
    const get = await request("/settings", { token: authToken });
    expect(get.status).toBe(200);
    expect(get.json.data.preferredInitialDurationMs).toBe(2000);

    const put = await request("/settings", {
      method: "PUT",
      token: authToken,
      body: {
        defaultDifficulty: "ADVANCED",
        preferredInitialDurationMs: 1800,
        speedReductionMs: 25,
        minDurationMs: 350,
        theme: "DARK",
      },
    });
    expect(put.status).toBe(200);
    expect(put.json.data.defaultDifficulty).toBe("ADVANCED");
    expect(put.json.data.theme).toBe("DARK");
  });

  it("deletes the custom sentence", async () => {
    const del = await request(`/sentences/${customSentenceId}`, {
      method: "DELETE",
      token: authToken,
    });
    expect(del.status).toBe(200);
    expect(del.json.data.deleted).toBe(true);
  });
});
