import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import http from "http";
import { createApp } from "../app";
import { prisma } from "../config/prisma";

let server: http.Server;
let baseUrl: string;
const ts = Date.now();
const userAEmail = `test-a-${ts}@speedspeaking.dev`;
const userBEmail = `test-b-${ts}@speedspeaking.dev`;
let userACookie = "";
let userBCookie = "";
let userAId = "";
let userBId = "";
let firstTopicId = "";
let customSentenceId = "";
let sessionId = "";

async function request(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    cookie?: string;
    includeCsrfHeader?: boolean;
  } = {}
) {
  const method = options.method ?? "GET";
  const includeCsrf = options.includeCsrfHeader ?? true;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.cookie ? { Cookie: options.cookie } : {}),
    ...(includeCsrf && method !== "GET"
      ? { "X-Requested-With": "XMLHttpRequest" }
      : {}),
  };

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });

  const setCookieHeader = res.headers.get("set-cookie");
  const extractedCookie = setCookieHeader
    ? setCookieHeader.split(";")[0]
    : undefined;

  const json = await res.json();
  return {
    status: res.status,
    json,
    headers: res.headers,
    cookie: extractedCookie,
    rawSetCookie: setCookieHeader,
  };
}

describe("Speed Speaking REST API & Security integration", () => {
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
    const ids = [userAId, userBId].filter(Boolean);
    if (ids.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: ids } } });
    }
    await prisma.$disconnect();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it("responds to health check with hardened security headers", async () => {
    const { status, json, headers } = await request("/health");
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(headers.get("x-powered-by")).toBeNull();
    expect(headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("lists seeded topics and sentences for guests", async () => {
    const { status, json } = await request("/topics");
    expect(status).toBe(200);
    expect(json.data.length).toBe(12);
    firstTopicId = json.data[0].id;

    const sentencesRes = await request(`/topics/${firstTopicId}/sentences`);
    expect(sentencesRes.status).toBe(200);
    expect(sentencesRes.json.data.sentences.length).toBeGreaterThanOrEqual(10);

    const sprintRes = await request("/statistics/daily-sprint");
    expect(sprintRes.status).toBe(200);
    expect(sprintRes.json.data.items.length).toBe(3);
  });

  it("rejects weak passwords lacking numbers", async () => {
    const res = await request("/auth/register", {
      method: "POST",
      body: {
        name: "Weak Pass",
        email: `weak-${ts}@speedspeaking.dev`,
        password: "onlyletters",
      },
    });
    expect(res.status).toBe(422);
  });

  it("registers with HttpOnly SameSite cookie and omits raw JWT from JSON body", async () => {
    const regA = await request("/auth/register", {
      method: "POST",
      body: {
        name: "Speaker A",
        email: userAEmail,
        password: "SecurePassword123",
      },
    });
    expect(regA.status).toBe(201);
    expect(regA.json.data.token).toBeUndefined();
    expect(regA.rawSetCookie).toContain("HttpOnly");
    expect(regA.rawSetCookie).toContain("SameSite=Lax");
    userACookie = regA.cookie!;
    userAId = regA.json.data.user.id;

    const regB = await request("/auth/register", {
      method: "POST",
      body: {
        name: "Speaker B",
        email: userBEmail,
        password: "SecurePassword456",
      },
    });
    expect(regB.status).toBe(201);
    userBCookie = regB.cookie!;
    userBId = regB.json.data.user.id;

    const me = await request("/auth/me", { cookie: userACookie });
    expect(me.status).toBe(200);
    expect(me.json.data.user.email).toBe(userAEmail);
  });

  it("blocks cookie-authenticated mutations missing CSRF X-Requested-With header", async () => {
    const res = await request("/sentences", {
      method: "POST",
      cookie: userACookie,
      includeCsrfHeader: false,
      body: {
        topicId: firstTopicId,
        text: "This request should be blocked by CSRF middleware.",
        difficulty: "BEGINNER",
      },
    });
    expect(res.status).toBe(403);
  });

  it("enforces ownership on custom sentences and practice sessions", async () => {
    const create = await request("/sentences", {
      method: "POST",
      cookie: userACookie,
      body: {
        topicId: firstTopicId,
        text: "Speaking smoothly at higher speeds builds natural vocal confidence.",
        difficulty: "INTERMEDIATE",
      },
    });
    expect(create.status).toBe(201);
    customSentenceId = create.json.data.id;

    // User B must be forbidden from editing or deleting User A's sentence
    const forbiddenUpdate = await request(`/sentences/${customSentenceId}`, {
      method: "PUT",
      cookie: userBCookie,
      body: { text: "Hijacked sentence text here." },
    });
    expect(forbiddenUpdate.status).toBe(403);

    const start = await request("/practice/sessions", {
      method: "POST",
      cookie: userACookie,
      body: {
        topicId: firstTopicId,
        userSentenceId: customSentenceId,
        sentenceText:
          "Speaking smoothly at higher speeds builds natural vocal confidence.",
        initialDurationMs: 2000,
        reductionMs: 100,
        minDurationMs: 500,
        maxRounds: 10,
        difficulty: "INTERMEDIATE",
      },
    });
    expect(start.status).toBe(201);
    sessionId = start.json.data.id;

    // User B must be forbidden from reading User A's practice session
    const forbiddenSession = await request(`/practice/sessions/${sessionId}`, {
      cookie: userBCookie,
    });
    expect(forbiddenSession.status).toBe(403);

    const complete = await request(`/practice/sessions/${sessionId}/complete`, {
      method: "POST",
      cookie: userACookie,
      body: {
        completedRounds: 3,
        totalWordsDisplayed: 27,
        fastestIntervalMs: 1800,
        totalDurationMs: 51300,
        status: "COMPLETED",
        rounds: [
          { roundNumber: 1, wordDurationMs: 2000, wordsDisplayed: 9, completed: true, durationMs: 18000 },
          { roundNumber: 2, wordDurationMs: 1900, wordsDisplayed: 9, completed: true, durationMs: 17100 },
          { roundNumber: 3, wordDurationMs: 1800, wordsDisplayed: 9, completed: true, durationMs: 16200 },
        ],
      },
    });
    expect(complete.status).toBe(200);

    const overview = await request("/statistics/overview", {
      cookie: userACookie,
    });
    expect(overview.status).toBe(200);
    expect(overview.json.data.totalSessions).toBe(1);
    expect(overview.json.data.bestAchievedSpeedMs).toBe(1800);
  });

  it("revokes session tokens immediately on logout via tokenVersion increment", async () => {
    const logoutRes = await request("/auth/logout", {
      method: "POST",
      cookie: userACookie,
    });
    expect(logoutRes.status).toBe(200);

    // Replaying the old cookie must now fail with 401
    const afterLogout = await request("/auth/me", { cookie: userACookie });
    expect(afterLogout.status).toBe(401);
  });
});
