# Free tools for travel businesses

Two free, no sign-up tools in the MK Solutions look:

- **Invoice maker** at `/`: GST invoices for travel agencies, tour operators and hotels.
- **Itinerary maker** at `/itinerary`: branded day-wise itineraries with several download formats.

## Itinerary maker

- Trip details, day-wise plan with dates filled in from the start date, meals, overnight town and a photo per day
- Hotels (city, category, room, meal plan, nights) and flights, trains, cabs and ferries
- Price lines per adult, child, person, room or vehicle, discount, tax, total and per person cost, in INR or other currencies
- Inclusions, exclusions, payment terms, cancellation policy and terms, with agency defaults
- Agency logo, contacts and bank details on the cover, page headers and price page; five colour themes
- A4 pages laid out automatically, with a live preview
- Downloads: PDF, Word (.docx), PNG image (all pages in one picture), web page (.html), share link, WhatsApp text, print
- Share links carry the trip inside the link itself (after `#`), so nothing is stored on a server. Photos and bank details are left out of links. Links open at `/itinerary/view`.
- Saved itineraries and agency details stay in the browser (localStorage). Agency details are filled from the invoice tool on first use.

# Invoice maker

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
- Download PDF through the browser's print dialog (A4)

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
