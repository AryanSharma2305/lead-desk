import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';


process.env.TZ = 'UTC';

test('morning summary includes leads from late at night in India', async () => {
 
  const t = await startTestServer({ clock: () => new Date('2026-12-23T09:00:00+05:30') });

  const addLead = t.db.prepare('INSERT INTO leads (name, email, message, created_at) VALUES (?, ?, ?, ?)');
  const leads = [
    ['Day before', '2026-12-21T23:59:00+05:30'],
    ['Late night', '2026-12-22T00:30:00+05:30'],
    ['Afternoon', '2026-12-22T15:00:00+05:30'],
    ['Next day', '2026-12-23T00:01:00+05:30'],
  ];
  for (const [name, time] of leads) {
    addLead.run(name, 'lead@mail.example', 'Hi', new Date(time).toISOString());
  }

  const res = await t.request('/api/internal/digest', { method: 'POST' });
  await t.close();

  assert.deepEqual(res.body.leads.map((l) => l.name), ['Late night', 'Afternoon']);
});