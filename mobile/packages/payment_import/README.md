# Payment import prototype

This isolated Flutter package has no Android receiver, manifest permissions,
cloud client or access to Expense data. It is not an APK or a release branch.

Run with Flutter stable from this directory.

    flutter pub get
    flutter analyze
    flutter test -r expanded

## Provenance

The unchanged budget_red.dart is from Devvishal12/Expense, flutter-mobile
f679519e916d21cb646d4b95074b361637a27c9d, mobile/lib. Its pubspec reports
1.1.0+2. The branch has heads-up notifications but no identified Paisa chat.
Replace this copy with the verified 1.5.0+7 tracker at integration. No release
identity, package ID or signing certificate has been verified from an APK.

## Scope

- ImportPanel offers manual paste and explicit Personal confirmation. The
  host supplies a local callback. Do not pass the Payment object to sync.
  No share intent, group routing or app navigation is registered.
- parsePayment handles a conservative English subset, numeric DD/MM/YY
  and DD-MM-YYYY dates, IST, and 12-digit reference candidates. The
  heuristic cannot authenticate a sender. Unknown templates, missing dates,
  partial refunds and conflicting references require human reconciliation.
  Date-only drafts have midnight as a placeholder. No inbox or clipboard scan.
- LocalBook is a single-writer fixture store for synthetic tests. It writes
  one account-keyed snapshot by temporary file replacement. References and
  seen IDs stay local. Successful commit precedes alert delivery. A crash
  after commit can lose a popup. The simulator does not implement concurrent
  Android isolates, actual cloud retries, or cross-device conflict handling.
  Never use this file as a replacement for the app's expense database.
- A stable opaque ID is required on retry. Without a shared reference, two
  messages may describe the same payment. Require explicit matching before
  adding another expense. Corrections and undo retain the original seen ID.
  No automatic refund adjustment is attempted.

## Release integration still required

Google Play lists SMS-based money management as an exception subject to
review and approval. See https://support.google.com/googleplay/android-developer/answer/10208820
and https://support.google.com/googleplay/android-developer/answer/9214102 .
Keep restricted permissions out of the merged Play manifest pending approval.
For an eligible release, require disclosure and opt-in, check permission and
account at delivery and commit, and process only new messages. Disable any
receiver on opt-out. Verify real sender templates before enabling automatic saves.

Use the existing ledger transaction for the expense, dedup record, outbox
and alert claim. Keep references out of cloud payloads and backups. Use the
same opaque expense ID for sync replay. Reconcile manual matches before save.
Route newly committed alerts to the foreground heads-up or a permitted
background notification. Verify real permission revocation, month changes,
offline recovery, signed upgrade and existing account data on a device.
