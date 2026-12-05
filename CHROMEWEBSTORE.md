# Chrome Web Store Listing — Soft Gray Background

> Last Updated: 2026-12-04

## Store Listing

**Extension Name** [REQUIRED]
Soft Gray Background

**Short Description** [REQUIRED]
Turns bright white page backgrounds a softer light gray. Choose your own color and how white is white enough.

**Detailed Description** [REQUIRED]
Soft Gray Background makes bright white web pages easier on your eyes by turning white backgrounds a soft light gray.

Turns white page backgrounds, table cells and panels gray on any website, while leaving dark pages, photos, videos and colored areas alone.
Pick any replacement color you like (light gray by default). Set a whiteness threshold to decide how white a background must be before it is changed, so pale theme colors can be kept as they are.
Turn it on or off at any time from the toolbar icon. Changes apply instantly to open tabs, with no page refresh.

How to use: install the extension, click its toolbar icon, and use the checkbox, color picker and slider. Use Reset to return to the defaults.

Privacy: Soft Gray Background does not collect, store or send any information about the pages you visit. Your three settings (on/off, color, threshold) are saved in your Chrome account so they follow you between devices.

Questions or feedback: see the support link on this page.

**Category** [REQUIRED]
Accessibility

**Single Purpose** [REQUIRED]
Changes bright white web page backgrounds to a user-selected softer color.

**Primary Language** [REQUIRED]
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | 🟡 Needs update (placeholder gray square) | icon128.png |
| Screenshot 1 [REQUIRED] | 1280×800 or 640×400 | ⬜ Not created | |
| Screenshot 2 [RECOMMENDED] | 1280×800 or 640×400 | ⬜ Not created | |
| Small Promo Tile [RECOMMENDED] | 440×280 | ⬜ Not created | |

### Screenshot Notes
1. Before/after of the same white page (e.g. an article) side by side.
2. The settings popup open over a page, showing the color picker and threshold slider.
3. A page with table cells/panels that were white, now gray.

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| storage | permissions | Saves the user's three settings (on/off, replacement color, whiteness threshold) so they persist and sync across the user's Chrome devices. No browsing data is stored. |
| `<all_urls>` (content script match) | content_scripts matches | The extension's single purpose is to recolor white backgrounds on whatever site the user visits, so the content script must run on all pages and frames. It only reads the computed background color of elements and sets a background color; it reads no page text, forms or other content and sends nothing off the page. |

<!-- Note: no host_permissions are requested; the all-sites access comes only from the content script match. -->

## Privacy & Data Use

### Data Collection

**Does the extension collect user data?** No

| Data Type | Collected? | Transmitted Off-Device? | Purpose | Shared with Third Parties? |
|-----------|-----------|------------------------|---------|---------------------------|
| Personally identifiable info | No | No | n/a | No |
| Health info | No | No | n/a | No |
| Financial info | No | No | n/a | No |
| Authentication info | No | No | n/a | No |
| Personal communications | No | No | n/a | No |
| Location | No | No | n/a | No |
| Web history | No | No | n/a | No |
| User activity | No | No | n/a | No |
| Website content | No | No | n/a | No |

Note: settings (on/off, color, threshold) use `chrome.storage.sync`, which Google syncs between the user's devices. These are not user data about the user's browsing; disclose this in the privacy policy.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
TODO: host a policy (e.g. GitHub Pages) — see references/webstore/privacy-policy.md in the chrome-extensions skill.

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
TODO

**Contact Email** [REQUIRED]
TODO (shown publicly; must be monitored)

**Support URL / Email** [RECOMMENDED]
TODO (e.g. GitHub Issues page)

**Homepage URL** [RECOMMENDED]
TODO

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.0 | 2026-12-04 | Initial release: recolors white backgrounds; configurable color and threshold | Draft |

## Review Notes

### Known Issues / Limitations
- Does not change background images/gradients or content in cross-origin iframes it cannot access.
- Broad `<all_urls>` match will get extra reviewer scrutiny; the justification above explains why it is required.
- Replace placeholder icons and add screenshots before submitting.

### Rejection History
None yet.
