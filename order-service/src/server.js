const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Database Connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:password@postgres:5434/orders_db'
});

// Service URLs
const USER_SERVICE_URL = process.env.USER_SERVICE_URL || 'http://postgres:3001';
const PRODUCT_SERVICE_URL = process.env.PRODUCT_SERVICE_URL || 'http://postgres:3002';

// Initialize Database
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT NOT NULL,
        status VARCHAR(50) DEFAULT 'pending',
        total_price DECIMAL(10, 2),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Order Database initialized');
  } catch (err) {
    console.error('Database error:', err);
  }
}

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'Order Service is running', service: 'order-service', port: 3003 });
});

app.post('/orders', async (req, res) => {
  try {
    const { user_id, product_id, quantity } = req.body;

    if (!user_id || !product_id || !quantity) {
      return res.status(400).json({ success: false, error: 'user_id, product_id, and quantity are required' });
    }

    // Call Product Service to verify product exists and get price
    let product;
    try {
      const productRes = await axios.get(`${PRODUCT_SERVICE_URL}/products/${product_id}`);
      if (!productRes.data.success) throw new Error('Product not found');
      product = productRes.data.data;
    } catch (err) {
      return res.status(400).json({ success: false, error: 'Product not found or Product Service unavailable' });
    }

    // Call User Service to verify user exists
    let user;
    try {
      const userRes = await axios.get(`${USER_SERVICE_URL}/users/${user_id}`);
      if (!userRes.data.success) throw new Error('User not found');
      user = userRes.data.data;
    } catch (err) {
      return res.status(400).json({ success: false, error: 'User not found or User Service unavailable' });
    }

    // Check stock
    if (product.stock < quantity) {
      return res.status(400).json({ success: false, error: 'Insufficient stock' });
    }

    // Create order
    const totalPrice = product.price * quantity;
    const result = await pool.query(
      'INSERT INTO orders (user_id, product_id, quantity, total_price) VALUES ($1, $2, $3, $4) RETURNING *',
      [user_id, product_id, quantity, totalPrice]
    );

    res.status(201).json({
      success: true,
      data: {
        ...result.rows[0],
        user: user,
        product: product
      }
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.get('/orders/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM orders WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    // Fetch related user and product info
    const order = result.rows[0];
    try {
      const userRes = await axios.get(`${USER_SERVICE_URL}/users/${order.user_id}`);
      const productRes = await axios.get(`${PRODUCT_SERVICE_URL}/products/${order.product_id}`);

      res.json({
        success: true,
        data: {
          ...order,
          user: userRes.data.data,
          product: productRes.data.data
        }
      });
    } catch (err) {
      // Return order without user/product info if services unavailable
      res.json({ success: true, data: order });
    }
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.get('/orders', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
    res.json({ success: true, data: result.rows, total: result.rows.length });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.patch('/orders/:id', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }

    const result = await pool.query(
      'UPDATE orders SET status = $1 WHERE id = $2 RETURNING *',
      [status, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

const PORT = process.env.PORT || 3003;
async function start() {
  await initDB();
  app.listen(PORT, () => {
    console.log(`\n✓ Order Service running on http://postgres:${PORT}`);
    console.log('Available endpoints:');
    console.log(`  GET    http://postgres:${PORT}/health`);
    console.log(`  GET    http://postgres:${PORT}/orders`);
    console.log(`  GET    http://postgres:${PORT}/orders/:id`);
    console.log(`  POST   http://postgres:${PORT}/orders`);
    console.log(`  PATCH  http://postgres:${PORT}/orders/:id\n`);
  });
}

start().catch(console.error);
