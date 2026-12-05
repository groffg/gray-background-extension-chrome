# Soft Gray Background (Chrome extension)

Turns bright white web page backgrounds a softer light gray. Works on page backgrounds, table cells, panels and other elements that are white, and leaves dark pages, images and colored areas alone.

## Features
- On/off toggle from the toolbar icon (a badge shows when it is on)
- Choose any replacement color (default light gray `#e5e7eb`)
- Adjustable whiteness threshold: how white (red, green and blue all at least N) an element must be before it is recolored
- Updates live on open tabs; settings sync through your Chrome account
- No data collected, no network requests

## Install (unpacked)
1. Clone or download this repo.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select this folder.
4. Pin the extension and click its icon to open the settings.

## Files
- `manifest.json`: Manifest V3 configuration
- `content.js`: finds white elements and recolors them
- `popup.html` / `popup.js`: settings panel
- `background.js`: toolbar badge

## License
MIT
