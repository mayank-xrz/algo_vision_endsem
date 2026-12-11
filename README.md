# AlgoVision

Open [the standalone HTML](./AlgoVision.html) for the single-file edition, or use the editable files below.

A browser-native rebuild of Mayank's [AlgoVision repository](https://github.com/mayank-xrz/algovision-end-sem). Open `index.html` in a modern browser. The HTML, styles, scripts, and icon are local, so it also runs offline. To publish, upload this folder to a static host. Hash links open individual lessons directly.

## Try it

1. Select a vertebra on the homepage, or use **Explore the atlas** to navigate eight stations with the keyboard. **Side profile** changes the viewing angle.
2. Open Bubble Sort and enter `4, 1, 4, -2`. Enable **Predict the next step**, then step forward. The bars, operation counts, explanation, and highlighted source lines follow the same trace.
3. Open **Compare**, select Bubble Sort and Merge Sort, and apply the same input. Use the shared slider to inspect the first point at which their arrays differ.

## Project map

| File | What to study |
| --- | --- |
| `index.html` | Semantic landmarks, reusable HTML templates, accessible navigation and native range controls |
| `css/site.css` | Three-color design system, responsive Grid and Flexbox, fluid type with clamp(), focus states, reduced motion |
| `css/lab.css` | Signed bar charts, simulation panels, responsive code listings and comparison layouts |
| `js/spine.js` | Procedural 3D geometry, projection onto Canvas 2D, depth sorting, pointer picking and requestAnimationFrame |
| `js/catalog.js` | Eight lesson descriptions, complexity, JavaScript listings and the optional Python equivalents |
| `js/engine.js` | Generator functions, recursive merge tracing, immutable frame snapshots, traversal with Set and numeric validation |
| `js/lab.js` | DOM events, synchronized playback, prediction scoring, code highlighting and sorting comparisons |
| `js/app.js` | Hash routing, URL-backed directory filters, template rendering and view cleanup |

## Homepage palette

| Role | Color | Use |
| --- | --- | --- |
| Dominant | Near-black · `#111116` | Page background and panels |
| Supporting | Soft white · `#F4F1EB` | Headings, body text and specimen lighting |
| Accent | Violet · `#BC9AFF` | Primary action, selected states and diagram annotations |

The surface shades, borders, and specimen lighting mix these same three colors. The atlas uses a Canvas renderer written for this edition. The original MIT license, lesson descriptions, and optional Python examples are included.

## Run the algorithm checks

With Node.js installed, run `node --test tests/algorithms.test.cjs` from this folder. The suite runs 512 trace and listing cases and checks input validation, counter consistency, code-line coverage, and prediction answers.

## Web development topics used

| Topic | Where to see it in the project |
| --- | --- |
| Semantic HTML and accessible forms | The page uses landmarks, labeled controls, a skip link, live announcements, and a keyboard-accessible range input. |
| HTML templates, Canvas and SVG | The homepage, directory and playback controls reuse templates. Canvas draws the spine, and SVG draws the traversal graph. |
| CSS foundations | Selectors, the box model, spacing, typography, pseudo-elements, hover states and visible focus rings shape the interface. |
| Responsive and advanced CSS | Grid and Flexbox arrange panels. Media queries reflow them on mobile. `clamp()` scales type. Custom properties and `color-mix()` derive surface shades from the homepage palette. |
| JavaScript fundamentals | Functions, arrays, objects, destructuring, spread syntax and array methods transform lesson data and filter the directory. |
| DOM manipulation and events | An input event filters lessons. A click on Next updates the chart, explanation, counters, slider and highlighted code. |
| Generators, recursion and snapshots | Each algorithm yields trace events. Merge sort delegates to recursive generators with `yield*`. The recorder copies values and counters so earlier steps remain available. |
| Playback state and routing | Timers drive autoplay. Hash routes and `URLSearchParams` support direct lesson links and shareable directory filters. |
| Graphics and the browser lifecycle | The renderer projects 3D geometry onto Canvas 2D, sorts faces by depth, and tests pointer positions against visible faces. `requestAnimationFrame`, `ResizeObserver` and `AbortController` handle redraws, resizing and listener cleanup. |
