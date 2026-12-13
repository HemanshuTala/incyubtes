import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import { resetDatabase } from '../helpers/db';

const app = createApp();

describe('POST /api/auth/register', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('registers a valid user, normalizes email, hashes password, and sets HTTP-only cookie', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '  Priya Sharma  ',
      email: '  Priya.Sharma@Example.COM  ',
      password: 'StrongPassword123!',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user).toMatchObject({
      name: 'Priya Sharma',
      email: 'priya.sharma@example.com',
      role: 'USER',
    });
    expect(response.body.data.user.passwordHash).toBeUndefined();
    expect(response.body.data.token).toBeTypeOf('string');

    const cookies = response.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(
      cookies.some((cookie: string) => cookie.startsWith('token=') && cookie.includes('HttpOnly')),
    ).toBe(true);

    const saved = await prisma.user.findUnique({
      where: { email: 'priya.sharma@example.com' },
    });
    expect(saved).not.toBeNull();
    expect(saved?.passwordHash).not.toBe('StrongPassword123!');
    expect(saved?.passwordHash.startsWith('$2')).toBe(true);
  });

  it('rejects duplicate email including case variations', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'duplicate@example.com',
      password: 'StrongPassword123!',
    });

    const response = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUPLICATE@Example.com',
      password: 'StrongPassword123!',
    });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('rejects invalid email format', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Bad Email',
      email: 'not-an-email',
      password: 'StrongPassword123!',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('rejects missing required fields', async () => {
    const response = await request(app).post('/api/auth/register').send({
      email: 'missing@example.com',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('rejects weak passwords', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Weak Pass',
      email: 'weak@example.com',
      password: '123',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('never allows public registration to assign ADMIN role', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Privilege Escalation Attempt',
      email: 'attacker@example.com',
      password: 'StrongPassword123!',
      role: 'ADMIN',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('USER');

    const saved = await prisma.user.findUnique({
      where: { email: 'attacker@example.com' },
    });
    expect(saved?.role).toBe('USER');
  });
});
