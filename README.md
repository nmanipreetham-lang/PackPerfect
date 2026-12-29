# PackPerfect

[Try PackPerfect online](https://packperfect-3d.netlify.app/)

Estimate item sizes from one overhead photo, arrange them in a 3D box and check whether a shorter box could work.

Open index.html in a browser. No server, dependencies, or account needed.
Use Print plan to print or save a PDF. Refresh restores the demo.

## One-photo test

Clear the demo items, select Scan items from photo, then Try sample. The
square marked R represents 10 cm per side. The three rectangles measure
22 × 12, 10 × 21 and 33 × 8 cm. Enter 6 for a common height and add the
items. Compare the result with rotation locked or padding added.

For a real test, measure a paper square, use a plain contrasting surface
and leave gaps. Align objects with the photo edges. Take one photo from
directly above. Keep the corners of the photo clear. Use opaque outlines
or manual measurements for glass. Check R and edit the results. Tall
objects, shadows, lens distortion and camera tilt affect accuracy.
Measure height separately. All photo processing happens in your browser.

## How it works

scan.js finds groups of connected pixels that differ from the background.
It converts bounding rectangles from pixels to centimetres using the square.
pack.js tries different packing orders and horizontal directions. It checks
box limits, overlap, clear tops and full base support in millimetres.
It stops on a complete fit or keeps the best count found. This heuristic
can miss a possible arrangement. The height suggestion assumes the same
base dimensions. Verify actual clearance, strength and load before use.

index.html contains the controls. style.css handles responsive and print
layouts. For hosting, put these files at the website root.

## Move and edit

Drag across the 3D view to rotate, or up and down to tilt. Click 3D to
reset the camera. Tap a piece to edit. Select Move items and drag a piece
in the top view. A green outline means the location is valid. Red means
the piece will return to its starting point. Undo reverses a move.
Changing box or item settings automatically generates a new layout.
