How I found it: I read `server/lib/digest.js` and saw that the end time had `+05:30` but the start time had no time zone. It worked on my laptop because my clock is in IST, so I ran the test in UTC and it failed.

Cause: AWS Lambda runs in UTC, even in the Mumbai region (the README says IST). The day started at 5:30 AM IST, so leads from 12:00 to 5:30 AM IST were in no summary.

Fix: Added `+05:30` to the start time, so the result no longer depends on the server clock.

Test: `test/digest.test.js`

## 2. "Leads today" drops back to zero

**How I found it:** I searched for `leadsToday` in `server/app.js` and saw it was a variable in memory. The README says production runs several copies of the API and shuts down idle ones.

**Cause:** Each copy kept its own counter, starting from 0. A new copy showed 0, and no copy knew about leads saved by the others. A laptop runs only one copy, so the problem did not show there.

**Fix:** Removed the variable. `/api/stats` now counts leads in the database since midnight IST.

**Test:** `test/stats.test.js`


## 3. Leads list takes several seconds to load

**How I found it:** I read the `/api/leads` route and saw database queries inside a loop over the leads. The README says each query takes about 10 ms in production.

**Cause:** An N+1 query problem. The app ran one query for the list, then up to two more for every lead (owner name and note count). With the 400 sample leads that was 669 queries, or about 6.7 seconds. It is fast on a laptop because the database is a local file.

**Fix:** One query now loads the leads, owner names and note counts together.

**Test:** `test/lead-list.test.js` counts the queries and checks the list is still correct.
