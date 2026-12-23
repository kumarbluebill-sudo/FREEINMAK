# Free travel invoice maker

A free invoice tool for Indian travel agencies, tour operators and hotels. No sign-up: business details and invoices are kept in the user's own browser (localStorage).

## What it does

- Tax invoice, proforma / quotation, or bill of supply (no GST)
- Line types for tour packages (India and overseas), hotel room-nights, air, rail and bus fares, cabs and transfers, visa, insurance, service fee, food, extra bed, laundry
- Air, rail, bus, visa and insurance amounts can be marked as collected on the customer's behalf (pure agent), so they carry no GST
- CGST + SGST or IGST picked from the place of supply versus the supplier's state
- Hotel rooms pick 5% or 18% GST from the per-night tariff (₹7,500 line, from 22 Sep 2025)
- TCS on overseas tour packages (2% from 1 April 2026, section 394 of the Income-tax Act, 2025), worked out on the package amount including GST
- Trip details (PNR, destination, dates, adults / children / infants, passenger names) or stay details (check-in, check-out, nights, rooms, meal plan)
- Logo, GSTIN, PAN, licence line, bank details and a UPI pay QR for the balance due
- Amount in words in lakh / crore, advance and balance due, round off
- Saved invoices list, copy an invoice, auto-numbering
- Downloads: PDF (A4 file), print or Save as PDF, Word (.docx), PNG and JPG image, Excel sheet (.csv) and a WhatsApp message
- Six invoice colour themes, and the same look as the MK Itinerary Maker by MK Solutions (dark top bar, tabbed editor, live A4 preview, Edit and Preview bar on phones)

## Tax defaults

Rates are starting points and every line stays editable. Businesses should confirm rates with their tax adviser.

| Line | SAC | Default |
| --- | --- | --- |
| Tour package | 998552 | 5% (without ITC); 18% option |
| Hotel room up to ₹7,500 / night | 996311 | 5% (without ITC) |
| Hotel room above ₹7,500 / night | 996311 | 18% |
| Cab / transfer | 996601 | 5% (without ITC); 18% option |
| Service / booking fee | 998551 | 18% |
| Fares, visa, insurance collected for the customer | — | No GST (pure agent) |

## Develop

```bash
npm install
npm run dev     # http://localhost:3000
npm test        # tax and amount-in-words tests
npm run build   # static site in out/
```

The site is a static export (`output: "export"`), so it can be hosted on Vercel, Netlify or GitHub Pages.

## Where it is served

- Main address: https://www.mksolutionsind.com/free-invoice-maker (the `kumarbluebill-sudo/mk.solutions` site rewrites that path to this Vercel project).
- Vercel project address: https://freeinmak-bytb.vercel.app (pushes to `main` deploy here).
- `next.config.ts` sets `assetPrefix: "/free-invoice-maker"`, and `vercel.json` maps `/free-invoice-maker/*` back to the files, so the same build works on both addresses. Files in `public/` must be referenced as `/free-invoice-maker/<file>`.
