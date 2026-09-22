import { db } from "../src/config/db.js";
// Registration creates the user's default categories. No shared credentials or demo data.
await db.$connect();
console.log(
  "Database is ready. Default categories are created when users register.",
);
await db.$disconnect();
