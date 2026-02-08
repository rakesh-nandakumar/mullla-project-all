# Mulla Shop - Enterprise E-Commerce Platform

> **COMP60010 - Enterprise Cloud and Distributed Web Applications**
> Cloud-based distributed e-commerce platform using microservices architecture

## 📋 Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Technology Stack](#technology-stack)
3. [Getting Started](#getting-started)
4. [API Documentation](#api-documentation)
5. [Microservices](#microservices)
6. [Security Features](#security-features)
7. [Testing](#testing)
8. [Kubernetes Deployment](#kubernetes-deployment)

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                           FRONTEND                                   │
│                    React + TypeScript + Vite                        │
│                         (Port 5173)                                 │
└─────────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         API GATEWAY                                  │
│     Rate Limiting │ JWT Validation │ Request Routing │ Swagger      │
│                         (Port 3000)                                 │
└─────────────────────────────────────────────────────────────────────┘
                                │
        ┌───────────────────────┼───────────────────────┐
        ▼                       ▼                       ▼
┌───────────────┐       ┌───────────────┐       ┌───────────────┐
│  AUTH SERVICE │       │PRODUCT SERVICE│       │ ORDER SERVICE │
│   (Port 3001) │       │  (Port 3002)  │       │  (Port 3003)  │
└───────────────┘       └───────────────┘       └───────────────┘
        │                       │                       │
        │                       │                       │
        └───────────────────────┼───────────────────────┘
                                │
                    ┌───────────┴───────────┐
                    ▼                       ▼
            ┌───────────────┐       ┌───────────────┐
            │    MySQL 8.0  │       │  RabbitMQ     │
            │  (Port 3306)  │       │ (Port 5672)   │
            └───────────────┘       └───────────────┘
                    │
                    ▼
            ┌───────────────┐
            │    Redis 7    │
            │  (Port 6379)  │
            └───────────────┘
```

### Key Architecture Patterns

- **Microservices Architecture**: Independent, loosely-coupled services
- **API Gateway Pattern**: Centralized routing, authentication, and rate limiting
- **Event-Driven Architecture**: RabbitMQ for asynchronous inter-service communication
- **RESTful APIs**: Standard HTTP methods with JSON payloads
- **Database per Service**: Each service has isolated data storage
- **Caching Layer**: Redis for performance optimization

---

## 🛠️ Technology Stack

### Frontend

| Technology     | Purpose                 |
| -------------- | ----------------------- |
| React 18       | UI Framework            |
| TypeScript     | Type Safety             |
| Vite           | Build Tool              |
| TanStack Query | Data Fetching & Caching |
| Tailwind CSS   | Styling                 |
| Shadcn/UI      | Component Library       |

### Backend

| Technology | Purpose          |
| ---------- | ---------------- |
| Node.js    | Runtime          |
| Express.js | Web Framework    |
| MySQL 8.0  | Primary Database |
| Redis      | Caching Layer    |
| RabbitMQ   | Message Queue    |
| JWT        | Authentication   |

### DevOps

| Technology     | Purpose                  |
| -------------- | ------------------------ |
| Docker         | Containerization         |
| Docker Compose | Local Orchestration      |
| Kubernetes     | Production Orchestration |

---

## 🚀 Getting Started

### Prerequisites

- Docker Desktop installed and running
- Node.js 18+ (for local development)
- Git

### Quick Start (Docker)

```bash
# 1. Clone the repository
git clone <repository-url>
cd mulla-shop

# 2. Start all services with Docker
docker-compose up --build

# 3. Wait for services to be healthy (1-2 minutes)

# 4. Access the application
# - Frontend: http://localhost:5173
# - API Gateway: http://localhost:3000
# - API Docs: http://localhost:3000/api-docs
# - RabbitMQ: http://localhost:15672 (mulla/mulla_pass)
```

### Default Admin Credentials

| Email               | Password |
| ------------------- | -------- |
| admin@mullashop.com | admin123 |

### Available Ports

| Service             | Port  |
| ------------------- | ----- |
| Frontend            | 5173  |
| API Gateway         | 3000  |
| Auth Service        | 3001  |
| Product Service     | 3002  |
| Order Service       | 3003  |
| MySQL               | 3306  |
| Redis               | 6379  |
| RabbitMQ            | 5672  |
| RabbitMQ Management | 15672 |

---

## 📚 API Documentation

Interactive API documentation is available via Swagger UI:

**URL**: http://localhost:3000/api-docs

### API Endpoints Overview

#### Authentication

| Method | Endpoint           | Description       | Auth Required |
| ------ | ------------------ | ----------------- | ------------- |
| POST   | /api/auth/login    | Admin login       | No            |
| POST   | /api/auth/register | Register admin    | No            |
| GET    | /api/auth/me       | Get current admin | Yes           |
| POST   | /api/auth/refresh  | Refresh token     | No            |

#### Products

| Method | Endpoint          | Description    | Auth Required |
| ------ | ----------------- | -------------- | ------------- |
| GET    | /api/products     | List products  | No            |
| GET    | /api/products/:id | Get product    | No            |
| POST   | /api/products     | Create product | Yes           |
| PUT    | /api/products/:id | Update product | Yes           |
| DELETE | /api/products/:id | Delete product | Yes           |

#### Categories

| Method | Endpoint            | Description     | Auth Required |
| ------ | ------------------- | --------------- | ------------- |
| GET    | /api/categories     | List categories | No            |
| POST   | /api/categories     | Create category | Yes           |
| PUT    | /api/categories/:id | Update category | Yes           |
| DELETE | /api/categories/:id | Delete category | Yes           |

#### Orders

| Method | Endpoint               | Description     | Auth Required |
| ------ | ---------------------- | --------------- | ------------- |
| GET    | /api/orders            | List orders     | Yes           |
| POST   | /api/orders            | Create order    | No            |
| GET    | /api/orders/:id        | Get order       | Yes           |
| PATCH  | /api/orders/:id/status | Update status   | Yes           |
| GET    | /api/orders/stats      | Dashboard stats | Yes           |

---

## 🔧 Microservices

### 1. API Gateway (Port 3000)

Central entry point for all client requests.

**Features:**

- Request routing to microservices
- JWT token validation
- Rate limiting (100 requests/15 min)
- CORS handling
- Request/Response logging
- Swagger API documentation

### 2. Auth Service (Port 3001)

Handles user authentication and authorization.

**Features:**

- Admin registration and login
- JWT token generation
- Password hashing (bcrypt)
- Refresh token support
- Audit logging

### 3. Product Service (Port 3002)

Manages product catalog and inventory.

**Features:**

- CRUD operations for products
- Category management
- Stock tracking
- Product search and filtering
- Redis caching

### 4. Order Service (Port 3003)

Processes customer orders.

**Features:**

- Order creation (guest checkout)
- Order status management
- Order history
- Event publishing to RabbitMQ
- Order statistics

---

## 🔐 Security Features

### Authentication & Authorization

- **JWT Tokens**: Secure token-based authentication
- **Token Expiry**: 24-hour access tokens
- **Refresh Tokens**: Long-lived tokens for seamless re-authentication
- **Password Hashing**: bcrypt with salt rounds

### API Security

- **Rate Limiting**: Prevents abuse (100 req/15 min)
- **CORS**: Configurable origin restrictions
- **Helmet.js**: HTTP security headers
- **Input Validation**: Request payload validation

### Data Security

- **Encrypted Connections**: Database SSL support
- **Environment Variables**: Secrets management
- **SQL Injection Prevention**: Parameterized queries

---

## 🧪 Testing

### Running Unit Tests

```bash
# Run all backend tests
cd backend
npm test

# Run tests for specific service
cd backend/api-gateway
npm test
```

### Test Coverage

Each service includes Jest test suites with coverage reports:

- Unit tests for business logic
- Integration tests for API endpoints
- Coverage reports in `/coverage` folder

### API Testing with Swagger

1. Open http://localhost:3000/api-docs
2. Click "Authorize" and enter JWT token
3. Test endpoints interactively

---

## ☸️ Kubernetes Deployment

### Manifests Structure

```
kubernetes/
├── namespace.yaml       # mulla-shop namespace
├── configmap.yaml       # Environment configuration
├── secrets.yaml         # Sensitive data
├── redis.yaml           # Redis deployment
├── auth-service.yaml    # Auth microservice
├── product-service.yaml # Product microservice
├── order-service.yaml   # Order microservice
├── api-gateway.yaml     # API Gateway
├── frontend.yaml        # React frontend
├── ingress.yaml         # Ingress controller
└── security.yaml        # Network policies
```

### Deploying to Kubernetes

```bash
# Apply all manifests
kubectl apply -f kubernetes/

# Check deployment status
kubectl get pods -n mulla-shop

# View services
kubectl get svc -n mulla-shop
```

---

## 📁 Project Structure

```
mulla-shop/
├── backend/
│   ├── api-gateway/          # API Gateway service
│   │   ├── src/
│   │   │   ├── index.js      # Main entry point
│   │   │   ├── swagger.js    # Swagger configuration
│   │   │   └── middleware/   # Auth, rate limiting
│   │   └── tests/
│   ├── auth-service/         # Authentication service
│   │   ├── src/
│   │   │   ├── routes/       # API routes
│   │   │   ├── services/     # Business logic
│   │   │   └── middleware/   # Auth middleware
│   │   └── migrations/       # Database migrations
│   ├── product-service/      # Product catalog service
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   └── services/
│   │   └── migrations/
│   ├── order-service/        # Order processing service
│   │   ├── src/
│   │   │   ├── routes/
│   │   │   ├── services/
│   │   │   └── events/       # RabbitMQ handlers
│   │   └── migrations/
│   ├── shared/               # Shared utilities
│   │   ├── event-bus.js      # RabbitMQ wrapper
│   │   └── utils.js          # Common utilities
│   └── scripts/              # Database init scripts
├── frontend/
│   ├── src/
│   │   ├── api/              # API client
│   │   ├── components/       # React components
│   │   ├── hooks/            # React Query hooks
│   │   ├── pages/            # Page components
│   │   └── context/          # Auth context
│   └── public/
├── kubernetes/               # K8s manifests
├── docker-compose.yml        # Local development
└── README.md
```

---

## 📊 Event-Driven Architecture

### RabbitMQ Events

| Event                 | Publisher       | Subscribers     | Description          |
| --------------------- | --------------- | --------------- | -------------------- |
| order.created         | Order Service   | Product Service | New order placed     |
| order.status.updated  | Order Service   | -               | Order status changed |
| product.stock.updated | Product Service | Order Service   | Stock level changed  |

### Event Flow Example

```
Customer Places Order
        │
        ▼
┌───────────────────┐
│   Order Service   │
│  Creates Order    │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│    RabbitMQ       │
│ order.created     │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│ Product Service   │
│ Updates Stock     │
└─────────┬─────────┘
          │
          ▼
┌───────────────────┐
│    RabbitMQ       │
│ stock.updated     │
└───────────────────┘
```

---

## 🔄 Data Flow

1. **Client Request** → Frontend sends HTTP request
2. **API Gateway** → Validates JWT, applies rate limiting
3. **Microservice** → Processes request, interacts with database
4. **Event Publishing** → Publishes event to RabbitMQ (if applicable)
5. **Response** → Returns JSON response to client

---

## ⚙️ Configuration

### Environment Variables

Each service uses environment variables for configuration:

| Variable     | Description         | Default              |
| ------------ | ------------------- | -------------------- |
| NODE_ENV     | Environment mode    | development          |
| PORT         | Service port        | varies               |
| DB_HOST      | MySQL host          | mysql                |
| DB_USER      | Database user       | mulla_user           |
| JWT_SECRET   | JWT signing key     | (required)           |
| REDIS_URL    | Redis connection    | redis://redis:6379   |
| RABBITMQ_URL | RabbitMQ connection | amqp://rabbitmq:5672 |

---

## 📝 License

MIT License - See LICENSE file for details.

---

## 👥 Contributors

- Student Name - COMP60010 Assignment
