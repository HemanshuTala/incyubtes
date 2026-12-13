import jwt from 'jsonwebtoken';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { env } from '../../src/config/env';
import { createTestUser, resetDatabase } from '../helpers/db';

const app = createApp();

describe('Authentication Login & JWT Middleware', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('logs in a user with valid credentials and returns JWT + HTTP-only cookie without passwordHash', async () => {
    await createTestUser({
      name: 'Rohan Desai',
      email: 'rohan@example.com',
      password: 'ValidPassword123!',
    });

    const response = await request(app).post('/api/auth/login').send({
      email: '  ROHAN@Example.com ',
      password: 'ValidPassword123!',
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user).toMatchObject({
      name: 'Rohan Desai',
      email: 'rohan@example.com',
      role: 'USER',
    });
    expect(response.body.data.user.passwordHash).toBeUndefined();
    expect(response.body.data.token).toBeTypeOf('string');

    const cookies = response.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(
      cookies.some((cookie: string) => cookie.startsWith('token=') && cookie.includes('HttpOnly')),
    ).toBe(true);
  });

  it('rejects incorrect password with 401', async () => {
    await createTestUser({
      email: 'rohan@example.com',
      password: 'ValidPassword123!',
    });

    const response = await request(app).post('/api/auth/login').send({
      email: 'rohan@example.com',
      password: 'WrongPassword123!',
    });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects non-existent user with 401', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'ValidPassword123!',
    });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('returns current user on GET /api/auth/me with valid bearer token or cookie', async () => {
    await createTestUser({
      name: 'Session User',
      email: 'session@example.com',
      password: 'ValidPassword123!',
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'session@example.com',
      password: 'ValidPassword123!',
    });

    const token = loginRes.body.data.token as string;
    const bearerRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(bearerRes.status).toBe(200);
    expect(bearerRes.body.data.user.email).toBe('session@example.com');
    expect(bearerRes.body.data.user.passwordHash).toBeUndefined();

    const cookieHeader = loginRes.headers['set-cookie'];
    const cookieRes = await request(app).get('/api/auth/me').set('Cookie', cookieHeader);
    expect(cookieRes.status).toBe(200);
    expect(cookieRes.body.data.user.email).toBe('session@example.com');
  });

  it('rejects invalid JWT token with 401', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.code).toBe('UNAUTHORIZED');
  });

  it('rejects expired JWT token with 401', async () => {
    const user = await createTestUser({ email: 'expired@example.com' });
    const expiredToken = jwt.sign(
      { sub: user.id, email: user.email, role: user.role },
      env.JWT_SECRET,
      { expiresIn: -10 },
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.code).toBe('TOKEN_EXPIRED');
  });

  it('clears cookie on POST /api/auth/logout', async () => {
    const response = await request(app).post('/api/auth/logout');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    const cookies = response.headers['set-cookie'];
    expect(cookies.some((cookie: string) => cookie.startsWith('token=;'))).toBe(true);
  });

  it('returns 200 with null user on GET /api/auth/session for unauthenticated guests', async () => {
    const guestRes = await request(app).get('/api/auth/session');
    expect(guestRes.status).toBe(200);
    expect(guestRes.body.data.user).toBeNull();
  });
});
