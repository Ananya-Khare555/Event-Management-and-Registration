import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

function isTransientConnectionError(err) {
  const msg = String(err?.message || "");
  return (
    err?.code === "P1001" ||
    err?.name === "PrismaClientInitializationError" ||
    msg.includes("Can't reach database server") ||
    msg.includes("Connection reset")
  );
}

function createPrismaClient() {
  const base = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

  return base.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          try {
            return await query(args);
          } catch (err) {
            if (isTransientConnectionError(err)) {
              await new Promise((resolve) => setTimeout(resolve, 900));
              return query(args);
            }
            throw err;
          }
        },
      },
    },
  });
}

export const prisma = globalForPrisma.__prisma || createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.__prisma = prisma;
}
