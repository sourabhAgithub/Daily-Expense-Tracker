import { randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "../config/db.js";
import { hashPassword, tokenHash, verifyPassword } from "../utils/auth.js";
import { HttpError } from "../utils/errors.js";
export const RECOVERY_ERROR =
  "Unable to verify your details. Check your email and recovery code and try again.";
export const PROOF_ERROR =
  "Unable to verify your password or recovery code. Please try again.";
export function generateRecoveryCode() {
  return randomBytes(20)
    .toString("hex")
    .toUpperCase()
    .match(/.{5}/g)!
    .join("-");
}
export function recoveryHash(code: string) {
  return tokenHash(`recovery:${code.replace(/[\s-]/g, "").toUpperCase()}`);
}
function matches(code: string, stored?: string) {
  return timingSafeEqual(
    Buffer.from(recoveryHash(code), "hex"),
    Buffer.from(stored || "00".repeat(32), "hex"),
  );
}
type Proof = { password?: string; recoveryCode?: string };
// Verify outside the transaction; recheck the exact credential after taking the user lock.
export async function updateSecurity(
  userId: string,
  proof: Proof,
  newPassword?: string,
) {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: { recoveryCode: true },
  });
  const valid = proof.password
    ? await verifyPassword(
        proof.password,
        user?.passwordHash || "00".repeat(16) + ":" + "00".repeat(64),
      )
    : matches(proof.recoveryCode || "", user?.recoveryCode?.codeHash);
  if (!user || !valid) throw new HttpError(400, PROOF_ERROR);
  // Password changes preserve the saved code; only explicit code requests rotate it.
  const code = newPassword ? undefined : generateRecoveryCode();
  const passwordHash = newPassword ? await hashPassword(newPassword) : null;
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${user.id}))`;
    const current = await tx.user.findUnique({
      where: { id: user.id },
      include: { recoveryCode: true },
    });
    if (
      !current ||
      (proof.password
        ? current.passwordHash !== user.passwordHash
        : current.recoveryCode?.codeHash !== user.recoveryCode?.codeHash)
    )
      throw new HttpError(400, PROOF_ERROR);
    if (code)
      await tx.recoveryCode.upsert({
        where: { userId: user.id },
        create: { userId: user.id, codeHash: recoveryHash(code) },
        update: { codeHash: recoveryHash(code) },
      });
    if (passwordHash)
      await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
    // A password change or recovery-code proof ends all existing sessions.
    if (passwordHash || proof.recoveryCode)
      await tx.session.deleteMany({ where: { userId: user.id } });
  });
  return {
    ...(code ? { recoveryCode: code } : {}),
    signedOut: Boolean(newPassword || proof.recoveryCode),
  };
}
export async function recoverPassword(
  email: string,
  code: string,
  password: string,
) {
  const user = await db.user.findUnique({
    where: { email },
    include: { recoveryCode: true },
  });
  const valid = matches(code, user?.recoveryCode?.codeHash);
  if (!user || !valid) throw new HttpError(400, RECOVERY_ERROR);
  try {
    return await updateSecurity(user.id, { recoveryCode: code }, password);
  } catch (error) {
    if (error instanceof HttpError) throw new HttpError(400, RECOVERY_ERROR);
    throw error;
  }
}
