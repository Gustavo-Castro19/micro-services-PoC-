import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'orders.db');

let db: SqlJsDatabase;

export interface Order {
  id: number;
  userId: number;
  productId: number;
  quantity: number;
  totalPrice: number;
  status: string;
  user?: Record<string, unknown>;
  product?: Record<string, unknown>;
  createdAt: string;
}

export async function init(): Promise<void> {
  const SQL = await initSqlJs();
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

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
  save();

  const count = db.exec('SELECT COUNT(*) as cnt FROM orders');
  if (!count[0]?.values[0]?.[0]) {
    const seedPath = path.join(path.dirname(DB_PATH), 'orders.json');
    if (fs.existsSync(seedPath)) {
      const seedData = JSON.parse(fs.readFileSync(seedPath, 'utf-8')) as {
        id: number; userId: number; productId: number; quantity: number;
        totalPrice: number; status: string; user: Record<string, unknown>;
        product: Record<string, unknown>; createdAt: string;
      }[];
      const insert = db.prepare(`
        INSERT OR IGNORE INTO orders (id, user_id, product_id, quantity, total_price, status, user_data, product_data, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const o of seedData) {
        insert.bind([
          o.id, o.userId, o.productId, o.quantity, o.totalPrice,
          o.status, JSON.stringify(o.user), JSON.stringify(o.product), o.createdAt,
        ]);
        insert.step();
        insert.free();
        insert.reset();
      }
      save();
      console.log(`Seeded ${seedData.length} orders from JSON`);
    }
  }
}

function save(): void {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

interface OrderRow {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  total_price: number;
  status: string;
  user_data: string | null;
  product_data: string | null;
  created_at: string;
}

function rowToOrder(row: OrderRow): Order {
  return {
    id: row.id,
    userId: row.user_id,
    productId: row.product_id,
    quantity: row.quantity,
    totalPrice: row.total_price,
    status: row.status,
    user: row.user_data ? JSON.parse(row.user_data) : undefined,
    product: row.product_data ? JSON.parse(row.product_data) : undefined,
    createdAt: row.created_at,
  };
}

export function findAll(): Order[] {
  const stmt = db.prepare('SELECT * FROM orders ORDER BY id');
  const orders: Order[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject() as unknown as OrderRow;
    orders.push(rowToOrder(row));
  }
  stmt.free();
  return orders;
}

export function findById(id: number): Order | undefined {
  const stmt = db.prepare('SELECT * FROM orders WHERE id = ?');
  stmt.bind([id]);
  if (stmt.step()) {
    const row = stmt.getAsObject() as unknown as OrderRow;
    stmt.free();
    return rowToOrder(row);
  }
  stmt.free();
  return undefined;
}

export function createOrder(
  userId: number,
  productId: number,
  quantity: number,
  totalPrice: number,
  userData: Record<string, unknown> | null,
  productData: Record<string, unknown> | null,
): Order {
  db.run(
    `INSERT INTO orders (user_id, product_id, quantity, total_price, status, user_data, product_data)
     VALUES (?, ?, ?, ?, 'created', ?, ?)`,
    [userId, productId, quantity, totalPrice,
     userData ? JSON.stringify(userData) : null,
     productData ? JSON.stringify(productData) : null],
  );

  const stmt = db.prepare('SELECT * FROM orders WHERE id = last_insert_rowid()');
  stmt.step();
  const row = stmt.getAsObject() as unknown as OrderRow;
  stmt.free();

  save();

  return rowToOrder(row);
}
