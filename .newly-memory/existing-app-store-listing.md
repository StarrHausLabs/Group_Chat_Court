---
name: existing-app-store-listing
description: iOS uses the existing App Store listing 6852306105 and com.leahbailey.thegroupchatcourt; never switch back
metadata:
  node_type: memory
  type: project
  originSessionId: 31879a74-0592-47e8-90eb-cf6e137e60a3
  modified: 2027-01-02T01:39:42.205Z
---

On 2027-01-02 the owner decided to use her existing App Store listing: Mountain v. Molehill, Apple ID 6852306105, iOS bundle ID `com.leahbailey.thegroupchatcourt`. Don't create a new listing. The Android package stays `com.starrhauslabs.groupchatcourt`.
RevenueCat (proj42938488): the iOS app is `appb298338975` "The Group Chat Court". Its public key starts `appl_DTaf` and is in both `app.json` and `backend/api-service/src/court/purchases.ts`; the two must match. All 11 launch products are attached there.
**Why:** Apple says `com.starrhauslabs.groupchatcourt` is not available on her account. This replaces the 2026-12-31 plan for a new listing.
**How to apply:** never switch the iOS bundle ID or RevenueCat app back (`app125abb52ff` is the unused one), even if an older note or a push setting names the other ID. Send no TestFlight build until she says the products are ready.
