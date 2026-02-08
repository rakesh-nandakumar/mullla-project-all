/**
 * Auth Service Tests
 */

const request = require('supertest');

// Mock database
jest.mock('../src/config/database', () => {
  let mockAdmins = [];
  
  return {
    getPool: () => ({
      query: jest.fn().mockImplementation((query, params) => {
        if (query.includes('SELECT') && query.includes('FROM admins WHERE email')) {
          const email = params[0];
          const admin = mockAdmins.find(a => a.email === email);
          return [admin ? [admin] : []];
        }
        if (query.includes('SELECT id FROM admins WHERE email')) {
          const email = params[0];
          const admin = mockAdmins.find(a => a.email === email);
          return [admin ? [admin] : []];
        }
        if (query.includes('SELECT') && query.includes('FROM admins WHERE id')) {
          const id = params[0];
          const admin = mockAdmins.find(a => a.id === id);
          return [admin ? [admin] : []];
        }
        if (query.includes('INSERT INTO admins')) {
          const newAdmin = {
            id: mockAdmins.length + 1,
            email: params[0],
            password: params[1],
            name: params[2],
            role: 'admin',
          };
          mockAdmins.push(newAdmin);
          return [{ insertId: newAdmin.id }];
        }
        return [[]];
      }),
    }),
    initDatabase: jest.fn().mockResolvedValue(true),
    closeDatabase: jest.fn().mockResolvedValue(true),
  };
});

// Set test environment
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';

const { app } = require('../src/index');

describe('Auth Service', () => {
  describe('Health Check', () => {
    it('should return ok status', async () => {
      const res = await request(app).get('/health');
      
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toBe('auth-service');
    });
  });

  describe('POST /api/auth/register', () => {
    it('should register a new admin', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
          password: 'password123',
          name: 'Test Admin',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.email).toBe('test@example.com');
    });

    it('should reject invalid email', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          password: 'password123',
          name: 'Test Admin',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject short password', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test2@example.com',
          password: '123',
          name: 'Test Admin',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    it('should reject missing credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'not-an-email',
          password: 'password123',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/verify', () => {
    it('should reject missing token', async () => {
      const res = await request(app)
        .post('/api/auth/verify')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject invalid token', async () => {
      const res = await request(app)
        .post('/api/auth/verify')
        .send({ token: 'invalid-token' });

      expect(res.status).toBe(401);
      expect(res.body.valid).toBe(false);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should reject request without token', async () => {
      const res = await request(app).get('/api/auth/me');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject invalid token', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });
});
