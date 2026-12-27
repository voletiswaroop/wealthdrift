# Wealthdrift QA Test Cases

**Review status:** Exploratory manual QA, desktop Chrome window on `http://localhost:5173`, using a local development profile. The app has no automated test runner or browser automation dependency in `package.json`.

**Status meanings:** `PASS` = observed working in this review; `FAIL` = observed defect; `NOT RUN` = specified for the next focused test pass. `NOT RUN` cases are not claimed as passed. Product data mutations were avoided; forms were opened and cancelled. The known seeded sample loan was removed by the existing startup cleanup and the empty state was verified afterward.

## Execution summary

| Area                                           | Cases in this review | Pass | Fail | Not run |
| ---------------------------------------------- | -------------------: | ---: | ---: | ------: |
| Route and baseline smoke                       |                    9 |    9 |    0 |       0 |
| Field, validation, persistence, and edge cases |                  60+ |    0 |    0 |     60+ |

## Route and baseline smoke

| ID    | Page / case                 | Steps and input                 | Expected result                                                                               | Status       | Observed                                                                                                                                                                                          |
| ----- | --------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SM-01 | Dashboard route             | Open `/`                        | Compact dashboard renders, no crash or horizontal overflow                                    | PASS (smoke) | Dashboard rendered with net cash flow, due widget, Monthly/Recent tabs and add action. Responsive overflow was not fully inspected.                                                               |
| SM-02 | Categories route            | Open `/categories`              | Starter categories appear with search and Add controls                                        | PASS         | Food & dining, Transport, Shopping, Housing, Health, Groceries, Income and Personal Care appeared. A pre-existing user category “Custom” also appeared.                                           |
| SM-03 | Category form               | Open Add                        | Editor presents category name, icon/color, budget, type, keyword and save controls            | PASS         | All controls were present; form was closed without saving.                                                                                                                                        |
| SM-04 | Loans empty state           | Open `/loans`                   | No-liability empty state and Add action appear                                                | PASS         | Total liabilities ₹0 and “No loans or cards yet” appeared.                                                                                                                                        |
| SM-05 | Loan form, card mode        | Open Add                        | Institution, card name, last four, balance, limit, due date, autopay and save controls appear | PASS         | Fields and actions were present; form was cancelled.                                                                                                                                              |
| SM-06 | Loan form, installment mode | Select Installment Loan         | Loan name, principal, EMI, due date and save controls replace card-only fields                | PASS         | Correct loan-specific fields appeared; form was cancelled.                                                                                                                                        |
| SM-07 | Budget baseline             | Open `/budget`                  | Month and category budgets render with spend, limit and remaining values                      | PASS         | December 2026 rendered; requested starter limits were visible (Food ₹5,000, Transport ₹5,000, Shopping ₹5,000, Housing ₹25,000, Health ₹5,000, Groceries ₹10,000, Personal Care ₹5,000).          |
| SM-08 | Reports baseline and range  | Open `/reports`, select 12M     | KPI cards and charts render; range changes to 12 months                                       | PASS         | Income ₹0, expenses ₹0, transactions 0, active categories 9; chart labels changed from six months to Jan–Dec. Exports were not triggered.                                                         |
| SM-09 | Settings and login          | Open `/settings`, then `/login` | Preference options and email-link login controls render                                       | PASS         | Light/Dark/Follow mobile, backup destination, automatic backup, offline data and AI categorization controls appeared. Login showed email address and “Email me a sign-in link”; no link was sent. |

## Detailed cases for review / execution

### App shell, navigation, and responsive behavior

| ID     | Test                            | Steps / data                                                                                                                | Expected                                                                           | Status  |
| ------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------- |
| NAV-01 | All routes reachable            | Visit Dashboard, Categories, Transactions, Loans/Cards, Budget, Reports, Settings and Login using navigation and direct URL | Correct page opens and active navigation state matches                             | NOT RUN |
| NAV-02 | Protected routes, local mode    | In local build, open each route directly while signed out                                                                   | Local auth bypass configuration allows intended local access                       | NOT RUN |
| NAV-03 | Protected routes, deployed mode | With `WD_REQUIRE_AUTH=true`, open each protected route signed out                                                           | Redirect to login; after successful authentication return to intended route        | NOT RUN |
| NAV-04 | Back/forward                    | Navigate between pages, use browser back and forward                                                                        | Route and page state stay in sync; no blank screen                                 | NOT RUN |
| NAV-05 | Bottom navigation tap targets   | Tap each icon and label on narrow mobile viewport                                                                           | Entire tab is clickable; correct route opens; labels/icons do not collide          | NOT RUN |
| NAV-06 | Long press / context menu       | Long-press every bottom nav item and drawer link on iOS/Android                                                             | No browser “open in new tab” popup; app remains usable                             | NOT RUN |
| NAV-07 | Safe areas                      | Check notched iPhone and Android gesture-navigation viewport                                                                | Header/footer respect safe areas; content is not covered                           | NOT RUN |
| NAV-08 | Horizontal overflow             | Check every route at 320px, 360px, 390px and 430px CSS widths                                                               | No horizontal scrolling; dialogs fit viewport                                      | NOT RUN |
| NAV-09 | Keyboard and screen reader      | Tab through controls; inspect accessible names and focus order                                                              | Every action has a clear name, visible focus, logical order and keyboard operation | NOT RUN |
| NAV-10 | Reload / offline shell          | Reload each route online, then launch cached shell offline                                                                  | No runtime error; offline indication and data limits are clear                     | NOT RUN |

### Dashboard

| ID      | Test                                 | Steps / data                                                                       | Expected                                                                                                      | Status  |
| ------- | ------------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------- |
| DASH-01 | Empty ledger summary                 | No transactions in selected month                                                  | Donut and net flow show a clear zero/empty state, not NaN or broken chart                                     | NOT RUN |
| DASH-02 | Positive, negative and zero net flow | Add income greater than expenses, expenses greater than income, then equal amounts | Correct sign, amount and chart slices                                                                         | NOT RUN |
| DASH-03 | Month navigation boundaries          | Move previous/next month across year boundary and current month                    | Month/year and category data update correctly; no future-month crash                                          | NOT RUN |
| DASH-04 | Urgent dues empty state              | No liability due                                                                   | Dues widget remains visible during pilot and gives an honest empty state                                      | NOT RUN |
| DASH-05 | Dues carousel                        | 1, 2, 3+ dues; swipe and use both arrows/dots                                      | At most two visible dot indicators; arrows consistently right aligned; item count and active position correct | NOT RUN |
| DASH-06 | Mark due paid                        | Toggle a due to paid and reload                                                    | Due updates consistently with liability; state does not falsely mark unpaid records                           | NOT RUN |
| DASH-07 | Budget alert threshold               | Category spend just below, exactly at, and above budget                            | Alert appears only at/above intended threshold; amount and percentage are correct                             | NOT RUN |
| DASH-08 | Budget alert carousel                | 0, 1, 2 and 3+ exceeded categories; navigate both directions                       | Empty state when none; correct cards and two-dot behavior otherwise                                           | NOT RUN |
| DASH-09 | Monthly category drilldown           | Tap a category with expenses                                                       | Transactions route opens with month, category and Expense selected                                            | NOT RUN |
| DASH-10 | Category without expenses            | Tap a zero-spend category                                                          | Filtered ledger shows a useful no-results message without losing selected category                            | NOT RUN |
| DASH-11 | Monthly/Recent tabs                  | Switch between tabs; populate >20 transactions                                     | Monthly lists category totals; Recent shows latest 20 only                                                    | NOT RUN |
| DASH-12 | Floating Add                         | Open add transaction from dashboard, cancel, then save a valid entry               | Form opens; cancel has no side effect; valid save refreshes dashboard                                         | NOT RUN |

### Categories and category editor

| ID     | Test                        | Steps / data                                                                  | Expected                                                                                 | Status  |
| ------ | --------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------- |
| CAT-01 | Search matching             | Search full name, partial name, mixed case and whitespace                     | Matching categories are returned consistently                                            | NOT RUN |
| CAT-02 | Search empty/no match       | Clear search; search a nonexistent value; clear again                         | Full list returns; empty state is readable; no stale results                             | NOT RUN |
| CAT-03 | Whole category tile         | Tap name, icon, empty tile area and edit affordance                           | Tile opens editor from intended hit areas; edit action works                             | NOT RUN |
| CAT-04 | Edit/New tabs               | Open existing category, select New Category, then Edit Category repeatedly    | Tabs remain switchable and form state follows selected mode                              | NOT RUN |
| CAT-05 | Name validation             | Blank, spaces only, valid name, duplicate case variant, long name and Unicode | Required/duplicate handling is clear; accepted name is saved safely                      | NOT RUN |
| CAT-06 | Icon and color              | Choose each available icon/color; reopen editor                               | Selection is visible and persists after save/reopen                                      | NOT RUN |
| CAT-07 | Budget validation           | Blank, zero, positive decimal, negative, very large value                     | Only valid non-negative supported amount is accepted; formatting is stable               | NOT RUN |
| CAT-08 | Type switching              | Change Expense to Income and back while editing                               | Correct type is saved; category remains available only in matching transaction type      | NOT RUN |
| CAT-09 | Merchant keywords           | Add keyword by Enter, duplicate, comma, remove, blank and long string         | Token behavior is predictable; duplicates/empty values do not corrupt rules              | NOT RUN |
| CAT-10 | Save and cancel             | Save valid new/edit category; cancel another edit                             | Save persists expected fields; cancel leaves stored category unchanged                   | NOT RUN |
| CAT-11 | Archive behavior            | Archive category with no transactions and category with linked transactions   | Confirmation and transaction-history behavior are safe and clear                         | NOT RUN |
| CAT-12 | Modal movement and backdrop | Open/close repeatedly, use Escape/backdrop, scroll editor                     | Sheet slides from bottom, remains styled, and does not trap page scroll or clip controls | NOT RUN |
| CAT-13 | Theme contrast              | Check list, empty state, search, cards and editor in light/dark/system modes  | Text, inputs, icons and boundaries retain accessible contrast                            | NOT RUN |

### Transactions ledger and form

| ID    | Test                     | Steps / data                                                             | Expected                                                                                         | Status       |
| ----- | ------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ------------ |
| TX-01 | Empty ledger             | Open with no records in current month                                    | Correct empty message for selected type/category                                                 | PASS (smoke) |
| TX-02 | Expense/income tabs      | Select Expenses then Income                                              | Tab changes ledger records and empty-state copy; category selection is preserved                 | NOT RUN      |
| TX-03 | Category preservation    | Select a category with expenses and switch to Income                     | Same category stays selected; show matching income or selected-category empty state              | NOT RUN      |
| TX-04 | All categories by type   | Select All categories for each transaction type                          | Category filter lists categories of that type, not a synthetic “Income” option                   | NOT RUN      |
| TX-05 | Search                   | Search merchant/description partial, mixed case, no match, then clear    | Results update and clear restores list                                                           | NOT RUN      |
| TX-06 | Month grouping           | Add records on month boundary and switch month                           | Dates and grouping are correct in local timezone                                                 | NOT RUN      |
| TX-07 | Row click edit           | Tap row body, category icon/name, description and amount                 | Row opens editor; edit/delete buttons remain separate and do not accidentally trigger row action | NOT RUN      |
| TX-08 | Add amount validation    | Blank, 0, negative, 0.01, decimal, large value and precision >2          | Invalid values blocked; currency rounding/storage remains correct                                | NOT RUN      |
| TX-09 | Description validation   | Empty, whitespace, normal, long text and special characters              | Required behavior is clear; text remains escaped and readable                                    | NOT RUN      |
| TX-10 | Category control         | Choose matching category, mismatch type, archived category               | Only valid active categories of current type can be selected                                     | NOT RUN      |
| TX-11 | Date control             | Valid date, today, future, leap day, invalid typed date                  | Valid dates save and display consistently; invalid dates blocked                                 | NOT RUN      |
| TX-12 | Save/cancel              | Save valid expense and income; cancel modified form                      | Saved row appears in correct tab and totals; cancel preserves prior record                       | NOT RUN      |
| TX-13 | Edit/delete              | Change each field; delete and cancel/confirm                             | Edit updates totals; delete has clear confirmation and removes intended row only                 | NOT RUN      |
| TX-14 | Visual alignment         | Compare category icon/name, date, type ribbon, amount and action columns | Text is vertically aligned; amount left aligned; edit/delete have separate column                | NOT RUN      |
| TX-15 | Category drilldown query | Open ledger from dashboard category then reload                          | Category/month filter survives route and reload as designed                                      | NOT RUN      |

### Loans and cards

| ID      | Test                           | Steps / data                                                               | Expected                                                            | Status  |
| ------- | ------------------------------ | -------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------- |
| LOAN-01 | Empty state and sample cleanup | Start with pilot-clean local data, load app                                | No seeded dummy home loan or card is shown                          | PASS    | Startup cleanup ran; the observed HDFC sample loan disappeared and page displayed empty state. |
| LOAN-02 | Add credit card                | Valid institution, name, four digits, balance, limit, due date and autopay | Card saves and displays utilization, next due and autopay state     | NOT RUN |
| LOAN-03 | Last-four validation           | Empty, 3, 4, 5 chars, letters and leading zeros                            | Exactly four numeric digits accepted and preserved                  | NOT RUN |
| LOAN-04 | Card balance/limit bounds      | Zero/negative balance, zero/negative limit, balance over limit, decimals   | Invalid values handled; over-limit state is truthful and not hidden | NOT RUN |
| LOAN-05 | Add installment loan           | Valid lender/name, principal, EMI, due date                                | Loan saves with principal, EMI and next date                        | NOT RUN |
| LOAN-06 | Loan numeric bounds            | Zero/negative principal or EMI; EMI exceeds principal                      | Validation or warning prevents nonsensical values                   | NOT RUN |
| LOAN-07 | Due date boundary              | Today, tomorrow, past date, month end, leap day                            | Due labels and urgency are correct                                  | NOT RUN |
| LOAN-08 | Autopay switch                 | Toggle for card/loan and reload                                            | State is visible, persisted and does not falsely log payment        | NOT RUN |
| LOAN-09 | Log payment                    | Exact balance, partial, zero, negative, and amount above balance           | Valid payment updates balance safely; invalid amount is blocked     | NOT RUN |
| LOAN-10 | Due marked paid                | Mark due paid and verify next-due behavior                                 | Balance/payment state and next date update consistently             | NOT RUN |
| LOAN-11 | Utilization edge               | 0 balance, 0 limit, exact limit and above limit                            | No divide-by-zero; percentages and colors are meaningful            | NOT RUN |
| LOAN-12 | Edit/remove liability          | Edit fields, cancel, confirm deletion if supported                         | User can recover from cancel; only selected liability is removed    | NOT RUN |
| LOAN-13 | Long list and theme            | Many cards/loans in light/dark at narrow width                             | All content remains readable without horizontal overflow            | NOT RUN |

### Budget

| ID     | Test                     | Steps / data                                       | Expected                                                                                              | Status       |
| ------ | ------------------------ | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------ |
| BUD-01 | Starter limits           | Inspect default budget for each requested category | ₹5,000 Food, Transport, Shopping, Health, Personal Care; ₹25,000 Housing; ₹10,000 Groceries           | PASS (smoke) |
| BUD-02 | Edit limit               | Save valid positive and decimal limits; reload     | Limit and remaining amount persist                                                                    | NOT RUN      |
| BUD-03 | Invalid limits           | Blank, zero, negative, very large, non-numeric     | Invalid values rejected or normalized with clear feedback                                             | NOT RUN      |
| BUD-04 | Spend thresholds         | 0%, near 80%, exactly 100%, above 100%             | Progress and exceeded status match intended threshold and labels                                      | NOT RUN      |
| BUD-05 | Month change             | Move between months with differing spend           | Limits and totals correspond to selected month                                                        | NOT RUN      |
| BUD-06 | Category removal/archive | Archive or remove category with existing budget    | No orphaned budget row or misleading total                                                            | NOT RUN      |
| BUD-07 | Contrast and spacing     | Light/dark mode, card title, trend/merchant cards  | Titles readable; Spending Trend and Top Merchants sit outside income/expense card with proper padding | NOT RUN      |

### Reports and exports

| ID     | Test                | Steps / data                                                     | Expected                                                                                         | Status                   |
| ------ | ------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------ |
| REP-01 | KPI empty baseline  | No transactions                                                  | Income, expenses and transaction count are zero; active category count is accurate               | PASS (smoke)             |
| REP-02 | KPI calculations    | Add income, expense, payment, archived category transactions     | Totals include/exclude each type according to product rules                                      | NOT RUN                  |
| REP-03 | 6M/12M toggle       | Toggle repeatedly at month/year boundaries                       | Chart month labels, values and selected state update correctly                                   | PASS (range labels only) |
| REP-04 | Spending trend      | Include sparse months, zero months, refund/negative adjustments  | Trend handles missing/zero/outlier values and aligns with transaction totals                     | NOT RUN                  |
| REP-05 | Top merchants       | Tie totals, empty merchant, same merchant casing, many merchants | Normalization, tie order and displayed count are stable                                          | NOT RUN                  |
| REP-06 | Export JSON         | Export ledger and open output                                    | Valid JSON, correct fields, no unrelated/local secrets                                           | NOT RUN                  |
| REP-07 | Export CSV          | Export and open in spreadsheet                                   | Valid escaping for comma/quote/newline and correct currency/date encoding                        | NOT RUN                  |
| REP-08 | Backup Now          | Trigger backup with each destination selection                   | UI accurately reports unsupported/not-connected services and never claims cloud upload succeeded | NOT RUN                  |
| REP-09 | Chart accessibility | Screen reader/keyboard and narrow screen                         | Useful chart description and no clipped chart or overlapping labels                              | NOT RUN                  |

### Settings and authentication

| ID      | Test                    | Steps / data                                                          | Expected                                                                  | Status       |
| ------- | ----------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------ |
| SET-01  | Appearance options      | Select Light, Dark and Follow mobile; reload                          | Theme updates and persists; system mode follows OS preference changes     | NOT RUN      |
| SET-02  | Theme consistency       | Check each page and every modal in all three modes                    | Inputs, labels, icons, cards and disabled states have readable contrast   | NOT RUN      |
| SET-03  | Backup destination      | Select Cloud backup / This device                                     | Selection is saved; no claim that unconnected cloud sync is active        | NOT RUN      |
| SET-04  | Automatic backup toggle | Toggle on/off and reload                                              | Setting persists and status copy is truthful about current integration    | NOT RUN      |
| SET-05  | Offline data toggle     | Toggle on/off; inspect disconnected behavior                          | Local-only behavior is clear and existing data is not erased unexpectedly | NOT RUN      |
| SET-06  | AI categorization       | Toggle and reload                                                     | UI says service is not connected; no silent external request              | NOT RUN      |
| SET-07  | Removed export setting  | Inspect settings actions                                              | No obsolete export setting button appears                                 | PASS (smoke) |
| AUTH-01 | Login form baseline     | Open `/login` in local development                                    | Email field and sign-in link action render                                | PASS (smoke) |
| AUTH-02 | Email validation        | Blank, malformed, valid address                                       | Invalid input rejected; valid address can request link                    | NOT RUN      |
| AUTH-03 | Firebase not configured | Submit valid email without Firebase env config                        | Clear configuration error; no false “sent” success                        | NOT RUN      |
| AUTH-04 | Firebase configured     | Submit valid email with authorized domain and working Firebase config | One-time link confirmation appears; link can complete on same email       | NOT RUN      |
| AUTH-05 | Link callback errors    | Expired, reused, wrong email and malformed callback URL               | Safe actionable error; no route loop or accidental account exposure       | NOT RUN      |
| AUTH-06 | Direct protected URL    | Open deep link signed out and complete authentication                 | Route guard returns to requested route after valid auth                   | NOT RUN      |

## Defects and follow-up

| ID     | Finding                                                                                                                           | Impact                                                                            | State                                                                                                                                               |
| ------ | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| DEF-01 | A persisted sample `Home loan — HDFC home loan` appeared on the Loans page during the first pass, despite earlier sample cleanup. | A pilot user could see misleading sample debt and a false dashboard due.          | Fixed in the current uncommitted `src/db.ts` startup cleanup using a narrow match on the observed sample record; reload verified Loans empty state. |
| DEF-02 | Full field-boundary, real transaction lifecycle, mobile device, offline, Firebase, and export tests remain outstanding.           | This document is a review plan plus route smoke evidence, not a release sign-off. | Not run in this pass.                                                                                                                               |

## Environment and limitations

- Tested in the already-running local Vite app with desktop Chrome accessibility tree; the product is intended for mobile, so iOS Safari and Android Chrome device checks remain outstanding.
- No transactions or liabilities were saved during this pass. Existing local categories included a `Custom` category; test conclusions about category count are based on the current profile.
- Login submit was not performed, so no email was sent. Export and backup actions were not triggered.
- `package.json` currently contains no automated test command or Playwright/Cypress dependency. This review does not claim automated coverage.
- `pnpm build` was attempted but stopped before typecheck/build: pnpm could not create a project-store symlink (`EPERM`) under the managed Windows sandbox. Build verification remains outstanding.
