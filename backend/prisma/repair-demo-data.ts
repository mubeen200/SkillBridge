/**
 * One-off, idempotent fixes for demo databases seeded before 2026-12-10.
 * Fresh databases get the same data from seed.ts. Run: npm run prisma:repair
 */
import { PrismaClient, SessionMode, SessionStatus } from '@prisma/client';
import { LISTING_OUTCOMES } from './listing-outcomes';

const prisma = new PrismaClient();

async function main() {
  // Round 5 F8: British English. Runs first, because later steps look listings up by title.
  const wc = await prisma.skillListing.updateMany({
    where: { title: 'Calm Watercolor Botanicals from Home' },
    data: { title: 'Calm Watercolour Botanicals from Home' },
  });
  if (wc.count) console.log(`listing renamed to Watercolour: ${wc.count}`);
  const sara = await prisma.user.findFirst({ where: { fullName: 'Sara Malik' }, select: { id: true, bio: true, teachSkills: true } });
  if (sara && (sara.bio?.includes('watercolor') || sara.teachSkills.includes('Watercolor Painting'))) {
    await prisma.user.update({
      where: { id: sara.id },
      data: {
        bio: sara.bio?.replace('watercolor', 'watercolour'),
        teachSkills: sara.teachSkills.map((t) => (t === 'Watercolor Painting' ? 'Watercolour Painting' : t)),
      },
    });
    console.log('Sara Malik profile: watercolour');
  }
  await prisma.skillListing.updateMany({
    where: { description: { contains: 'accessible color contrast' } },
    data: { description: 'Learn Auto Layout, reusable components, and accessible colour contrast by building a real mobile screen together.' },
  });

  // F32: categories that matched no real category ("Art" is new).
  const listingCats: Record<string, string> = {
    'Urdu Calligraphy for Complete Beginners': 'Art',
    'Calm Watercolour Botanicals from Home': 'Art',
    'Natural-Light Smartphone Photography': 'Photography',
  };
  for (const [title, category] of Object.entries(listingCats)) {
    const r = await prisma.skillListing.updateMany({ where: { title }, data: { category } });
    console.log(`listing "${title}" -> ${category}: ${r.count}`);
  }
  const req = await prisma.communityRequest.updateMany({
    where: { wantedSkill: 'Smartphone Photography & Lighting' },
    data: { category: 'Photography' },
  });
  console.log(`request photography -> Photography: ${req.count}`);
  const ws = await prisma.workshop.updateMany({
    where: { title: 'Calm Urdu Calligraphy & Tea' },
    data: { category: 'Art' },
  });
  console.log(`circle calligraphy -> Art: ${ws.count}`);

  // F35: concrete "What you'll learn" outcomes for demo listings that have none.
  // Raw SQL so this works even before `prisma generate` has picked up the new column.
  for (const [title, outcomes] of Object.entries(LISTING_OUTCOMES)) {
    const n = await prisma.$executeRaw`UPDATE "SkillListing" SET "outcomes" = ${outcomes} WHERE "title" = ${title} AND cardinality("outcomes") = 0`;
    console.log(`outcomes for "${title}": ${n}`);
  }

  // F40: "New message from <yourself>" notifications created before self-notifications were skipped.
  const users = await prisma.user.findMany({ select: { id: true, fullName: true } });
  let removed = 0;
  for (const u of users) {
    const r = await prisma.notification.deleteMany({
      where: { userId: u.id, title: `New message from ${u.fullName}` },
    });
    removed += r.count;
  }
  console.log(`self-message notifications removed: ${removed}`);

  // F20: the "+1 Taught Beginner Python Basics" credit had no completed session behind it.
  const mubeen = await prisma.user.findUnique({ where: { email: 'mubeen@skillbridge.app' } });
  const bilal = await prisma.user.findUnique({ where: { email: 'bilal@skillbridge.app' } });
  const python = await prisma.skillListing.findFirst({
    where: { title: 'Beginner Python for Everyday Automation' },
  });
  if (mubeen && bilal && python) {
    const orphan = await prisma.creditTransaction.findFirst({
      where: { userId: mubeen.id, reason: { in: ['Taught Beginner Python Basics', 'Taught Beginner Python for Everyday Automation'] }, sessionId: null },
    });
    if (orphan) {
      const session = await prisma.session.create({
        data: {
          skillListingId: python.id,
          mentorId: mubeen.id,
          learnerId: bilal.id,
          isSwap: false,
          scheduledAt: new Date(orphan.createdAt.getTime() - 24 * 60 * 60 * 1000),
          mode: SessionMode.ONLINE,
          status: SessionStatus.COMPLETED,
          note: 'First steps with Python scripts.',
        },
      });
      await prisma.creditTransaction.update({ where: { id: orphan.id }, data: { sessionId: session.id } });
      console.log('taught session created and linked to the credit');
    } else {
      console.log('taught credit already linked');
    }
  } else {
    console.log('demo users or Python listing not found; skipped taught session');
  }

  // Round 3 F8: one skill, one name. Seeded rows used short nicknames; use the listing titles.
  const renames: Array<[string, string]> = [
    ['Taught Beginner Python Basics', 'Taught Beginner Python for Everyday Automation'],
    ['Learned Urdu Calligraphy Basics', 'Learned Urdu Calligraphy for Complete Beginners'],
  ];
  for (const [from, to] of renames) {
    const res = await prisma.creditTransaction.updateMany({ where: { reason: from }, data: { reason: to } });
    if (res.count) console.log(`credit reason renamed: ${from} -> ${to} (${res.count})`);
  }
  const notif = await prisma.notification.updateMany({
    where: { body: 'Python Basics ↔ Acoustic Guitar' },
    data: { body: 'Beginner Python for Everyday Automation ↔ Acoustic Guitar Basics' },
  });
  if (notif.count) console.log(`swap notification renamed (${notif.count})`);

  // Round 4 F41: keyboard-test messages typed into the demo account's Amina thread.
  // Exact bodies only, sent by the demo user to Amina, so real messages are never touched.
  const demo = await prisma.user.findUnique({ where: { email: 'mubeen@skillbridge.app' }, select: { id: true } });
  const amina = await prisma.user.findFirst({ where: { fullName: 'Amina Tariq' }, select: { id: true } });
  if (demo && amina) {
    const junk = await prisma.message.deleteMany({
      where: { senderId: demo.id, receiverId: amina.id, body: { in: ['srgsrs', 'heloo', '1'] } },
    });
    if (junk.count) console.log(`test messages removed from the Amina thread: ${junk.count}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
