import { PrismaClient } from "../../generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

function createPrismaClient(): PrismaClient {
  // Sin DATABASE_URL (por ejemplo al compilar) igual se puede crear el cliente:
  // lo que falla después es la consulta, y cada página maneja ese caso.
  const connectionString =
    process.env.DATABASE_URL ??
    "postgresql://placeholder:placeholder@localhost:5432/placeholder";

  // Supabase acepta pocas conexiones a la vez y Vercel levanta varias copias de
  // la tienda: cada copia usa UNA y la suelta a los pocos segundos. Si no hay
  // lugar, espera hasta 10 segundos en vez de fallar al instante.
  const pool = new pg.Pool({
    connectionString,
    max: 1,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
  });
  // Un corte de la base con la conexión en reposo no tiene que tirar el servidor.
  pool.on("error", (err) => console.error("Conexión a la base:", err.message));

  return new PrismaClient({ adapter: new PrismaPg(pool) });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

globalForPrisma.prisma = prisma;
