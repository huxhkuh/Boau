# Site audit 2026-12-20 — no production deploy

- 8 same-site URLs (including robots and duplicate home URL): HTTP 200. No missing local anchor IDs found in scanned HTML.
- 5 external destinations excluding the cross-site finance URL: four HTTP 200; old Point Hostinger preview URL HTTP 502 twice. Official https://pointpt.com/ returned HTTP 200 with title identifying Point fonts. Both Point links in projects.html now use it.
- Production pages include direct Google tag G-P3NSV9BE8Y. GTM-PTPXLBTV's public script responded but wasn't referenced in inspected HTML; no proof of live event collection. Do not add GTM alongside direct GA4 without checking tags.
- New production-host-only script records boau_link_click for navigation, contact CTA, external portfolio links with destination domain, source path and click kind, without query strings or link text. No navigation cancellation, no form/conversion claims. Same event name as complementary Finpress branch, separate GA property.
- Local mock tests run: node --test tests/link-analytics.test.mjs (3 passed). Validate real events in GA DebugView/staging property after confirming settings and consent behavior. Register event custom dimensions link_kind, destination, source_path. For actual leads use confirmed CRM/form success separate from CTA clicks.
- NetFree access unverified. No prod changes.
