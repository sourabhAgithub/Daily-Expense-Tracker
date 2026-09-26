ALTER TABLE "Category" ADD COLUMN "icon" VARCHAR(20) NOT NULL DEFAULT 'tags';
ALTER TABLE "Category" ADD CONSTRAINT "Category_icon_check" CHECK ("icon" IN ('tags','utensils','basket','car','shopping','home','receipt','film','health','pets','book','fitness','coffee','plane','gift','work'));
UPDATE "Category" SET "icon" = CASE "name"
  WHEN 'Food' THEN 'utensils' WHEN 'Groceries' THEN 'basket' WHEN 'Travel' THEN 'plane'
  WHEN 'Shopping' THEN 'shopping' WHEN 'Rent' THEN 'home' WHEN 'Bills' THEN 'receipt'
  WHEN 'Entertainment' THEN 'film' WHEN 'Health' THEN 'health' ELSE 'tags' END
WHERE "isDefault" = true;
