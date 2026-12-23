import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';


process.env.TZ = 'UTC';

test('leads today counts leads saved by other copies of the API', async () => {
  const t = await startTestServer({ clock: () => new Date('2026-12-23T09:00:00+05:30') });

 
  const addLead = t.db.prepare('INSERT INTO leads (name, email, message, created_at) VALUES (?, ?, ?, ?)');
    const times = [
    '2026-12-22T23:59:00+05:30', 
    '2026-12-23T00:30:00+05:30',
    '2026-12-23T08:00:00+05:30',
  ];
  for (const time of times) {
    addLead.run('Test', 'lead@mail.example', 'Hi', new Date(time).toISOString());
  }

  const res = await t.request('/api/stats');
  await t.close();

  assert.equal(res.body.leadsToday, 2);
});