# Expense for mobile

Flutter UI prototype for personal spending and family groups. The views below are rendered by Flutter at a 390 × 844 logical viewport.

![Expense app mobile previews](screens.png)

[Add expense](test/preview/Add.png) · [Overview](test/preview/Home.png)

## Run locally

With Flutter 3.29.3 and a configured Android emulator or iOS simulator, open the mobile folder and run

```sh
flutter pub get
flutter test
flutter run
```

The iOS target needs macOS and Xcode. If the Android wrapper is missing, Flutter normally generates it on first run.

Open Transactions and tap + to enter a whole-rupee amount and choose a category. The default visibility is private. Selecting a group simulates sharing in this session. Check Transactions and Personal to see the entry and totals. Tap Money Wrapped and swipe through the six highlights. Groups switches between three sample circles.

## Design notes

The Android and iOS layouts use Material 3 with Inter, a dark canvas (#080809), rounded surfaces (#121214), blue actions (#78AAFF) and mint balances (#73E3BE). Navigation follows the two-row mobile website header. The chart supports weekly, monthly and trailing twelve-month periods. Color is paired with icons and labels. The dotted map is drawn locally from Natural Earth public domain land data. Inter is bundled under the SIL Open Font License in assets/OFL.txt.

All data are fixtures. The calendar uses June 2026 itemized records plus one illustrative aggregate on the 15th of each preceding month from July 2025. Transactions, breakdown and Wrapped show June only. The insights card is a local summary. State resets when the app restarts. No authentication, GPS, real sharing or database calls are included. Before production, replace fixtures with authenticated server endpoints and keep database credentials on the server.

To regenerate screenshots run `flutter test --dart-define=PREVIEW=true --update-goldens`.
