import { Prisma } from '@prisma/client';

export const today = (d = new Date()) => new Date(d.getTime() + 330 * 60000).toISOString().slice(0, 10); // IST

export const isSoldOut = (o: { soldOut: boolean; dailyLimit: number | null; soldCount: number; soldDate: string }) =>
  o.soldOut || (o.dailyLimit !== null && (o.soldDate === today() ? o.soldCount : 0) >= o.dailyLimit);

// one statement: the row lock makes a second order wait, then re-check the limit
export async function reserve(tx: Prisma.TransactionClient, code: string, outlet: string, qty: number) {
  const day = today();
  const count = await tx.$executeRaw`
    UPDATE "MenuOffer"
    SET "soldCount" = CASE WHEN "soldDate" = ${day} THEN "soldCount" ELSE 0 END + ${qty}::int, "soldDate" = ${day}
    WHERE "itemCode" = ${code} AND "outlet" = ${outlet} AND "active" AND NOT "soldOut"
      AND ("dailyLimit" IS NULL OR CASE WHEN "soldDate" = ${day} THEN "soldCount" ELSE 0 END + ${qty}::int <= "dailyLimit")`;
  return count === 1;
}

export async function release(tx: Prisma.TransactionClient, code: string, outlet: string, qty: number, day: string) {
  await tx.$executeRaw`UPDATE "MenuOffer" SET "soldCount" = GREATEST("soldCount" - ${qty}::int, 0)
    WHERE "itemCode" = ${code} AND "outlet" = ${outlet} AND "soldDate" = ${day}`;
}
