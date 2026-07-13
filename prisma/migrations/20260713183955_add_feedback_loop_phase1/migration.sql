-- AlterTable
ALTER TABLE "DailyBlock" ADD COLUMN     "isSkipped" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "skipReason" TEXT;

-- AlterTable
ALTER TABLE "FocusSession" ADD COLUMN     "dailyBlockId" TEXT;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_dailyBlockId_fkey" FOREIGN KEY ("dailyBlockId") REFERENCES "DailyBlock"("id") ON DELETE SET NULL ON UPDATE CASCADE;
