import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import express from "express";
import request from "supertest";
import { frontend } from "../src/middleware/frontend.js";

test("production frontend serves assets and deep links without masking API or missing assets", async () => {
  const directory = await mkdtemp(join(tmpdir(), "expense-frontend-"));
  try {
    await writeFile(
      join(directory, "index.html"),
      '<!doctype html><div id="root"></div>',
    );
    await writeFile(join(directory, "app.js"), 'console.log("asset")');
    const app = express();
    app.use(frontend(directory));
    for (const path of ["/", "/login", "/expenses", "/budgets", "/analytics"]) {
      const result = await request(app)
        .get(path)
        .expect(200)
        .expect("Content-Type", /html/);
      assert.match(result.text, /id="root"/);
    }
    await request(app)
      .get("/app.js")
      .expect(200)
      .expect("Content-Type", /javascript/);
    await request(app).get("/missing.js").expect(404);
    await request(app).get("/api/missing").expect(404);
    await request(app)
      .get("/expenses")
      .set("Accept", "application/json")
      .expect(404);
    await request(app).post("/expenses").expect(404);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
