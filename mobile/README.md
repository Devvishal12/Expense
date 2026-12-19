# Expense · mobile

A local Flutter ledger for Android and iOS. The app starts with an empty Personal book and three zero-balance accounts. The screenshots use test fixtures.

![Mobile screens](screens.png)

## Run

Use Flutter 3.29.3, a configured Android emulator or an iOS simulator on macOS, and run these commands inside mobile.

```sh
flutter pub get
flutter test
flutter run
```

## Walkthrough

- **Records** shows your income, personal payments and transfers for the selected month. Use + to enter a calculation such as 1250+50. Choose the account, book, category and date, then save. Tap a record to review or delete it.
- **Books** lets you create Family, Trip, Recurring and Collection books. Add member names separated by commas. They are labels on this device. On Family and Trip expenses choose the payer and select who shares equally. The first selected members take any extra paise. Record settlement suggests one payment at a time. Mark it paid after the actual payment. This never moves money.
- **Collection** shows gross contributions against an all-time target. Choose Income and a contributor. Your own entries affect your wallet, other people's entries do not. For **Recurring**, advance to the following month and tap Repeat on a previous expense to post it on the first day. This is manual.
- **Analysis** has a weekly, monthly and trailing-year chart. The calendar, category breakdown and six-slide Money Wrapped use personal payments for the selected month. Transfers and settlements are excluded from spending.
- **Budgets** lets you tap a category icon to edit its monthly limit across months. **Accounts** shows current balances including transfers and recorded settlements. Add accounts with opening balances. Negative balances are allowed.
- The globe is a decorative Natural Earth public-domain land rendering. No location is collected. Inter is bundled under the SIL Open Font License in assets/OFL.txt.

## Data and scope

INR amounts are stored as integer paise. The app writes a local JSON snapshot in the application support directory via temporary file and rename. No app-level encryption, online accounts, invitations, remote backup, server sync, scheduled jobs or payment processing are included. Uninstalling may remove records. Use test data until device security and backup requirements are addressed.

Regenerate the screen captures with `flutter test test/mobile_test.dart --dart-define=PREVIEW=true --update-goldens`.

## Web

Run bash vercel-build.sh from mobile and serve build/web at the domain root. Vercel uses the flutter-mobile branch with mobile as its project root. The browser uses localStorage per origin and profile. Clearing site data removes records. In case of simultaneous edits, reload the older tab before saving. Native builds keep their original device storage.
