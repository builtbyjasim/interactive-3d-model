# Niyyah Farms Design Studio

Interactive 3D architectural editor for Niyyah Integrated Livestock Farms in Ghazipur, Uttar Pradesh. Owner and founder Jasim Khan. Rooted in Purpose. Growing with Care.

## Run locally

Use Node.js 22.12 or later and npm. This React TypeScript application was scaffolded using the official Vite template. Run the commands from the application directory.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

To see the versions installed for this app, run:

```sh
node -v
npm exec -- vite --version
npm ls vite react --depth=0
```

Open Vite’s printed Local URL. For a static build run `npm run build`, then `npm run preview -- --host 127.0.0.1`. Use the printed preview address when checking the build.

## Review the design

**V3.1.0 — Studio** opens in **Explore** for new sessions. Use **Views**, **Walkthrough**, **Labels** and **Start Farm Tour** from the viewport. **Edit** restores the complete editor. **Planning** hosts site, livestock, water, waste, and validation tools. The Project menu contains revisions, import, export, sharing and graphics settings. Older version entries keep their previous workspaces. All three reverse-L entries share the original V3.0 scene.


- Select **V3.0.1 — Camera Navigation & Presentation** to use the new viewer on the V3.0 layout. Select **V3.0** for the original controls. Open **Camera navigation** inside the viewport. **Exterior** and **Interiors** offer direct views. **Move camera** provides click and hold rotation, tilt, pan and zoom.
- Open **Walkthrough**, choose a starting point, then use the on-screen controls or WASD and arrow keys. Modeled surfaces support the camera at eye level. Barriers and unsupported drops limit movement. Use a starting point when a closed gate or an incomplete threshold separates two spaces.
- **Presentation** expands the 3D viewport and keeps navigation, season and label controls. **Start Farm Tour** runs through 15 stops with playback, step and speed controls. Escape exits walkthrough or presentation.

- Drag to orbit, right-drag to pan and scroll or pinch to zoom. The viewport also has pan mode, a zoom slider, fit, focus, and full-screen controls.
- Select components in the viewport or hierarchy. Alt-click selects the clicked object’s parent. On touch, select the assembly in the hierarchy. Use the inspector to enter decimal feet or architectural units such as `12 ft 6 in`. Direct move, rotate and resize gizmos are available.
- Use Views for eleven camera positions. Layers includes section, cutaway, visibility, dimensions, isolation, waste flows and off-site expansion. Season controls adjust the installed curtain and shade-net presentation. Waste flow arrows represent conceptual routing.
- Open Validation for geometry findings, area totals, capacity calculations and professional review items. The 100-goat and ₹10 lakh figures are owner targets. Layout, welfare, waste separation, engineering, construction cost, and water demand require independent verification.
- Use the header design selector to open the repository-backed V1.0, V2.0, V2.1, V2.2 and V3.0 designs. Revisions can compare land, dimensions and positions, restore or duplicate a working copy, record approval, and download individual JSON versions. Browser drafts and saved revisions are local. Add significant exported versions as immutable scenes and registry entries for shared access.
- Use Site to edit the roadside boundary and levels. Use Fodder for cultivation plots and Pickup for the illustrative, obstruction-checked vehicle route. Find drainage and waste routing in Layers. [V2.1 design assumptions](docs/ROADSIDE-V2.1.md)
- In V2.2 and V3.0, use **Labels** and **Project explorer → Facilities** to identify, select and focus facilities or export the area schedule. **Layers → Drainage & waste** includes waste handling, animation and capacity assumptions. [V2.2 facility and safety notes](docs/ROADSIDE-V2.2.md)
- In V3.0, use **Farm planning** for pen fit-out, water, fodder and construction phases. Use **Pickup** to switch courtyard operating modes and **Views → Water supply inspection** for the live supply overlay. [Reverse-L design notes](docs/REVERSE-L-V3.md)
- Export editable project JSON for archival or cross-device transfer. PNG captures the rendered viewport. GLB contains visible scene geometry in metres. Exports also include selected-object JSON and a CSV dimension schedule.

## Local commands and Codex

Supported commands include `Increase width by 5 feet`, `Set height to 10 feet`, `Move 3 ft north`, `Rotate by 30 degrees`, `Change material to galvanized steel`, `Change colour to #14392d`, `Duplicate this pen`, `Remove selected object`, `Add a fan`, `Hide selected`, `Show selected`, and `Reset selected`. The command editor uses a defined English grammar. It passes unsupported edits to the manual Codex workflow.

1. Select the relevant object. Use **Copy selection context** or write the request in English or Hinglish and choose **Copy for Codex**.
2. Paste the request into Codex. For browser-only changes or added objects, attach the project JSON too.
3. Codex uses the persistent ID and connected objects to make the targeted change in the identified version scene or generator code, runs validation and records the result for review.
4. Vite reloads source changes during development. When a browser draft exists, export it before restoring the new baseline or importing the revised project JSON. Browser-local edits and named revisions have independent lifecycles.

## Project layout

| Location | Contents |
| --- | --- |
| `src/data/design-registry.json` | Repository design versions, including V1 and the V2 roadside scene |
| `src/data/model.ts` | Schema validation, hierarchy and coordinate transforms |
| `src/models` | Geometry generation and batching |
| `src/scene` | Rendering, cameras, instancing and inspection modes |
| `src/editor`, `src/commands`, `src/store` | Operations, local parser and revision state |
| `src/validation` | Geometric checks and planning estimates |
| `tests` | Model tests and local Chrome integration |
| `docs/ARCHITECTURE.md` | Data conventions and concept review assumptions |

## Tests

```sh
npm test
npm run build
NIYYAH_TEST_URL=http://127.0.0.1:5173 npm run test:browser
```

Start the local server before running browser tests. Run `npm run test:production` against the production preview for the V3.1 responsive matrix. Set `NIYYAH_BROWSER=webkit` with Playwright WebKit installed to run the matrix there. On macOS the test script uses installed Google Chrome when found. Set `CHROME_BIN` to another Chrome executable or install Playwright Chromium. Test captures are written to the ignored `test-results/` directory.

The current renderer uses original procedural animal placeholders and construction details. Walkthrough uses the modeled collision geometry and walkable surfaces. Cross-sections are visual clipping views. GLB exports baked model geometry and layer visibility, while section clipping and overlays are specific to the editor.
