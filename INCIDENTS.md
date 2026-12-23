How I found it: I read `server/lib/digest.js` and saw that the end time had `+05:30` but the start time had no time zone. It worked on my laptop because my clock is in IST, so I ran the test in UTC and it failed.

Cause: AWS Lambda runs in UTC, even in the Mumbai region (the README says IST). The day started at 5:30 AM IST, so leads from 12:00 to 5:30 AM IST were in no summary.

Fix: Added `+05:30` to the start time, so the result no longer depends on the server clock.

Test: `test/digest.test.js`