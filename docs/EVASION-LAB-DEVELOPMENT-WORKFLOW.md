# Development workflow — Évasion Lab

From the user's decision of 6 December 2026: save each change as a Git commit on evasion-lab-v20. Run lightweight syntax/regression tests on pushes. Build the signed APK only on explicit request using the manual Évasion Lab APK workflow. Preserve package com.evasion.lab, signing identity, existing WebView origin and data keys. Keep version codes monotonic; do not erase or silently migrate user data. Supabase Development migrations are independent of APK compilation and require compatibility with the last installed APK. Stable production untouched.
