CREATE INDEX IF NOT EXISTS "Project_userId_updatedAt_idx" ON "Project" ("userId", "updatedAt");
CREATE INDEX IF NOT EXISTS "Page_projectId_createdAt_idx" ON "Page" ("projectId", "createdAt");
