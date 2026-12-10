-- AlterTable
ALTER TABLE "SkillListing" ADD COLUMN     "outcomes" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "Workshop" ADD COLUMN     "outcomes" TEXT[] DEFAULT ARRAY[]::TEXT[];
