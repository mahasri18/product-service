# Order Service

Order management microservice for handling order placement, processing, and tracking.

## Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm or yarn

## Setup

```bash
npm install
```

## Configuration

Create a `.env` file:
```
PORT=3003
DATABASE_URL=postgresql://postgres:password@localhost:5434/orders_db
USER_SERVICE_URL=http://localhost:3001
PRODUCT_SERVICE_URL=http://localhost:3002
NODE_ENV=development
```

## Running the Service

```bash
npm start
```

Service will be available at `http://localhost:3003`

## API Endpoints

### Health Check
```
GET /health
```

### Get All Orders
```
GET /orders
```

### Get Order by ID
```
GET /orders/:id
```

### Create Order (Calls User & Product Services)
```
POST /orders
Content-Type: application/json

{
  "user_id": 1,
  "product_id": 1,
  "quantity": 2
}
```

### Update Order Status
```
PATCH /orders/:id
Content-Type: application/json

{
  "status": "completed"
}
```

## Database Schema

```sql
CREATE TABLE orders (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  total_price DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Service Dependencies

This service depends on:
- **User Service** (Port 3001)
- **Product Service** (Port 3002)

Make sure both services are running before creating orders.
