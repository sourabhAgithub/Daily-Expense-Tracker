CREATE TABLE "User" (
 "id" UUID NOT NULL, "email" VARCHAR(254) NOT NULL, "name" VARCHAR(100) NOT NULL,
 "passwordHash" TEXT NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE TABLE "Session" (
 "id" UUID NOT NULL, "tokenHash" TEXT NOT NULL, "userId" UUID NOT NULL,
 "expiresAt" TIMESTAMP(3) NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT "Session_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Session_tokenHash_key" ON "Session"("tokenHash");
CREATE INDEX "Session_userId_idx" ON "Session"("userId");
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
CREATE TABLE "Category" (
 "id" UUID NOT NULL, "userId" UUID NOT NULL, "name" VARCHAR(60) NOT NULL, "color" VARCHAR(7) NOT NULL,
 "isDefault" BOOLEAN NOT NULL DEFAULT false, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Category_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Category_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Category_userId_name_key" ON "Category"("userId","name");
CREATE UNIQUE INDEX "Category_id_userId_key" ON "Category"("id","userId");
CREATE TABLE "Expense" (
 "id" UUID NOT NULL, "userId" UUID NOT NULL, "categoryId" UUID NOT NULL, "amountCents" INTEGER NOT NULL,
 "description" VARCHAR(200) NOT NULL, "expenseDate" DATE NOT NULL, "paymentMethod" VARCHAR(20) NOT NULL,
 "notes" VARCHAR(2000), "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
 CONSTRAINT "Expense_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Expense_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "Expense_categoryId_userId_fkey" FOREIGN KEY ("categoryId","userId") REFERENCES "Category"("id","userId") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "Expense_amount_check" CHECK ("amountCents">0 AND "amountCents"<=100000000),
 CONSTRAINT "Expense_payment_check" CHECK ("paymentMethod" IN ('CASH','CARD','BANK_TRANSFER','UPI','OTHER'))
);
CREATE INDEX "Expense_userId_expenseDate_idx" ON "Expense"("userId","expenseDate");
CREATE INDEX "Expense_userId_categoryId_idx" ON "Expense"("userId","categoryId");
CREATE TABLE "Budget" (
 "id" UUID NOT NULL, "userId" UUID NOT NULL, "month" VARCHAR(7) NOT NULL, "categoryId" UUID,
 "amountCents" INTEGER NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "Budget_pkey" PRIMARY KEY ("id"),
 CONSTRAINT "Budget_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 CONSTRAINT "Budget_categoryId_userId_fkey" FOREIGN KEY ("categoryId","userId") REFERENCES "Category"("id","userId") ON DELETE RESTRICT ON UPDATE CASCADE,
 CONSTRAINT "Budget_amount_check" CHECK ("amountCents">0 AND "amountCents"<=100000000),
 CONSTRAINT "Budget_month_check" CHECK ("month" ~ '^[0-9]{4}-(0[1-9]|1[0-2])$')
);
CREATE UNIQUE INDEX "Budget_userId_month_categoryId_key" ON "Budget"("userId","month","categoryId");
CREATE UNIQUE INDEX "Budget_overall_unique" ON "Budget"("userId","month") WHERE "categoryId" IS NULL;
CREATE INDEX "Budget_userId_month_idx" ON "Budget"("userId","month");
