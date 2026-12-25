# Soft Gray Background (Chrome extension)

Turns bright white web page backgrounds a softer light gray. Works on page backgrounds, table cells, panels and other elements that are white, and leaves dark pages, images and colored areas alone.

## Privacy: no data is collected or processed
**This extension does not collect, transmit, sell, share or otherwise process any user data, under any circumstances.**
- It never reads page text, form fields, passwords or any other page content. It only looks at the background *color* of elements, locally, to decide whether they are white.
- It has no servers, analytics or telemetry, and makes no network requests.
- Its only effect on the page you are viewing is changing the background color of white areas, and marking each changed element with a `data-sgb-orig` attribute (holding its original inline background color) so it can be restored. This all happens on your device.
- The only thing it saves is your three preferences (on/off, color, threshold), stored in your own Chrome profile via `chrome.storage.sync`. Chrome may sync these between your devices; they contain nothing about you or your browsing.

## Features
- On/off toggle from the toolbar icon (a badge shows when it is on)
- Choose any replacement color (default light gray `#e5e7eb`)
- Adjustable whiteness threshold: how white (red, green and blue all at least N) an element must be before it is recolored
- Updates live on open tabs; settings sync through your Chrome account

## Languages
English, Spanish, French, German, Portuguese (Brazil and Portugal), Vietnamese, Chinese (Simplified and Traditional), Korean and Japanese. Chrome picks the one matching your browser's language automatically; other languages get English. To add one, copy `_locales/en/messages.json` to `_locales/<code>/` and translate it.

## Install (unpacked)
1. Clone or download this repo.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Pin the extension and click its icon to open the settings.

## Files
- `manifest.json`: Manifest V3 configuration
- `content.js`: finds white elements and recolors them
- `popup.html` / `popup.js`: settings panel
- `background.js`: toolbar badge and saving settings
- `_locales/`: the name, description and settings panel text in each language

Full policy: [PRIVACY.md](PRIVACY.md)

## Support
Issues and questions: https://github.com/groffg/gray-background-extension-chrome/issues, or email garrett.m.groff@gmail.com

## License
MIT
