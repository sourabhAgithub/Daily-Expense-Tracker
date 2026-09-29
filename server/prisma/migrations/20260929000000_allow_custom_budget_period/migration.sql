-- Preserve legacy periods while allowing the custom monthly cycles used by the API.
ALTER TABLE "Budget" DROP CONSTRAINT IF EXISTS "Budget_period_check";
ALTER TABLE "Budget" ADD CONSTRAINT "Budget_period_check"
CHECK ("period" IN ('YEARLY', 'MONTHLY', 'WEEKLY', 'DAILY', 'CUSTOM'));
