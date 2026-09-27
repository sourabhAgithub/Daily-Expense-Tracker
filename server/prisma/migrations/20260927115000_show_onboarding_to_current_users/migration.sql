-- Roll out the new walkthrough to accounts that existed before it was added.
-- Completing or skipping the tour writes a new timestamp, so it only appears once.
UPDATE "User"
SET "onboardingCompletedAt" = NULL;
