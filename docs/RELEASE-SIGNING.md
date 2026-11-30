# Release signing for the Android APK

The APK is signed with one permanent key. Android accepts an update only when it is signed with the same key as the installed app. A different key means uninstall first, and uninstalling deletes the wallet on the phone.

The key is never in the repository. It lives in three places: your own computer and backup, and GitHub Secrets (for CI).

## 1. Make the key (on your own computer, once)

You need Java (keytool). Choose two passwords now, and write them down only on paper (see section 3). Use the same password for the keystore and the key; keytool's PKCS12 format needs that.

```
keytool -genkeypair -v -storetype PKCS12 -keystore tazvera-release.jks -alias tazvera -keyalg RSA -keysize 2048 -validity 10000
```

keytool asks for the password, then your name and organisation (any values), then the key password (press Enter to use the same password).

Check the result (it prints the SHA-256 fingerprint of the key; write that fingerprint down too):

```
keytool -list -v -keystore tazvera-release.jks -alias tazvera
```

## 2. Put the key into GitHub Secrets (repository Settings → Secrets and variables → Actions)

Make the base64 text of the keystore (for the secret only; delete this file after pasting it):

- Linux / macOS: `base64 -w0 tazvera-release.jks > tazvera-release.jks.b64`
- Windows (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("tazvera-release.jks")) | Set-Content tazvera-release.jks.b64`

Create these four secrets:

| Secret name | Value |
|---|---|
| `ANDROID_KEYSTORE_B64` | the whole content of `tazvera-release.jks.b64` |
| `ANDROID_KEYSTORE_PASSWORD` | the keystore password |
| `ANDROID_KEY_ALIAS` | `tazvera` |
| `ANDROID_KEY_PASSWORD` | the key password (same as the keystore password) |

Then delete `tazvera-release.jks.b64` from your computer.

## 3. Backup (most important)

If the key is lost, the app can never be updated again. Keep:

1. **The file `tazvera-release.jks`** (the binary keystore, not the `.b64` text). Copy it to at least two places that are not connected to each other, for example a pen drive and a second drive kept elsewhere.
2. **The two passwords and the SHA-256 fingerprint, on paper.** Keep the paper apart from the file.

Never put the passwords or the key in chat, email, a photo, a cloud note, a commit, or an issue. The repository ignores `*.jks` and `*.keystore` files, but that is a safety net, not a backup.

## 4. What the CI does

- Without the four secrets: CI builds only the debug APK, as before.
- With the secrets: CI decodes the key into the runner's temporary folder (deleted at the end of the job), builds `app-release.apk` signed with it, checks the signature with `apksigner`, and uploads the artifact `tazvera-shell-release-apk`.

No step prints a password or the key. The passwords are passed only as environment variables.

## 5. The one-time switch on the phone

The old APK was signed with the debug key, so the phone must be cleared once:

1. **Before uninstalling, back up the wallet**: Settings → Backup, and keep the recovery phrase and backup file safe. Uninstalling deletes the wallet on the phone.
2. Uninstall the old app (`app.tazvera.shell`).
3. Install the signed APK from the release artifact.
4. Restore the wallet (from the recovery phrase or the backup file).

After this, each new APK signed with the same key installs over the old one with no uninstall, and the wallet stays.
