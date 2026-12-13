import dotenv from 'dotenv';
import path from 'path';
import { afterAll } from 'vitest';
import { prisma } from '../../src/config/prisma';

process.env.NODE_ENV = 'test';
dotenv.config({ path: path.resolve(process.cwd(), '.env.test'), override: true });

afterAll(async () => {
  await prisma.$disconnect();
});
