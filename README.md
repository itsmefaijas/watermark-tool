# Watermark Tool

Put your name, shop name or logo on many photos at once, so product and property photos are not reused without credit. Everything runs in your browser.

**Live demo:** https://itsmefaijas.github.io/watermark-tool/

## Features

- Text watermark (any language, including Arabic and Malayalam) or a logo image
- Nine positions with margin, size as a % of photo width, opacity, angle and soft shadow
- Tiled pattern across the whole photo for stronger protection
- Preview each photo, download one, or download all as a ZIP at full resolution
- Text tokens: `© {year} My Shop · {n}` numbers each photo; also {name} and {date}
- Four font styles, an optional box behind the text, and "pick black or white for each photo" so the mark stays readable on light and dark photos
- Save at full size or shrink to 2560, 1920, 1280 or 1080 px
- Save named styles and reuse them later; remove photos from the batch
- PNG photos stay PNG; others are saved as high-quality JPEG

## Use the maths

```js
const Mark = require('./mark.js');
Mark.place(4000, 3000, 800, 120, 'br', 3); // top-left corner for bottom-right placement
Mark.draw(canvas.getContext('2d'), img, { type: 'text', text: '© My Shop', sizePct: 25, opacity: 0.5 });
```

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
