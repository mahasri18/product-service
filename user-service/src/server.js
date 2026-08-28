const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const amqp = require('amqplib');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Database Connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:password@postgres:5432/users_db'
});

// Message Queue Connection
let channel;
async function connectMQ() {
  try {
    const conn = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
    channel = await conn.createChannel();
    await channel.assertExchange('user_events', 'fanout', { durable: true });
    console.log('✓ Connected to RabbitMQ');
  } catch (err) {
    console.log('⚠ RabbitMQ not available (optional):', err.message);
  }
}

// Initialize Database
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ User Database initialized');
  } catch (err) {
    console.error('Database error:', err);
  }
}

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'User Service is running', service: 'user-service', port: 3001 });
});

app.post('/users', async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const result = await pool.query(
      'INSERT INTO users (email, password, name) VALUES ($1, $2, $3) RETURNING id, email, name',
      [email, password, name]
    );

    // Publish event to message queue
    if (channel) {
      channel.publish('user_events', '', Buffer.from(
        JSON.stringify({ event: 'user_created', user: result.rows[0], timestamp: new Date() })
      ));
    }

    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.get('/users/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, email, name, created_at FROM users WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.get('/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT id, email, name, created_at FROM users ORDER BY created_at DESC');
    res.json({ success: true, data: result.rows, total: result.rows.length });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Start Server
const PORT = process.env.PORT || 3001;
async function start() {
  await initDB();
  await connectMQ();
  app.listen(PORT, () => {
    console.log(`\n✓ User Service running on http://localhost:${PORT}`);
    console.log('Available endpoints:');
    console.log(`  GET  http://localhost:${PORT}/health`);
    console.log(`  GET  http://localhost:${PORT}/users`);
    console.log(`  GET  http://localhost:${PORT}/users/:id`);
    console.log(`  POST http://localhost:${PORT}/users\n`);
  });
}

start().catch(console.error);
