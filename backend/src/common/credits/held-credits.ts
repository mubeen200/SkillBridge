import { SessionStatus } from '@prisma/client';
import type { PrismaService } from '../../prisma/prisma.service';

/**
 * Credits are held, not spent, while a book-for-a-credit session is pending or confirmed:
 * the credit only moves when the session is completed, and a decline or cancel releases it.
 * Deriving the hold from those sessions keeps it correct without a separate ledger column.
 */
export function heldCreditsFor(prisma: PrismaService, learnerId: string): Promise<number> {
  return prisma.session.count({
    where: {
      learnerId,
      isSwap: false,
      status: { in: [SessionStatus.PENDING, SessionStatus.ACCEPTED] },
    },
  });
}
