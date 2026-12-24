import mysql, { type Pool, type PoolConnection } from 'mysql2/promise';
import { seedDefaults } from './store.ts';

// MySQL or MariaDB. On Hostinger the DB_* variables are created together with the database.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (id VARCHAR(20) PRIMARY KEY, data LONGTEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS skills (id VARCHAR(64) PRIMARY KEY, sort_order INT NOT NULL, data LONGTEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS users (
     uid VARCHAR(128) PRIMARY KEY, email VARCHAR(255) NOT NULL, name VARCHAR(190) NOT NULL, photo_url VARCHAR(1000) NOT NULL,
     role VARCHAR(10) NOT NULL DEFAULT 'user', banned TINYINT(1) NOT NULL DEFAULT 0, daily_limit_override INT NULL,
     messages_today INT NOT NULL DEFAULT 0, last_message_date CHAR(10) NOT NULL, total_messages INT NOT NULL DEFAULT 0,
     created_at CHAR(24) NOT NULL, last_seen_at CHAR(24) NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS guest_usage (id VARCHAR(64) NOT NULL, day CHAR(10) NOT NULL, used INT NOT NULL, PRIMARY KEY (day, id))`,
  `CREATE TABLE IF NOT EXISTS monthly_usage (month CHAR(7) PRIMARY KEY, used INT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS chats (
     id CHAR(36) PRIMARY KEY, user_id VARCHAR(128) NOT NULL, title VARCHAR(190) NOT NULL, messages LONGTEXT NOT NULL,
     message_count INT NOT NULL, created_at CHAR(24) NOT NULL, updated_at CHAR(24) NOT NULL, KEY user_updated (user_id, updated_at))`,
  `CREATE TABLE IF NOT EXISTS usage_logs (
     id BIGINT AUTO_INCREMENT PRIMARY KEY, day CHAR(10) NOT NULL, actor_type VARCHAR(10) NOT NULL, actor_id VARCHAR(128) NOT NULL,
     mode VARCHAR(10) NOT NULL, model VARCHAR(190) NOT NULL, estimated_tokens INT NOT NULL, latency_ms INT NOT NULL,
     created_at CHAR(24) NOT NULL, KEY day_type (day, actor_type))`,
];

let pool: Pool | null = null;
let setup: Promise<void> | null = null;
let seeding = false;

function getPool(): Pool {
  const { DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD } = process.env;
  if (!DB_NAME || !DB_USER) throw new Error('Database is not configured (DB_NAME, DB_USER)');
  pool ??= mysql.createPool({
    // Hostinger reports "localhost", which Node.js may resolve to IPv6, where the database user has no access.
    host: !DB_HOST || DB_HOST === 'localhost' ? '127.0.0.1' : DB_HOST,
    port: Number(DB_PORT) || 3306,
    database: DB_NAME,
    user: DB_USER,
    password: DB_PASSWORD,
    charset: 'utf8mb4_unicode_ci',
    connectionLimit: 8,
    connectTimeout: 8000,
  });
  return pool;
}

// The first query creates the tables. If that fails, the next request tries again.
export async function ready(): Promise<Pool> {
  const p = getPool();
  if (seeding) return p;
  setup ??= (async () => {
    for (const sql of SCHEMA) await p.query(`${sql} ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
    seeding = true;
    try {
      await seedDefaults();
    } finally {
      seeding = false;
    }
  })().catch((err) => {
    setup = null;
    console.error('Database setup failed:', err?.code || 'unknown');
    throw err;
  });
  await setup;
  return p;
}

export async function tx<T>(work: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await (await ready()).getConnection();
  try {
    await conn.beginTransaction();
    const result = await work(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}
