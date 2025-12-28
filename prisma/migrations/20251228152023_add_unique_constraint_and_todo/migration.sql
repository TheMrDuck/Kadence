/*
  Warnings:

  - A unique constraint covering the columns `[userId,dayOfWeek,title,startTime]` on the table `ScheduleItem` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "ScheduleItem_userId_dayOfWeek_title_startTime_key" ON "ScheduleItem"("userId", "dayOfWeek", "title", "startTime");
