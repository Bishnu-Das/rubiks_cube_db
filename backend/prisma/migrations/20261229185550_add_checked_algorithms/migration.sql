-- CreateTable
CREATE TABLE "CheckedAlgorithm" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "algorithmId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CheckedAlgorithm_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CheckedAlgorithm_userId_idx" ON "CheckedAlgorithm"("userId");

-- CreateIndex
CREATE INDEX "CheckedAlgorithm_algorithmId_idx" ON "CheckedAlgorithm"("algorithmId");

-- CreateIndex
CREATE UNIQUE INDEX "CheckedAlgorithm_userId_algorithmId_key" ON "CheckedAlgorithm"("userId", "algorithmId");

-- AddForeignKey
ALTER TABLE "CheckedAlgorithm" ADD CONSTRAINT "CheckedAlgorithm_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CheckedAlgorithm" ADD CONSTRAINT "CheckedAlgorithm_algorithmId_fkey" FOREIGN KEY ("algorithmId") REFERENCES "Algorithm"("id") ON DELETE CASCADE ON UPDATE CASCADE;
