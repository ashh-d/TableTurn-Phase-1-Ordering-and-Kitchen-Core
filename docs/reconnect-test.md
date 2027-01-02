# Kitchen reconnect test

| Step | Expected | Result |
|---|---|---|
| Screen online, 1 order | 1 ticket | 1 |
| Screen disconnected, 2 orders | screen unchanged | 1 |
| Screen reconnected | 3 tickets, no duplicates | 3 |
| Disconnected, 1 order marked ready, reconnected | 2 tickets | 2 |

Method: automated run of `public/kitchen.html` (jsdom, local server), 2 Jan 2027. PASS.
Manual test on staging: date / tester / result: ______

The screen reloads all open tickets on every reconnect instead of "tickets after the last ID",
so status changes made while offline are also picked up.
