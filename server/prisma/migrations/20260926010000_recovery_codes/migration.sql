-- Retire outstanding email reset links. Account data is unchanged.
DROP TABLE "PasswordReset";
CREATE TABLE "RecoveryCode" (
  "id" UUID NOT NULL PRIMARY KEY,
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "codeHash" VARCHAR(64) NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX "RecoveryCode_userId_key" ON "RecoveryCode"("userId");
