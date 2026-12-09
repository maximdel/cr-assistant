-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Encounter" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "myTag" TEXT NOT NULL,
    "opponentId" INTEGER NOT NULL,
    "playedAt" DATETIME NOT NULL,
    "type" TEXT NOT NULL,
    "gameMode" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "myCrowns" INTEGER NOT NULL,
    "opponentCrowns" INTEGER NOT NULL,
    "trophyChange" INTEGER,
    "myDeck" JSONB NOT NULL,
    "opponentDeck" JSONB NOT NULL,
    "raw" JSONB NOT NULL,
    "factsVersion" INTEGER NOT NULL DEFAULT 0,
    "myArchetype" TEXT,
    "opponentArchetype" TEXT,
    "myLevel" REAL,
    "opponentLevel" REAL,
    "myElixirLeaked" REAL,
    "opponentElixirLeaked" REAL,
    "league" INTEGER,
    CONSTRAINT "Encounter_opponentId_fkey" FOREIGN KEY ("opponentId") REFERENCES "Player" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Encounter" ("gameMode", "id", "myCrowns", "myDeck", "myTag", "opponentCrowns", "opponentDeck", "opponentId", "playedAt", "raw", "result", "trophyChange", "type") SELECT "gameMode", "id", "myCrowns", "myDeck", "myTag", "opponentCrowns", "opponentDeck", "opponentId", "playedAt", "raw", "result", "trophyChange", "type" FROM "Encounter";
DROP TABLE "Encounter";
ALTER TABLE "new_Encounter" RENAME TO "Encounter";
CREATE INDEX "Encounter_myTag_playedAt_idx" ON "Encounter"("myTag", "playedAt");
CREATE UNIQUE INDEX "Encounter_myTag_opponentId_playedAt_key" ON "Encounter"("myTag", "opponentId", "playedAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
