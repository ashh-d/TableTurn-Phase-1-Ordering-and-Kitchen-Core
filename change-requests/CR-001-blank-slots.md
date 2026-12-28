# Change Request CR-001 — 22 Menu Rows with Blank Time Slot

Date: 29 Dec | Found in: Week 2 menu load | By: Ashlesha Daulanpure

## Gap
22 rows in the client's MENU file have a blank SLOT (time slot) column.
We are currently loading these as "All day" (assumption, ref D14).
We need written confirmation before finalising the menu.

## Impact
- These 22 items may be shown to customers at times the client does not intend to sell them.
- Could lead to wrong orders and kitchen confusion at CYB, GACHI and NANAK.

## Effort
- Low (~2 hours): review the 22 rows with the client, update the slot column, re-run the load.

## Risk
- Low–Medium. If the client provides specific slots, the menu changes and the load must be re-run.
  If "All day" is confirmed, there is no further risk.

## Request
Please confirm: should the 22 blank-slot rows remain "All day", or will
specific time slots be provided for any of them?

---

## CLIENT ANSWER (recorded)
- Confirmed: Keep the 22 rows as "All day" for this release.
- Decision log entry D21 recorded (status: Open, date: 29 Dec 2026).
  Do not change slots without written instruction.
— Lavanya Reddy (Operations Head)
