# Expense mobile

Flutter client for the existing Expense website. The connection code comes from
the website’s Connect page. The first implementation keeps the active session
and last loaded snapshot in memory for the lifetime of the app process.

## Android release identity

- Package ID: `com.devvishal12.expense_app`
- Stable release alias: `expense-release`
- Public certificate: `android/expense-release-public.pem`
- Private signing files: `android/signing/expense-release.p12` and
  `android/signing/release.properties`. Both are Git-ignored.

Keep both private files in owner-controlled encrypted storage and restore them
to the same project path in any future build workspace. A fresh workspace or
Git checkout contains the public certificate only. Never post the private key
or password in chat, commit them, or generate a replacement key for an update.
Verify the restored key against the tracked public certificate before release:

```sh
openssl x509 -in android/expense-release-public.pem -noout -fingerprint -sha256
keytool -list -v -keystore android/signing/expense-release.p12 -alias expense-release
```

Build releases with `flutter build apk --release`. Android release builds fail
when the registered signing files are absent. Verify the new APK with
`apksigner verify --print-certs` and keep the same certificate and package ID
while incrementing the build number in `pubspec.yaml`.
