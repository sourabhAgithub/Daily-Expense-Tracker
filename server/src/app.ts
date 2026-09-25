import { LOGIN_ERROR } from "./utils/authMessages.js";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { config } from "./config/index.js";
import { HttpError } from "./utils/errors.js";
import { auth } from "./routes/auth.js";
import { resources } from "./routes/resources.js";
import { dashboard } from "./routes/dashboard.js";
import { frontend } from "./middleware/frontend.js";
export const app = express();
app.disable("x-powered-by");
// Render terminates HTTPS at its reverse proxy; use the nearest proxy's client IP.
if (config.onRender) app.set("trust proxy", 1);
app.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
app.use(helmet());
app.use(cors({ origin: config.origin, credentials: true }));
app.use(express.json({ limit: "32kb" }));
app.use(cookieParser());
app.use((req, _res, next) => {
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    req.get("origin") !== config.origin
  ) {
    next(new HttpError(403, "Request origin is not allowed"));
    return;
  }
  next();
});
app.get("/api/health", (_req, res) => {
  res.json({ data: { status: "ok" } });
});
app.use("/api/auth", auth);
app.use("/api/dashboard", dashboard);
app.use("/api", resources);
if (config.serveClient) app.use(frontend());
app.use((_req, _res, next) => next(new HttpError(404, "Route not found")));
const errorHandler: express.ErrorRequestHandler = (
  error: unknown,
  req,
  res,
  _next,
) => {
  if (req.path === "/api/auth/login" && req.method === "POST") {
    const tooLarge =
      error &&
      typeof error === "object" &&
      "type" in error &&
      error.type === "entity.too.large";
    const malformed = error instanceof SyntaxError && "body" in error;
    const status =
      error instanceof HttpError
        ? error.status
        : tooLarge
          ? 413
          : malformed
            ? 400
            : 500;
    if (status === 500) console.error(error);
    res.status(status).json({ error: { message: LOGIN_ERROR } });
    return;
  }
  if (
    error &&
    typeof error === "object" &&
    "type" in error &&
    error.type === "entity.too.large"
  ) {
    res.status(413).json({ error: { message: "Request body is too large" } });
    return;
  }
  if (error instanceof ZodError) {
    res.status(400).json({
      error: { message: "Please check your input", details: error.flatten() },
    });
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: { message: error.message } });
    return;
  }
  if (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  ) {
    res.status(409).json({
      error: {
        message: "An account or item with these details already exists",
      },
    });
    return;
  }
  if (error instanceof SyntaxError && "body" in error) {
    res.status(400).json({ error: { message: "Invalid JSON body" } });
    return;
  }
  console.error(error);
  res.status(500).json({ error: { message: "An unexpected error occurred" } });
};
app.use(errorHandler);
