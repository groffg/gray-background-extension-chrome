# Chrome Web Store Listing — Soft Gray Background

> Last Updated: 2026-12-07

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

PRIVACY: Soft Gray Background does not collect, record, transmit, sell, share or otherwise process any user data, under any circumstances. It never reads the text, forms, passwords or content of the pages you visit, never tracks your browsing, has no analytics, and makes no network requests. The only thing it does is change the background color of white areas on the page you are viewing, on your device. Your three preferences (on/off, color, threshold) are the only thing it saves, and they are saved in your own Chrome profile so they follow you between your devices.

Questions or feedback: see the support link on this page, or email garrett.m.groff@gmail.com.

**Category** [REQUIRED]
Accessibility

**Single Purpose** [REQUIRED]
Changes bright white web page backgrounds to a user-selected softer color.

**Primary Language** [REQUIRED]
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | icon128.png (also in store-assets/) |
| Screenshot 1 [REQUIRED] | 1280×800 | ✅ Ready | store-assets/screenshot-1-before-after.png |
| Screenshot 2 [RECOMMENDED] | 1280×800 | ✅ Ready | store-assets/screenshot-2-settings-popup.png |
| Screenshot 3 [RECOMMENDED] | 1280×800 | ✅ Ready | store-assets/screenshot-3-custom-color.png |
| Small Promo Tile [RECOMMENDED] | 440×280 | ✅ Ready | store-assets/promo-tile-440x280.png |

Sources (HTML) for regenerating the images are in store-assets/src/.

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

> **Overt statement:** This extension does not collect, transmit, sell, share or otherwise process any user data under any circumstances. It has no servers, no analytics, no telemetry and makes no network requests. It reads only the computed background *color* of page elements (never text, form fields or other content) and applies a background color locally on the user's device.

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

Accuracy note for the disclosure form: the extension does visually modify the page (background color) locally, and it stores three user *preferences* (on/off, color, threshold), none of which is user data about the person or their browsing. These preferences use `chrome.storage.sync`, which Google syncs between the user's devices. These are not user data about the user's browsing; disclose this in the privacy policy.

### Data Use Certification
- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL** [REQUIRED]
https://github.com/groffg/gray-background-extension-chrome/blob/main/PRIVACY.md
<!-- Source: PRIVACY.md in this repo. Must be live (pushed) before submitting. -->

## Distribution

**Visibility**: Public
**Regions**: All regions

## Developer Info

**Publisher Name** [REQUIRED]
Garrett M. Groff

**Contact Email** [REQUIRED]
garrett.m.groff@gmail.com
<!-- Shown publicly on the listing; must be monitored. -->

**Support URL / Email** [RECOMMENDED]
https://github.com/groffg/gray-background-extension-chrome/

**Homepage URL** [RECOMMENDED]
https://github.com/groffg/gray-background-extension-chrome/

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 1.0.1 | 2026-12-06 | Fix settings save error when dragging the color picker or threshold slider quickly; recolor white backgrounds defined in newer CSS color formats (lab, oklch and others); accept setting changes only from the extension's popup | Draft |
| 1.0.0 | 2026-12-04 | Initial release: recolors white backgrounds; configurable color and threshold | Draft |

## Review Notes

### Known Issues / Limitations
- Does not change background images or gradients.
- Runs in all frames, including cross-origin iframes, but not on pages where Chrome blocks content scripts (such as `chrome://` pages and the Chrome Web Store).
- Broad `<all_urls>` match will get extra reviewer scrutiny; the justification above explains why it is required.

### Rejection History
None yet.
