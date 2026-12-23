import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, addUser } from './helpers.js';

async function startWithLeads() {
  const t = await startTestServer();
  addUser(t.db, { id: 1, role: 'admin', team: 'sales' });
  addUser(t.db, { id: 2, role: 'manager', team: 'sales' });
  addUser(t.db, { id: 3, role: 'member', team: 'sales' });

  const addLead = t.db.prepare('INSERT INTO leads (id, name, email, message, team) VALUES (?, ?, ?, ?, ?)');
  addLead.run(1, 'Sales lead', 'a@mail.example', 'Hi', 'sales');
  addLead.run(2, 'Accounts lead', 'b@mail.example', 'Hi', 'accounts');
  return t;
}

test('manager only sees leads from their own team in the list', async () => {
  const t = await startWithLeads();
  const manager = await t.request('/api/leads', { userId: 2 });
  const admin = await t.request('/api/leads', { userId: 1 });
  await t.close();

  assert.deepEqual(manager.body.map((l) => l.name), ['Sales lead']);
  assert.equal(admin.body.length, 2);
});

test('users cannot open or add notes to a lead from another team', async () => {
  const t = await startWithLeads();
  const results = [];
  for (const userId of [2, 3]) {
    const open = await t.request('/api/leads/2', { userId });
    const note = await t.request('/api/leads/2/notes', { method: 'POST', userId, body: { text: 'Hi' } });
    results.push(open.status, note.status);
  }
  const ownLead = await t.request('/api/leads/1', { userId: 2 });
  const ownNote = await t.request('/api/leads/1/notes', { method: 'POST', userId: 2, body: { text: 'Hi' } });
  await t.close();

  assert.deepEqual(results, [404, 404, 404, 404]);
  assert.equal(ownLead.status, 200);
  assert.equal(ownNote.status, 201);
});