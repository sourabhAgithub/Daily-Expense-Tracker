import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import "../src/config/index.js";

if (process.env.TEST_DATABASE_URL)
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.NODE_ENV = "test";

const { app } = await import("../src/app.js");
const { db } = await import("../src/config/db.js");
const origin = process.env.CLIENT_ORIGIN || "http://localhost:5173";

test(
  "onboarding completion is authenticated, persisted and returned with the user",
  {
    skip:
      !process.env.TEST_DATABASE_URL &&
      "TEST_DATABASE_URL is required; application database is never used",
  },
  async () => {
    const email = `onboarding-${Date.now()}@test.example`;
    const agent = request.agent(app);
    try {
      await request(app)
        .patch("/api/auth/onboarding")
        .set("Origin", origin)
        .expect(401);
      const registration = await agent
        .post("/api/auth/register")
        .set("Origin", origin)
        .send({ name: "Onboarding", email, password: "test-password-123" })
        .expect(201);
      assert.equal(registration.body.data.user.onboardingCompletedAt, null);

      const completed = await agent
        .patch("/api/auth/onboarding")
        .set("Origin", origin)
        .expect(200);
      assert.match(
        completed.body.data.user.onboardingCompletedAt,
        /^\d{4}-\d{2}-\d{2}T/,
      );

      const me = await agent.get("/api/auth/me").expect(200);
      assert.equal(
        me.body.data.user.onboardingCompletedAt,
        completed.body.data.user.onboardingCompletedAt,
      );
    } finally {
      await db.user.deleteMany({ where: { email } });
      await db.$disconnect();
    }
  },
);
