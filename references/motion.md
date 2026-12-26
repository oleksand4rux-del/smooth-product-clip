# Values and timing

The spring is `S(t, w) = 1 - (1 + x + x²/2)·e^-x`, `x = t·w`. Bigger `w` is faster. Time to 50% is `2.67/w`, to 90% `5.32/w`, to 99% `8.41/w`.

| What | w | 90% | 99% |
|---|---|---|---|
| Camera | 6.4 | .83 s | 1.31 s |
| Cursor x / y | 10.5 / 9 | .51 / .59 s | .80 / .93 s |
| Large object entering or leaving the scene | 6 to 7 | .82 s | 1.3 s |
| Bottom sheet, screen push | 9 | .59 s | .93 s |

The cursor's y runs a touch later than x, so its path bends like a hand movement.

## Order of one action
| Time | Event |
|---|---|
| 0 | the pointer leaves |
| +.2 s | the camera follows |
| about +.6 s | the pointer reaches the control: hand or text beam, hover tone |
| +1.05 s | click: pressed hand, pressed tone, the control shrinks to .97 |
| +.05 to .1 s | the interface answers |
| +.8 to 1.5 s | hold, so the result can be read |

## Interface motion
| Element | Motion |
|---|---|
| Press | .97 for wide controls, .94 to .96 for small. 120 ms down, 200 ms back |
| Hover on a control (desktop) | tone change only, 150 ms in, 200 ms out. The pointer itself switches at once |
| Pressed (desktop) | darker tone 90 ms in, 220 ms out, together with the scale |
| Text swap in a button | old out 120 ms, 6 px up; new in 280 ms from 8 px below, 2 px blur. Start the new one as the old one ends |
| Title lines | 500 ms, 12 px, 3 px blur, 40 ms apart |
| Digits | 600 ms, 40 ms apart |
| Exit | 200 to 250 ms, fade only. Quieter and faster than the entrance |
| Progress fill | clip-path from the left, 1 to 1.5 s, `m.ease.fill` |

Ease out for things that enter, spring for things that travel, linear only for real progress. No ease-in, nothing from scale 0, no blur above 4 px on interface parts.

## If it still feels wrong
- **Mechanical**: several things start on the same frame. Shift them by 40 to 80 ms in order of cause.
- **Nervous**: holds are too short or there are too many shots. Remove a shot before slowing the spring.
- **Sluggish**: the click waits for the camera. The click can land while the camera is still settling.
- **Strobing**: a travelling element has no `data-moves`.
- **Dizzy**: the camera travels far at a deep zoom. Lower the zoom or group nearby actions into one shot.
