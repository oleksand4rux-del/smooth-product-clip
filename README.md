# smooth-product-clip

A Claude Code skill that turns an interface into a short, smooth, looping product clip. For websites and mobile apps.

| Website: cursor | Mobile app: touch |
|---|---|
| [![Website example](examples/web.webp)](examples/web.mp4) | [![Mobile example](examples/mobile.webp)](examples/mobile.mp4) |

The previews above run at 15 fps. Click one for the real 60 fps video.

## What it does

- Rebuilds your screen as an HTML page where every frame depends only on time
- Moves one camera after the cursor or the finger, with springs that never bounce
- Renders real motion blur from up to 16 sub-frames per frame
- Changes the desktop pointer by itself: arrow, hand, pressed hand, text beam, grab. Controls get hover and pressed states
- Handles taps, swipes with momentum, bottom sheets and screen transitions on phones
- Checks the clip before rendering: cut text, late clicks, soft images, a broken loop
- Writes an mp4 and a webp poster

## Install

macOS, Linux, Git Bash:

```bash
git clone https://github.com/oleksand4rux-del/smooth-product-clip ~/.claude/skills/smooth-product-clip
```

PowerShell:

```powershell
git clone https://github.com/oleksand4rux-del/smooth-product-clip "$HOME\.claude\skills\smooth-product-clip"
```

## Use

In Claude Code, type `/smooth-product-clip` with a Figma link, a screenshot or a path to your code. Or just ask: "animate this screen for my case study".

## Requirements

- Node 22 or newer
- Chrome or Edge
- Python with `pip install av opencv-python numpy`

Rendering runs on your computer.

## Run it without Claude

Copy `assets/motion.js` and `assets/web.html` (or `mobile.html`) into one folder and open the page: it plays live, space pauses, arrows step one frame. Then:

```bash
node scripts/render.mjs clip.html shots
python scripts/assemble.py shots clip.mp4
```

All options are in [references/engine.md](references/engine.md).

## License

[MIT](LICENSE)
