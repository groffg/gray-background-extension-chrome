# Soft Gray (Chrome extension)

Turns bright white web page backgrounds a softer light gray. Works on page backgrounds, table cells, panels and other elements that are white, and leaves dark pages, images and colored areas alone.

## Privacy: no data is collected or processed
**This extension does not collect, transmit, sell, share or otherwise process any user data, under any circumstances.**
- It never reads page text, form fields or passwords. Locally, it looks at the background *color* of elements to decide whether they are white and, if you turn on **Freeze animations**, at images, videos, animations, links around pictures and frame sizes to decide what to pause.
- It has no servers, analytics or telemetry. With **Freeze animations** on, it may ask again for a WebP picture the page already shows, to see whether it moves.
- On the page you are viewing, it changes the background color of white areas, marking each changed element with a `data-sgb-orig` attribute (holding its original inline background color) so it can be restored. With **Freeze animations** on, it also pauses animations and videos, holds the timers of banner-ad frames, grays what it froze, lays a still frame over pictures, and shows a menu when you click something frozen. This all happens on your device.
- The only thing it saves is your settings: gray on/off, color, threshold and freeze on/off, plus, for sites you give their own settings, that site's domain name (for example `example.com`). They are stored in your own Chrome profile via `chrome.storage.sync`, and Chrome may sync them between your devices. No history of the pages you visit is kept.

## Features
- On/off toggle from the toolbar icon (a badge shows when it is on for the current tab)
- **Global** and **This site** tabs: a site's settings override the global ones and cover all its subdomains
- An **About** tab with links to the project page, privacy policy and support
- Choose any replacement color (default light gray `#e5e7eb`)
- Adjustable whiteness threshold: how white (red, green and blue all at least N) an element must be before it is recolored
- Updates live on open tabs; settings sync through your Chrome account

## Freeze animations
Off by default. Turn it on for every site on the **Global** tab, or for one site on **This site**.
- GIFs, endless CSS animations, inline SVG animations, `<marquee>` and muted videos that play by themselves are paused and shown in gray.
- Banner ads (frames in a standard ad size from another site or written by script) are grayed and stopped, including their script-driven animation, about 1.5 seconds after loading. Banner-sized pictures linking to another site are held still too.
- Click (or right-click) anything grayed for a menu: **Unfreeze this**, **Unfreeze this page until reload**, **Always allow animations on** the site, or **Open link**. Shift + right-click gives the browser's own menu.
- Reload pages that were already open after turning it on, so that script-driven banner ads are stopped too.
- Not caught outside banner ads: animated PNG files named `.png`, WebP images that their server does not share with the page (no CORS header), animated CSS background images, and `<canvas>` or script-driven animation. A banner ad in a non-standard size is treated like the rest of the page. Frames holding sign-in or payment fields or a text editor are never treated as ads, but another site's video player or widget in an ad size will be.
- Videos with sound, live calls, and videos you start yourself are left alone.

## Languages
English, Spanish, French, German, Portuguese (Brazil and Portugal), Vietnamese, Chinese (Simplified and Traditional), Korean and Japanese. Chrome picks the one matching your browser's language automatically; other languages get English. To add one, copy `_locales/en/messages.json` to `_locales/<code>/` and translate it.

## Install (unpacked)
1. Clone or download this repo.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Pin the extension and click its icon to open the settings.

## Site settings
The **This site** tab saves settings for the current site's domain, so settings made on `docs.example.com` apply to `example.com` and every subdomain. Each of the three settings follows the global value until you change it here; **Use global** undoes one, and **Remove all settings for this site** undoes them all. Embedded frames follow the site of the page they are in.

The domain is the last two parts of the address (`yahoo.com`), or three for country addresses such as `yahoo.co.uk`. This is a rule of thumb, so on some shared hosting domains, such as `github.io`, one setting covers every site hosted there.

## Files
- `manifest.json`: Manifest V3 configuration
- `content.js`: finds white elements and recolors them
- `freeze.js`: freezes animations and shows the click menu
- `hold.js`: holds a banner ad's timers (runs in the page's own world, in frames only, and is loaded only while Freeze animations is on somewhere)
- `popup.html` / `popup.js`: settings panel
- `site.js`: finds the current site's domain
- `background.js`: toolbar badge and saving settings
- `_locales/`: the name, description and settings panel text in each language

Full policy: [PRIVACY.md](PRIVACY.md)

## Support
Issues and questions: https://github.com/groffg/gray-background-extension-chrome/issues, or email garrett.m.groff@gmail.com

## License
MIT
