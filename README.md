# Sporedi Smart - hackathon app (React Native, Expo SDK 57, TypeScript)

## Run it
1. Install Node.js 22 (LTS).
2. In this folder: `npm install`
3. `npx expo start`
4. Phone: open Expo Go and scan the QR code (same Wi-Fi). If the Wi-Fi blocks it: `npx expo start --tunnel`
   If Expo Go says the SDK version does not match, get the SDK 57 version from https://expo.dev/go

## Make the APK (needs a free Expo account)
1. `npx eas-cli@latest login`
2. `npx eas-cli@latest build -p android --profile preview`
3. Open the link it gives you on the phone and install.

## Where things are
| File | What it does |
|---|---|
| `src/lib/data.tsx` | Calls the API. Uses saved data if there is no connection |
| `src/lib/finance.ts` | All the maths |
| `src/lib/terms.ts` | Reads "the rate changes after X years" from the bank's text |
| `src/lib/match.ts` | Picks the 3 best offers for the guide |
| `src/lib/i18n.tsx` | All texts in Macedonian, Albanian, English |
| `src/ui/kit.tsx` | Colours, cards, buttons |
| `src/ui/Chart.tsx` | The graph |
| `src/ui/offers.tsx` | Offer cards, filters, sorting |
| `src/app/` | The screens |
| `src/data/*.json` | API data saved on 16.12.2026 |

## Check it
`npm run typecheck` and `npm test`

## How the numbers are calculated
- Loans: equal monthly payments from the nominal rate. If the bank's text gives a later rate and a date, the payment is recalculated from that month.
- The app's loan totals do not include insurance or fees, except upfront fees the user types in. The published SVT is shown next to them.
- Guide: keeps offers that fit the purpose, currency, amount, period, salary condition and budget, then shows the best offer per bank, lowest published SVT first. Loans that need the customer's own deposit, interest-only loans and ended promotions are left out.
- Savings guide: highest rate first among nearby periods (for example 12 to 15 months for "1 year"). Children's and investment deposits are left out.
- Deposits: simple interest before tax.
- `maxAmount` for deposits is shown as the minimum deposit, because the banks' own texts describe it that way. Confirm with the National Bank.
