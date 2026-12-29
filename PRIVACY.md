# Privacy Policy for Soft Gray Background

Last updated: 2026-12-28

Soft Gray Background ("the extension") is published by Garrett M. Groff.

## Summary
**The extension does not collect, transmit, sell, share or otherwise process any user data, under any circumstances.** It has no servers, no analytics, no telemetry, no advertising and no third-party services, and it sends nothing anywhere. The one request it can make is described below.

## What the extension does on your device
- On the pages you visit, it checks the computed background *color* of page elements to find ones that are bright white, and changes their background color to the color you chose. This happens entirely on your device.
- If you turn on Freeze animations (off by default), it looks at the page's images (including their addresses, to recognize GIFs), videos and animations in order to pause them, and at frame sizes, frame addresses and links around banner-sized pictures to recognize ads. It draws a still frame of each picture it holds. In banner-ad frames it delays the ad's own scripts' timers. It makes one kind of request: to tell whether a WebP picture moves, it asks for the start of that picture again from the address the page already loaded it from, usually answered by the browser's cache.
- It never reads, copies, stores or sends page text, form fields, passwords, cookies, browsing history or any other page content.
- To apply site settings, it looks at the domain name of the page you are on. When you open the settings panel, it reads the current tab's address to show which site you are changing. It stores a domain name only if you save a setting for that site.
- It does not identify you and does not track you across sites.

## What the extension stores
The extension saves only your settings:
1. Whether the extension is on or off
2. The replacement color you picked
3. The whiteness threshold you picked
4. Whether Freeze animations is on
5. For each site you give its own settings: the site's domain name (for example `example.com`) and the values you chose for it. This shows which sites you have customized.

These are saved with Chrome's `chrome.storage.sync`. They remain in your own Chrome profile, and if you are signed in to Chrome with sync enabled, Chrome may sync them between your devices through your Google account. That syncing is performed by Chrome under Google's privacy policy; the extension's publisher has no access to this data.

## Why the extension needs access to all websites
The extension's purpose is to make whatever site you visit easier on your eyes, by recoloring white backgrounds and, if you choose, freezing animations, so it runs on all pages. Its access is used only for that purpose, as described above.

## Third parties and data sharing
None. No data is collected, so none is shared, sold or disclosed to anyone.

## Retention and your controls
The extension holds no data other than these settings. You can change them at any time in the settings panel, reset the global ones with the Reset button, remove a site's with "Remove all settings for this site" while on that site, or remove everything by uninstalling the extension.

## Changes to this policy
If the extension's practices ever change, this policy will be updated before the change is released, and the date above will be revised. The full history is available in this repository's commit log.

## Contact
Garrett M. Groff, garrett.m.groff@gmail.com
Project page: https://github.com/groffg/gray-background-extension-chrome/
