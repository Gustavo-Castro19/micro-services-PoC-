import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'catalog.db');

let db: SqlJsDatabase;

export interface Product {
  id: number;
  name: string;
  price: number;
  created_at: string;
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
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  save();

  const count = db.exec('SELECT COUNT(*) as cnt FROM products');
  if (!count[0]?.values[0]?.[0]) {
    const seedPath = path.join(path.dirname(DB_PATH), 'products.json');
    if (fs.existsSync(seedPath)) {
      const seedData = JSON.parse(fs.readFileSync(seedPath, 'utf-8')) as { id: number; name: string; price: number }[];
      const insert = db.prepare('INSERT OR IGNORE INTO products (id, name, price) VALUES (?, ?, ?)');
      for (const p of seedData) {
        insert.bind([p.id, p.name, p.price]);
        insert.step();
        insert.free();
        insert.reset();
      }
      save();
      console.log(`Seeded ${seedData.length} products from JSON`);
    }
  }
}

function save(): void {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

export function findAll(): Product[] {
  const stmt = db.prepare('SELECT * FROM products ORDER BY id');
  const products: Product[] = [];
  while (stmt.step()) {
    products.push(stmt.getAsObject() as unknown as Product);
  }
  stmt.free();
  return products;
}

export function findById(id: number): Product | undefined {
  const stmt = db.prepare('SELECT * FROM products WHERE id = ?');
  stmt.bind([id]);
  if (stmt.step()) {
    const product = stmt.getAsObject() as unknown as Product;
    stmt.free();
    return product;
  }
  stmt.free();
  return undefined;
}

export function create(name: string, price: number): Product {
  db.run('INSERT INTO products (name, price) VALUES (?, ?)', [name, price]);

  const stmt = db.prepare('SELECT last_insert_rowid() as id');
  stmt.step();
  const { id } = stmt.getAsObject() as unknown as { id: number };
  stmt.free();

  save();

  return findById(id) as Product;
}
