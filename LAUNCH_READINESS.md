# Quick Plates UK launch readiness

Target: January 2027, subject to testing and approvals. Not launch-ready.

## 13 December 2026 — cache repair
- Commit ca0ef6b1febdfede3c3d95653d61cd0068b61983: service worker now recognises query-versioned app.js in its fetch allowlist; cache bumped to v17-cache-fix. No recipe, app or photo files edited.
- Re-fetched committed source; checked allowlist predicate for app.js?v=16, recipes.js and styles.css (accepted), unrelated.js (rejected). Browser/offline and deployment tests not performed.
- Existing index references app.js?v=16; existing delivery UI retained by leaving app.js untouched.

## 13 December 2026 — home screen
- Commits 93c3937, d690d7a, a63d787, 4fa82bd: four customer journeys added, responsive layout, budget/quick shortcuts reset stale filters and focus results, cache v18.
- Re-fetched source checks: {"fourChoices":true,"handler":true,"filterDefinitions":true,"cache":true,"photo199":true,"delivery":true}. Static checks only; no browser, deployment or device tests performed. Existing photo 199 and delivery handler still present. Recipe data not edited.
- Used existing 20-minute and £1.50 filters rather than inventing new thresholds; estimates labelled. Small additive changes made on main for testability.

## 13 December 2026 — recipe quantity audit, batch 1
- Commit e0b8f70a7b3be577995564e63d770d38e65e9a37: clarified fixed liquid amounts as per serving in recipes 152, 159, 178, 181, 189, 195, 198, 204, 206, 213; corrected ambiguous double-stock wording in 195. No ingredient amounts, photos, IDs, tags or other fields changed in the pre-commit comparison.
- Re-fetched main: 200 recipes, 200 unique IDs; all ten revised methods contain per-serving guidance: true. Initial structural audit found no missing names, ingredients, methods or nonpositive price/time; 121 recipes meet each existing budget (≤£1.50) and quick (≤20 min) filter independently. No obvious milk/cheese/egg/butter/yoghurt/honey ingredient keys in vegan-tagged recipes; this is not an allergen or dietary certification.
- Reviewed meat/fish cooking instructions by source inspection. Further work: standardise UK temperature/holding-time guidance (including poultry/mince), verify stock preparation, cooked rice storage, canned versus dried beans, allergens and ingredient substitutions; review earlier recipes for fixed method quantities and test scaling at 1, 2, 4 and 8 servings. No physical cooking, browser, deployment or device tests performed. Photo workstream untouched except shared recipe file edited with fresh SHA and exact method-only replacements.

## 13 December 2026 — recipe safety audit, batch 2
- Commit d8d7cd6fe1f18ef1fd24a73679bcfa658796c5a9: clarified 75°C for 30 seconds cooking guidance in 15 poultry, sausage and mince recipes (IDs 143, 153, 156, 164, 165, 169, 172, 174, 175, 178, 181, 184, 187, 206, 210); added raw-meat hygiene guidance where applicable. Used existing UK-style guidance already present in recipe 87; independent source verification and broader safety review still pending.
- Pre-write JSON comparison confirmed only steps changed, preserving all other fields including photo credits; 200 recipes and unique IDs. Re-fetched main: 200 recipes, 200 unique IDs; all 15 target methods contain temperature and holding time: true. No physical cooking, browser or deployment tests. Remaining: earlier meat recipes, rice storage, fish, beans, allergens and portion tests. No cache changes; recipe update delivery remains to be tested.

## 13 December 2026 — beta acceptance and installation protocol
Source inspection: index.html contains four journeys and manifest link; app.js persists device data under gc_ keys, has clipboard fallbacks, delivery modes and HTTPS service-worker registration; sw.js v18 precaches the shell. No app or image files changed.

Beta URL: https://df9cmwp9vt-dotcom.github.io/Grub-Club/ (deployment not verified). Record date, commit, device/OS/browser, viewport, actual result, screenshot and severity. All cases below are NOT RUN.

| ID | Test | Expected |
|---|---|---|
| B01 | iOS Safari, Android Chrome, desktop at 320–430px and wider | Four choices readable; no overflow |
| B02 | Each home choice after conflicting filters | Pantry/planner open; budget/quick reset filters |
| B03 | Search chicken, curry powder, garlic, rice; refresh pantry | Relevant matches and persisted ingredients |
| B04 | Servings 1/2/4/8 and cooking mode | Quantities scale; safety temperatures/times unchanged |
| B05 | Missing/all ingredients, tick and copy shopping list | Correct exclusions, combined units, clipboard fallback |
| B06 | Delivery missing/all and retailer link | Correct list; no purchase initiated |
| B07 | Plan meals, save favourites, reload | State persists without duplication |
| B08 | All 200 IDs; compare cards/details | No missing recipes; correct photos/credits; record placeholders |
| B09 | Online load, worker activation, offline reload | Shell/local recipes work; external services may fail |
| B10 | Install, reopen, deploy newer version | Correct icon/name; updated assets; retained data |
| B11 | Keyboard, screen reader, 200% zoom | Labelled controls, visible focus, dismissible dialogs |
| B12 | Slow network, cold/warm loads | No core failures; measure LCP and CLS (targets 2.5s and 0.1) |
| B13 | Share recipe to fresh browser; crawl inspection | Direct recipe link and unique metadata; implementation pending |
| B14 | Notices and network requests | Approved disclosures; no unapproved tracking/ads/payments |

Installation: iPhone Safari > Share > Add to Home Screen; Android Chrome > menu > Install app or Add to Home screen if offered. Desktop Chrome/Edge may offer installation in address bar/menu. Browser use remains available. Menu wording varies; verify on real devices. Do not clear site data without warning: pantry, favourites, plan and shopping list are device-local. External services may not work offline.

Release gate: zero unresolved critical/high defects (food safety, data loss, broken core journeys, unlicensed images, privacy or commercial hosting); document other defects and owner acceptance. Suggested beta cohort 5–10 mixed-device testers including students, families and budget-conscious cooks; no personal data needed in defect reports. No recruitment or outreach performed. Remaining: execute tests, sharing/searchable pages, recipe/photo audits, commercial/legal work and marketing.


## 13 December 2026 — UK disclosure drafts (not approved)
Source inspection: app.js uses gc_ localStorage, clipboard/prompt for shopping lists, Tesco and Sainsbury’s links with empty affiliateUrl fields, YouTube watch links, Wikimedia images and HTTPS service worker registration. No obvious tracking calls in index.html or kitchen.js. Network traffic and hosting retention not tested.

**Draft privacy notice:** Quick Plates is operated by [legal operator and contact]. Your pantry, saved recipes, meal plan and shopping list are stored in your browser. Clearing site data removes these choices. No Quick Plates account is currently required. Our hosting provider [name] may process IP addresses and request logs for delivery and security. External image providers receive technical request information. Retailer and video destinations have their own privacy policies. Copying a shopping list places it on your device clipboard; you decide where to paste it.

Before publication complete controller identity, purposes, lawful bases, recipients, retention, international transfers and safeguards, applicable data rights, ICO complaint route and effective date. Verify network requests, hosting logs and processor terms. Assess UK GDPR and PECR separately; document strictly necessary storage rationale and obtain consent before non-exempt storage/access. Assess children's privacy applicability before student marketing. No tracking activation authorised.

**Draft terms:** Quick Plates provides recipe ideas, estimated ingredient costs and cooking times, meal planning and shopping assistance. Estimates vary by retailer, pack size, season and portion. Check ingredient labels for allergens and dietary suitability and follow safe cooking and storage instructions. Photos may show serving suggestions. Retailers independently handle prices, availability, orders, delivery and refunds. Quick Plates does not fulfil grocery orders. Nothing in these terms restricts statutory consumer rights or liability that cannot lawfully be excluded. [Insert operator identity, contact, complaints process and effective date.] Separate paid-service terms required if introduced.

**Draft affiliate disclosure:** Current proposed wording, subject to verification: “Shopping links take you to external retailers. Quick Plates does not currently receive commission through these links.” Future wording only after approval: “Ad – affiliate link. Quick Plates may earn a commission if you buy through this link.” Label affected links before interaction; do not rely solely on footer disclosure. No agreements or tracking enabled.

Official review starting points (not freshly retrieved): https://ico.org.uk/for-organisations/ ; https://www.asa.org.uk/ ; https://www.gov.uk/consumer-protection-rights . Proposed minimal-data launch without accounts or tracking until separately approved. Legal review and current guidance verification outstanding. No live policy or application code changed.


## 13 December 2026 — commercial hosting migration
Verified GitHub Pages commercial restrictions: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits . Keep GitHub as source control, not commercial hosting. Cloudflare's Pages documentation (https://developers.cloudflare.com/pages/, updated 28 November 2026) recommends Workers for new static sites. Investigate Workers static assets first, subject to commercial terms, costs, privacy/DPA and owner approval; not a verified commercial plan.
Source inspection: manifest scope/start_url and service worker registration are relative; app supports recipe/view query parameters; index.html has absolute GitHub Pages social preview image URL. Browser storage uses gc_ keys and is origin-specific: changing domain will not automatically transfer pantry, favourites, plan or shopping data. Implement optional tested export/import or warn beta testers explicitly.
Owner steps after brand clearance:
1. Choose legal operator and domain; check trademarks and renewal costs before purchase.
2. Review provider terms, commercial eligibility, limits, costs, privacy and billing; create account and enable MFA yourself. Candidate docs: https://developers.cloudflare.com/workers/static-assets/ .
3. Connect only Grub-Club with minimum permissions; stage first. Prepare explicit static output directory containing HTML, JS, CSS, fonts, icons, manifest, images and approved notices only; exclude internal notes, credentials and .git. No backend required for inspected client-side features.
4. Verify HTTPS, shell file status/MIME, service worker scope, offline reload, direct recipe links, all 200 recipes, credits, pantry/planner/shopping/delivery and installation. Fix absolute social preview URL and other old-host references. Verify no unapproved tracking and cache updates on installed clients.
5. Add approved domain via provider dashboard; preserve mail DNS records, verify certificate and canonical redirects. Repeat beta tests on final domain; publish approved notices before separately approved monetisation.
6. Retain known-good commit/deployment for rollback; verify service worker after rollback. Keep old beta link noncommercial and explain saved-data implications before redirecting.
Evidence: inspected main index.html, app.js, manifest.webmanifest and sw.js. Source inspection only; no deployment, DNS, account, purchase or browser tests. No application, recipe or photo edits. Provider selection, domain clearance, export/import, staging and production tests remain open.

## 14 December 2026 — launch marketing pack (draft, not published)
Positioning: Quick Plates — Good food, small budget. Primary audiences: UK students, busy households and people looking to use cupboard ingredients. Keep the existing red/blue identity and current tagline pending brand clearance; do not imply supermarket partnerships, verified savings or nutritional certification.
Landing copy: “Not sure what to cook? Find meal ideas using ingredients you already have, discover quick and budget-friendly recipes, and plan your week with a shopping list. Start with what’s in your kitchen.”
Beta invitation (private, after owner approval): “I’m testing Quick Plates, a new UK recipe finder and meal planner. Could you try it on your phone, add a few ingredients, choose a recipe and build a shopping list? Tell me what worked, what was confusing and whether anything broke. Please don’t include personal information in screenshots.” Use the beta URL above only after deployment verification.
Public launch post (hold until release gate): “What’s cooking today? Quick Plates helps you find meals from your cupboard, explore recipes estimated at £1.50 or less per serving, discover meals listed at 20 minutes or less, and plan your week. Explore Quick Plates at [approved commercial URL]. Costs and times are estimates.”
15-second vertical video storyboard: 0–3s cupboard ingredients and “What can I cook?”; 3–7s screen recording of pantry entry and matching recipes; 7–11s open recipe and adjust servings; 11–15s show shopping list and approved URL. Use real app recordings and only cleared food imagery; captions throughout. Do not depict automatic retailer basket transfer.
Proposed organic launch sequence: week before launch, private beta and fix defects; launch day, one demo video and one explanatory post; days 2–7, budget recipe, pantry challenge and meal planning demo; week 2, review feedback and prioritise fixes. Suggested channels Instagram, TikTok and Facebook; no accounts created, posts scheduled or outreach performed.
Measurement plan: initially record voluntary beta feedback, completed test cases, reported defects and aggregate hosting metrics only if privacy review permits. Later consider consent-compliant measurement of recipe opens, pantry searches and repeat visits; no tracking enabled. No revenue or conversion forecasts without traffic evidence.
Asset checklist: existing quick-plates-share.png, icon.svg, app-192.png and app-512.png are present in main; visual quality, rights and social preview rendering not verified. Capture mobile screenshots only after beta checks; avoid unresolved recipe photos and obtain permission for any third-party imagery. Replace GitHub Pages URL with approved commercial domain before publication.
Evidence: inspected main index.html and app.js; four home journeys, estimated thresholds, pantry, planning, shopping and delivery UI present. Existing recipe deep-link parsing exists but share control and individual searchable pages remain outstanding. Photo code currently contains six explicit Wikimedia image/credit cases (162, 164, 186, 193, 199, 200); no sourcing duplicated or rights independently reverified in this batch. No app, recipe or photo files changed. Marketing copy reviewed against source labels; no browser, deployment, audience or campaign tests performed. Owner approval, brand clearance, commercial URL, photo rights and release gate remain prerequisites.

## 14 December 2026 — recipe link sharing
- App commit 38c6d9895b1c34cc45796a978cf08b2ba79e88cb adds a Share recipe link button and clipboard/prompt fallback. Uses current origin/path and existing recipe query parameter; removes unrelated query/hash values so pantry or planner state is not shared. Chose copy-link rather than native share sheet for minimal change.
- Cache commit 7369cac5612215ac5bb527c56f291fcdff7b3f69 bumps worker cache to v19-share; existing app.js query version retained because worker refreshes it network-first.
- Re-fetched main and confirmed button, handler, existing deep-link parser, delivery handler and photo 199 branch present; worker content exactly matches intended update. Recipe file not edited. URL execution test could not run in connector environment (URL global unavailable); browser, clipboard, deployment, offline and full regression tests not performed. No photo sourcing or image changes intended.
- Remaining: B13 test copied link in clean browser and clipboard-denied fallback, verify all 200 IDs and mobile layout, implement searchable static recipe pages and metadata separately. No commercial activation.

## 14 December 2026 — recipe safety audit, batch 3
- Recipe commit 4f2da692fb33f4c462e00efd8b187a2201dcdb47 updates leftover-rice notes in IDs 3, 19, 22 and 30: prompt chilling, 24-hour refrigerated limit and single thorough reheat. Preserved chicken hygiene warnings.
- Verified FSA consumer guidance on 14 December: https://www.food.gov.uk/print/pdf/node/4286#page=2 ; also independently confirmed the 75°C/30-second combination used in batch 2 against https://www.food.gov.uk/safety-hygiene/cooking-your-food?ContensisTextOnly=true .
- Parsed current recipe array and inspected rice/kidney bean entries. Pre-write comparison proved all fields except the four intended notes unchanged; 200 recipes and 200 unique IDs. Re-fetched committed recipe file and verified exact content and count. No app, image or worker edits; current worker refreshes recipes network-first. No browser, deployment, offline or cooking tests performed.
- Remaining: extend rice storage notes to other rice dishes, review canned/dried bean ambiguity, earlier poultry/mince, frozen vegetables and allergens; verify note visibility and portion scaling in beta. No image sourcing duplicated.

## 14 December 2026 — recipe safety audit, batch 4
- Recipe commit 431f2d2814added307b61892b505971c4a045b2b clarifies canned, drained weights for previously ambiguous kidney beans, butter beans and chickpeas in 17 recipes (8, 14, 16, 20, 140, 145, 147, 157, 163, 173, 186, 190, 197, 201, 203, 205, 213). Existing methods already call for drained or canned legumes; chose ready-cooked canned products rather than introducing dried-bean preparation or changing quantities.
- Fresh SHA used; parsed pre-write comparison confirmed only intended ingredient value strings changed, 200 recipes and 200 unique IDs. Re-fetched main and verified exact committed content and count. Ingredient keys, numerical amounts, methods, photo fields and application files unchanged. No independent new food safety source retrieved this batch; existing kidney-bean warnings retained.
- Remaining: verify quantity parser and shopping-list aggregation handle the added descriptors at 1/2/4/8 servings; browser, cooking, deployment and cache tests not performed. Audit other legumes, rice and earlier poultry/mince. No photo sourcing or edits.

## 14 December 2026 — recipe safety audit, batch 5
- Recipe commit 42b42d93318e6cbcbcfdc51b7d1a5bc7ef176c76 adds leftover rice guidance to 24 further dishes (8, 16, 53, 55, 60, 67, 81, 87, 102, 106, 110, 141, 143, 144, 161, 164, 165, 166, 168, 170, 179, 187, 189, 200). Cool ideally within one hour, refrigerate, eat within 24 hours, reheat only once until steaming hot throughout. Reused FSA guidance verified in batch 3; no fresh external retrieval this batch. Excluded rice noodles from this rice-specific pass.
- Fresh SHA used. Parsed before/after comparison checked every field against expected values: only notes changed, existing warnings retained, 200 recipes and 200 unique IDs. Re-fetched committed recipe source and confirmed exact content match. No image, method, ingredient, app or cache edits.
- Remaining: review earlier poultry/mince, frozen vegetables, allergens and quantity scaling; verify notes visible in browser, cache refresh and actual cooking. No browser, deployment or physical cooking tests performed. Photo workstream untouched.

## 14 December 2026 — recipe safety audit, batch 6
- Recipe commit 18822404141aba91ae3ad6ba6087ff7e9093b831: standardised 75°C at the centre for 30 seconds in 25 earlier poultry, sausage and mince recipes (21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 77, 78, 79, 80, 81, 82, 102, 104, 111, 119, 126, 132, 141). Existing recipe 87 already contains this guidance. Used FSA guidance verified in batch 3; no fresh external retrieval.
- Fresh blob SHA used; exact unique step replacements and parsed comparison confirmed only intended steps changed, 200 recipes and 200 unique IDs. Re-fetched main and confirmed exact content match. No photo, ingredient, note, app or cache edits. No browser, deployment or physical cooking tests performed.
- Remaining: raw meat hygiene consistency, frozen vegetables, allergens, quantity scaling and note visibility; verify cache refresh and actual cooking. Photo sourcing untouched.

## 14 December 2026 — Quick Plates Family scope and acceptance gates
- Approved scope: optional account-free sharing from recipe (all/missing, scaled servings), current shopping list (all/still to buy), and next seven days (consolidated all/missing). Preview before sharing; native share with copy, email and WhatsApp alternatives. Retailer links are ordinary shopping destinations, not cart transfer; recipient selects products and pays retailer directly. Do not send automatically or expose pantry data beyond selected list.
- Inspected app.js and kitchen.js: existing missingItems, updateSource, combine, dates and dateKey support aggregation; existing shopPlan mutates shopping state, so family preview must use a fresh list instead. Existing combine selects first quantity alternative; disclose this and test mixed units, cupboard basics, optional seasonings and scaling. Existing app is browser-local, not an authenticated service.
- Implementation attempt stopped before write because individual contents fetch returned raw JavaScript rather than JSON metadata. Use root directory listing for fresh blob SHA, then fetch raw source and validate unique edit anchors. No app commit or functional tests in this batch.
- Secure linked accounts: separate backend with managed authentication, verified identities, expiring single-use invitation tokens stored hashed, explicit acceptance and revocation, server-enforced membership and resource permissions. Parent may link multiple students, each with independent consent. Default deny; share only selected plans/requests, not full pantry, account or other students' data. Grocery requests have pending/approved/declined/cancelled states, server-side authorisation and audit trail; approval is not payment. Optional budgets are advisory until a verified checkout integration exists. Test cross-account access denial, expired/replayed invites, revocation, deletion, concurrent requests and consent withdrawal. No simulated accounts in localStorage.
- Proposed £3.99/month Family tier, not final pricing. Parent messaging: “Help with the weekly shop, without taking over their kitchen.” Keep core recipes and basic sharing accessible; proposed paid tier for secure linked planning and approvals, subject to demand, costs and owner approval. Retailer checkout remains direct; API, affiliate eligibility and attribution require verified partner terms. Payment provider, subscription cancellation/refunds, UK privacy/children's assessment, data retention and backend hosting require review before activation.
- [ ] Implement account-free sharing and test recipe, shopping and weekly lists at 1/2/4/8 servings, empty lists, duplicates, mixed units, native share cancellation, clipboard denial, email/WhatsApp encoding, mobile layout, no mutation and retailer navigation.
- [ ] Design and implement secure linked accounts on a separate branch after backend selection; no live accounts, payments, tracking or external agreements without approval.
- [ ] Add Family privacy/terms, parent marketing, retailer workflow and provisional pricing to handover. All Family functional/security tests NOT RUN.

## 14 December 2026 — Family sharing source verification and logic tests
- Confirmed main contains Family sharing in recipe, weekly planner and shopping list; app commit 21cfac74b5f0c252178b7a2adfc961148ad2056f and worker commit 893a54303858e7c88df79fafd82496231a4e4ab8 reported in prior run. Current app blob 5fd60d29ff3e5f8a65ff3e0446135040b8dd66c9; worker cache v20-family.
- Executed actual fetched recipes.js, kitchen.js and extracted familyRows function in a JavaScript isolate with synthetic state: 1,605 assertions passed, zero failed. Includes 200 unique recipe IDs, nonempty all-ingredient rows and empty missing rows with fully stocked pantry for every recipe at 1/2/4/8 servings (1,600 assertions), two-day repeated recipe aggregation, state immutability, shopping all and still-to-buy filtering. Weekly example: 400 g pasta, 800 g tinned tomatoes, 100 g cheese, salt and oil as needed; shopping example 100 g + 200 g rice = 300 g. This is logic testing, not browser testing or validation of nutritional/physical quantity correctness.
- Source review confirms native share cancellation handling, clipboard/prompt fallback, encoded email/WhatsApp links and ordinary retailer destinations. These paths were not executed. Mobile layout, real sharing, mixed-unit and alternative quantity correctness, deployment, cache refresh, and complete regression suite remain open. No account backend exists; secure linked accounts remain gated on backend selection and owner approval of external services.
- No application, recipe, photo or cache changes this batch; no commercial activation. Next: test actual UI and quantity edge cases; prepare backend schema and access-control tests separately.

## Remaining checklist
- [ ] Four-choice home screen implemented; mobile and functional browser verification pending; preserve all 200 recipes and pantry/planner/shopping/delivery.
- [ ] Recipe safety, quantity and discovery audit; budget, quick, family and healthy categories.
- [ ] Sharing and searchable recipe pages.
- [ ] Browser, offline, performance and installation tests/guidance.
- [ ] Photo rights audit; separate photo workstream owns image sourcing and edits. Do not overwrite its changes.
- [ ] Branding, UK privacy/terms/affiliate draft disclosures.
- [ ] Commercial hosting migration guide, preliminary brand/domain checks.
- [ ] Verify current advertising and affiliate opportunities; prepare applications, no submission.
- [ ] Marketing pack and beta test checklist.
- [ ] Handover with verified tests, unresolved issues and owner steps.

## Owner approvals required before launch
Domain and hosting registration, business/legal review, advertising/affiliate/payment accounts and agreements, consent and tracking approval, real-device beta testing. No expenditure or external outreach authorised. Current GitHub Pages site is for testing, not commercial launch.

## 14 December 2026 — quantity inventory and Family backend implementation gate
- Fresh main inspection: app.js blob ef7dd2f00eb1dc72739d4577451a0664201ca36a contains Family preview, native share, cancellation and clipboard fallback. Parsed recipes.js: 200 unique recipes, 803 explicit ingredient quantities. Executed inventory checks: all 803 start with a supported numeric/fraction token; none contain numeric ranges or mixed-number fractions. This is a source inventory, not a full scaling test.
- Quantity findings: recipe 3 has 75 g dry or 180 g cooked rice; preserve both in recipe scaling, use first alternative in consolidated lists with existing warning. 17 canned/drained quantities, 22 canned quantities, 20 boneless quantities and 9 dry quantities must retain descriptors. Current combine groups exact unit strings, so plain grams and drained/cooked/dry grams remain separate; do not silently convert them. Six small-tin quantities and one leaves quantity need pluralisation checks; fractional packs should be displayed as required quantity, not promised retailer pack counts. Next test actual scaling and aggregation across all 803 entries at 1/2/4/8 servings and review aliases for duplicate canonical ingredients.
- Proposed backend implementation contract (not deployed): managed verified-email authentication; profiles keyed by authenticated subject; invitations store token hash, intended recipient, expiry, consumed/revoked timestamp; links store student/parent IDs, accepted consent version, scopes and revoked timestamp; shared plans and grocery requests reference student and link; budget is advisory in GBP minor units. Default-deny server policies must check active link and explicit resource scope on every read/write. Student owns plan; parent may read only explicitly shared snapshots and approve/decline pending requests, not edit pantry or student plan. Multiple students are independent links. Atomic invitation redemption and request transitions; no client-supplied identity trusted. Revocation immediately denies future access; document that previously exported lists cannot be recalled. No payment or retailer credentials stored. Rate-limit invitation and request endpoints; avoid logging tokens or grocery content. Account deletion, retention, privacy notice and age-appropriate design assessment required before launch.
- Acceptance gates: two unrelated students and one parent; verify cross-student denial, unaccepted/expired/replayed invitation denial, revoked link denial, unauthorised approval denial, concurrent approval conflict, deletion and data export. Use isolated synthetic accounts in a local test environment only until provider approval. Proposed £3.99 tier remains provisional; basic sharing stays free in proposed design. No backend provider selected, no accounts or payments activated. No browser/security tests or app/photo edits this batch.

## 14 December 2026 — quantity scaling and consolidation fix
- Executed fetched recipes.js and kitchen.js in a JavaScript isolate. Across 803 ingredient entries including alternatives at 1/2/4/8 servings, 3,216 quantity round-trip checks exposed 18 failures: plural small tins did not normalise, splitting weekly totals. Leaves also failed consolidation in a targeted example. No duplicate canonical ingredient keys within individual recipes.
- Kitchen commit 06b839920578a7e022f46abb02a9ff18b16e777b normalises small/large tins and leaf/leaves and formats singular/plural correctly. Re-ran 3,216 checks with zero failures plus six passing assertions (small tins, leaves, distinct drained weights, fractional leaves, 200 recipes and unique IDs). Re-fetched kitchen.js and verified exact content. Chose to preserve distinct weight descriptors rather than assume equivalence. Tests are logic-only, not physical portion or browser validation.
- No recipe, app or photo changes. Remaining: real-device sharing and cache/deployment verification, broader mixed-unit and food safety audit, secure backend and commercial gates. No commercial activation.
