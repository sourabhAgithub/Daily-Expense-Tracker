import dotenv from "dotenv";
import { spawnSync } from "node:child_process";
dotenv.config({ path: "server/.env" });
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Set TEST_DATABASE_URL in server/.env first.");
if (url === process.env.DATABASE_URL)
  throw new Error("Use a separate test database.");
const result = spawnSync("npm", ["run", "prisma:migrate"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: url },
});
process.exit(result.status ?? 1);
