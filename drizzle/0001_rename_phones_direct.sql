-- The shop is called "Phones Direct". Corrects text already saved in the database; everything else is untouched.
UPDATE "banners" SET "title" = replace("title", 'Phone Direct', 'Phones Direct'), "body" = replace("body", 'Phone Direct', 'Phones Direct')
WHERE "title" LIKE '%Phone Direct%' OR "body" LIKE '%Phone Direct%';
--> statement-breakpoint
UPDATE "store_settings" SET "data" = replace("data"::text, 'Phone Direct', 'Phones Direct')::jsonb
WHERE "data"::text LIKE '%Phone Direct%';
