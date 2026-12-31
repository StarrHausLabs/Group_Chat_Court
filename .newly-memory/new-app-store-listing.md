---
name: new-app-store-listing
description: Owner chose a new App Store Connect listing under com.starrhauslabs.groupchatcourt
metadata:
  type: project
---

On 2026-12-31 the owner chose a new App Store listing with bundle ID com.starrhauslabs.groupchatcourt. Build 16 and earlier went to the old listing (com.leahbailey.thegroupchatcourt, app 6852306105).
**Why:** purchases are set up for the new bundle ID, so prices can't load on the old listing.
**How to apply:** walk her through it one step at a time: create the listing (Deploy tab > Manage > Change Apple settings > Create a new app), attach the App Store key to RevenueCat, create products at existing prices, then a TestFlight build with her go-ahead.
