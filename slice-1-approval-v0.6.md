# TableTurn decision log: Plateful
Client answers recorded 24 Dec 2026. **Confirmed** = client decided. **Assumption** = stands until confirmed/corrected.

| No. | Decision | Status |
|---|---|---|
| D01 | Halcyon: 00:00–02:00 orders count toward shift-start day. | Confirmed |
| D02 | Leaver wallet frozen; Accounts refunds on request; no Phase 1 settlement button. | Confirmed |
| D03 | Employee orders only for self from own wallet. | Confirmed |
| D04 | Vantara lunch (12:00–<15:00) & Halcyon dinner (20:00–<02:00) use order time, IST server clock. | Assumption (reconf. 24 Dec) |
| D05 | Quillstone Rs 100 allowance resets 00:00 IST. | Assumption (reconf. 24 Dec) |
| D06 | No daily subsidised-meal cap; R17 stock limits separate. | Assumption (reconf. 24 Dec) |
| D07 | Refunds blocked on closed days. | Assumption (reconf. 24 Dec) |
| D08 | Blank prices (GST incl.): P343 Rs 140, P370 Rs 80, P376 (inactive) Rs 40. | Assumption (reconf. 24 Dec) |
| D09 | CYB prices used as-is; no extra Rs 10 added. | Assumption (reconf. 24 Dec) |
| D10 | Text prices to numbers; counters standardised (CT = Chaat). | Assumption (reconf. 24 Dec) |
| D11 | 22 inactive rows loaded as inactive. | Assumption (reconf. 24 Dec) |
| D12 | 6 exact duplicate menu rows loaded once & listed in report; removals accepted 24 Dec. | Confirmed |
| D13 | Slots (IST): Breakfast 07:00–11:00; Lunch 12:00–15:00; B/L 07:00–15:00; All day 00:00–24:00. | Assumption (reconf. 24 Dec) |
| D14 | 22 blank slots loaded as All day. | Assumption (reconf. 24 Dec) |
| D15 | Blank/"see contract" meal rules follow BRD s.11 company rule. | Assumption (reconf. 24 Dec) |
| D16 | 79 blank-status rows loaded as Active. | Assumption (reconf. 24 Dec) |
| D17 | Company codes (VS, OS, QA, NF, HB) mapped (assumption); 5 duplicate IDs loaded once & accepted 24 Dec (confirmed). | Map: Assumption; Dupes: Confirmed |
| D18 | Sequential bills (PF-0001, PF-0002); "GST included", no CGST/SGST split. | Assumption (reconf. 24 Dec) |
| D19 | Sign in via ID + PIN (kiosk/phone); PIN issuance open. | Assumption (reconf. 24 Dec) |
| D20 | Admin, Accounts, Company viewer cross-site. | Confirmed |

## Row report reference: duplicates (D12, D17)
Exact matches across columns (row 1 = header); one loaded, one skipped. Accepted 24 Dec 2026.

### MENU: 6 duplicate pairs
- **P395** | CYB | COFFEE | Cold Coffee | 90 | V | All day | Y | rows 8, 49
- **P371** | CYB | JU | Sweet Lime | 70 | veg | (blank) | Y | rows 15, 88
- **P309** | NANAK | NI | Rajma Chawal | 100 | Veg | Lunch | N | rows 17, 57
- **P301** | CYB | NORTH INDIAN | Veg Thali | 130 | Veg | B/L | Y | rows 21, 51
- **P317** | CYB | SI | Pesarattu | 85 | V | All day | Y | rows 26, 96
- **P356** | NANAK | BR | Raita | 20 | V | All day | Y | rows 77, 98

### EMPLOYEES (SAMPLE): 5 duplicate pairs
- **OS61227** | Orbitline Software | NANAK | 50% SUBSIDY | Active | rows 4, 147
- **VS48244** | VS | NANAK | FULL SUBSIDY LUNCH | (blank) | rows 33, 310
- **VS44014** | VS | GACHI | Full subsidy lunch | Active | rows 90, 332
- **VS74047** | Vantara Systems | CYB | (blank) | Left | rows 110, 245
- **QA87444** | Quillstone Analytics | GACHI | RS 100 PER DAY CAP | Left | rows 122, 156