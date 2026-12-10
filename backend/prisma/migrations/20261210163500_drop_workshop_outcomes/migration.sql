-- The previous migration added this column to Workshop by mistake; it was never used.
ALTER TABLE "Workshop" DROP COLUMN "outcomes";
