import { prisma } from "./prisma.js";

export const REPLY_COST = 2;
export const FREE_REPLIES_PER_DAY = Number(process.env.FREE_REPLIES_PER_DAY || 25);
// Site-wide ceiling on free replies, so a traffic spike cannot run up the model bill.
export const MAX_FREE_REPLIES_PER_DAY = Number(process.env.MAX_REPLIES_PER_DAY || 2000);

const FREE_TYPE = "free_reply";

// Free replies are zero-amount ledger rows, so removing messages does not reset the count.
export async function freeRepliesLeft(userId, db = prisma) {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const today = { type: FREE_TYPE, status: { not: "refunded" }, createdAt: { gte: start } };
  const mine = await db.creditLedgerEntry.count({ where: { ...today, userId } });
  const all = await db.creditLedgerEntry.count({ where: today });
  return Math.max(0, Math.min(FREE_REPLIES_PER_DAY - mine, MAX_FREE_REPLIES_PER_DAY - all));
}

export async function getAllowance(userId) {
  const [free, user] = await Promise.all([
    freeRepliesLeft(userId),
    prisma.user.findUnique({ where: { id: userId }, select: { credits: true } }),
  ]);
  return { free, repliesLeft: free + Math.floor((user?.credits ?? 0) / REPLY_COST) };
}

// Reserve one reply inside a transaction: the daily free allowance first, then credits.
export async function reserveReply(tx, { userId, idempotencyKey, description }) {
  // One reservation at a time per user, so parallel requests cannot overrun the allowance.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
  const free = (await freeRepliesLeft(userId, tx)) > 0;
  if (!free) {
    const debit = await tx.user.updateMany({
      where: { id: userId, credits: { gte: REPLY_COST } },
      data: { credits: { decrement: REPLY_COST } },
    });
    if (!debit.count) throw Object.assign(new Error("You’ve used today’s free replies."), { statusCode: 402 });
  }
  return tx.creditLedgerEntry.create({
    data: {
      userId,
      amount: free ? 0 : -REPLY_COST,
      type: free ? FREE_TYPE : "generation_charge",
      status: "reserved",
      idempotencyKey,
      description,
    },
  });
}
