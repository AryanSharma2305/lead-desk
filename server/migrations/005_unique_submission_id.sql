-- Old duplicates would block the unique index. Keep every lead, but clear the id on the extra copies.
UPDATE leads SET submission_id = NULL
WHERE id NOT IN (SELECT MIN(id) FROM leads GROUP BY submission_id);

CREATE UNIQUE INDEX leads_submission_id ON leads (submission_id);