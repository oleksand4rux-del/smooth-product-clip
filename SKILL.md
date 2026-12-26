---
name: smooth-product-clip
description: Creates smooth looping product animation clips of an interface, for websites and mobile apps, in the style of premium screen recordings (Screen Studio look) - the camera glides after the cursor or finger, springs without bounce, real motion blur, 60 fps, rendered to mp4 plus poster. Use whenever the user wants to animate a hero, a screen, a widget, a Figma frame or an app flow for a portfolio, case study, Playground page, landing page, App Store, Dribbble, X or Reels; asks for a product demo video, an app promo, an animated mockup, "плавна анімація", "анімуй сцену", "ролик для кейса", "анімація мобільного застосунку"; or shares a smooth screen recording as a reference. Also use to carry the same motion into live code (CSS, React, SwiftUI, Compose, React Native). Not for small UI polish such as hover states, nor for AI generated video.
---

# Smooth product clip

Turn a static interface into a short looping film of someone using it. The interface is rebuilt as an HTML page whose whole look is a function of time, then captured frame by frame, so motion is exact, motion blur is real and the loop closes.

Reply in the user's language.

## What makes it feel smooth

1. **One camera, not many effects.** The whole picture (background, frame, interface) zooms and moves together. Scaling one card inside a still scene looks like a pop-up, not a camera.
2. **The hand leads, the camera follows.** The pointer starts first, the camera about 0.2 s later. The viewer always knows why the picture moved.
3. **Springs without bounce that add up.** Soft start, fast middle, long settle. A new target adds to the current motion instead of restarting it.
4. **Motion blur from real sub-frames.** Up to 16 moments averaged in linear light. Fast moves stop strobing. A CSS blur filter does not replace it.
5. **Still holds.** After every move the picture rests while the interface does its one thing. Constant motion tires the eye and hides the product.

## Workflow

### 1. Learn what is being shown
Take answers from the conversation and files first. Ask only what changes the result: which screen, which one action it should prove, and where the clip will live. If it is not said, take the main action of the screen and the format from the table, and say so.

| Where | Size | Length |
|---|---|---|
| Portfolio, case study, landing | 1600x1200 (4:3) or 1920x1080 | 8 to 15 s loop |
| X, LinkedIn, Dribbble | 1600x1200, or 1080x1350 | 8 to 15 s |
| Reels, Stories, TikTok | 1080x1920 | 8 to 20 s |

If the clip goes into an existing site, follow that project's own size and naming. App Store previews have strict current rules on size, length and content: look them up before planning.

If the user shares a reference video, study it frame by frame before choosing values: what moves first, how deep the zoom is, how long the holds are, what blurs. Take the motion from it, not its look.

### 2. Get the real interface
Use the user's own screen, copy, icons and font. Do not invent a product or features. From Figma: export icons and complex art as SVG, images at 2x or more, rebuild text and boxes in HTML. From a codebase: reuse its markup and styles. Only a flat screenshot: use it as an image at 3x and lay live elements over the parts that change.

Read [references/scene.md](references/scene.md) when choosing or making the background, the glass frame or the phone.

### 3. Write the story before any code
One action, five to seven beats, each with a time: rest, approach, action, result, return, reset, rest. Every beat needs a reason: where to look, what changed, that it worked. Cut beats that are only pretty. Keep closed loops in mind: the last state equals the first.

### 4. Build the clip
Copy `assets/motion.js` and the closest starter into a work folder:

- `assets/web.html`: website or web app, cursor
- `assets/mobile.html`: phone app, finger, swipe, bottom sheet. Also read [references/mobile.md](references/mobile.md).

Replace the interface, scene, copy and beats. The starters' look is a placeholder and should not survive. On desktop give every control its CSS `cursor` and its hover and pressed look: the pointer then turns into a hand, a pressed hand or a text beam where it should, and the control reacts. An arrow that never changes makes the interface look like a picture. Read [references/engine.md](references/engine.md) for every option and helper, and [references/motion.md](references/motion.md) for values and timing.

The page opened in a browser plays live (space pauses, arrows step a frame). Tell the user they can watch it this way before the render.

### 5. Check before the long render
```
node <skill>/scripts/render.mjs clip.html --check
node <skill>/scripts/render.mjs clip.html look --at 0,1.1,1.8,3.5 && python <skill>/scripts/assemble.py look --sheet sheet.jpg
```
Pick times inside fast moves, at each settled shot, at each click and in the reset. Look at the sheet, then fix:

- a line of text cut by the edge of a close shot
- a caret or selection away from its letters, two texts overlapping while they swap
- the background or grass going soft in the close shot (needs a 2x picture there)
- on desktop, a pointer that stays an arrow over a button or field, or a control with no hover and pressed look
- the pointer or hand resting on the word that matters
- the frame's edge peeking into a close shot as a thin strip

Repeat until the check says ok, or you can say why a warning is fine.

### 6. Render and assemble
Run in the background: about 1 to 3 minutes per 10 s of plain interface, longer with pictures and glass.
```
node <skill>/scripts/render.mjs clip.html shots --workers 3
python <skill>/scripts/assemble.py shots clip.mp4 --max-mb 8
```
It writes the mp4 and `clip-poster.webp`, then reports size, frame count, loop seam and hitches. A listed hitch is a moment to look at: a hard cut in the interface is fine, a jump in the camera is not.

Watch a sheet of the finished clip's fast moments before sending. Keep earlier versions in `v1/`, `v2/` next to the new one, never overwrite one the user liked.

### 7. Hand over
Send the mp4 and poster. Say in a few lines what the clip shows, size and weight, and anything not checked, such as how it looks on the live page. For placing it on a site or in an app, or carrying the motion into live components, read [references/live-code.md](references/live-code.md).

## Requirements
Node 22+, Chrome or Edge, Python with `av opencv-python numpy`. If something is missing, name it and ask before installing. All media stays local; nothing is uploaded.

## Taste
- The scene is whole. Do not crop a hero into a small window: put a frame around it and let the scene continue behind.
- No glow, no flying 3D cards, no confetti, no captions the user did not ask for.
- Zoom 1.8 to 2.1 for a widget on desktop, 1.3 to 1.9 for a phone. Deeper loses the place.
- At most three close shots in 15 s.
- If the user likes the scene and dislikes the motion, change only the motion.
