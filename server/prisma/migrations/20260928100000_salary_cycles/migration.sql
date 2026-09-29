ALTER TABLE "Budget"
ADD COLUMN "title" VARCHAR(80) NOT NULL DEFAULT '';

UPDATE "Budget"
SET "title" = "month"
WHERE "title" = '';
