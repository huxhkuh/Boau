# Site audit 2026-12-20 — no production deploy

- 8 same-site URLs (including robots and duplicate home URL): HTTP 200. No missing local anchor IDs found in scanned HTML.
- 5 external destinations excluding the cross-site finance URL: four HTTP 200; old Point Hostinger preview URL HTTP 502 twice. Official https://pointpt.com/ returned HTTP 200 with title identifying Point fonts. Both Point links in projects.html now use it.
- Production pages include direct Google tag G-P3NSV9BE8Y. GTM-PTPXLBTV's public script responded but wasn't referenced in inspected HTML; no proof of live event collection. Do not add GTM alongside direct GA4 without checking tags.
- New production-host-only script records boau_link_click for navigation, contact CTA, external portfolio links with destination domain, source path and click kind, without query strings or link text. No navigation cancellation, no form/conversion claims. Same event name as complementary Finpress branch, separate GA property.
- Local mock tests run: node --test tests/link-analytics.test.mjs (3 passed). Validate real events in GA DebugView/staging property after confirming settings and consent behavior. Register event custom dimensions link_kind, destination, source_path. For actual leads use confirmed CRM/form success separate from CTA clicks.
- NetFree access unverified. No prod changes.

## Authenticated GA4 and GTM follow-up
- Site property 558085275, stream 16066015939, measurement ID G-P3NSV9BE8Y verified in authenticated Analytics. Active data collection in past 48 hours; enhanced measurement outbound clicks enabled. Home showed approx. 1.2K active users, 2.2K views, 7.9K events and zero key events in 28 days.
- Created and verified event-scoped link_kind, destination, source_path custom dimensions in this exact property on December 20. No live tracker or new key events deployed. Don't sum enhanced measurement clicks with custom clicks.
- GTM-PTPXLBTV belongs to tipimlekalkala.com, not boau.click. No boau.click GTM container listed in authenticated Tag Manager. Retain direct Google tag and avoid duplicate configuration.
- Finpress complementary branch dashboard now has verified property selection for boau.click and בואו חשבון, using disjoint host filters. Cloud Console credentials page inaccessible (403), OAuth setup and API delivery unverified. No code merged or deployed.
