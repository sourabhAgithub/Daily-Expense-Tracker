import { LOGIN_ERROR } from "../utils/authMessages.js";
import { Router, type Response } from "express";
import rateLimit from "express-rate-limit";
import { db } from "../config/db.js";
import { config } from "../config/index.js";
import { authenticate } from "../middleware/auth.js";
import {
  hashPassword,
  verifyPassword,
  newToken,
  tokenHash,
} from "../utils/auth.js";
import { HttpError } from "../utils/errors.js";
import { defaults } from "../services/data.js";
import * as schema from "../validation/index.js";
export const auth = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (req, res) => {
    res
      .status(429)
      .json({
        error: {
          message:
            req.path === "/login"
              ? LOGIN_ERROR
              : "Too many attempts. Try again later.",
        },
      });
  },
  skip: () => process.env.NODE_ENV === "test",
});
const cookie = {
  httpOnly: true,
  secure: config.production,
  sameSite: "lax" as const,
  path: "/api",
};
const select = { id: true, name: true, email: true };
async function session(res: Response, userId: string) {
  const token = newToken();
  await db.session.create({
    data: {
      userId,
      tokenHash: tokenHash(token),
      expiresAt: new Date(Date.now() + 30 * 86400000),
    },
  });
  res.cookie("expense_session", token, { ...cookie, maxAge: 30 * 86400000 });
}
auth.post("/register", limiter, async (req, res) => {
  const input = schema.register.parse(req.body);
  const passwordHash = await hashPassword(input.password);
  const user = await db.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      categories: {
        create: defaults.map(([name, color]) => ({
          name: name!,
          color: color!,
          isDefault: true,
        })),
      },
    },
    select,
  });
  await session(res, user.id);
  res.status(201).json({ data: { user } });
});
auth.post("/login", limiter, async (req, res) => {
  const parsed = schema.login.safeParse(req.body);
  if (!parsed.success) throw new HttpError(401, LOGIN_ERROR);
  const input = parsed.data;
  const found = await db.user.findUnique({ where: { email: input.email } });
  const fallback = "00000000000000000000000000000000:" + "00".repeat(64);
  const valid = await verifyPassword(
    input.password,
    found?.passwordHash || fallback,
  );
  if (!found || !valid) throw new HttpError(401, LOGIN_ERROR);
  await session(res, found.id);
  res.json({
    data: { user: { id: found.id, name: found.name, email: found.email } },
  });
});
auth.get("/me", authenticate, async (req, res) => {
  res.json({
    data: {
      user: await db.user.findUnique({ where: { id: req.userId }, select }),
    },
  });
});
auth.post("/logout", async (req, res) => {
  const token = req.cookies?.expense_session;
  if (typeof token === "string")
    await db.session.deleteMany({ where: { tokenHash: tokenHash(token) } });
  res.clearCookie("expense_session", cookie);
  res.json({ data: null });
});
