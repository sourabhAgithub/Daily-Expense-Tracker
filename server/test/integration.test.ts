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
  "real database API: authentication, CRUD, authorization, dashboard and budgets",
  {
    skip:
      !process.env.TEST_DATABASE_URL &&
      "TEST_DATABASE_URL is required; application database is never used",
  },
  async () => {
    const suffix = `${Date.now()}-${Math.random()}`;
    const email = `a-${suffix}@test.example`;
    const secondEmail = `b-${suffix}@test.example`;
    const a = request.agent(app);
    const b = request.agent(app);
    try {
      await request(app).get("/api/expenses").expect(401);
      await a
        .post("/api/auth/register")
        .set("Origin", origin)
        .send({ name: "A", email, password: "short" })
        .expect(400);
      const registration = await a
        .post("/api/auth/register")
        .set("Origin", origin)
        .send({ name: "A", email, password: "test-password-123" })
        .expect(201);
      const sessionCookie = registration.headers["set-cookie"][0].split(";")[0];
      await request(app)
        .get("/api/auth/me")
        .set("Cookie", sessionCookie)
        .expect(200);
      await a
        .post("/api/auth/register")
        .set("Origin", origin)
        .send({ name: "A", email, password: "test-password-123" })
        .expect(409);
      const me = await a.get("/api/auth/me").expect(200);
      assert.equal(me.body.data.user.email, email);
      await b
        .post("/api/auth/register")
        .set("Origin", origin)
        .send({ name: "B", email: secondEmail, password: "test-password-123" })
        .expect(201);
      const bCategories = await b.get("/api/categories").expect(200);
      const bCategoryId = bCategories.body.data[0].id;
      const categories = await a.get("/api/categories").expect(200);
      assert.equal(categories.body.data.length, 9);
      const categoryId = categories.body.data[0].id;
      const custom = await a
        .post("/api/categories")
        .set("Origin", origin)
        .send({ name: "Personal", color: "#123456" })
        .expect(201);
      assert.equal(custom.body.data.isDefault, false);
      const payload = {
        amountCents: 12345,
        categoryId,
        description: "Groceries",
        expenseDate: "2026-09-21",
        paymentMethod: "CARD",
        notes: "Weekly",
      };
      await a.post("/api/expenses").send(payload).expect(403);
      await a
        .post("/api/expenses")
        .set("Origin", origin)
        .send({ ...payload, amountCents: 1.2 })
        .expect(400);
      await b
        .post("/api/expenses")
        .set("Origin", origin)
        .send(payload)
        .expect(404);
      const created = await a
        .post("/api/expenses")
        .set("Origin", origin)
        .send(payload)
        .expect(201);
      const id = created.body.data.id;
      assert.equal(created.body.data.expenseDate, "2026-09-21");
      await a.get(`/api/expenses/${id}`).expect(200);
      await b.get(`/api/expenses/${id}`).expect(404);
      assert.equal(
        (await b.get("/api/expenses").expect(200)).body.data.total,
        0,
      );
      await b
        .put(`/api/expenses/${id}`)
        .set("Origin", origin)
        .send(payload)
        .expect(404);
      await b
        .put(`/api/expenses/${id}`)
        .set("Origin", origin)
        .send({ ...payload, categoryId: bCategoryId })
        .expect(404);
      await a
        .put(`/api/expenses/${id}`)
        .set("Origin", origin)
        .send({ ...payload, categoryId: bCategoryId })
        .expect(404);
      assert.equal(
        (await a.get(`/api/expenses/${id}`).expect(200)).body.data.amountCents,
        12345,
      );
      await b.delete(`/api/expenses/${id}`).set("Origin", origin).expect(404);
      await a
        .put(`/api/expenses/${id}`)
        .set("Origin", origin)
        .send({ ...payload, amountCents: 15000 })
        .expect(200);
      const filtered = await a
        .get(
          "/api/expenses?search=grocer&from=2026-09-01&to=2026-09-30&limit=1",
        )
        .expect(200);
      assert.equal(filtered.body.data.total, 1);
      const noBudget = await a
        .get("/api/dashboard?month=2026-09&today=2026-09-21")
        .expect(200);
      assert.equal(noBudget.body.data.budgetCents, null);
      assert.equal(noBudget.body.data.monthCents, 15000);
      const budget = await a
        .put("/api/budgets")
        .set("Origin", origin)
        .send({ month: "2026-09", amountCents: 10000, categoryId: null })
        .expect(200);
      assert.equal(budget.body.data.remainingCents, -5000);
      assert.deepEqual(
        (await b.get("/api/budgets?month=2026-09").expect(200)).body.data,
        [],
      );
      await b
        .delete(`/api/budgets/${budget.body.data.id}`)
        .set("Origin", origin)
        .expect(404);
      await b
        .put("/api/budgets")
        .set("Origin", origin)
        .send({ month: "2026-09", amountCents: 10000, categoryId })
        .expect(400);
      await a
        .put("/api/budgets")
        .set("Origin", origin)
        .send({ month: "2026-09", amountCents: 20000, categoryId })
        .expect(400);
      const dashboard = await a
        .get("/api/dashboard?month=2026-09&today=2026-09-21")
        .expect(200);
      assert.equal(dashboard.body.data.todayCents, 15000);
      assert.equal(dashboard.body.data.monthComparison.currentCents, 15000);
      assert.equal(dashboard.body.data.monthComparison.previousCents, 0);
      assert.equal(dashboard.body.data.monthComparison.percentageChange, null);
      assert.equal(
        dashboard.body.data.monthComparison.previousTo,
        "2026-08-21",
      );
      assert.equal(dashboard.body.data.percentageUsed, 150);
      assert.equal(dashboard.body.data.dailySpending.length, 30);
      assert.equal(dashboard.body.data.monthlySpending.length, 12);
      assert.equal(dashboard.body.data.categorySpending[0].amountCents, 15000);
      assert.equal(dashboard.body.data.budgetComparison.length, 1);
      const other = await b
        .get("/api/dashboard?month=2026-09&today=2026-09-21")
        .expect(200);
      assert.equal(other.body.data.monthCents, 0);
      assert.deepEqual(other.body.data.categorySpending, []);
      await a.delete(`/api/expenses/${id}`).set("Origin", origin).expect(200);
      assert.equal(
        (await a.get("/api/expenses").expect(200)).body.data.total,
        0,
      );
      await a
        .delete(`/api/budgets/${budget.body.data.id}`)
        .set("Origin", origin)
        .expect(200);
      await a.post("/api/auth/logout").set("Origin", origin).expect(200);
      await a.get("/api/auth/me").expect(401);
      await request(app)
        .get("/api/auth/me")
        .set("Cookie", sessionCookie)
        .expect(401);
      const failures = [];
      for (const credentials of [
        { email, password: "wrong-password" },
        { email: `missing-${suffix}@test.example`, password: "wrong-password" },
        { email, password: "short" },
        { email: "invalid", password: "wrong-password" },
      ]) {
        const failure = await request(app)
          .post("/api/auth/login")
          .set("Origin", origin)
          .send(credentials)
          .expect(401);
        failures.push(failure.body);
        assert.equal(failure.headers["set-cookie"], undefined);
      }
      for (const failure of failures)
        assert.deepEqual(failure, {
          error: {
            message:
              "Unable to sign in. Check your email and password, or try again later.",
          },
        });
      await a
        .post("/api/auth/login")
        .set("Origin", origin)
        .send({ email, password: "wrong-password" })
        .expect(401);
      await a
        .post("/api/auth/login")
        .set("Origin", origin)
        .send({ email, password: "test-password-123" })
        .expect(200);
      await a.get("/api/auth/me").expect(200);
    } finally {
      await db.user.deleteMany({
        where: { email: { in: [email, secondEmail] } },
      });
      await db.$disconnect();
    }
  },
);

test(
  "database queries preserve exact totals, filtering, pagination and session expiry",
  {
    skip:
      !process.env.TEST_DATABASE_URL &&
      "TEST_DATABASE_URL is required; application database is never used",
  },
  async () => {
    const email = `queries-${Date.now()}-${Math.random()}@test.example`;
    const agent = request.agent(app);
    try {
      const registration = await agent
        .post("/api/auth/register")
        .set("Origin", origin)
        .send({ name: "Query tests", email, password: "test-password-123" })
        .expect(201);
      const userId = registration.body.data.user.id;
      const cookie = registration.headers["set-cookie"][0].split(";")[0];
      const categories = (await agent.get("/api/categories").expect(200)).body
        .data;
      const first = categories[0].id;
      const second = categories[1].id;
      const input = {
        amountCents: 101,
        categoryId: first,
        description: "First coffee",
        expenseDate: "2026-09-01",
        paymentMethod: "CASH",
      };
      const rows = [
        input,
        {
          ...input,
          amountCents: 202,
          description: "Second coffee",
          expenseDate: "2026-09-21",
        },
        {
          ...input,
          amountCents: 303,
          categoryId: second,
          description: "Train ticket",
          expenseDate: "2026-09-21",
          notes: "Business trip",
        },
        {
          ...input,
          amountCents: 404,
          description: "Previous coffee",
          expenseDate: "2026-08-31",
        },
        {
          ...input,
          amountCents: 505,
          description: "Next coffee",
          expenseDate: "2026-10-01",
        },
      ];
      for (const row of rows)
        await agent
          .post("/api/expenses")
          .set("Origin", origin)
          .send(row)
          .expect(201);
      const page = (
        await agent
          .get("/api/expenses?sort=amount_desc&page=2&limit=2")
          .expect(200)
      ).body.data;
      assert.equal(page.total, 5);
      assert.deepEqual(
        page.items.map((e: { amountCents: number }) => e.amountCents),
        [303, 202],
      );
      const ascending = (
        await agent.get("/api/expenses?sort=amount_asc&limit=2").expect(200)
      ).body.data;
      assert.deepEqual(
        ascending.items.map((e: { amountCents: number }) => e.amountCents),
        [101, 202],
      );
      const dateAscending = (
        await agent.get("/api/expenses?sort=date_asc&limit=1").expect(200)
      ).body.data;
      assert.equal(dateAscending.items[0].expenseDate, "2026-08-31");
      const dateDescending = (
        await agent.get("/api/expenses?sort=date_desc&limit=1").expect(200)
      ).body.data;
      assert.equal(dateDescending.items[0].expenseDate, "2026-10-01");
      const filtered = (
        await agent
          .get(
            `/api/expenses?categoryId=${first}&from=2026-09-01&to=2026-09-21&search=COFFEE`,
          )
          .expect(200)
      ).body.data;
      assert.equal(filtered.total, 2);
      assert.deepEqual(
        filtered.items.map((e: { amountCents: number }) => e.amountCents),
        [202, 101],
      );
      assert.equal(
        (await agent.get("/api/expenses?search=business").expect(200)).body.data
          .total,
        1,
      );
      assert.deepEqual(
        (await agent.get("/api/expenses?page=10").expect(200)).body.data.items,
        [],
      );
      for (const categoryId of [null]) {
        await agent
          .put("/api/budgets")
          .set("Origin", origin)
          .send({ month: "2026-09", categoryId, amountCents: 1000 })
          .expect(200);
      }
      const dashboard = (
        await agent
          .get("/api/dashboard?month=2026-09&today=2026-09-21")
          .expect(200)
      ).body.data;
      assert.equal(dashboard.todayCents, 505);
      assert.equal(dashboard.monthCents, 606);
      assert.equal(dashboard.remainingCents, 394);
      assert.equal(dashboard.percentageUsed, 60.6);
      assert.equal(dashboard.recentExpenses.length, 3);
      assert.deepEqual(
        dashboard.categorySpending.map(
          (c: { amountCents: number }) => c.amountCents,
        ),
        [303, 303],
      );
      assert.equal(
        dashboard.dailySpending.find(
          (d: { date: string }) => d.date === "2026-09-21",
        ).amountCents,
        505,
      );
      assert.equal(
        dashboard.monthlySpending.find(
          (d: { month: string }) => d.month === "2026-08",
        ).amountCents,
        404,
      );
      assert.equal(
        dashboard.monthlySpending.find(
          (d: { month: string }) => d.month === "2026-09",
        ).amountCents,
        606,
      );
      const budgets = (
        await agent.get("/api/budgets?month=2026-09").expect(200)
      ).body.data;
      assert.deepEqual(
        budgets.map((b: { spentCents: number }) => b.spentCents),
        [606],
      );
      await agent
        .post("/api/expenses")
        .set("Origin", origin)
        .send({ ...input, expenseDate: "0000-01-01" })
        .expect(400);
      await agent.get("/api/dashboard?month=0000-01").expect(400);
      await agent
        .post("/api/expenses")
        .set("Origin", origin)
        .send({ ...input, notes: "x".repeat(40000) })
        .expect(413);
      await db.session.updateMany({
        where: { userId },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      await agent.get("/api/auth/me").expect(401);
      await request(app).get("/api/expenses").set("Cookie", cookie).expect(401);
      const login = await agent
        .post("/api/auth/login")
        .set("Origin", origin)
        .send({ email, password: "test-password-123" })
        .expect(200);
      const freshCookie = login.headers["set-cookie"][0].split(";")[0];
      await agent.post("/api/auth/logout").set("Origin", origin).expect(200);
      await request(app)
        .get("/api/auth/me")
        .set("Cookie", freshCookie)
        .expect(401);
    } finally {
      await db.user.deleteMany({ where: { email } });
      await db.$disconnect();
    }
  },
);
