-- CreateEnum
CREATE TYPE "Type" AS ENUM ('WEB', 'MOBILE');

-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "type" "Type" NOT NULL DEFAULT 'WEB';
