import express from "express";
import { fileURLToPath } from "node:url";
import { join, extname } from "node:path";
import { existsSync } from "node:fs";

export function frontend(
  directory = fileURLToPath(new URL("../../../client/dist/", import.meta.url)),
) {
  const router = express.Router();
  const index = join(directory, "index.html");
  if (!existsSync(index))
    throw new Error(
      "Client build missing. Run npm run build before starting production.",
    );
  router.use((req, _res, next) => {
    if (req.path === "/api" || req.path.startsWith("/api/"))
      return next("router");
    next();
  });
  router.use(express.static(directory, { index: false, dotfiles: "deny" }));
  router.get("/{*path}", (req, res, next) => {
    // Missing assets must not receive HTML; React handles extensionless browser routes.
    if (extname(req.path) || !req.accepts("html")) return next();
    res.sendFile(index);
  });
  return router;
}
