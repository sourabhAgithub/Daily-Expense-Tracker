import type { Request, Response, NextFunction } from "express";
import { db } from "../config/db.js";
import { tokenHash } from "../utils/auth.js";
import { HttpError } from "../utils/errors.js";
declare module "express-serve-static-core" {
  interface Request {
    userId: string;
    sessionId: string;
  }
}
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const token = req.cookies?.expense_session;
  if (typeof token !== "string") throw new HttpError(401, "Please sign in");
  const session = await db.session.findUnique({
    where: { tokenHash: tokenHash(token) },
  });
  if (!session || session.expiresAt <= new Date())
    throw new HttpError(401, "Please sign in");
  req.userId = session.userId;
  req.sessionId = session.id;
  next();
}
