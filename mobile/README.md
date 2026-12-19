# Expense · mobile

A Flutter ledger with optional website sync on Android and Flutter Web. The app starts with an empty Personal book and three zero-balance accounts. The screenshots use test fixtures.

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
- **Books** lets you create Family, Trip, Recurring and Collection books. Add member names separated by commas. Book members are labels. Only a website group can share an expense with another user. On Family and Trip expenses choose the payer and select who shares equally. The first selected members take any extra paise. Record settlement suggests one payment at a time. Mark it paid after the actual payment. This never moves money.
- **Collection** shows gross contributions against an all-time target. Choose Income and a contributor. Your own entries affect your wallet, other people's entries do not. For **Recurring**, advance to the following month and tap Repeat on a previous expense to post it on the first day. This is manual.
- **Analysis** has a weekly, monthly and trailing-year chart. The calendar, category breakdown and six-slide Money Wrapped use personal payments for the selected month. Transfers and settlements are excluded from spending.
- **Budgets** lets you tap a category icon to edit its monthly limit across months. **Accounts** shows current balances including transfers and recorded settlements. Add accounts with opening balances. Negative balances are allowed.
- The globe is a decorative Natural Earth public-domain land rendering. No location is collected. Inter is bundled under the SIL Open Font License in assets/OFL.txt.

## Data and scope

Use **Sign in → Open website login** and verify the account shown on the website. Generate a one-time code and paste it into the app within three minutes. The token lasts up to seven days, subject to the website session remaining active. The website’s Connect mobile page can disconnect all devices. Flutter Web stores a token in sessionStorage and Android stores it in app-private storage without extra encryption.

Local data uses integer paise, browser localStorage or a native JSON file. Uninstalling or clearing site data can erase local records. Connected mode uses the website API. To migrate, check the email under **Synced** and use **Import local data** once per distinct ledger. Existing website limits take priority. Local copies stay separate. Overlapping record IDs or repeat snapshots are rejected. Review duplicates from different devices before importing.

The open dashboard polls every five seconds and Flutter checks every four seconds outside dialogs and editing screens. Connected edits require a network connection. After a timeout check the ledger before retrying. Older versions of the ledger cannot overwrite a newer one. Deleting a synced personal expense also removes its group shares.

Website expenses default to Personal and Cash. A first personal payment under a missing category creates a website budget equal to that payment unless a limit already exists. Set the limit under Budgets first to choose another value. Other book entries appear under Synced books & accounts on the website. Manage groups on the website. Flutter can view group expenses and share a new payment to a selected group.

Regenerate the screen captures with `flutter test test/mobile_test.dart --dart-define=PREVIEW=true --update-goldens`.

## Web

Run bash vercel-build.sh from mobile and serve build/web at the domain root. Vercel uses the flutter-mobile branch with mobile as its project root. The browser uses localStorage per origin and profile. Clearing site data removes records. In case of simultaneous edits, reload the older tab before saving. Native builds keep their original device storage.
