# Quick Plates UK launch readiness

Target: January 2027, subject to testing and approvals. Not launch-ready.

## 13 December 2026 — cache repair
- Commit ca0ef6b1febdfede3c3d95653d61cd0068b61983: service worker now recognises query-versioned app.js in its fetch allowlist; cache bumped to v17-cache-fix. No recipe, app or photo files edited.
- Re-fetched committed source; checked allowlist predicate for app.js?v=16, recipes.js and styles.css (accepted), unrelated.js (rejected). Browser/offline and deployment tests not performed.
- Existing index references app.js?v=16; existing delivery UI retained by leaving app.js untouched.

## Remaining checklist
- [ ] Four-choice home screen and mobile UX; preserve all 200 recipes and pantry/planner/shopping/delivery.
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
