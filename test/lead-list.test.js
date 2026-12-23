import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

test('leads list does not run extra queries for every lead', async () => {
  const t = await startTestServer();
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });

  const addLead = t.db.prepare('INSERT INTO leads (id, name, email, message, owner_id) VALUES (?, ?, ?, ?, ?)');
  for (let id = 1; id <= 20; id++) {
    addLead.run(id, `Lead ${id}`, 'lead@mail.example', 'Hi', id === 1 ? 1 : null);
  }
  const addNote = t.db.prepare('INSERT INTO notes (lead_id, author_id, body, content) VALUES (?, ?, ?, ?)');
  addNote.run(1, 1, 'First', 'First');
  addNote.run(1, 1, 'Second', 'Second');

  // Count every query the API runs from here on.
  let queries = 0;
  const prepare = t.db.prepare.bind(t.db);
  t.db.prepare = (sql) => {
    queries += 1;
    return prepare(sql);
  };

  const res = await t.request('/api/leads', { userId: 1 });
  await t.close();

  // The list must still be correct.
  assert.equal(res.body.length, 20);
  const lead1 = res.body.find((l) => l.id === 1);
  const lead2 = res.body.find((l) => l.id === 2);
  assert.equal(lead1.owner_name, 'User 1');
  assert.equal(lead1.notes_count, 2);
  assert.equal(lead2.owner_name, null);
  assert.equal(lead2.notes_count, 0);

  // One query finds the user and one loads the list.
  assert.equal(queries, 2);
});