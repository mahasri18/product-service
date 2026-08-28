const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Database Connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:password@postgres:5433/products_db'
});

// Initialize Database
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10, 2) NOT NULL,
        stock INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✓ Product Database initialized');
  } catch (err) {
    console.error('Database error:', err);
  }
}

// Routes
app.get('/health', (req, res) => {
  res.json({ status: 'Product Service is running', service: 'product-service', port: 3002 });
});

app.post('/products', async (req, res) => {
  try {
    const { name, description, price, stock } = req.body;
    if (!name || !price) {
      return res.status(400).json({ success: false, error: 'Name and price are required' });
    }

    const result = await pool.query(
      'INSERT INTO products (name, description, price, stock) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, description, price, stock || 0]
    );
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.get('/products', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products ORDER BY created_at DESC');
    res.json({ success: true, data: result.rows, total: result.rows.length });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.get('/products/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM products WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.put('/products/:id', async (req, res) => {
  try {
    const { name, description, price, stock } = req.body;
    const result = await pool.query(
      'UPDATE products SET name = COALESCE($1, name), description = COALESCE($2, description), price = COALESCE($3, price), stock = COALESCE($4, stock) WHERE id = $5 RETURNING *',
      [name, description, price, stock, req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, data: result.rows[0] });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

const PORT = process.env.PORT || 3002;
async function start() {
  await initDB();
  app.listen(PORT, () => {
    console.log(`\n✓ Product Service running on http://postgres:${PORT}`);
    console.log('Available endpoints:');
    console.log(`  GET    http://postgres:${PORT}/health`);
    console.log(`  GET    http://postgres:${PORT}/products`);
    console.log(`  GET    http://postgres:${PORT}/products/:id`);
    console.log(`  POST   http://postgres:${PORT}/products`);
    console.log(`  PUT    http://postgres:${PORT}/products/:id\n`);
  });
}

start().catch(console.error);
