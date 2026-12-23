# Incidents

## 1. Late-night leads missing from the morning summary

**How I found it:** Claude pointed out that the end time in `server/lib/digest.js` had `+05:30` but the start time had no time zone. I confirmed it with a test in UTC, which failed on my laptop.

**Cause:** AWS Lambda runs in UTC, even in the Mumbai region (the README says IST). The day started at 5:30 AM IST, so leads from 12:00 to 5:30 AM IST were in no summary.

**Fix:** Added `+05:30` to the start time, so the result no longer depends on the server clock.

**Test:** `test/digest.test.js`

## 2. "Leads today" drops back to zero

**How I found it:** Claude showed me that `leadsToday` in `server/app.js` was a variable in memory. The README says production runs several copies of the API and shuts down idle ones. The test confirmed it.

**Cause:** Each copy kept its own counter, starting from 0. A new copy showed 0, and no copy knew about leads saved by the others. A laptop runs only one copy, so the problem did not show there.

**Fix:** Removed the variable. `/api/stats` now counts leads in the database since midnight IST.

**Test:** `test/stats.test.js`


## 3. Leads list takes several seconds to load

**How I found it:** Claude pointed out the database queries inside a loop in the `/api/leads` route. My test counted 23 queries for 20 leads. The README says each query takes about 10 ms in production.

**Cause:** An N+1 query problem. The app ran one query for the list, then up to two more for every lead (owner name and note count). With the 400 sample leads that was 669 queries, or about 6.7 seconds. It is fast on a laptop because the database is a local file.

**Fix:** One query now loads the leads, owner names and note counts together.

**Test:** `test/lead-list.test.js` counts the queries and checks the list is still correct.

## 4. Sales manager can see leads from the Accounts team

**How I found it:** I signed in as Ravi (sales manager) and saw all 400 leads, including accounts ones. I used Claude to trace this to `server/lib/access.js`. It also pointed out that the routes for opening a lead and adding a note did not check the team. After my first change, the test showed that users could still add notes to another team's lead, so I fixed that route too.

**Cause:** There were two problems:
- `leadScope` gave managers the same access as admins, so they saw every lead.
- `GET /api/leads/:id` and `POST /api/leads/:id/notes` only checked that the user was signed in, not whether they were allowed to see that lead.

**Fix:** Managers now see only their own team's leads. The list, single lead and notes routes all use the same `leadScope` rule. A lead the user is not allowed to see returns 404.

**Test:** `test/access.test.js` checks the list, opening a lead and adding a note.

## 5. Notes on every lead show up empty

**How I found it:** The notes showed an author and date but no text. The report mentioned the latest migration, so I went through `003_notes_content.sql` with Claude's help. The test confirmed that old notes had `NULL` in `content`.

**Cause:** Migration 003 added a `content` column and should have copied the old text from `body`. It used `WHERE content IS NOT NULL`, but the new column was empty in every row, so nothing was copied. The old text was still safe in `body`.

**Fix:** Added migration `004_fix_notes_content.sql`, which copies `body` where `content IS NULL`. I did not edit 003, because it has already run in production and will not run again. I also updated `seed.js`, which only filled `body`, so new setups had empty notes too.

**Test:** `test/migrations.test.js` starts with migrations 001 to 003, like production, then runs the new one.


## 6. Duplicate leads and thank-you messages

**How I found it:** The README says mobile users often tap Send more than once. With Claude's help I compared the form with the server: the form sends the same `submission_id` on every tap, but the server never checked it. The test sent one enquiry three times and got 3 leads and 3 emails.

**Cause:** The server treated every request as a new enquiry. It also sent the email before saving the lead.

**Fix:** Migration `005_unique_submission_id.sql` adds a unique index on `submission_id`, so the database allows each enquiry only once, even if two requests arrive together. The route now saves first and sends the email only for a new lead.

**Existing duplicates:** The migration does not delete them, because they may have notes or owners. The team can review and merge them.

**Test:** `test/duplicates.test.js` sends two requests at once and then a retry.