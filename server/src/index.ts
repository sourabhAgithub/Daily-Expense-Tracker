import { app } from "./app.js";
import { config } from "./config/index.js";
import { db } from "./config/db.js";
await db.$connect();
const server = app.listen(config.port, () =>
  console.log(`Expense API listening on http://localhost:${config.port}`),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    server.close(() => {
      void db.$disconnect().finally(() => process.exit(0));
    });
  });
