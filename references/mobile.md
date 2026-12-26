# Phone clips

## What differs from a website
- **A finger, not a cursor.** It exists only around a touch: a soft disc appears .16 s before contact, shrinks on press, fades after. It never hovers or flies between buttons.
- **The list is glued to the finger**, then coasts. Use `scrolls`, never a spring, for swipes. A swipe finger path is short: momentum makes about 70% of the distance.
- **Touches come faster.** No travel time, but leave .8 s or more after a screen changes before the next tap so the eye arrives first.
- **The camera follows the touch**, about .1 s later. The phone fills most of the height already, so zoom 1.3 to 1.9 is enough, or none in a vertical clip.

## The phone
Lay the screen out in its own points (390 x 844 or the size of the user's design) and scale the whole phone with `--k`. Text and radii then stay in proportion. Phone height is about 85 to 90% of the frame. Draw a plain neutral body; do not copy a brand's logo or marketing renders. Android design: centred round camera hole, gesture bar, the user's own radii and Material motion.

For vertical clips set `size` and `out` to 1080x1920, `--k` to about 1.9, `touchSize` to about 84. Keep the main action out of the top 14% and bottom 20%, where social apps draw their own controls.

## Moves people know
Use the platform's own, because a wrong direction is noticed at once.

| Move | How |
|---|---|
| Open a detail (iOS push) | new screen from the right 100% to 0, old one to -30% with a light dim, w 9 |
| Bottom sheet | up from below, screen dims to 40%, one shared spring for both, w 9 |
| Close a sheet | the same spring back, or a downward swipe |
| Tab change | content swaps with a short fade; the bar stays |
| Android open | grows from the tapped card, or fades through with a small rise |
| Keyboard | rises with w 10, the field moves with it on the same spring |

Push in code:
```js
const k = m.track(0, [[OPEN, 1], [BACK, 0]], 9);
m.set('#detail', { x: 390 * (1 - k) }); m.set('#home', { x: -117 * k }); m.set('#homeDim', { o: .12 * k });
```

## Details that give it away
Status bar on every screen, home indicator, safe areas respected, targets of 44 pt or more, the title stays while the list goes under it, a list long enough to swipe, the last row reachable.
