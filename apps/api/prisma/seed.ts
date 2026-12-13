import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { EventCategory, PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 19, minute = 0): Date {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour, minute, 0, 0);
  return date;
}

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@stagecraft.events').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMeAdmin!2026';

  const adminPasswordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: 'Stagecraft Administrator',
      role: Role.ADMIN,
    },
    create: {
      name: 'Stagecraft Administrator',
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  const demoUserEmail = 'member@stagecraft.events';
  const demoUserPasswordHash = await bcrypt.hash('Member@2026', 12);
  await prisma.user.upsert({
    where: { email: demoUserEmail },
    update: {},
    create: {
      name: 'Aarav Mehta',
      email: demoUserEmail,
      passwordHash: demoUserPasswordHash,
      role: Role.USER,
    },
  });

  const seedEvents = [
    {
      eventCode: 'CON-NOCTURNE-2026',
      name: 'Nocturne Symphony Under the Dome',
      description:
        'An evening of contemporary orchestral works and ambient electronics performed by the 48-piece Chamber Collective beneath the glass rotunda. Doors open 60 minutes prior with curated acoustic warmups.',
      venue: 'Grand Rotunda Hall, Mumbai',
      imageUrl:
        'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=80',
      category: EventCategory.CONCERT,
      startAt: daysFromNow(14, 19, 30),
      endAt: daysFromNow(14, 22, 30),
      ticketPrice: '2499.00',
      totalSeats: 400,
      availableSeats: 142,
    },
    {
      eventCode: 'CNF-CRAFT-2026',
      name: 'Systems & Craft Engineering Summit',
      description:
        'Two full days of deep-dive technical talks, architectural postmortems, and hands-on workshops on distributed systems, resilient databases, and product craftsmanship.',
      venue: 'Concourse Pavilion, Bengaluru',
      imageUrl:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80',
      category: EventCategory.CONFERENCE,
      startAt: daysFromNow(21, 9, 0),
      endAt: daysFromNow(22, 18, 0),
      ticketPrice: '4500.00',
      totalSeats: 250,
      availableSeats: 68,
    },
    {
      eventCode: 'THE-GLASS-ACT-2026',
      name: 'The Glass Conservatory — Premiere Run',
      description:
        'A tightly staged three-act contemporary play exploring memory, architecture, and family legacy. Directed by Mira Sen with live cello accompaniment.',
      venue: 'Prithvi Repertory Stage, Mumbai',
      imageUrl:
        'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1400&q=80',
      category: EventCategory.THEATRE,
      startAt: daysFromNow(9, 18, 30),
      endAt: daysFromNow(9, 20, 45),
      ticketPrice: '1250.00',
      totalSeats: 180,
      availableSeats: 11,
    },
    {
      eventCode: 'SPT-NIGHT-OPEN-2026',
      name: 'Floodlight Exhibition Tennis Classic',
      description:
        'Top-ranked singles and mixed-doubles exhibition matches played under stadium floodlights on championship hard courts, featuring post-match player Q&A.',
      venue: 'Balewadi Centre Court, Pune',
      imageUrl:
        'https://images.unsplash.com/photo-1554068865-24cecd4e34b8?auto=format&fit=crop&w=1400&q=80',
      category: EventCategory.SPORTS,
      startAt: daysFromNow(28, 17, 0),
      endAt: daysFromNow(28, 21, 30),
      ticketPrice: '1800.00',
      totalSeats: 800,
      availableSeats: 512,
    },
    {
      eventCode: 'CON-SOLSTICE-2026',
      name: 'Solstice Jazz & Vinyl Sessions',
      description:
        'Intimate late-evening quartet performance paired with an analog listening lounge and curated small-batch acoustic sets.',
      venue: 'The Brass Room, New Delhi',
      imageUrl:
        'https://images.unsplash.com/photo-1511192336575-5a79af67a629?auto=format&fit=crop&w=1400&q=80',
      category: EventCategory.CONCERT,
      startAt: daysFromNow(6, 20, 0),
      endAt: daysFromNow(6, 23, 0),
      ticketPrice: '1600.00',
      totalSeats: 120,
      availableSeats: 0,
    },
    {
      eventCode: 'OTH-ATELIER-2026',
      name: 'Typography, Print & Bookbinding Salon',
      description:
        'An afternoon exhibition and studio walkthrough celebrating independent letterpress printing, editorial design, and tactile paper craft.',
      venue: 'Kala Ghoda Studio Loft, Mumbai',
      imageUrl:
        'https://images.unsplash.com/photo-1513364776144-60967b0f800f?auto=format&fit=crop&w=1400&q=80',
      category: EventCategory.OTHER,
      startAt: daysFromNow(34, 14, 0),
      endAt: daysFromNow(34, 18, 0),
      ticketPrice: '750.00',
      totalSeats: 60,
      availableSeats: 24,
    },
  ];

  for (const eventData of seedEvents) {
    await prisma.event.upsert({
      where: { eventCode: eventData.eventCode },
      update: {},
      create: eventData,
    });
  }

  console.log(
    `Seeded admin (${admin.email}), demo user (${demoUserEmail}), and ${seedEvents.length} events.`,
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
