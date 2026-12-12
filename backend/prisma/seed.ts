import { PrismaClient, SkillLevel, SessionMode, SessionStatus, NotificationType } from '@prisma/client';
import { LISTING_OUTCOMES } from './listing-outcomes';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SkillBridge PostgreSQL database with rich community data...');

  const passwordHash = await bcrypt.hash('SkillBridge123', 10);

  // 1. Seed 6 diverse HCI personas with real editorial portrait avatars
  const mubeen = await prisma.user.upsert({
    where: { email: 'mubeen@skillbridge.app' },
    update: {},
    create: {
      email: 'mubeen@skillbridge.app',
      passwordHash,
      fullName: 'Mubeen Ahmed',
      bio: 'CS student happy to swap Python & web dev for UI design or acoustic guitar.',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=240&q=80',
      city: 'Lahore',
      isVerified: true,
      skillCredits: 2,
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
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=240&q=80',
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
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80',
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
      bio: 'Retired art teacher sharing traditional Urdu calligraphy and watercolour painting.',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=240&q=80',
      city: 'Karachi',
      isVerified: true,
      skillCredits: 5,
      languages: ['Urdu', 'English'],
      teachSkills: ['Urdu Calligraphy', 'Watercolour Painting'],
      learnSkills: ['Smartphone Photography', 'Digital Design'],
      highContrast: true,
      textScale: 1.2,
      defaultCommPrefs: ['Patient / Slow Pace', 'Text-Chat Friendly'],
    },
  });

  const zainab = await prisma.user.upsert({
    where: { email: 'zainab@skillbridge.app' },
    update: {},
    create: {
      email: 'zainab@skillbridge.app',
      passwordHash,
      fullName: 'Zainab Raza',
      bio: 'Home baker & recipe writer teaching sourdough bread, spice blending, and meal prep.',
      avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=240&q=80',
      city: 'Lahore',
      isVerified: true,
      skillCredits: 4,
      languages: ['Urdu', 'English', 'Arabic'],
      teachSkills: ['Artisan Sourdough', 'South Asian Spices'],
      learnSkills: ['Figma', 'Smartphone Photography'],
      defaultCommPrefs: ['Captioned Video', 'Text-Chat Friendly'],
    },
  });

  const hassan = await prisma.user.upsert({
    where: { email: 'hassan@skillbridge.app' },
    update: {},
    create: {
      email: 'hassan@skillbridge.app',
      passwordHash,
      fullName: 'Hassan Ali',
      bio: 'Documentary photographer & woodcraft hobbyist. Loves teaching natural-light framing.',
      avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=240&q=80',
      city: 'Islamabad',
      isVerified: true,
      skillCredits: 5,
      languages: ['English', 'Urdu'],
      teachSkills: ['Smartphone Photography', 'Hand-Carved Woodcraft'],
      learnSkills: ['Acoustic Guitar', 'Python'],
      defaultCommPrefs: ['Flexible Pacing', 'Text-Chat Friendly'],
    },
  });

  // 2. Ensure all 8 rich Skill Listings exist across every category
  const listingsToEnsure = [
    {
      mentorId: amina.id,
      title: 'Practical Figma & UI Foundations',
      category: 'Design',
      level: SkillLevel.BEGINNER,
      description:
        'Learn Auto Layout, reusable components, and accessible colour contrast by building a real mobile screen together.',
      mode: SessionMode.ONLINE,
      durationMins: 45,
      languages: ['English', 'Urdu'],
      accessibilityTags: ['Captioned Video', 'Text-Chat Friendly', 'Sign Language Supported'],
      availabilityDays: ['Mon', 'Wed', 'Fri'],
      availabilityTime: 'Evening',
    },
    {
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
    {
      mentorId: bilal.id,
      title: 'Acoustic Guitar Basics (First 4 Chords)',
      category: 'Music',
      level: SkillLevel.BEGINNER,
      description:
        'Start playing your first song in 45 minutes with relaxed, step-by-step finger placement guidance.',
      mode: SessionMode.BOTH,
      durationMins: 45,
      languages: ['Urdu', 'English', 'Punjabi'],
      accessibilityTags: ['Flexible Pacing', 'Text-Chat Friendly'],
      availabilityDays: ['Wed', 'Sat', 'Sun'],
      availabilityTime: 'Afternoon',
    },
    {
      mentorId: sara.id,
      title: 'Urdu Calligraphy for Complete Beginners',
      category: 'Art',
      level: SkillLevel.ALL_LEVELS,
      description:
        'Discover traditional reed pen strokes and calm lettering practice from home at a gentle pace.',
      mode: SessionMode.ONLINE,
      durationMins: 60,
      languages: ['Urdu', 'English'],
      accessibilityTags: ['Flexible Pacing', 'Captioned Video', 'Text-Chat Friendly'],
      availabilityDays: ['Mon', 'Thu'],
      availabilityTime: 'Morning',
    },
    {
      mentorId: zainab.id,
      title: 'Artisan Sourdough & Homemade Flatbreads',
      category: 'Cooking',
      level: SkillLevel.BEGINNER,
      description:
        'Master fermentation, dough hydration, and crispy skillet flatbreads using everyday kitchen tools.',
      mode: SessionMode.ONLINE,
      durationMins: 60,
      languages: ['Urdu', 'English', 'Arabic'],
      accessibilityTags: ['Captioned Video', 'Text-Chat Friendly'],
      availabilityDays: ['Fri', 'Sat', 'Sun'],
      availabilityTime: 'Afternoon',
    },
    {
      mentorId: hassan.id,
      title: 'Natural-Light Smartphone Photography',
      category: 'Photography',
      level: SkillLevel.ALL_LEVELS,
      description:
        'Compose editorial portraits and craft photos on any phone camera—no expensive gear required.',
      mode: SessionMode.BOTH,
      durationMins: 45,
      languages: ['English', 'Urdu'],
      accessibilityTags: ['Flexible Pacing', 'Text-Chat Friendly', 'Screen-Reader Friendly'],
      availabilityDays: ['Tue', 'Sat'],
      availabilityTime: 'Morning',
    },
    {
      mentorId: amina.id,
      title: 'Accessible Design Systems & WCAG Audits',
      category: 'Design',
      level: SkillLevel.INTERMEDIATE,
      description:
        'Audit mobile apps for contrast, screen-reader semantics, and inclusive typography scales.',
      mode: SessionMode.ONLINE,
      durationMins: 60,
      languages: ['English', 'Urdu'],
      accessibilityTags: ['Captioned Video', 'Screen-Reader Friendly', 'Text-Chat Friendly'],
      availabilityDays: ['Tue', 'Thu'],
      availabilityTime: 'Evening',
    },
    {
      mentorId: sara.id,
      title: 'Calm Watercolour Botanicals from Home',
      category: 'Art',
      level: SkillLevel.BEGINNER,
      description:
        'Gentle brush control, warm pigment mixing, and painting expressive botanical postcards.',
      mode: SessionMode.ONLINE,
      durationMins: 45,
      languages: ['Urdu', 'English'],
      accessibilityTags: ['Flexible Pacing', 'Captioned Video'],
      availabilityDays: ['Wed', 'Sun'],
      availabilityTime: 'Morning',
    },
  ];

  const createdByTitle = new Map<string, any>();
  for (const item of listingsToEnsure) {
    const existing = await prisma.skillListing.findFirst({
      where: { title: item.title, mentorId: item.mentorId },
    });
    if (existing) {
      createdByTitle.set(item.title, existing);
    } else {
      const created = await prisma.skillListing.create({
        data: { ...item, outcomes: LISTING_OUTCOMES[item.title] ?? [] },
      });
      createdByTitle.set(item.title, created);
    }
  }

  // 3. Seed sessions/messages/reviews/notifications/credits only if none exist yet
  const existingSessions = await prisma.session.count();
  if (existingSessions === 0) {
    const figmaListing = createdByTitle.get('Practical Figma & UI Foundations');
    const pythonListing = createdByTitle.get('Beginner Python for Everyday Automation');
    const guitarListing = createdByTitle.get('Acoustic Guitar Basics (First 4 Chords)');
    const calligraphyListing = createdByTitle.get('Urdu Calligraphy for Complete Beginners');

    await prisma.bookmark.upsert({
      where: {
        userId_skillListingId: { userId: mubeen.id, skillListingId: guitarListing.id },
      },
      update: {},
      create: { userId: mubeen.id, skillListingId: guitarListing.id },
    });

    const existingRequests = await prisma.communityRequest.count();
    if (existingRequests === 0) {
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
            accessibilityNeeds: ['Flexible Pacing'],
            notes: 'Want to take clear photos of my artwork to share with family.',
          },
        ],
      });
    }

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

    const pendingSession = await prisma.session.create({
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

    // Mubeen taught Bilal once already, so the +1 credit below has a matching session
    const taughtSession = await prisma.session.create({
      data: {
        skillListingId: pythonListing.id,
        mentorId: mubeen.id,
        learnerId: bilal.id,
        isSwap: false,
        scheduledAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        mode: SessionMode.ONLINE,
        status: SessionStatus.COMPLETED,
        note: 'First steps with Python scripts.',
      },
    });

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

    await prisma.notification.createMany({
      data: [
        {
          userId: mubeen.id,
          type: NotificationType.SESSION_ACCEPTED,
          title: 'Amina Tariq accepted your swap request',
          body: 'Practical Figma & UI Foundations • Tap to open session details',
          referenceId: upcomingSession.id,
          isRead: false,
        },
        {
          userId: mubeen.id,
          type: NotificationType.SESSION_REQUEST,
          title: 'New skill swap request from Bilal Khan',
          body: 'Beginner Python for Everyday Automation ↔ Acoustic Guitar Basics',
          referenceId: pendingSession.id,
          isRead: false,
        },
      ],
    });

    await prisma.creditTransaction.createMany({
      data: [
        {
          userId: mubeen.id,
          sessionId: taughtSession.id,
          delta: 1,
          reason: 'Taught Beginner Python for Everyday Automation',
        },
        {
          userId: mubeen.id,
          sessionId: completedSession.id,
          delta: -1,
          reason: 'Learned Urdu Calligraphy for Complete Beginners',
        },
      ],
    });

    await prisma.userBadge.createMany({
      skipDuplicates: true,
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

  // 4. Seed Community Circles (Small-Group Micro-Workshops) if none exist yet
  const existingWorkshops = await prisma.workshop.count();
  if (existingWorkshops === 0) {
    const circle1 = await prisma.workshop.create({
      data: {
        hostId: amina.id,
        title: 'Sunday Figma Auto-Layout Crit',
        category: 'Design',
        description:
          'Bring 1 mobile screen and get supportive, practical peer critique in a calm small group.',
        scheduledAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        durationMins: 45,
        mode: SessionMode.ONLINE,
        maxSeats: 6,
        languages: ['English', 'Urdu'],
        accessibilityTags: ['Captioned Video', 'Text-Chat Friendly'],
        meetingLink: 'https://meet.jit.si/skillbridge-figma-crit',
      },
    });

    const circle2 = await prisma.workshop.create({
      data: {
        hostId: bilal.id,
        title: 'Beginner Acoustic Jam Circle',
        category: 'Music',
        description:
          'Practice strumming 3 easy chords together—zero stage fright, cameras optional.',
        scheduledAt: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        durationMins: 50,
        mode: SessionMode.BOTH,
        maxSeats: 8,
        languages: ['Urdu', 'English', 'Punjabi'],
        accessibilityTags: ['Flexible Pacing', 'Text-Chat Friendly'],
        meetingLink: 'https://meet.jit.si/skillbridge-acoustic-jam',
      },
    });

    await prisma.workshop.create({
      data: {
        hostId: sara.id,
        title: 'Calm Urdu Calligraphy & Tea',
        category: 'Art',
        description:
          'Relaxed weekend lettering circle practicing classic strokes together from home.',
        scheduledAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
        durationMins: 60,
        mode: SessionMode.ONLINE,
        maxSeats: 6,
        languages: ['Urdu', 'English'],
        accessibilityTags: ['Captioned Video', 'Flexible Pacing'],
        meetingLink: 'https://meet.jit.si/skillbridge-calligraphy-circle',
      },
    });

    await prisma.workshopRsvp.createMany({
      data: [
        { workshopId: circle1.id, userId: bilal.id },
        { workshopId: circle1.id, userId: zainab.id },
        { workshopId: circle2.id, userId: hassan.id },
      ],
    });
  }

  console.log('Rich seed completed! 6 mentors, 8 skill listings & 3 Community Circles ready.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
