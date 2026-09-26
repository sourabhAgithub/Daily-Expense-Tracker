import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import "../src/config/index.js";
if (process.env.TEST_DATABASE_URL)
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.NODE_ENV = "test";
const { app } = await import("../src/app.js");
const { db } = await import("../src/config/db.js");
const { recoveryHash, RECOVERY_ERROR } =
  await import("../src/services/recovery.js");
const origin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
test(
  "recovery codes: registration, legacy enrollment, verification, explicit rotation, code persistence and session revocation",
  { skip: !process.env.TEST_DATABASE_URL && "TEST_DATABASE_URL required" },
  async () => {
    const email = `recovery-${Date.now()}@test.example`,
      otherEmail = `other-${email}`;
    const agent = request.agent(app),
      other = request.agent(app);
    const post = (path: string, data: unknown) =>
      agent.post(`/api/auth/${path}`).set("Origin", origin).send(data);
    try {
      const registration = await post("register", {
        name: "Recovery",
        email,
        password: "old-password-123",
      }).expect(201);
      const id = registration.body.data.user.id;
      const initialCode = registration.body.data.recoveryCode;
      assert.match(initialCode, /^[A-F0-9]{5}(-[A-F0-9]{5}){7}$/);
      const stored = await db.recoveryCode.findUniqueOrThrow({
        where: { userId: id },
      });
      assert.equal(stored.codeHash, recoveryHash(initialCode));
      assert.notEqual(stored.codeHash, initialCode);
      assert.deepEqual(
        Object.keys(
          (await agent.get("/api/auth/recovery-code").expect(200)).body.data,
        ).sort(),
        ["hasRecoveryCode", "updatedAt"],
      );
      assert.equal(
        JSON.stringify((await agent.get("/api/auth/me")).body).includes(
          initialCode,
        ),
        false,
      );
      await request(app)
        .post("/api/auth/recovery-code")
        .set("Origin", origin)
        .send({ password: "old-password-123" })
        .expect(401);
      await other
        .post("/api/auth/register")
        .set("Origin", origin)
        .send({
          name: "Other",
          email: otherEmail,
          password: "other-password-123",
        })
        .expect(201);
      await other
        .post("/api/auth/recovery-code")
        .set("Origin", origin)
        .send({ recoveryCode: initialCode })
        .expect(400);
      // Existing accounts have no code until the owner enrolls with their password.
      await db.recoveryCode.delete({ where: { userId: id } });
      assert.equal(
        (await agent.get("/api/auth/recovery-code")).body.data.hasRecoveryCode,
        false,
      );
      await post("recovery-code", { password: "wrong-password" }).expect(400);
      assert.equal(await db.recoveryCode.count({ where: { userId: id } }), 0);
      // Changing a password must not implicitly enroll a legacy account.
      await post("change-password", {
        password: "old-password-123",
        newPassword: "legacy-password-123",
      }).expect(200);
      assert.equal(await db.recoveryCode.count({ where: { userId: id } }), 0);
      await post("login", { email, password: "legacy-password-123" }).expect(
        200,
      );
      await post("change-password", {
        password: "legacy-password-123",
        newPassword: "old-password-123",
      }).expect(200);
      await post("login", { email, password: "old-password-123" }).expect(200);
      const enrollment = await post("recovery-code", {
        password: "old-password-123",
      }).expect(200);
      const code = enrollment.body.data.recoveryCode;
      assert.equal(enrollment.body.data.signedOut, false);
      await agent.get("/api/auth/me").expect(200);
      // Unknown account, invalid code and old replaced code return identical errors.
      for (const body of [
        { email: otherEmail, recoveryCode: code },
        { email: `missing-${email}`, recoveryCode: code },
        { email, recoveryCode: initialCode },
        { email, recoveryCode: "invalid" },
      ]) {
        const failed = await post("reset-password", {
          ...body,
          password: "new-password-123",
        }).expect(400);
        assert.equal(failed.body.error.message, RECOVERY_ERROR);
      }
      await post("reset-password", {
        email,
        recoveryCode: code,
        password: "short",
      }).expect(400);
      const reset = () =>
        request(app)
          .post("/api/auth/reset-password")
          .set("Origin", origin)
          .send({
            email,
            recoveryCode: code.toLowerCase().replace(/-/g, " "),
            password: "new-password-123",
          });
      const enrolledRecord = await db.recoveryCode.findUniqueOrThrow({
        where: { userId: id },
      });
      const responses = await Promise.all([reset(), reset()]);
      assert.deepEqual(
        responses.map((r) => r.status),
        [200, 200],
      );
      for (const response of responses)
        assert.equal("recoveryCode" in response.body.data, false);
      await reset().expect(200); // The same code is reusable for later resets.
      assert.deepEqual(
        await db.recoveryCode.findUniqueOrThrow({ where: { userId: id } }),
        enrolledRecord,
      );
      await agent.get("/api/auth/me").expect(401);
      await post("login", { email, password: "old-password-123" }).expect(401);
      await post("login", { email, password: "new-password-123" }).expect(200);
      await other.get("/api/auth/me").expect(200);
      const changed = await post("change-password", {
        password: "new-password-123",
        newPassword: "third-password-123",
      }).expect(200);
      assert.equal(changed.body.data.signedOut, true);
      await post("login", { email, password: "third-password-123" }).expect(
        200,
      );
      assert.equal("recoveryCode" in changed.body.data, false);
      assert.deepEqual(
        await db.recoveryCode.findUniqueOrThrow({ where: { userId: id } }),
        enrolledRecord,
      );
      const rotated = await post("recovery-code", {
        recoveryCode: code,
      }).expect(200);
      assert.equal(rotated.body.data.signedOut, true);
      assert.notEqual(rotated.body.data.recoveryCode, code);
      await post("reset-password", {
        email,
        recoveryCode: code,
        password: "rejected-password-123",
      }).expect(400);
      await agent.get("/api/auth/me").expect(401);
      await post("login", { email, password: "third-password-123" }).expect(
        200,
      );
      await post("change-password", {
        recoveryCode: rotated.body.data.recoveryCode,
        newPassword: "fourth-password-123",
      }).expect(200);
      await post("login", { email, password: "fourth-password-123" }).expect(
        200,
      );
      assert.equal(
        (await db.recoveryCode.findUniqueOrThrow({ where: { userId: id } }))
          .codeHash,
        recoveryHash(rotated.body.data.recoveryCode),
      );
      await post("reset-password", {
        email,
        recoveryCode: rotated.body.data.recoveryCode,
        password: "final-password-123",
      }).expect(200);
      await request(app)
        .post("/api/auth/forgot-password")
        .set("Origin", origin)
        .send({ email })
        .expect(401);
    } finally {
      await db.user.deleteMany({
        where: { email: { in: [email, otherEmail] } },
      });
      await db.$disconnect();
    }
  },
);
