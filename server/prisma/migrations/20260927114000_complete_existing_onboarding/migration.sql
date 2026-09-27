-- Existing accounts can replay the tour from Account Security. New accounts
-- receive a NULL value and see the first-use experience automatically.
UPDATE "User"
SET "onboardingCompletedAt" = NOW()
WHERE "onboardingCompletedAt" IS NULL;
