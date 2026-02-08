# Mulla Shop - Microservices Backend

A complete microservices architecture for the Mulla Shop e-commerce platform.

## 🏗️ Architecture

```
                    ┌─────────────────┐
                    │   Frontend      │
                    │   (React/Vite)  │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │   API Gateway   │
                    │   (Port 3000)   │
                    └────────┬────────┘
                             │
        ┌────────────────────┼────────────────────┐
        │                    │                    │
┌───────▼───────┐   ┌────────▼────────┐   ┌───────▼───────┐
│ Auth Service  │   │ Product Service │   │ Order Service │
│  (Port 3001)  │   │   (Port 3002)   │   │  (Port 3003)  │
└───────┬───────┘   └────────┬────────┘   └───────┬───────┘
        │                    │                    │
        │                    │                    │ Events
        │                    │                    ▼
┌───────▼───────┐   ┌────────▼────────┐   ┌───────────────────┐
│   Auth DB     │   │  Products DB    │   │ Notification Svc  │
│   (MySQL)     │   │    (MySQL)      │   │   (Port 3004)     │
└───────────────┘   └─────────────────┘   └─────────┬─────────┘
                                                    │
                    ┌─────────────────┐   ┌─────────▼─────────┐
                    │   Orders DB     │   │   Email Server    │
                    │    (MySQL)      │   │   (SMTP/Ethereal) │
                    └─────────────────┘   └───────────────────┘
```

## 📁 Project Structure

```
backend/
├── api-gateway/          # API Gateway - routing, auth, rate limiting
├── auth-service/         # Authentication service - JWT, admin users
├── product-service/      # Product & category management
├── order-service/        # Order management, event publishing
├── notification-service/ # Email notifications
├── shared/              # Shared utilities and event bus
└── scripts/             # Database init and seed scripts
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- MySQL (XAMPP recommended)
- npm or yarn

### Installation

1. **Install dependencies for all services:**

```bash
cd backend
npm run install:all
```

2. **Start MySQL** (via XAMPP or standalone)

3. **Initialize databases:**

```bash
npm run db:init
```

4. **Seed with sample data:**

```bash
npm run db:seed
```

5. **Start all services:**

```bash
npm run dev
```

### Service URLs

| Service              | URL                   | Description           |
| -------------------- | --------------------- | --------------------- |
| API Gateway          | http://localhost:3000 | Main entry point      |
| Auth Service         | http://localhost:3001 | Admin authentication  |
| Product Service      | http://localhost:3002 | Products & categories |
| Order Service        | http://localhost:3003 | Order management      |
| Notification Service | http://localhost:3004 | Email notifications   |

## 🔐 Default Admin Credentials

- **Email:** admin@mullashop.com
- **Password:** admin123

## 📡 API Endpoints

### Authentication (via Gateway)

```
POST /api/auth/login     - Admin login
POST /api/auth/register  - Register new admin (protected in production)
GET  /api/auth/me        - Get current admin profile
POST /api/auth/verify    - Verify JWT token
```

### Products

```
GET    /api/products              - List all products (public)
GET    /api/products/:id          - Get product details (public)
POST   /api/products              - Create product (admin)
PUT    /api/products/:id          - Update product (admin)
DELETE /api/products/:id          - Delete product (admin)
PATCH  /api/products/:id/stock    - Update stock (admin)
POST   /api/products/check-stock  - Check availability (public)
```

### Categories

```
GET    /api/categories       - List all categories (public)
GET    /api/categories/:id   - Get category (public)
POST   /api/categories       - Create category (admin)
PUT    /api/categories/:id   - Update category (admin)
DELETE /api/categories/:id   - Delete category (admin)
```

### Orders

```
GET   /api/orders                    - List all orders (admin)
GET   /api/orders/stats              - Order statistics (admin)
GET   /api/orders/:id                - Get order details (admin)
GET   /api/orders/number/:orderNum   - Track order (public)
POST  /api/orders                    - Create order (public)
PATCH /api/orders/:id/status         - Update status (admin)
```

## 🔄 Event-Driven Architecture

### Events

| Event                | Publisher     | Subscriber           | Description          |
| -------------------- | ------------- | -------------------- | -------------------- |
| ORDER_CREATED        | Order Service | Notification Service | New order placed     |
| ORDER_STATUS_UPDATED | Order Service | Notification Service | Order status changed |

### Email Notifications

- **Order Confirmation:** Sent when order is created
- **Status Update:** Sent when order status changes

In development, emails are sent to [Ethereal](https://ethereal.email) for testing.

## 🧪 Testing

Run all tests:

```bash
npm test
```

Run tests for specific service:

```bash
npm run test:auth
npm run test:product
npm run test:order
npm run test:notification
npm run test:gateway
```

## 🔒 Security Features

- **JWT Authentication:** Secure token-based auth
- **Rate Limiting:** 100 requests per 15 minutes
- **Helmet:** Security headers
- **CORS:** Configured for frontend origin
- **Input Validation:** express-validator on all endpoints

## 📊 Database Schema

### Auth DB (mulla_shop_auth)

```sql
admins: id, email, password, name, role, created_at, updated_at
refresh_tokens: id, admin_id, token, expires_at, created_at
```

### Products DB (mulla_shop_products)

```sql
categories: id, name, slug, description, created_at, updated_at
products: id, name, description, price, category, images, featured, enabled, stock, created_at, updated_at
```

### Orders DB (mulla_shop_orders)

```sql
orders: id, order_number, customer_*, shipping_*, billing_*, subtotal, shipping, total, payment_method, status, created_at, updated_at
order_items: id, order_id, product_id, product_name, price, quantity
order_events: id, order_id, event_type, old_status, new_status, metadata, created_at
```

## 🌐 Environment Variables

Each service has its own `.env` file. Key variables:

```env
# Common
PORT=300x
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=mulla_shop_xxx

# Auth Service
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=24h

# API Gateway
CORS_ORIGIN=http://localhost:5173
RATE_LIMIT_MAX_REQUESTS=100

# Notification Service
SMTP_HOST=smtp.ethereal.email
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
```

## 📈 Scalability Considerations

1. **Horizontal Scaling:** Each service can be scaled independently
2. **Database Replicas:** MySQL supports read replicas
3. **Load Balancing:** API Gateway ready for load balancer
4. **Message Queue:** Event bus can be replaced with RabbitMQ/Kafka
5. **Caching:** Redis can be added for session/data caching

## 🛠️ Development

### Adding a New Service

1. Create service directory with standard structure
2. Add to root package.json scripts
3. Configure in API Gateway
4. Add database if needed

### Code Style

- ESLint for linting
- Consistent error handling
- Service-based architecture
- Clear separation of concerns
