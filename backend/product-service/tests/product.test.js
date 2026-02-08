/**
 * Product Service Tests
 */

const request = require('supertest');

// Mock database
const mockProducts = [
  {
    id: 'prod-001',
    name: 'Test Product',
    description: 'Test description',
    price: 99.99,
    category: 'clothing',
    images: '[]',
    featured: 0,
    enabled: 1,
    stock: 10,
  },
];

const mockCategories = [
  { id: 'cat-001', name: 'All', slug: 'all', description: 'All products' },
  { id: 'cat-002', name: 'Clothing', slug: 'clothing', description: 'Clothes' },
];

jest.mock('../src/config/database', () => ({
  getPool: () => ({
    query: jest.fn().mockImplementation((query, params) => {
      if (query.includes('SELECT * FROM products WHERE 1=1')) {
        return [mockProducts];
      }
      if (query.includes('SELECT * FROM products WHERE id')) {
        const product = mockProducts.find(p => p.id === params[0]);
        return [[product || null]];
      }
      if (query.includes('SELECT * FROM categories')) {
        return [mockCategories];
      }
      if (query.includes('INSERT INTO products')) {
        return [{ insertId: 1 }];
      }
      if (query.includes('UPDATE products')) {
        return [{ affectedRows: 1 }];
      }
      if (query.includes('DELETE FROM products')) {
        const exists = mockProducts.some(p => p.id === params[0]);
        return [{ affectedRows: exists ? 1 : 0 }];
      }
      return [[]];
    }),
  }),
  initDatabase: jest.fn().mockResolvedValue(true),
  closeDatabase: jest.fn().mockResolvedValue(true),
}));

process.env.NODE_ENV = 'test';

const { app } = require('../src/index');

describe('Product Service', () => {
  describe('Health Check', () => {
    it('should return ok status', async () => {
      const res = await request(app).get('/health');
      
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toBe('product-service');
    });
  });

  describe('GET /api/products', () => {
    it('should return all products', async () => {
      const res = await request(app).get('/api/products');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should filter by category', async () => {
      const res = await request(app).get('/api/products?category=clothing');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should filter by featured', async () => {
      const res = await request(app).get('/api/products?featured=true');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('GET /api/products/:id', () => {
    it('should return a product by ID', async () => {
      const res = await request(app).get('/api/products/prod-001');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should return 404 for non-existent product', async () => {
      const res = await request(app).get('/api/products/non-existent');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/products', () => {
    it('should create a new product', async () => {
      const res = await request(app)
        .post('/api/products')
        .send({
          id: 'prod-new',
          name: 'New Product',
          price: 49.99,
          category: 'clothing',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it('should reject product without name', async () => {
      const res = await request(app)
        .post('/api/products')
        .send({
          id: 'prod-new',
          price: 49.99,
          category: 'clothing',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject product with negative price', async () => {
      const res = await request(app)
        .post('/api/products')
        .send({
          id: 'prod-new',
          name: 'New Product',
          price: -10,
          category: 'clothing',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('PUT /api/products/:id', () => {
    it('should update a product', async () => {
      const res = await request(app)
        .put('/api/products/prod-001')
        .send({
          name: 'Updated Product',
          price: 59.99,
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });

  describe('PATCH /api/products/:id/stock', () => {
    it('should update stock', async () => {
      const res = await request(app)
        .patch('/api/products/prod-001/stock')
        .send({ quantity: 50 });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should reject negative stock', async () => {
      const res = await request(app)
        .patch('/api/products/prod-001/stock')
        .send({ quantity: -5 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/products/check-stock', () => {
    it('should check stock availability', async () => {
      const res = await request(app)
        .post('/api/products/check-stock')
        .send({
          items: [
            { productId: 'prod-001', quantity: 5 },
          ],
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should reject missing items', async () => {
      const res = await request(app)
        .post('/api/products/check-stock')
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /api/categories', () => {
    it('should return all categories', async () => {
      const res = await request(app).get('/api/categories');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });
});
