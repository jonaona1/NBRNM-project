# Sporedi Smart: project handoff

Written Thursday 17 December 2026, 11:00. Read this whole file before changing anything.

## 1. Start here

| | |
|---|---|
| Project folder | `C:\Users\Lenovo\Downloads\NBRNM-project` |
| GitHub | `https://github.com/jonaona1/NBRNM-project.git`. This is the only repo. The project folder is a clone of it |
| Team | Jona (code), Esra (APK and testing), Sanie (design and pitch) |
| Final app due | **Friday 18 December, 12:00** |

### Where things stand
- The navy and gold version is the current one. It should be on `main`. Run `git log --oneline -3` to confirm.
- Jona used to work in `Downloads\sporedi-smart\sporedi-app`. That folder is no longer used. Work only in `NBRNM-project`.
- Sanie pushed a branch, `feature/api-integration`, with one new file: `src/lib/api.ts`. It is not merged, and no screen uses it yet. See section 6.
- `app.json` has no Expo project ID, so no APK build has been set up from this folder.

### Do these first, in this order
1. Run `npx expo start --clear`, press **W**, and check that the top of the app is navy.
2. Run `git status`. If there are uncommitted changes that work, commit and push them.
3. Open the app on a real phone. The bottom of the home screen shows the data source:
   - "Податоци од..." means live data from the API.
   - "Нема врска..." means saved data. The app could not reach the API.
4. Build the first APK (section 7).

### Not tested yet
- The app on a real phone
- The app loading live data from the API (only a simulated response was tested)
- Any APK build
- iPhone

It has been tested in a browser at phone size. Type checks and calculation tests pass, and the Android and iOS code bundles build.

## 2. The hackathon

National Bank of the Republic of North Macedonia. The task is a mobile app version of https://sporedi.nbrm.mk/ that is simpler and clearer.

**Rules that affect the code**
- Android or iOS, latest and next-to-last versions. Both platforms is a bonus.
- **No WebView.** It must be a real standalone app.
- The design should resemble https://www.nbrm.mk.
- It must be installed on a National Bank phone. A simulator earns fewer points.
- Only team members may develop it. Jona confirmed that AI tools are allowed.
- Winners hand over source code and documentation that match the presented app. Both become the bank's property.

**Friday:** app final by 12:00, jury evaluation by 14:30, then a presentation of at most 4 minutes. Winners are announced around 16:30.

## 3. Technology

React Native 0.86 with Expo SDK 57, TypeScript, Expo Router, `react-native-svg` for the graphs and AsyncStorage for saved data. No backend, login, database or API key.

**Commands**, run inside `NBRNM-project`:

| Command | Use |
|---|---|
| `npm ci` | Install the exact packages. Needed once, and after `package.json` changes |
| `npx expo start` | Run the app |
| `npm run typecheck` | Find code errors |
| `npm test` | Check the calculations |

**Do not run** `npm audit fix --force`, `npm update` or `npx expo install expo@latest`. If `npx expo start` offers to install `expo@58`, the terminal is in the wrong folder: answer `n`.

## 4. What the app does

| Screen | File | What it does |
|---|---|---|
| Home | `src/app/(tabs)/index.tsx` | Loans and Deposits buttons, gold guide button, other tools |
| Loans | `src/app/(tabs)/loans.tsx` | List, filters, sorting |
| Deposits | `src/app/(tabs)/deposits.tsx` | List, filters, sorting |
| Calculator | `src/app/(tabs)/calculator.tsx` | Payment, and "what if I repay sooner?" with slider and graph |
| Compare all banks | `src/app/(tabs)/banks.tsx` | Green, yellow and red bars for loans and deposits |
| Bank against bank | `src/app/compare.tsx` | Two loans over time, and the month when one becomes cheaper |
| Find my best offer | `src/app/finder.tsx` | Short questions, then the top 3 loans or deposits |
| Loan details | `src/app/loan/[id].tsx` | Costs, cheap-to-expensive scale, conditions, bank link |
| Deposit details | `src/app/deposit/[id].tsx` | Estimated earnings, conditions, bank link |
| Terms | `src/app/learn.tsx` | Financial terms in simple words |
| About | `src/app/about.tsx` | Purpose, important information, meaning of the colours |

**Shared code**

| File | What it holds |
|---|---|
| `src/ui/kit.tsx` | **Colours (`C`)**, icons, Screen, Card, Button, Chip, Row, NumberField |
| `src/ui/Level.tsx` | Green, yellow and red colours, labels and the scale |
| `src/ui/text.tsx` | `Text` in the Montserrat font |
| `src/ui/Chart.tsx` | Line graph |
| `src/ui/offers.tsx` | Offer cards, list, filters, data status line |
| `src/lib/data.tsx` | API calls, saved data, money and date formatting |
| `src/lib/finance.ts` | Loan and deposit maths |
| `src/lib/level.ts` | Traffic light rules |
| `src/lib/match.ts` | Picks the best offers, finds ended promotions |
| `src/lib/terms.ts` | Reads later interest rates from the banks' text |
| `src/lib/i18n.tsx` | **Every text**, in Macedonian, Albanian and English |
| `src/data/*.json` | API data saved on 16 December 2026 |

## 5. Design

Measured from screenshots of nbrm.mk. Change these in `C` at the top of `src/ui/kit.tsx`.

| Name | Colour | Used for |
|---|---|---|
| `deep` | `#0A204A` | Top bar |
| `hero` | `#00234D` | Top of the home screen |
| `blue` | `#163979` | Buttons, icons |
| `gold` | `#D8A431` | Line under the top bar, main button, arrows |
| `bg` | `#E9ECF0` | Background |
| `ink` / `soft` | `#1A2342` / `#4D5B75` | Main text / secondary text |

- Green, yellow and red are only for comparing offers. Always show them with an arrow and a word.
- Say "costs more", never "bad". The jury is the central bank, so stay neutral about banks.
- Do not use the bank's logo, the "80 years" mark or the EFSE and EU names without a mentor's approval.

## 6. Data and calculations

**API:** `https://sporedi.nbrm.mk/to/api/public/`. Loans and deposits are `POST /loan` and `POST /deposit` with the body `{}`. Both returned status 200 in Jona's browser. The site uses Cloudflare, which blocks some automated requests. Do not try to bypass it: if the app is blocked, ask a mentor.

**Sanie's `src/lib/api.ts`** (on her branch) has a shared `fetchAPI` function, plus functions for loan periods, deposit periods and income types. It handles both response shapes and a 10 second timeout, like `load` in `data.tsx`. After merging, the next step is to let `data.tsx` use `fetchAPI`, so there is one version of that code, and to keep the saved-data fallback that only `data.tsx` has.

**Facts about the data**
- 165 loans and 364 deposits from 14 institutions.
- Field names contain the API's own spelling: `interesetRateTypeDescription`, `depozitId`. Keep them.
- Some endpoints put the list in `data.data`, others in `data`. `data.tsx` handles both.
- **For deposits, `maxAmount` appears to be the minimum**, based on the banks' own texts. The app shows it that way. Not confirmed by a mentor.
- 8 deposits are promotions that ended on 31.08.2026. The app marks them and leaves them out of recommendations.
- 22 Комерцијална Банка deposits are dated 28.09.2026. The rest are from 16.12.2026.
- 70 loans have a combined rate. The app can read when the rate changes, and to what, for 24. The other 46 show a warning.
- Some offers look inconsistent. Loan 62045 rises from 5% to 7.65% after 2 years, but its total cost rate is 5.35%.

**How it calculates**
- Monthly payments use the nominal rate, recalculated when a later rate is known. Insurance and fees are not included, except upfront fees typed in on the Bank against bank screen.
- "Compare all banks" uses the total cost rate (СВТ) for loans, and simple interest before tax for deposits.
- "Typical" is the median of each bank's best offer. Loans within 5% and deposits within 10% of it are yellow. Labels appear only when at least 4 banks match.
- Loans that need the customer's own deposit, interest-only loans and ended promotions are left out of recommendations.

## 7. Build the APK

Commit the code first, then:
```
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```
Answer yes to creating a project and a new Android keystore. Afterwards, commit `app.json`, because Expo adds the project ID to it. Always build from the same Expo account, so new versions install over old ones.

For the final version, commit, run `git tag final`, then `git push origin main --tags`, and build from exactly that code.

## 8. What is left

**Must do**
- [ ] Merge Sanie's `feature/api-integration` branch, after the navy design is pushed
- [ ] Run on a real phone and confirm live data
- [ ] Build and install the first APK
- [ ] Compare 10 loans and 10 deposits with the website
- [ ] Replace the default Expo icon files in `assets` with Sanie's icon
- [ ] Have fluent speakers check the Macedonian and Albanian texts
- [ ] Prepare the 4-minute pitch
- [ ] Expand `README.md`. It describes the older version and is missing `level.ts`, `banks.tsx` and `about.tsx`

**Ask the mentors**
- [ ] Is the jury's phone Android, which version, and can we test an install today?
- [ ] Is `maxAmount` for deposits the minimum?
- [ ] What does `totalCostRate` (СВТ) include?
- [ ] Should the app mention the EFSE and EU support?

**Only if there is time**
- Shorter home screen
- "What can I afford?" from a monthly budget
- Favourites

Stop adding features on **Thursday at 15:00**. Aim for the final APK by **Friday at 10:30**.

## 9. Rules for whoever codes next

1. Read the file before editing it. Make small changes and keep the app working.
2. Use `Text` from `src/ui/text`, not from `react-native`, or the font will be wrong.
3. Put every new text in `src/lib/i18n.tsx` in all three languages. The order is Macedonian, Albanian, English.
4. Take colours from `C` or `LEVEL`. Do not type colour codes into screens.
5. Screens go in `src/app`. Everything else goes in `src/lib` or `src/ui`.
6. Avoid new packages. If one is essential, use `npx expo install <name>` and check that it works in Expo Go with SDK 57.
7. After each change, run `npm run typecheck` and `npm test`, then look at the screen.
8. Never invent rates or bank facts. Mark results as estimates.
9. Commit after every working change.
10. Explain things to Jona in plain language, step by step, and show only the changed parts of the code.
