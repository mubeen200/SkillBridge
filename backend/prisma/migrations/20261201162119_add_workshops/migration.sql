-- CreateTable
CREATE TABLE "Workshop" (
    "id" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "durationMins" INTEGER NOT NULL DEFAULT 45,
    "mode" "SessionMode" NOT NULL DEFAULT 'ONLINE',
    "maxSeats" INTEGER NOT NULL DEFAULT 6,
    "languages" TEXT[] DEFAULT ARRAY['English']::TEXT[],
    "accessibilityTags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "meetingLink" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Workshop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkshopRsvp" (
    "id" TEXT NOT NULL,
    "workshopId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkshopRsvp_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Workshop_scheduledAt_idx" ON "Workshop"("scheduledAt");

-- CreateIndex
CREATE UNIQUE INDEX "WorkshopRsvp_workshopId_userId_key" ON "WorkshopRsvp"("workshopId", "userId");

-- AddForeignKey
ALTER TABLE "Workshop" ADD CONSTRAINT "Workshop_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkshopRsvp" ADD CONSTRAINT "WorkshopRsvp_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "Workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkshopRsvp" ADD CONSTRAINT "WorkshopRsvp_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
