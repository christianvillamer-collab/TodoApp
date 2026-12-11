# Firebase config files (local only)

This folder is for **local Firebase config files** used by `app.config.js`. Do **not** commit real Firebase config files or service-account keys to this public repo.

## Expected files

Place the files for your Firebase apps/environments here:

```text
firebase/
  google-services-dev.json
  google-services-staging.json
  google-services-prod.json
  GoogleService-Info-Dev.plist
  GoogleService-Info-Staging.plist
  GoogleService-Info-Prod.plist
```

## Notes

- Download these from your own Firebase project (Project settings / Your apps).
- Keep values private; do not paste them into issues, screenshots, or docs.
- If you regenerate Firebase apps/configs, replace the local files and rebuild the native app.
