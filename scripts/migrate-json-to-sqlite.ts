import initSqlJs from 'sql.js';
import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.join(process.cwd(), 'data');

async function migrateUsers() {
  const SQL = await initSqlJs();
  const dbPath = path.join(DATA_DIR, 'users.db');
  const db = new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const filePath = path.join(DATA_DIR, 'users.json');
  if (!fs.existsSync(filePath)) return;

  const users = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  for (const user of users) {
    db.run('INSERT OR IGNORE INTO users (id, name, email) VALUES (?, ?, ?)', [user.id, user.name, user.email]);
  }

  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
  console.log(`Migrados ${users.length} usuários para users.db`);
  db.close();
}

async function migrateProducts() {
  const SQL = await initSqlJs();
  const dbPath = path.join(DATA_DIR, 'catalog.db');
  const db = new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const filePath = path.join(DATA_DIR, 'products.json');
  if (!fs.existsSync(filePath)) return;

  const products = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  for (const product of products) {
    db.run('INSERT OR IGNORE INTO products (id, name, price) VALUES (?, ?, ?)', [product.id, product.name, product.price]);
  }

  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
  console.log(`Migrados ${products.length} produtos para catalog.db`);
  db.close();
}

async function migrateOrders() {
  const SQL = await initSqlJs();
  const dbPath = path.join(DATA_DIR, 'orders.db');
  const db = new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      total_price REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'created',
      user_data TEXT,
      product_data TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  const filePath = path.join(DATA_DIR, 'orders.json');
  if (!fs.existsSync(filePath)) return;

  const orders = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  for (const order of orders) {
    db.run(
      `INSERT OR IGNORE INTO orders (id, user_id, product_id, quantity, total_price, status, user_data, product_data, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        order.id,
        order.userId,
        order.productId,
        order.quantity,
        order.totalPrice,
        order.status,
        JSON.stringify(order.user),
        JSON.stringify(order.product),
        order.createdAt,
      ],
    );
  }

  const data = db.export();
  fs.writeFileSync(dbPath, Buffer.from(data));
  console.log(`Migrados ${orders.length} pedidos para orders.db`);
  db.close();
}

async function main() {
  await migrateUsers();
  await migrateProducts();
  await migrateOrders();
  console.log('Migração concluída.');
}

main();
