# User Service

User management microservice for handling user registration, authentication, and profile management.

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
PORT=3001
DATABASE_URL=postgresql://postgres:password@localhost:5432/users_db
RABBITMQ_URL=amqp://localhost
NODE_ENV=development
```

## Running the Service

```bash
npm start
```

Service will be available at `http://localhost:3001`

## API Endpoints

### Health Check
```
GET /health
```

### Get All Users
```
GET /users
```

### Get User by ID
```
GET /users/:id
```

### Create User
```
POST /users
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

## Database Schema

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```
