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
  "category icons persist, validate predefined choices and remain user scoped",
  { skip: !process.env.TEST_DATABASE_URL && "TEST_DATABASE_URL required" },
  async () => {
    const emails = [
      `icons-a-${Date.now()}@test.example`,
      `icons-b-${Date.now()}@test.example`,
    ];
    const a = request.agent(app),
      b = request.agent(app);
    try {
      for (const [i, agent] of [a, b].entries())
        await agent
          .post("/api/auth/register")
          .set("Origin", origin)
          .send({
            name: "Icons",
            email: emails[i],
            password: "icons-password-123",
          })
          .expect(201);
      const defaults = (await a.get("/api/categories")).body.data;
      assert.equal(
        defaults.find((c: { name: string }) => c.name === "Food").icon,
        "utensils",
      );
      const created = (
        await a
          .post("/api/categories")
          .set("Origin", origin)
          .send({ name: "Pet care", color: "#a855f7", icon: "pets" })
          .expect(201)
      ).body.data;
      assert.equal(created.icon, "pets");
      assert.equal(
        (await db.category.findUniqueOrThrow({ where: { id: created.id } }))
          .icon,
        "pets",
      );
      assert.equal(
        (await a.get("/api/categories")).body.data.find(
          (c: { id: string }) => c.id === created.id,
        ).icon,
        "pets",
      );
      assert.equal(
        (await b.get("/api/categories")).body.data.some(
          (c: { id: string }) => c.id === created.id,
        ),
        false,
      );
      await a
        .post("/api/categories")
        .set("Origin", origin)
        .send({ name: "Invalid", color: "#a855f7", icon: "untrusted-icon" })
        .expect(400);
      const fallback = (
        await a
          .post("/api/categories")
          .set("Origin", origin)
          .send({ name: "Legacy request", color: "#27866e" })
          .expect(201)
      ).body.data;
      assert.equal(fallback.icon, "tags");
      const expense = (
        await a
          .post("/api/expenses")
          .set("Origin", origin)
          .send({
            categoryId: created.id,
            amountCents: 100,
            description: "Pet food",
            expenseDate: "2026-09-27",
            paymentMethod: "CASH",
          })
          .expect(201)
      ).body.data;
      assert.equal(expense.category.icon, "pets");
      const change = {
        name: "Pet supplies",
        color: "#123456",
        icon: "shopping",
      };
      await request(app)
        .put(`/api/categories/${created.id}`)
        .set("Origin", origin)
        .send(change)
        .expect(401);
      await b
        .put(`/api/categories/${created.id}`)
        .set("Origin", origin)
        .send(change)
        .expect(404);
      await b
        .delete(`/api/categories/${created.id}`)
        .set("Origin", origin)
        .expect(404);
      await a
        .put(`/api/categories/${defaults[0].id}`)
        .set("Origin", origin)
        .send(change)
        .expect(403);
      await a
        .delete(`/api/categories/${defaults[0].id}`)
        .set("Origin", origin)
        .expect(403);
      await a
        .put(`/api/categories/${created.id}`)
        .set("Origin", origin)
        .send({ ...change, icon: "invalid" })
        .expect(400);
      await a
        .put(`/api/categories/${created.id}`)
        .set("Origin", origin)
        .send({ ...change, name: fallback.name })
        .expect(409);
      const updated = (
        await a
          .put(`/api/categories/${created.id}`)
          .set("Origin", origin)
          .send({ ...change, isDefault: true })
          .expect(200)
      ).body.data;
      assert.equal(updated.isDefault, false);
      assert.equal(updated.name, change.name);
      const history = (await a.get("/api/expenses")).body.data.items;
      assert.equal(
        history.find((e: { id: string }) => e.id === expense.id).category.icon,
        "shopping",
      );
      await a
        .delete(`/api/categories/${created.id}`)
        .set("Origin", origin)
        .expect(409);
      assert.ok(await db.expense.findUnique({ where: { id: expense.id } }));
      await a
        .delete(`/api/expenses/${expense.id}`)
        .set("Origin", origin)
        .expect(200);
      const record = await db.category.findUniqueOrThrow({
        where: { id: created.id },
      });
      const linkedBudget = await db.budget.create({
        data: {
          userId: record.userId,
          categoryId: created.id,
          month: "2026-09",
          period: "MONTHLY",
          periodStart: new Date("2026-09-01"),
          periodEnd: new Date("2026-10-01"),
          amountCents: 1000,
        },
      });
      await a
        .delete(`/api/categories/${created.id}`)
        .set("Origin", origin)
        .expect(409);
      await a
        .delete(`/api/budgets/${linkedBudget.id}`)
        .set("Origin", origin)
        .expect(200);
      await a
        .delete(`/api/categories/${created.id}`)
        .set("Origin", origin)
        .expect(200);
      assert.equal(
        await db.category.findUnique({ where: { id: created.id } }),
        null,
      );
    } finally {
      await db.user.deleteMany({ where: { email: { in: emails } } });
      await db.$disconnect();
    }
  },
);
