# Sporedi: compare loans and deposits

A mobile app for Android and iPhone. It shows the official loan and deposit offers from [sporedi.nbrm.mk](https://sporedi.nbrm.mk/) and tells people **which offer is best for them, in money, and why**.

Made by **Team 11** (Jona Imeri, Esra Latifi, Sanie Adili) for the National Bank of North Macedonia hackathon, December 2026.'

## Try the application

Sporedi is available for both Android and iOS, using a single React Native codebase.

| Platform | Access |
|---|---|
| Android | [Download Android APK](https://expo.dev/artifacts/eas/p9hwFOzxrX5qLzQvIa4wlZzQzpi9eLFRpF37Oci9LBs.apk) |
| iOS | [Launch iOS Simulator](https://appetize.io/app/b_z7pmti2mvkhpcyhjfohjawhfru) |

- **Android:** Download and install the standalone application directly on an Android device.
- **iOS:** Test the application directly in a web browser without installing additional software.

Both versions were built using Expo EAS Build. The iOS simulator build was successfully tested through Appetize.

No Expo Go installation or Expo account is required for either demo.


| Search | Compare | Repay earlier |
|---|---|---|
| <img src="docs/search.png" width="230" alt="Search screen"> | <img src="docs/comparison.png" width="230" alt="Comparison over 20 years"> | <img src="docs/early-repayment.png" width="230" alt="Comparison after 5 years"> |

## What it does

| Tab | Purpose |
|---|---|
| **Home** | Start with a loan or a deposit, and choose the language |
| **Search** | Say what you need, filter and sort the offers, select 2 to 6 of them |
| **Comparison** | See the best bank and the reason, and what changes if you repay early |
| **Help** | Read the financial terms in simple words, with examples |

- Works in Macedonian, Albanian and English
- Works without internet, with the last saved offers
- No login and no personal data

## Run it

You need [Node.js](https://nodejs.org/) (LTS) and the Expo Go app on your phone.

```bash
npm install
npx expo start
```

Scan the QR code with your phone. If the Wi-Fi blocks the connection, use `npx expo start --tunnel`.

## Build the Android app (APK)

You need a free [Expo](https://expo.dev/) account.

```bash
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

When the build finishes, open the link on the phone and install the app. Installing on an iPhone needs an Apple Developer account.

## Check it

```bash
npm run typecheck
npm test
```

The tests check the formulas and the comparison rules.

## Technology

| Part | Technology |
|---|---|
| App | React Native 0.88, Expo SDK 58 |
| Language | TypeScript |
| Navigation | Expo Router |
| Storage on the phone | AsyncStorage |
| Icons | react-native-svg |

One code for both platforms. There is no WebView, no separate server and no database.

## Where the data comes from

The app reads the public service of sporedi.nbrm.mk. **No API key is needed.**

Base address: `https://sporedi.nbrm.mk/to/api/public/`

| Request | Returns |
|---|---|
| `POST loan` with body `{}` | All loans |
| `POST deposit` with body `{}` | All deposits |
| `GET loanDeadlineMonths` | Loan periods |
| `GET depositDeadlineMonths` | Deposit periods |
| `GET incomeType` | Where the salary is paid |

1. When the app opens, it asks for the newest offers and saves them on the phone.
2. Without internet, or with no answer in 10 seconds, it uses the last saved offers.
3. On the very first start without internet, it uses the offers built into the app (16.12.2026: 165 loans and 364 deposits).

## How it calculates

**Loans: the lowest cost is best**

```
monthly payment = P * i / (1 - (1 + i)^-n)
cost            = everything paid - amount borrowed
```

`P` = amount, `n` = number of months, `i` = yearly rate / 1200

- If the bank has published a later rate, the payment is calculated again from that month.
- Other costs are included: the difference between SVT (the official total cost rate) and the starting rate is added for the whole loan.

**Repaying early**

```
cost = paid so far + debt left + early repayment fee - amount borrowed
```

The fee starts at 1% of the debt left, as an example. The user can change it from 0% to 5%.

**Deposits: the highest interest is best**

```
interest = amount * yearly rate * months / 1200
```

This is simple interest, before tax.

### Variables

| Variable | Meaning | Comes from | Name in the code |
|---|---|---|---|
| `P` | Amount | User | `amount` |
| `n` | Number of months | User | `months` |
| `r` | Yearly interest rate, % | National Bank | `nominalInterestRate` |
| `SVT` | Total cost rate, % | National Bank | `totalCostRate` |
| `r2` | Later rate, % | Bank's text (`additionalData`) | `laterRate` |
| `t` | Months before the rate changes | Bank's text (`additionalData`) | `fixedMonths` |
| `k` | Month of early repayment | User (slider) | `atMonth` |
| `f` | Early repayment fee, % | User, 1% at the start | `feePct` |
| `i` | Monthly rate = yearly rate / 1200 | Calculated | inside `payment` |

### Where each formula is in the code

| Calculation | Formula | Function | File |
|---|---|---|---|
| Monthly payment | `P * i / (1 - (1 + i)^-n)` | `payment` | `src/lib/finance.ts` |
| Debt after each month | `debt + debt * rate / 1200 - payment` | `schedule` | `src/lib/finance.ts` |
| Repaying early | `paid so far + debt left + fee` | `payoff` | `src/lib/finance.ts` |
| Deposit interest | `P * r * n / 1200` | `depositInterest` | `src/lib/finance.ts` |
| SVT as a monthly-based rate | `((1 + SVT / 100)^(1/12) - 1) * 1200` | `nominalOf` | `src/lib/advice.ts` |
| Rate with the other costs | `r + max(0, SVT rate - r)` | `allInTerms` | `src/lib/advice.ts` |
| Cost of a loan | `everything paid - P` | `loanCost` | `src/lib/advice.ts` |
| Order of the banks | lowest cost or highest interest first | `rank` | `src/lib/advice.ts` |

### Rules for a fair comparison

- Loans are compared only with the same type and currency, deposits only with the same currency and period.
- Periods of 12 and 13 months count as the same. So do 24 and 25, and 36 and 37.
- If the first two offers are less than 5% apart, the app says "Almost the same".
- A loan with an unknown future rate is not ranked. It is shown separately, with the reason.
- If fewer than two loans can be ranked, the app compares the official SVT instead.

## Project structure

| Path | What is inside |
|---|---|
| `src/app/` | The screens |
| `src/ui/` | Shared parts: colours, cards, buttons, bars |
| `src/lib/data.tsx` | Gets the loans and deposits, and saves them on the phone |
| `src/lib/api.ts` | Gets the periods and income types |
| `src/lib/finance.ts` | Payment, early repayment and deposit formulas |
| `src/lib/advice.ts` | Full cost with SVT, and the ranking of the banks |
| `src/lib/terms.ts` | Reads the later rate from the bank's text |
| `src/lib/select.ts` | Which offers fit and can be compared |
| `src/lib/i18n.tsx` | All texts in three languages |
| `src/lib/finance.test.ts` | The tests |
| `src/data/` | Offers built into the app, bank logos and links |

## Good to know

- All results are **estimates**. The bank gives the final offer.
- The early repayment fee is not in the official data, so check it with the bank.
- For deposits, the field `maxAmount` is used as the **minimum** amount, because the banks' own texts describe it that way. The National Bank should confirm this.
- The later rate is read from free text, because there is no separate field for it. A wording the app does not recognise is treated as an unknown rate.
