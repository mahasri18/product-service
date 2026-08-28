# Product Service

Product catalog microservice for managing products and inventory.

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
PORT=3002
DATABASE_URL=postgresql://postgres:password@localhost:5433/products_db
NODE_ENV=development
```

## Running the Service

```bash
npm start
```

Service will be available at `http://localhost:3002`

## API Endpoints

### Health Check
```
GET /health
```

### Get All Products
```
GET /products
```

### Get Product by ID
```
GET /products/:id
```

### Create Product
```
POST /products
Content-Type: application/json

{
  "name": "Product Name",
  "description": "Product Description",
  "price": 99.99,
  "stock": 100
}
```

### Update Product
```
PUT /products/:id
Content-Type: application/json

{
  "name": "Updated Name",
  "price": 79.99,
  "stock": 50
}
```

## Database Schema

```sql
CREATE TABLE products (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  stock INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
