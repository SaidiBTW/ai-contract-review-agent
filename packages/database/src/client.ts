import { PrismaPg } from "@prisma/adapter-pg";
import dotenv from 'dotenv';
import { PrismaClient } from "../generated/prisma/client";
dotenv.config();  // Load environment variables from .env file 

const connectionUrl = process.env.DATABASE_URL;

if (!connectionUrl) {
  throw new Error("DATABASE_URL environment variable is required");
}

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient }

const adapter = new PrismaPg({ connectionString: connectionUrl })

const prisma = globalForPrisma.prisma ?? new PrismaClient(
  {
    adapter
  }
)

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

// Type for Prisma transaction client
export type TxClient = Omit<
  PrismaClient,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;

export * from "../generated/prisma/client";
export * from "../generated/prisma/models";
export { prisma };
export default prisma;
