import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

export const SESSION_DAYS = 30;

const sha256 = (value: string) => createHash('sha256').update(value).digest();

export class Sessions {
  private db: DatabaseSync;
  private passwordHash: Buffer;

  constructor(db: DatabaseSync, password: string) {
    this.db = db;
    this.passwordHash = sha256(password);
    db.exec('CREATE TABLE IF NOT EXISTS sessions (idHash BLOB PRIMARY KEY, expiresAt INTEGER NOT NULL) STRICT');
  }

  passwordMatches(password: unknown): boolean {
    return typeof password === 'string' && timingSafeEqual(sha256(password), this.passwordHash);
  }

  create(): string {
    const id = randomBytes(32).toString('base64url');
    this.db.prepare('DELETE FROM sessions WHERE expiresAt < ?').run(Date.now());
    this.db.prepare('INSERT INTO sessions VALUES (?, ?)').run(sha256(id), Date.now() + SESSION_DAYS * 86_400_000);
    return id;
  }

  isValid(id: string): boolean {
    return this.db.prepare('SELECT 1 FROM sessions WHERE idHash = ? AND expiresAt > ?').get(sha256(id), Date.now()) !== undefined;
  }

  remove(id: string): void {
    this.db.prepare('DELETE FROM sessions WHERE idHash = ?').run(sha256(id));
  }
}
