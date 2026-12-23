import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

test('sending the same enquiry twice saves one lead and one email', async () => {
  const t = await startTestServer();
  const enquiry = { name: 'Asha', email: 'asha@mail.example', message: 'Hi', submission_id: 'form-1' };
  const send = (body) => t.request('/api/leads', { method: 'POST', body });

  // Two taps at the same time, then a late retry.
  const [first, second] = await Promise.all([send(enquiry), send(enquiry)]);
  const retry = await send(enquiry);

  const count = (table) => t.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
  const afterRepeats = { leads: count('leads'), emails: count('outbox') };

  // The same person can still send a new enquiry.
  await send({ ...enquiry, submission_id: 'form-2' });
  const afterNewEnquiry = { leads: count('leads'), emails: count('outbox') };
  await t.close();

  assert.deepEqual(afterRepeats, { leads: 1, emails: 1 });
  assert.equal(second.body.id, first.body.id);
  assert.equal(retry.body.id, first.body.id);
  assert.deepEqual(afterNewEnquiry, { leads: 2, emails: 2 });
});