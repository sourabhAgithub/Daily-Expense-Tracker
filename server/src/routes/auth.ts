import type { Prisma } from "@prisma/client";
import {
  generateRecoveryCode,
  recoveryHash,
  recoverPassword,
  updateSecurity,
  RECOVERY_ERROR,
  PROOF_ERROR,
} from "../services/recovery.js";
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
    res.status(429).json({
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
const select = {
  id: true,
  name: true,
  email: true,
  onboardingCompletedAt: true,
};
async function session(
  res: Response,
  userId: string,
  store: Prisma.TransactionClient = db,
) {
  const token = newToken();
  await store.session.create({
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
  const recoveryCode = generateRecoveryCode();
  const user = await db.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      recoveryCode: { create: { codeHash: recoveryHash(recoveryCode) } },
      categories: {
        create: defaults.map(([name, color, icon]) => ({
          name: name!,
          color: color!,
          icon: icon!,
          isDefault: true,
        })),
      },
    },
    select,
  });
  await session(res, user.id);
  res.status(201).json({ data: { user, recoveryCode } });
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
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${found.id}))`;
    const current = await tx.user.findUnique({
      where: { id: found.id },
      select: { passwordHash: true },
    });
    if (current?.passwordHash !== found.passwordHash)
      throw new HttpError(401, LOGIN_ERROR);
    await session(res, found.id, tx);
  });
  res.json({
    data: {
      user: {
        id: found.id,
        name: found.name,
        email: found.email,
        onboardingCompletedAt: found.onboardingCompletedAt,
      },
    },
  });
});
auth.get("/me", authenticate, async (req, res) => {
  res.json({
    data: {
      user: await db.user.findUnique({ where: { id: req.userId }, select }),
    },
  });
});
auth.patch("/onboarding", authenticate, async (req, res) => {
  const user = await db.user.update({
    where: { id: req.userId },
    data: { onboardingCompletedAt: new Date() },
    select,
  });
  res.json({ data: { user } });
});
auth.post("/logout", async (req, res) => {
  const token = req.cookies?.expense_session;
  if (typeof token === "string")
    await db.session.deleteMany({ where: { tokenHash: tokenHash(token) } });
  res.clearCookie("expense_session", cookie);
  res.json({ data: null });
});

const resetLimiter = rateLimit({
  windowMs: 15 * 60000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: { message: "Too many attempts. Please try again later." } },
  skip: () => process.env.NODE_ENV === "test",
});
auth.post("/reset-password", resetLimiter, async (req, res) => {
  const input = schema.resetPassword.safeParse(req.body);
  if (!input.success) throw new HttpError(400, RECOVERY_ERROR);
  const result = await recoverPassword(
    input.data.email,
    input.data.recoveryCode,
    input.data.password,
  );
  res.clearCookie("expense_session", cookie);
  res.json({
    data: {
      ...result,
      message:
        "Password changed. Your recovery code stays the same. Sign in with your new password.",
    },
  });
});
auth.get("/recovery-code", authenticate, async (req, res) => {
  const record = await db.recoveryCode.findUnique({
    where: { userId: req.userId },
    select: { createdAt: true, updatedAt: true },
  });
  res.json({
    data: {
      hasRecoveryCode: Boolean(record),
      updatedAt: record?.updatedAt ?? null,
    },
  });
});
auth.post("/recovery-code", authenticate, resetLimiter, async (req, res) => {
  const input = schema.recoveryProof.safeParse(req.body);
  if (!input.success) throw new HttpError(400, PROOF_ERROR);
  const result = await updateSecurity(req.userId, input.data);
  if (result.signedOut) res.clearCookie("expense_session", cookie);
  res.json({ data: result });
});
auth.post("/change-password", authenticate, resetLimiter, async (req, res) => {
  const input = schema.changePassword.safeParse(req.body);
  if (!input.success) throw new HttpError(400, PROOF_ERROR);
  const result = await updateSecurity(
    req.userId,
    input.data,
    input.data.newPassword,
  );
  res.clearCookie("expense_session", cookie);
  res.json({ data: result });
});
