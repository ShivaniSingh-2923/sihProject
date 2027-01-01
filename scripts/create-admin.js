import dotenv from 'dotenv';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(projectRoot, '.env') });

const prompt = createInterface({ input: stdin, output: stdout });
let database;

try {
  const email = (process.env.ADMIN_EMAIL || await prompt.question('Admin email: ')).trim();
  const password = process.env.ADMIN_PASSWORD || await prompt.question('Admin password (minimum 8 characters): ');
  if (!email || password.length < 8) throw new Error('A valid email and password of at least 8 characters are required.');

  const { db } = await import('../server/db.js');
  database = db;
  if (db.prepare("SELECT 1 FROM users WHERE role = 'ADMIN' LIMIT 1").get()) {
    throw new Error('An admin account already exists; bootstrap is only for the first admin.');
  }
  if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
    throw new Error('An account with that email already exists.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = await new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
  const timestamp = new Date().toISOString();
  db.prepare(`
    INSERT INTO users (email, password_hash, role, display_name, created_at, updated_at)
    VALUES (?, ?, 'ADMIN', ?, ?, ?)
  `).run(email, passwordHash, 'SafeHaven Administrator', timestamp, timestamp);
  console.log(`Created the first admin account for ${email}.`);
} catch (error) {
  console.error(`Unable to create admin account: ${error.message}`);
  process.exitCode = 1;
} finally {
  prompt.close();
  database?.close();
}
