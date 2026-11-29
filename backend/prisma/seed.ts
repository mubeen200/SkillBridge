import { PrismaClient, SkillLevel, SessionMode, SessionStatus, NotificationType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SkillBridge PostgreSQL database...');

  const passwordHash = await bcrypt.hash('SkillBridge123', 10);

  // 1. Seed diverse HCI personas
  const mubeen = await prisma.user.upsert({
    where: { email: 'mubeen@skillbridge.app' },
    update: {},
    create: {
      email: 'mubeen@skillbridge.app',
      passwordHash,
      fullName: 'Mubeen Ahmed',
      bio: 'CS student happy to swap Python & web dev for UI design or acoustic guitar.',
      city: 'Lahore',
      isVerified: true,
      skillCredits: 4,
      languages: ['English', 'Urdu'],
      teachSkills: ['Python', 'Git & GitHub', 'Backend Basics'],
      learnSkills: ['Figma', 'UI Design', 'Acoustic Guitar'],
      defaultCommPrefs: ['Captioned Video', 'Text-Chat Friendly'],
    },
  });

  const amina = await prisma.user.upsert({
    where: { email: 'amina@skillbridge.app' },
    update: {},
    create: {
      email: 'amina@skillbridge.app',
      passwordHash,
      fullName: 'Amina Tariq',
      bio: 'Product designer & accessibility advocate. Teaching Figma with captions and text notes.',
      city: 'Lahore',
      isVerified: true,
      skillCredits: 6,
      languages: ['English', 'Urdu', 'Sign Language'],
      teachSkills: ['Figma', 'UI Foundations', 'Accessibility Design'],
      learnSkills: ['Python', 'Public Speaking'],
      defaultCommPrefs: ['Captioned Video', 'Text-Chat Friendly', 'Sign Language Supported'],
    },
  });

  const bilal = await prisma.user.upsert({
    where: { email: 'bilal@skillbridge.app' },
    update: {},
    create: {
      email: 'bilal@skillbridge.app',
      passwordHash,
      fullName: 'Bilal Khan',
      bio: 'Self-taught acoustic guitarist and music enthusiast. Patient beginner-friendly sessions.',
      city: 'Islamabad',
      isVerified: true,
      skillCredits: 3,
      languages: ['Urdu', 'English', 'Punjabi'],
      teachSkills: ['Acoustic Guitar', 'Music Theory'],
      learnSkills: ['Python', 'Photography'],
      defaultCommPrefs: ['Text-Chat Friendly', 'Patient / Slow Pace'],
    },
  });

  const sara = await prisma.user.upsert({
    where: { email: 'sara@skillbridge.app' },
    update: {},
    create: {
      email: 'sara@skillbridge.app',
      passwordHash,
      fullName: 'Sara Malik',
      bio: 'Retired art teacher sharing traditional Urdu calligraphy and watercolor painting.',
      city: 'Karachi',
      isVerified: true,
      skillCredits: 5,
      languages: ['Urdu', 'English'],
      teachSkills: ['Urdu Calligraphy', 'Watercolor Painting'],
      learnSkills: ['Smartphone Photography', 'Digital Design'],
      highContrast: true,
      textScale: 1.2,
      defaultCommPrefs: ['Patient / Slow Pace', 'Text-Chat Friendly'],
    },
  });

  // 2. Seed Skill Listings
  const existingListings = await prisma.skillListing.count();
  if (existingListings === 0) {
    const figmaListing = await prisma.skillListing.create({
      data: {
        mentorId: amina.id,
        title: 'Practical Figma & UI Foundations',
        category: 'Design',
        level: SkillLevel.BEGINNER,
        description:
          'Learn Auto Layout, reusable components, and accessible color contrast by building a real mobile screen together.',
        mode: SessionMode.ONLINE,
        durationMins: 45,
        languages: ['English', 'Urdu'],
        accessibilityTags: ['Captioned Video', 'Text-Chat Friendly', 'Sign Language Supported'],
        availabilityDays: ['Mon', 'Wed', 'Fri'],
        availabilityTime: 'Evening',
      },
    });

    const pythonListing = await prisma.skillListing.create({
      data: {
        mentorId: mubeen.id,
        title: 'Beginner Python for Everyday Automation',
        category: 'Coding',
        level: SkillLevel.BEGINNER,
        description:
          'Hands-on Python basics: variables, loops, and writing a small script to automate repetitive file tasks.',
        mode: SessionMode.ONLINE,
        durationMins: 45,
        languages: ['English', 'Urdu'],
        accessibilityTags: ['Text-Chat Friendly', 'Captioned Video'],
        availabilityDays: ['Tue', 'Thu', 'Sat'],
        availabilityTime: 'Evening',
      },
    });

    const guitarListing = await prisma.skillListing.create({
      data: {
        mentorId: bilal.id,
        title: 'Acoustic Guitar Basics (First 4 Chords)',
        category: 'Music',
        level: SkillLevel.BEGINNER,
        description:
          'Start playing your first song in 45 minutes with relaxed, step-by-step finger placement guidance.',
        mode: SessionMode.BOTH,
        durationMins: 45,
        languages: ['Urdu', 'English', 'Punjabi'],
        accessibilityTags: ['Patient / Slow Pace', 'Text-Chat Friendly'],
        availabilityDays: ['Wed', 'Sat', 'Sun'],
        availabilityTime: 'Afternoon',
      },
    });

    const calligraphyListing = await prisma.skillListing.create({
      data: {
        mentorId: sara.id,
        title: 'Urdu Calligraphy for Complete Beginners',
        category: 'Languages',
        level: SkillLevel.ALL_LEVELS,
        description:
          'Discover traditional reed pen strokes and calm lettering practice from home at a gentle pace.',
        mode: SessionMode.ONLINE,
        durationMins: 60,
        languages: ['Urdu', 'English'],
        accessibilityTags: ['Patient / Slow Pace', 'Captioned Video', 'Text-Chat Friendly'],
        availabilityDays: ['Mon', 'Thu'],
        availabilityTime: 'Morning',
      },
    });

    // 3. Seed Bookmark
    await prisma.bookmark.create({
      data: { userId: mubeen.id, skillListingId: guitarListing.id },
    });

    // 4. Seed Community Skill Requests
    await prisma.communityRequest.createMany({
      data: [
        {
          learnerId: mubeen.id,
          wantedSkill: 'Basic Pakistan Sign Language (PSL)',
          category: 'Languages',
          offeredSwapSkill: 'Python Programming Basics',
          mode: SessionMode.ONLINE,
          languages: ['Urdu', 'English'],
          accessibilityNeeds: ['Captioned Video', 'Text-Chat Friendly'],
          notes: 'Would love to learn everyday greetings and polite phrases.',
        },
        {
          learnerId: sara.id,
          wantedSkill: 'Smartphone Photography & Lighting',
          category: 'Photography',
          offeredSwapSkill: 'Urdu Calligraphy',
          mode: SessionMode.ONLINE,
          languages: ['Urdu'],
          accessibilityNeeds: ['Patient / Slow Pace'],
          notes: 'Want to take clear photos of my artwork to share with family.',
        },
      ],
    });

    // 5. Seed Sessions (Upcoming, Pending, Completed)
    const upcomingSession = await prisma.session.create({
      data: {
        skillListingId: figmaListing.id,
        mentorId: amina.id,
        learnerId: mubeen.id,
        isSwap: true,
        offeredSwapTitle: 'Beginner Python for Everyday Automation',
        scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        mode: SessionMode.ONLINE,
        status: SessionStatus.ACCEPTED,
        note: 'Prefer captions on + written summary links in chat.',
        meetingLink: 'https://meet.jit.si/skillbridge-figma-swap',
      },
    });

    await prisma.session.create({
      data: {
        skillListingId: pythonListing.id,
        mentorId: mubeen.id,
        learnerId: bilal.id,
        isSwap: true,
        offeredSwapTitle: 'Acoustic Guitar Basics',
        scheduledAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        mode: SessionMode.ONLINE,
        status: SessionStatus.PENDING,
        note: 'Complete beginner to coding, excited to swap for guitar!',
      },
    });

    const completedSession = await prisma.session.create({
      data: {
        skillListingId: calligraphyListing.id,
        mentorId: sara.id,
        learnerId: mubeen.id,
        isSwap: false,
        scheduledAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
        mode: SessionMode.ONLINE,
        status: SessionStatus.COMPLETED,
        note: 'Great calm pace!',
      },
    });

    // 6. Seed Chat Messages
    await prisma.message.createMany({
      data: [
        {
          senderId: mubeen.id,
          receiverId: amina.id,
          sessionId: upcomingSession.id,
          body: 'Hi Amina! Thanks for accepting the Figma ↔ Python swap.',
          isRead: true,
        },
        {
          senderId: amina.id,
          receiverId: mubeen.id,
          sessionId: upcomingSession.id,
          body: 'Happy to help! I will turn on live captions and share our starter Figma link right here before we start.',
          isRead: false,
        },
      ],
    });

    // 7. Seed Review
    await prisma.review.create({
      data: {
        sessionId: completedSession.id,
        reviewerId: mubeen.id,
        mentorId: sara.id,
        rating: 5,
        tags: ['Patient Teacher', 'Clear Explanations', 'Accessible Pace'],
        comment: 'Sara was super patient and explained every stroke clearly!',
      },
    });

    // 8. Seed Notifications
    await prisma.notification.createMany({
      data: [
        {
          userId: mubeen.id,
          type: NotificationType.SESSION_ACCEPTED,
          title: 'Amina Tariq accepted your swap request',
          body: 'Practical Figma & UI Foundations • Tap to open chat',
          referenceId: upcomingSession.id,
          isRead: false,
        },
        {
          userId: mubeen.id,
          type: NotificationType.SESSION_REQUEST,
          title: 'New skill swap request from Bilal Khan',
          body: 'Python Basics ↔ Acoustic Guitar',
          isRead: false,
        },
      ],
    });

    // 9. Seed Credits & Badges
    await prisma.creditTransaction.createMany({
      data: [
        {
          userId: mubeen.id,
          delta: 1,
          reason: 'Taught Beginner Python Basics',
        },
        {
          userId: mubeen.id,
          sessionId: completedSession.id,
          delta: -1,
          reason: 'Learned Urdu Calligraphy Basics',
        },
      ],
    });

    await prisma.userBadge.createMany({
      data: [
        {
          userId: mubeen.id,
          badgeKey: 'FIRST_SWAP',
          title: 'First Swap',
          description: 'Completed your first 1-on-1 skill exchange',
        },
        {
          userId: mubeen.id,
          badgeKey: 'MULTILINGUAL_BRIDGE',
          title: 'Multilingual Bridge',
          description: 'Shares skills in 2+ community languages',
        },
        {
          userId: amina.id,
          badgeKey: 'ACCESSIBLE_MENTOR',
          title: 'Accessible Mentor',
          description: 'Hosts captioned & text-friendly inclusive sessions',
        },
      ],
    });
  }

  console.log('Seed completed! Demo login: mubeen@skillbridge.app / SkillBridge123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
