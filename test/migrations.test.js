import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb, migrate } from '../server/db.js';

test('old notes get their text back after migrating', () => {
  // Start like production, where only migrations 001 to 003 have run.
  const dir = mkdtempSync(join(tmpdir(), 'lead-desk-'));
  for (const file of ['001_init.sql', '002_notes.sql', '003_notes_content.sql']) {
    cpSync(join('server/migrations', file), join(dir, file));
  }
  const db = openDb();
  migrate(db, dir);
  rmSync(dir, { recursive: true });

  db.exec(`
    INSERT INTO users (id, name, email, role, team) VALUES (1, 'User', 'user@test.example', 'admin', 'sales');
    INSERT INTO leads (id, name, email, message) VALUES (1, 'Lead', 'lead@mail.example', 'Hi');
    INSERT INTO notes (id, lead_id, author_id, body, content) VALUES (1, 1, 1, 'Old note', NULL);
    INSERT INTO notes (id, lead_id, author_id, body, content) VALUES (2, 1, 1, 'Short', 'New longer note');
  `);

  migrate(db);

  const notes = db.prepare('SELECT content FROM notes ORDER BY id').all().map((n) => n.content);
  assert.deepEqual(notes, ['Old note', 'New longer note']);
});