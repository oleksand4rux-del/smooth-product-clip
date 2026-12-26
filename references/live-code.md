# Clip on a page, and the same motion in live code

## Contents
Video on a site, video in an app, motion on the web, SwiftUI, Compose, React Native, what not to carry over

## Video on a site
```html
<video src="clip.mp4" poster="clip-poster.webp" width="1600" height="1200" autoplay muted loop playsinline preload="metadata" aria-label="What the clip shows"></video>
```
`muted` and `playsinline` are needed for autoplay on phones. Width and height keep the layout still. Pause it off screen, and respect reduced motion:
```js
const v = document.querySelector('video'), calm = matchMedia('(prefers-reduced-motion: reduce)');
if (calm.matches) { v.removeAttribute('autoplay'); v.pause(); v.controls = true }
else new IntersectionObserver(([e]) => e.isIntersecting ? v.play().catch(() => {}) : v.pause(), { threshold: .25 }).observe(v);
```
Follow the project's own media component if it has one. The clip has a single keyframe, which keeps textures calm; if people need to scrub it, encode a second file with `g` set to 60.

## Video in an app
Mute it, loop it without a gap (iOS: `AVQueuePlayer` with `AVPlayerLooper`; Android: Media3 with `REPEAT_MODE_ONE`), show the poster until the first frame, and show only the poster when the system asks for reduced motion.

## Motion on the web
The clip's spring as a CSS easing. Durations: 1.3 s for a camera-like move, .9 s for a sheet, .45 s for ordinary interface parts.
```css
:root { --glide: linear(0, 0.008, 0.046, 0.118, 0.213, 0.319, 0.426, 0.526, 0.616, 0.693, 0.759, 0.813, 0.856, 0.891, 0.918, 0.939, 0.955, 0.968, 0.977, 0.984, 0.989, 0.993, 0.996, 0.998, 1); }
.sheet { transition: transform .9s var(--glide) }
@media (prefers-reduced-motion: reduce) { .sheet { transition: opacity .2s } }
```
For anything the user can interrupt or drag, use a real spring without bounce, which keeps its speed. Motion for React: `transition={{ type: 'spring', visualDuration: .45, bounce: 0 }}`.

## SwiftUI
`.animation(.smooth(duration: 0.45), value: open)` or `.spring(duration: 0.45, bounce: 0)`. Press: a `ButtonStyle` with `scaleEffect(configuration.isPressed ? 0.97 : 1)`. Changing numbers: `.contentTransition(.numericText())`. Check `accessibilityReduceMotion`.

## Compose
`spring(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMediumLow)`. Changing text: `AnimatedContent`. Use the built-in fling for lists and `ModalBottomSheet` for sheets.

## React Native
Reanimated: `withSpring(x, { duration: 450, dampingRatio: 1 })`, run on the UI thread, with `useReducedMotion`. Config names changed between major versions, so check the installed one.

## What not to carry over
The zooming camera, the self-moving pointer and long holds belong to the film. In a live product people move themselves: keep feedback under 300 ms, use native scrolling, and never make them wait for an animation.
