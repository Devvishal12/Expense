# Expense for mobile

Flutter UI prototype for personal spending and family groups. All six views below are rendered by Flutter at a 390 × 844 logical viewport.

![Expense app mobile previews](screens.png)

## Run locally

With Flutter 3.29.3 and a configured Android emulator or iOS simulator, open the mobile folder and run

```sh
flutter pub get
flutter test
flutter run
```

The iOS target needs macOS and Xcode. If the Android wrapper is missing, Flutter normally generates it on first run.

Tap + to enter a whole-rupee amount and choose a category. The default visibility is private. Selecting a group simulates sharing in this session. Check Activity and Home to see the entry and totals. Tap Money Wrapped and swipe through the three highlights. Groups switches between three sample circles.

## Design notes

The Android and iOS layouts use Material 3 with Inter, a dark canvas (#0B0C10), rounded surfaces (#181A21), blue actions (#96BAFF) and mint balances (#73E3BE). The central add action stays within thumb reach. Color is paired with icons and labels. The dotted map is drawn locally from Natural Earth public domain land data. Inter is bundled under the SIL Open Font License in assets/OFL.txt.

All names, limits, locations and June 2026 entries are fixtures. State resets when the app restarts. No authentication, GPS, real sharing or database calls are included. Before production, replace fixtures with authenticated server endpoints and keep database credentials on the server.

To regenerate screenshots run `flutter test --dart-define=PREVIEW=true --update-goldens`.
