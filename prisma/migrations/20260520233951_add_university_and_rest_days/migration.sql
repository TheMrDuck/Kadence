-- AlterTable
ALTER TABLE "UserSettings" ADD COLUMN     "restDays" TEXT[] DEFAULT ARRAY['Friday']::TEXT[],
ADD COLUMN     "universityDays" TEXT[] DEFAULT ARRAY['Saturday', 'Sunday', 'Monday', 'Tuesday']::TEXT[];
