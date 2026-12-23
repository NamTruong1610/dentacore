import { Prisma } from '../generated/prisma/client.js';

/**
 * True when `error` is a unique-constraint violation (P2002) on the given index,
 * e.g. isUniqueViolation(error, 'Employee_primaryEmail_key').
 *
 * With a driver adapter (adapter-pg), Prisma 7 leaves `meta.target` empty. The adapter's error
 * is in `meta.driverAdapterError`, and Postgres reports the violated index by name.
 * Prisma names @unique indexes `<Model>_<field>_key`; check the migrations for the exact name.
 */
export function isUniqueViolation(error: unknown, index: string): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') return false;
  const driverError = error.meta?.driverAdapterError as { cause?: { constraint?: { index?: string } } } | undefined;
  return driverError?.cause?.constraint?.index === index;
}

export function isRecordNotFound(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025';
}

export function isForeignKeyViolation(error: unknown, constraint: string): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2003') return false;
  const driverError = error.meta?.driverAdapterError as { cause?: { constraint?: { index?: string } } } | undefined;
  return driverError?.cause?.constraint?.index === constraint;
}