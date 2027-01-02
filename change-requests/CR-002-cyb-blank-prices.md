# CR-002: Blank prices at Cyber Towers (DRAFT, not sent)
To: Ms. Lavanya Reddy

The MENU sheet note says Cyber Towers prices are Rs 10 higher, but decision D08 gives the blank
CYB prices the same value as other sites: P343 Veg Biryani Rs 140 (others 140), P376 Pani Puri
Rs 40 (others 40). Should they be Rs 150 and Rs 50?

**Impact:** Wrong price charged at Cyber Towers and in company bills. P376 is inactive, so only P343 affects sales now.
**Effort:** Under 1 hour: change two values and reload the menu.
**Risk:** Low to change. If left unconfirmed, orders keep the price they were placed at, even if it was wrong.

Also please confirm: the file has no choices or portions columns. Are there any to load?

Update 2 Jan 2027: blank-price rows are no longer loaded with assumed prices; they are held off sale until answered (this replaces the D08 assumption for now). Please confirm each blank price, including P370.
