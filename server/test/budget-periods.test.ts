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
  "monthly budgets reject other periods, preserve previous records and isolate owners",
  {
    skip: !process.env.TEST_DATABASE_URL && "TEST_DATABASE_URL required",
  },
  async () => {
    const emails = [
      `period-a-${Date.now()}@test.example`,
      `period-b-${Date.now()}@test.example`,
    ];
    const a = request.agent(app),
      b = request.agent(app);
    try {
      for (const [index, agent] of [a, b].entries()) {
        await agent
          .post("/api/auth/register")
          .set("Origin", origin)
          .send({
            name: "Period",
            email: emails[index],
            password: "test-password-123",
          })
          .expect(201);
      }
      const categoryId = (await a.get("/api/categories")).body.data[0].id;
      for (const expenseDate of [
        "2026-01-01",
        "2026-08-01",
        "2026-08-18",
        "2026-08-19",
        "2026-08-24",
        "2027-01-01",
      ]) {
        await a
          .post("/api/expenses")
          .set("Origin", origin)
          .send({
            categoryId,
            amountCents: 100,
            description: "Period expense",
            expenseDate,
            paymentMethod: "CASH",
          })
          .expect(201);
      }
      const input = { month: "2026-08", amountCents: 300 };
      const response = await a
        .put("/api/budgets")
        .set("Origin", origin)
        .send(input)
        .expect(200);
      assert.equal(response.body.data.spentCents, 400);
      const id = response.body.data.id;
      await b
        .put("/api/budgets")
        .set("Origin", origin)
        .send({ ...input, id })
        .expect(404);
      const edited = await a
        .put("/api/budgets")
        .set("Origin", origin)
        .send({ ...input, amountCents: 500 })
        .expect(200);
      assert.equal(edited.body.data.id, id);
      assert.equal(edited.body.data.remainingCents, 100);
      await a
        .put("/api/budgets")
        .set("Origin", origin)
        .send({
          month: "2026-07",
          title: "Previous monthly cycle",
          period: "CUSTOM",
          startDate: "2026-07-19",
          endDate: "2026-08-18",
          amountCents: 300,
        })
        .expect(200);
      const cycle = await a
        .put("/api/budgets")
        .set("Origin", origin)
        .send({
          month: "2026-08",
          title: "August monthly cycle",
          period: "CUSTOM",
          startDate: "2026-08-19",
          endDate: "2026-08-24",
          amountCents: 250,
        })
        .expect(200);
      assert.equal(cycle.body.data.title, "August monthly cycle");
      assert.equal(cycle.body.data.spentCents, 200);
      const history = (await a.get("/api/budgets?history=true").expect(200)).body.data;
      assert.equal(history.length, 3);
      assert.equal(history[0].id, cycle.body.data.id);
      assert.equal((await b.get("/api/budgets?history=true").expect(200)).body.data.length, 0);
      await a
        .put("/api/budgets")
        .set("Origin", origin)
        .send({
          month: "2026-08",
          title: "Overlapping cycle",
          period: "CUSTOM",
          startDate: "2026-08-24",
          endDate: "2026-09-02",
          amountCents: 250,
        })
        .expect(409);
      const cycleDashboard = await a
        .get(`/api/dashboard?month=2026-08&budgetId=${cycle.body.data.id}`)
        .expect(200);
      assert.equal(cycleDashboard.body.data.spendingPeriod.isCustom, true);
      assert.equal(cycleDashboard.body.data.monthCents, 200);
      assert.equal(cycleDashboard.body.data.budgetCents, 250);
      assert.equal(
        cycleDashboard.body.data.monthComparison.previousLabel,
        "Previous monthly cycle",
      );
      assert.equal(cycleDashboard.body.data.monthComparison.currentCents, 200);
      assert.equal(cycleDashboard.body.data.monthComparison.previousCents, 200);
      const historyDashboard = await a
        .get("/api/dashboard?month=2026-10")
        .expect(200);
      assert.deepEqual(
        historyDashboard.body.data.availableBudgets
          .filter((budget: { period: string }) => budget.period === "CUSTOM")
          .map((budget: { title: string }) => budget.title),
        ["August monthly cycle", "Previous monthly cycle"],
      );
      for (const period of ["YEARLY", "WEEKLY", "DAILY", "INVALID"]) {
        await a
          .put("/api/budgets")
          .set("Origin", origin)
          .send({ ...input, period })
          .expect(400);
      }
      await a
        .put("/api/budgets")
        .set("Origin", origin)
        .send({ ...input, categoryId })
        .expect(400);
      const user = await db.user.findUniqueOrThrow({
        where: { email: emails[0] },
      });
      const previous = await db.budget.create({
        data: {
          userId: user.id,
          month: "2026-08",
          period: "DAILY",
          periodStart: new Date("2026-08-19"),
          periodEnd: new Date("2026-08-20"),
          amountCents: 999,
        },
      });
      await a
        .put("/api/budgets")
        .set("Origin", origin)
        .send({ ...input, id: previous.id })
        .expect(400);
      const listed = (await a.get("/api/budgets?month=2026-08")).body.data;
      assert.equal(listed.length, 4);
      assert.equal(
        listed.find((b: { id: string }) => b.id === previous.id).period,
        "DAILY",
      );
      const dashboard = (await a.get("/api/dashboard?month=2026-08")).body.data;
      const partial = (
        await a.get("/api/dashboard?month=2026-08&today=2026-08-18")
      ).body.data.monthComparison;
      assert.equal(partial.currentCents, 200); // Excludes expenses on August 19 and 24.
      assert.equal(partial.currentTo, "2026-08-18");
      assert.equal(partial.previousTo, "2026-07-18");
      assert.equal(dashboard.budgetCents, 500);
      assert.equal(dashboard.remainingCents, 100);
      assert.equal(dashboard.monthlyBudget.id, id);
      assert.equal(dashboard.budgetComparison.length, 1);
      assert.equal(
        (await b.get("/api/budgets?month=2026-08")).body.data.length,
        0,
      );
    } finally {
      await db.user.deleteMany({ where: { email: { in: emails } } });
      await db.$disconnect();
    }
  },
);
