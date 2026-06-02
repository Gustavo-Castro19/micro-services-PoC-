import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import fs from 'node:fs';
import path from 'node:path';

const DB_PATH = process.env.DB_PATH || path.join(process.cwd(), 'data', 'users.db');

let db: SqlJsDatabase;

export interface User {
  id: number;
  name: string;
  email: string;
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
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);
  save();

  const count = db.exec('SELECT COUNT(*) as cnt FROM users');
  if (!count[0]?.values[0]?.[0]) {
    const seedPath = path.join(path.dirname(DB_PATH), 'users.json');
    if (fs.existsSync(seedPath)) {
      const seedData = JSON.parse(fs.readFileSync(seedPath, 'utf-8')) as { id: number; name: string; email: string }[];
      const insert = db.prepare('INSERT OR IGNORE INTO users (id, name, email) VALUES (?, ?, ?)');
      for (const u of seedData) {
        insert.bind([u.id, u.name, u.email]);
        insert.step();
        insert.free();
        insert.reset();
      }
      save();
      console.log(`Seeded ${seedData.length} users from JSON`);
    }
  }
}

function save(): void {
  const data = db.export();
  fs.writeFileSync(DB_PATH, Buffer.from(data));
}

export function findAll(): User[] {
  const stmt = db.prepare('SELECT * FROM users ORDER BY id');
  const users: User[] = [];
  while (stmt.step()) {
    users.push(stmt.getAsObject() as unknown as User);
  }
  stmt.free();
  return users;
}

export function findById(id: number): User | undefined {
  const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
  stmt.bind([id]);
  if (stmt.step()) {
    const user = stmt.getAsObject() as unknown as User;
    stmt.free();
    return user;
  }
  stmt.free();
  return undefined;
}

export function findByEmail(email: string): User | undefined {
  const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
  stmt.bind([email]);
  if (stmt.step()) {
    const user = stmt.getAsObject() as unknown as User;
    stmt.free();
    return user;
  }
  stmt.free();
  return undefined;
}

export function create(name: string, email: string): User {
  db.run('INSERT INTO users (name, email) VALUES (?, ?)', [name, email]);

  const stmt = db.prepare('SELECT last_insert_rowid() as id');
  stmt.step();
  const { id } = stmt.getAsObject() as unknown as { id: number };
  stmt.free();

  save();

  return findById(id) as User;
}
