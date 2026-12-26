# Engine: motion.js

Page structure: `#stage > #world > everything`. `#world` is what the camera moves. Mark elements that travel on their own (sheets, cards, lists) with `data-moves`, so they get motion blur. CSS transitions and animations are switched off: all motion lives in `draw`.

```js
Motion.clip({
  size: [1440, 1080],      // layout px
  out: [1600, 1200],       // video px, same proportions, even numbers
  duration: 12, fps: 60,
  cursor: {                // desktop. Leave out for touch
    home: [1130, 860],     // where it rests at the start and end
    clicks: [{ t: 1.75, on: '#field', offset: [40, 6], lead: 1.05 }],  // leaves at t - lead
    moves: [{ t: 6.9, to: [1130, 860] }],                              // t is the start of the move
  },
  taps: [{ t: 2.9, on: '#row' }],                                      // touch, instead of cursor
  scrolls: { list: [{ t: 1, by: -390, on: '#view', dur: .28 }] },      // swipe: total distance with momentum
  shots: [{ t: .9, zoom: 2, on: '#card', offset: [0, 60] }, { t: 6.8, zoom: 1 }],
  frames: [{ el: '#bg', src: i => `bg/${String(i).padStart(4, '0')}.jpg`, count: 150, hold: 2 }],  // moving background, looped
  speed: { camera: 6.4, pointerX: 10.5, pointerY: 9 },
  draw(t, m) { /* set every changing style from t */ },
});
```

`on` is a selector or `[x, y]` in layout px. It is measured at the moment it matters, so a row that scrolled or a sheet that opened is found where it really is. The camera never shows past the edge of the world. A moving background should fit the loop: `count * hold / fps` divides the duration evenly.

## Desktop pointer states
The pointer changes by itself, as on a real computer. The engine follows its path, finds the control under it and reads that control's CSS `cursor`:

| CSS on the control | Pointer | While clicking |
|---|---|---|
| none | arrow | arrow dips |
| `cursor: pointer` (buttons, links, tabs, rows, toggles) | hand | hand with the finger pressed down |
| `cursor: text` (fields) | text beam | beam dips |
| `cursor: grab` (sliders, draggable cards) | open hand | closed hand |

The control answers too. While the pointer is over it the engine drives two variables on it from 0 to 1: `--hover` and `--down`. Write the product's own hover and pressed styles with them, since `:hover` and `:active` never fire in a render:
```css
#send { cursor: pointer; background: color-mix(in srgb, color-mix(in srgb, var(--brand), #fff calc(var(--hover, 0) * 11%)), #000 calc(var(--down, 0) * 30%)) }
.link { cursor: pointer; opacity: calc(.7 + .3 * var(--hover, 0)) }
```
If the design has exact hover and pressed colours, mix towards those. Pair with `m.press` for the scale. Give `cursor` to everything that would have it in the live product, not only to what gets clicked. A control that is merely crossed in under .14 s stays quiet. `--check` names a clicked control that forgot its `cursor`. Touch clips have none of this: a finger has no hover.

## Rule of draw
Frames render out of order in several browsers. `draw` must give the same picture for the same `t` whatever ran before: no counters, no `if (first)`, no `Math.random`, no `Date`. Set every property on every call, in both branches.

## Helpers on m
| Helper | Does |
|---|---|
| `m.set(el, {o, x, y, s, blur, clip})` | opacity, move, scale, blur, clip-path. Anything left out returns to normal |
| `m.track(v0, [[t, value], ...], speed)` | spring value through several targets, keeps its velocity |
| `m.prog(start, dur, ease)` | 0 to 1 |
| `m.span(on, off, inDur, outDur)` | 0 to 1 and back |
| `m.press(sel, .97)` | press scale, timed from the clicks or taps on the same selector |
| `m.reveal(sel, {in, out})` | lines rise 12 px with 3 px blur, 40 ms apart. With `out` before `in` it is visible first, leaves and returns, which suits a loop |
| `m.digits(sel, [[0, '$12'], [3.7, '$24']], {align})` | digits pop in one after another |
| `m.type(sel, text, {at, focus, until, blinkUntil})` | typing with a gliding caret |
| `m.scroll(name)` | px offset of a swiped list. The finger is drawn for you and stays glued to it |

`m.press` uses the CSS `scale` property and `m.set` uses `transform`, so both can act on one element.

## Resetting for the loop
Change the interface back while it is hidden: hide the card, then from that time draw the starting state, then bring it in. End the last movement at least 2.2 s before the end of the clip.
