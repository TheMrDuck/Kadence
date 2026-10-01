-- AlterTable
ALTER TABLE "DailyBlock" ADD COLUMN     "todoId" TEXT;

-- AlterTable
ALTER TABLE "FocusSession" ADD COLUMN     "goalId" TEXT,
ADD COLUMN     "todoId" TEXT;

-- AlterTable
ALTER TABLE "TodoItem" ADD COLUMN     "goalId" TEXT;

-- CreateIndex
CREATE INDEX "DailyBlock_todoId_idx" ON "DailyBlock"("todoId");

-- CreateIndex
CREATE INDEX "FocusSession_goalId_idx" ON "FocusSession"("goalId");

-- CreateIndex
CREATE INDEX "FocusSession_todoId_idx" ON "FocusSession"("todoId");

-- CreateIndex
CREATE INDEX "TodoItem_goalId_idx" ON "TodoItem"("goalId");

-- AddForeignKey
ALTER TABLE "TodoItem" ADD CONSTRAINT "TodoItem_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "Goal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FocusSession" ADD CONSTRAINT "FocusSession_todoId_fkey" FOREIGN KEY ("todoId") REFERENCES "TodoItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailyBlock" ADD CONSTRAINT "DailyBlock_todoId_fkey" FOREIGN KEY ("todoId") REFERENCES "TodoItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
