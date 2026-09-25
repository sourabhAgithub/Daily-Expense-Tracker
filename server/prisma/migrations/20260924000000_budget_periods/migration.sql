ALTER TABLE "Budget" ADD COLUMN "period" VARCHAR(10) NOT NULL DEFAULT 'MONTHLY', ADD COLUMN "periodStart" DATE, ADD COLUMN "periodEnd" DATE;
UPDATE "Budget" SET "periodStart" = ("month" || '-01')::date, "periodEnd" = (("month" || '-01')::date + interval '1 month')::date;
ALTER TABLE "Budget" ALTER COLUMN "periodStart" SET NOT NULL, ALTER COLUMN "periodEnd" SET NOT NULL,
ADD CONSTRAINT "Budget_period_check" CHECK ("period" IN ('YEARLY','MONTHLY','WEEKLY','DAILY')),
ADD CONSTRAINT "Budget_range_check" CHECK ("periodEnd" > "periodStart");
DROP INDEX "Budget_userId_month_categoryId_key";
DROP INDEX "Budget_overall_unique";
CREATE UNIQUE INDEX "Budget_userId_period_periodStart_categoryId_key" ON "Budget"("userId","period","periodStart","categoryId");
CREATE UNIQUE INDEX "Budget_overall_unique" ON "Budget"("userId","period","periodStart") WHERE "categoryId" IS NULL;
