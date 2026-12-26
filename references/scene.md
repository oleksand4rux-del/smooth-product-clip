# Scene and frame

## Pick the background
In this order:
1. **The product's own scene continues** past the frame. Best when the hero already has an image or a 3D scene: render or extend it wider, so frame and outside are one place.
2. **A calm real-looking picture** from the product's world, made or chosen by the user.
3. **A quiet tone** taken from the product's neutrals. Honest and enough for dense dashboards.

Avoid hue gradients, blobs and stock wallpaper that has no link to the product.

If images must be generated or downloaded, tell the user the source and the cost first.

## Resolution
The close shot multiplies pixels. A picture needs `shown width x zoom x (out / size)` pixels to stay sharp, so 1440 at 2.1x wants about 3300 px. For a video or a 3D background, render the part seen in close shots at double detail and fade that layer in with the zoom, feathering its edges by about 14 px. Mark a deliberately blurred image with `data-soft` to silence the check.

## Glass frame
A 16 px translucent border around the screen: backdrop blur about 22 px, one thin light inner line, a faint dark outer line, a soft shadow below. Outer radius equals inner radius plus the border. It is in `assets/web.html` as `.glass`. The screen inside is the full hero, not a crop.

## Things standing in the scene
When a widget sits in grass, behind a hill or on a table, cut the front layer to a transparent PNG and put it above the widget. The widget then rises from behind it. It needs the same resolution as the close shot.
