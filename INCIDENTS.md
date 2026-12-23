How I found it: I read `server/lib/digest.js` and saw that the end time had `+05:30` but the start time had no time zone. It worked on my laptop because my clock is in IST, so I ran the test in UTC and it failed.

Cause: AWS Lambda runs in UTC, even in the Mumbai region (the README says IST). The day started at 5:30 AM IST, so leads from 12:00 to 5:30 AM IST were in no summary.

Fix: Added `+05:30` to the start time, so the result no longer depends on the server clock.

Test: `test/digest.test.js`

## 2. "Leads today" drops back to zero

**How I found it:** I searched for `leadsToday` in `server/app.js` and saw it was a variable in memory. The README says production runs several copies of the API and shuts down idle ones.

**Cause:** Each copy kept its own counter, starting from 0. A new copy showed 0, and no copy knew about leads saved by the others. A laptop runs only one copy, so the problem did not show there.

**Fix:** Removed the variable. `/api/stats` now counts leads in the database since midnight IST.

**Test:** `test/stats.test.js`