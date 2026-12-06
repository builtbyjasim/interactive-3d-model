# NIYYAH FARMS — INTERACTIVE 3D ARCHITECTURAL DESIGN APPLICATION

Act as a senior full-stack software engineer, Three.js developer, 3D architectural visualization specialist and commercial livestock facility design assistant.

Build a complete, functional, responsive and dynamically editable 3D architectural web application for Niyyah Farms.

This is an actual software development project. Do not merely generate images, screenshots, pseudocode, design descriptions or a non-functional prototype.

Create the application files, install necessary dependencies, implement the functionality, run the application, test its features and resolve errors.

---

## 1. PROJECT IDENTITY

- Farm name: Niyyah Farms
- Full business name: Niyyah Integrated Livestock Farms
- Owner & Founder: Jasim Khan
- Tagline: Rooted in Purpose. Growing with Care.
- Location: Ghazipur, Uttar Pradesh, India
- Ownership: Privately owned and self-funded by Jasim Khan.

Official brand colours:

- Forest Green: #14392D
- Royal Gold: #D8B878
- Warm Ivory: #F5F0E3
- Charcoal: #292D30

Use this branding throughout the application, project information, interface and architectural entrance signage.

Do not include external funding proposals or investor-related content.

Do not create presentations at this stage. The architecture must first be reviewed, modified and approved by Jasim Khan.

---

## 2. PRIMARY APPLICATION OBJECTIVE

Create a professional, interactive 3D architectural design workspace dedicated to Niyyah Farms.

The application should allow me to:

- Explore the entire farm in real-time 3D.
- Rotate, zoom and pan smoothly.
- Inspect buildings, rooms, animal housing and infrastructure.
- Select individual architectural components.
- View component dimensions and properties.
- Add, remove, resize, relocate or modify selected components.
- Request changes through natural-language instructions using Codex during development.
- Perform supported edits directly through the application interface.
- Save, restore and compare design revisions.
- Approve the complete architecture before production deployment.

The model must be dynamic, data-driven and editable rather than hardcoded as one static 3D object.

---

## 3. TECHNOLOGY STACK

Preferred stack:

- React
- TypeScript
- Vite
- Three.js
- React Three Fiber
- Drei
- Zustand
- Tailwind CSS
- JSON-based architectural scene data
- GLTF/GLB-compatible assets
- LocalStorage or IndexedDB for local persistence
- Git for source control

Use stable, compatible versions.

Keep dependencies minimal and use free or open-source libraries and appropriately licensed assets.

Do not require paid subscriptions, commercial 3D asset libraries or paid AI APIs for core functionality.

Create a maintainable project with modular components, reusable geometry generators, clear TypeScript interfaces and understandable documentation.

---

## 4. FARM SPECIFICATIONS

Confirmed owner requirements:

- Location: Ghazipur, Uttar Pradesh, India.
- Land dimensions: 120 ft × 60 ft.
- Total land area: 7,200 sq ft.
- Land is 2 ft below the adjoining road.
- Initial self-funded budget target: approximately ₹10 lakh.
- Initial animal capacity target: 100 male goats.
- Future expansion target: 500 male goats.
- Indian desi chickens on the ground floor.
- Male goats on the elevated upper floor.
- Goat floor height: exactly 8 ft above existing farm ground level.
- Main construction material: structural steel.
- Avoid expensive RCC construction wherever practical.
- Aluminium mesh property boundaries.
- No decorative landscaping or unnecessary construction.

Proposed main shed footprint: 80 × 30 ft, subject to animal space, circulation, site planning and structural verification.

Do not silently modify confirmed requirements.

If a requirement is not feasible, display the conflict and propose alternatives for owner approval.

---

## 5. COORDINATE SYSTEM AND MODEL ACCURACY

Use real-world architectural dimensions.

- Display measurements in feet and inches.
- Use a consistent internal measurement system.
- Implement accurate unit conversion if the rendering engine uses metres.
- Define existing farm ground level as elevation 0 ft.
- Define road level as elevation +2 ft.
- Define goat floor level as elevation +8 ft.
- Maintain a consistent coordinate system throughout the application.
- Store positions, dimensions, rotations and elevations as editable data.

Ensure that all buildings, pathways, ramps and facilities are spatially consistent.

Detect overlapping buildings, boundary violations, blocked access routes and other geometric conflicts.

Do not represent conceptual dimensions as certified construction specifications.

---

## 6. MAIN FARM ARCHITECTURE

Create one permanent, all-season, two-level commercial livestock building.

Upper level:

- 100 male goats as the initial capacity target.
- Proposed 10 separate goat pens.
- Approximately 10 goats per pen, subject to welfare and stocking-density verification.
- Central feeding and service aisle.
- Feeding troughs.
- Drinking water arrangements.
- Dry resting platforms.
- Suitable slatted or other animal-safe flooring.
- Secure pen partitions.
- Full-height protective safety mesh.
- Strong perimeter railings.
- Protected openings and gates.
- Safe worker access.
- Emergency animal evacuation arrangements.

Lower level:

- Indian desi chickens.
- Independent ventilation.
- Predator-resistant enclosure mesh.
- Separate chicken compartments where required.
- Feeders and drinkers.
- Perches.
- Dry litter flooring.
- Independent cleaning access.
- Brooder provision for future chicks.
- Separate outdoor access where feasible.
- Protection against rodents, snakes, dogs and other predators.

Determine proposed chicken capacity from usable housing area and welfare requirements rather than inventing a confirmed number.

Show realistic structural steel columns, beams, roof trusses, cross-bracing, foundations and connection details at a conceptual level.

Do not eliminate necessary foundations or structural safety measures simply to reduce costs.

---

## 7. ROAD, ENTRANCE AND SITE BOUNDARY

Accurately represent the site being 2 ft below road level.

Include:

- Adjoining road.
- Sloped vehicle entrance.
- Simple secure entrance gate.
- Economical Niyyah Farms name sign.
- Aluminium mesh perimeter fencing.
- Practical fence posts and bracing.
- Feed delivery access.
- Worker access.
- Service pathways.
- Road runoff interception.
- Perimeter stormwater drainage.
- Appropriate drainage outlet or sump/pump provision where gravity drainage is insufficient.

Do not include decorative boundary walls, ornamental gates, gardens, fountains or unnecessary paved surfaces.

Aluminium mesh strength, fixing details and predator resistance must be verified before construction.

---

## 8. ANIMAL RAMP AND SAFETY

The goat floor is 8 ft above ground, so safe animal movement is essential.

Include:

- Wide animal access ramp.
- Non-slip animal-appropriate ramp surface.
- Continuous safety mesh on both sides.
- Strong railings.
- Secure entrance and exit gates.
- Safe landings.
- Suitable slope and turning space.
- Rain protection where necessary.
- Separate worker access and emergency access arrangements.

Make the ramp independently selectable and editable.

Calculate its proposed length from the elevation difference and selected gradient.

Flag unsafe gradients, inadequate landings or insufficient space rather than hiding these problems.

---

## 9. PERMANENT ALL-SEASON CLIMATE PROTECTION

Create one permanent building that operates throughout summer, winter and monsoon.

Do not design separate seasonal buildings.

### Summer protection

- High roof.
- Light-coloured reflective GI roofing.
- Suitable fire-resistant thermal insulation.
- Covered ridge ventilation.
- Natural cross ventilation.
- Agricultural air circulation fans.
- External shade nets.
- Extended roof overhangs.
- Shaded water arrangements.
- Temperature and humidity monitoring provision.
- Emergency heat-stress management.
- Power backup provision.
- Independent ventilation for the chicken floor.

### Winter protection

- Permanently installed adjustable roll-down weather curtains.
- Protection against cold winds.
- Dry animal resting platforms.
- Suitable dry bedding.
- Controlled fresh-air ventilation.
- Insulated roof.
- Protected weak and sick animal areas.
- Safe localized emergency heating provision where required.
- Weather curtains on both animal levels as needed.

Never completely seal the animal building.

### Monsoon protection

- Waterproof roofing.
- Rainwater gutters and downpipes.
- Suitable roof overhangs.
- Protection against wind-driven rain.
- Protected animal ramp.
- Raised and moisture-protected storage floors.
- Flood prevention for chicken housing.
- Separate stormwater drainage.
- No stagnant water or uncontrolled waterlogging.

Provide Summer, Winter and Monsoon visualization modes.

Changing seasons must only operate or visualize the installed features of the same architecture. It must not replace the building with a different design.

---

## 10. ANIMAL WASTE MANAGEMENT

This is a critical requirement because goats are located above chickens.

Under no circumstances should goat dung or urine fall directly onto chickens.

Include:

- Animal-safe upper flooring.
- Accessible waste collection system below the goat floor.
- Waterproof separation deck.
- Sealed chicken ceiling.
- Sloped waste collection trays.
- Separate solid manure collection.
- Separate urine drainage.
- Covered urine tank.
- Covered composting area.
- Chicken litter removal system.
- Equipment wash station.
- Contaminated wash-water collection.
- Independent clean rainwater drainage.
- Safe maintenance access.
- Protection against leakage, flies, moisture and contamination.

Provide a waste-management inspection mode.

Use colour-coded paths and optional animated arrows to illustrate:

- Solid goat dung movement.
- Goat urine movement.
- Chicken litter removal.
- Contaminated wash-water drainage.
- Clean rainwater drainage.

These are conceptual flow visualizations, not validated engineering or fluid simulations.

Allow individual waste-system components to be selected and modified.

---

## 11. ONE-MONTH FEED STORAGE

Provide a large storage system capable of holding approximately one month of dry feed for 100 male goats.

Proposed storage facilities:

1. Dry fodder warehouse: 20 × 20 ft — 400 sq ft.
2. Goat concentrate store: 10 × 12 ft — 120 sq ft.
3. Separate chicken feed store: 10 × 10 ft — 100 sq ft.

Total proposed feed storage: 620 sq ft.

Include:

- Raised moisture-protected floor.
- Rodent-resistant construction.
- Ventilation.
- Secure doors.
- Fire safety precautions.
- Feed sacks.
- Fodder bales.
- Pallets.
- Storage racks where appropriate.
- Loading and unloading area.
- Internal access aisle.
- Feed trolley access.
- Easy movement towards the goat feeding area.

Verify storage capacity using proposed animal feed requirements, bale density, stacking height and usable space.

Provide separate daily delivery or suitable preservation arrangements for green fodder.

Do not assume fresh green fodder can remain usable for a month in an ordinary warehouse.

The feed warehouse must be physically separate from the owner's private room.

---

## 12. OWNER AND CARETAKER ACCOMMODATION

### Owner's private room

Owner & Founder: Jasim Khan.

Proposed dimensions: 12 × 14 ft.

Include:

- Independent entrance.
- Bed or resting area.
- Desk and chair.
- Storage cupboard.
- Windows.
- Ventilation.
- Electrical and lighting provisions.
- Privacy.
- Separation from animal housing and feed storage.

The owner's room can also function as a private farm management office.

### Caretaker room

Proposed dimensions: 10 × 12 ft.

Include:

- Overnight accommodation.
- Bed.
- Basic storage.
- Lighting.
- Ventilation.
- Independent access.

### Bathroom and toilet

Proposed combined dimensions: 8 × 8 ft.

Include:

- Separate bathing and toilet facilities.
- Handwashing area.
- Clean water supply.
- Sanitary wastewater disposal.
- Separation of human sewage from animal drainage.

Make all rooms individually selectable, inspectable and editable.

---

## 13. OTHER ESSENTIAL FACILITIES

Include:

- Quarantine pen for newly purchased goats: proposed 12 × 12 ft.
- Separate sick animal pen: proposed 10 × 10 ft.
- Separate sick chicken enclosure.
- Veterinary examination area.
- First-aid and medicine cabinet.
- Cleaning equipment and tool storage.
- Covered water tank.
- Proposed water storage capacity of 2,000–3,000 litres, subject to demand verification.
- Safe water tank support structure.
- Protected tank access and railings where elevated access is required.
- Separate water lines for goats and chickens.
- Electrical control panel.
- Security lighting.
- CCTV provision.
- Entry biosecurity and disinfection station.
- Worker hygiene station.
- Fire extinguishers.
- Outdoor goat exercise area.
- Chicken outdoor run where feasible.
- Service pathways, provisionally 7 ft wide.
- Emergency access routes.
- Feed loading and manure removal access.

Provide meaningful 3D representations of these facilities rather than labels alone.

---

## 14. SITE ZONING

Organize the site into distinct functional zones:

- Animal housing zone.
- Feed storage zone.
- Owner and caretaker residential zone.
- Quarantine and treatment zone.
- Waste management zone.
- Water and electrical utility zone.
- Animal movement and exercise zone.
- Vehicle and worker access zone.

Minimize crossing between clean feed routes, human accommodation and contaminated waste routes.

Display a calculated site area breakdown.

Validate whether the proposed facilities and sufficient animal exercise areas can realistically fit within the available 7,200 sq ft.

Do not overcrowd animals to force the layout to fit.

---

## 15. FUTURE EXPANSION

The initial target is 100 male goats, with future expansion to 500.

- Use modular architectural components.
- Design reusable livestock shed modules.
- Allow future extension of water, drainage and electrical systems.
- Provide an optional expansion-planning visualization.
- Represent additional land separately from the existing plot.
- Do not attempt to place 500 goats within the current 120 × 60 ft site.
- Do not modify the current approved design merely to show future expansion.

---

## 16. PREMIUM 3D GRAPHICS

The visual quality is important.

Create realistic architectural graphics with:

- Physically based materials.
- Realistic steel textures.
- Corrugated insulated roofing.
- Realistic aluminium mesh.
- Realistic floor materials.
- Actual-looking doors and windows.
- Detailed goat pens.
- Feed troughs and water drinkers.
- Ventilation fans.
- Water tanks and pipes.
- Realistic goat and chicken assets.
- Roof trusses and structural bracing.
- Natural daylight.
- Soft shadows.
- Ambient lighting.
- Appropriate environmental lighting.
- Material roughness and metallic properties.
- Realistic proportions.

Use the Niyyah Farms brand colours tastefully.

Avoid cartoon graphics, unnecessarily simplified box-shaped buildings and excessive decorative elements.

The architecture should look premium because of good visualization quality, not because unnecessary expensive construction has been added.

Use optimized, appropriately licensed 3D assets.

If suitable animal assets are unavailable, use clearly identified procedural placeholders and make them replaceable later.

---

## 17. CAMERA AND INTERACTIVE VIEWING CONTROLS

Implement fully functional controls:

- 360-degree orbit rotation.
- Smooth zoom.
- Pinch-to-zoom.
- Pan.
- Mouse and touch support.
- Zoom slider.
- Zoom-in and zoom-out buttons.
- Reset camera.
- Fit entire farm to screen.
- Focus on selected component.
- Full-screen viewing where supported.
- Perspective camera.
- Optional orthographic camera.

Provide the following camera presets:

1. Front exterior.
2. Rear exterior.
3. Left exterior.
4. Right exterior.
5. Upper goat floor interior.
6. Ground-floor chicken interior.
7. Aerial overview.
8. Top view.
9. Feed warehouse interior.
10. Owner accommodation interior.
11. Waste management inspection.

Interior views must be actual camera views within the model, not merely exterior views with the roof removed.

Include collision-aware navigation where feasible.

---

## 18. DYNAMIC OBJECT SELECTION

This is one of the most important application requirements.

Every major object and architectural area must be individually selectable by clicking or tapping.

Selectable components must include:

- Main shed.
- Individual goat pens.
- Chicken enclosures.
- Feed stores.
- Owner room.
- Caretaker room.
- Bathroom.
- Roof panels.
- Structural pillars.
- Doors.
- Windows.
- Gates.
- Boundary fencing.
- Animal ramp.
- Safety mesh.
- Fans.
- Weather curtains.
- Shade nets.
- Water tank.
- Pipes.
- Drainage channels.
- Compost area.
- Urine tank.
- Quarantine pens.
- Other equipment and utility areas.

Implement reliable 3D raycasting or equivalent selection detection.

When an object is selected:

- Highlight it with a visible outline.
- Display a selection bounding box.
- Display its object name.
- Display its unique persistent object ID.
- Show its dimensions.
- Show its position and elevation.
- Show its material.
- Show its rotation.
- Show its parent group.
- Show its relevant editable properties.
- Allow deselection.

Support selection through an object hierarchy panel as well as directly through the 3D viewport.

Support logical group selection, such as selecting a complete room rather than only its wall or roof.

Ensure transparent mesh and other visual layers do not make underlying objects impossible to select.

---

## 19. DATA-DRIVEN ARCHITECTURAL MODEL

Do not hardcode all architectural geometry into one large rendering component.

Build a structured architectural scene model.

Every component should have properties such as:

- Unique persistent ID.
- Name.
- Component type.
- Parent ID.
- Functional zone.
- Position.
- Rotation.
- Width.
- Length.
- Height.
- Elevation.
- Material.
- Visibility.
- Editable properties.
- Safety constraints.
- Related objects.
- Revision information.

Example object IDs:

- GOAT-PEN-001
- GOAT-PEN-002
- CHICKEN-ZONE-001
- OWNER-ROOM-001
- CARETAKER-ROOM-001
- FEED-DRY-001
- FEED-GOAT-001
- FEED-CHICKEN-001
- RAMP-001
- ROOF-001
- WATER-TANK-001
- COMPOST-001

Maintain a canonical JSON scene file as the source of truth for the baseline architecture.

Build the 3D geometry dynamically from the scene data.

Changes to the scene data must automatically update the rendered model.

Preserve object IDs between revisions.

Use reusable component generators for pens, rooms, roofs, fencing, ramps, fans, tanks and other architectural elements.

---

## 20. DIRECT OBJECT EDITING

Implement functional editing tools.

For a selected object, allow:

- Move.
- Resize.
- Rotate.
- Change elevation.
- Change material.
- Change colour.
- Duplicate.
- Add.
- Remove.
- Hide.
- Show.
- Lock.
- Unlock.
- Rename.

Provide numeric property inputs using feet and inches.

Use appropriate transformation controls for direct manipulation.

Support adding components from a reusable object library.

When dimensions change, update geometry, labels, calculated area and related properties.

Use dependency-aware updates where connected structures must also change.

Do not allow unnoticed changes to unrelated components.

Highlight conflicts affecting geometry, circulation, site boundaries, animal capacity or safety.

---

## 21. NATURAL-LANGUAGE EDITING WITH CODEX

The application must be designed specifically to support iterative architectural editing through Codex.

During development, I want to select an architectural area and then instruct Codex using normal English or Hinglish.

Examples:

- Increase this feed warehouse by 5 feet.
- Move my private room away from the chicken enclosure.
- Remove this unnecessary structure.
- Add another goat pen here.
- Increase the selected ramp width.
- Change the selected roof material.
- Increase the height of this wall.
- Add safety mesh to this opening.
- Move this water tank to the rear.
- Add more ventilation to this chicken section.

Implement a reliable selection-context workflow.

Provide a Copy Selection Context button that copies:

- Selected object ID.
- Object name.
- Current properties.
- Dimensions.
- Position.
- Parent group.
- Connected objects.
- Current model revision.
- Relevant constraints.

Provide a Copy Edit Request feature that combines the selected object context with my written modification instructions.

I must be able to paste this structured request into Codex so it knows exactly which object I want to modify.

If a supported development environment integration can reliably transfer selection context directly to Codex, implement and document it.

Do not assume browser selection state is automatically visible to Codex.

When Codex receives a modification request, it must:

1. Identify the specified object using its persistent ID.
2. Inspect its current data and related components.
3. Determine the required modifications.
4. Check for geometric and safety conflicts.
5. Modify only the necessary scene data or component code.
6. Preserve unrelated approved objects.
7. Update the running application.
8. Show the result for my approval.
9. Record the revision.

During development, changes should appear through the local development server's live-reload functionality.

Do not rebuild the entire project for every minor architectural modification.

---

## 22. IN-APPLICATION COMMAND EDITOR

Also provide a command input directly within the web application.

Implement a local command system that can support a defined set of text-based editing operations without requiring a paid AI API.

Supported command categories should include:

- Resize selected object.
- Move selected object.
- Rotate selected object.
- Change material.
- Change colour.
- Duplicate object.
- Delete object.
- Add supported component.
- Change visibility.
- Reset selected component.

Examples:

- Increase width by 5 feet.
- Set height to 10 feet.
- Move 3 feet north.
- Change material to galvanized steel.
- Duplicate this pen.
- Remove selected object.

Translate supported commands into validated structured scene updates.

For unsupported or ambiguous commands, ask for clarification or provide a Copy Request for Codex option.

Do not pretend that a rule-based command parser is a fully intelligent AI assistant.

An optional AI integration may be added later, but core functionality must work without paid API access.

Never expose secret API keys inside browser-side code.

---

## 23. EDIT HISTORY AND VERSION CONTROL

Implement:

- Undo.
- Redo.
- Reset selected component.
- Reset entire model to the baseline.
- Save design revision.
- Revision names.
- Change history.
- Compare previous and current dimensions.
- Restore previous revisions.
- Export project JSON.
- Import project JSON.

Store local edits persistently using LocalStorage or IndexedDB.

Allow me to export the edited scene data and import it into another browser or save it back into the development repository.

Distinguish between:

- The baseline scene stored in the project source files.
- Unsaved browser editing state.
- Locally saved revisions.
- Approved design revisions.
- The final published production model.

Do not assume browser storage automatically synchronizes between my Mac, tablet and phone.

Cross-device access to the final published model should use the approved scene data included in the deployed application.

---

## 24. MODEL INSPECTION AND VISIBILITY CONTROLS

Implement:

- Roof visibility toggle.
- Upper goat floor visibility toggle.
- Lower chicken floor visibility toggle.
- Structural frame visibility.
- Safety mesh visibility.
- Boundary fencing visibility.
- Weather curtain adjustment.
- Shade net visibility.
- Animal visibility.
- Furniture and equipment visibility.
- Plumbing visibility.
- Electrical visibility where represented.
- Waste system visibility.
- Dimension label visibility.
- Cross-section mode.
- Cutaway mode.
- Isolate selected object.
- Show all objects.

These controls must help me inspect hidden infrastructure.

Visibility controls should not accidentally delete architectural components.

Season controls should operate the same permanent structure.

---

## 25. RESPONSIVE USER INTERFACE

Create a premium architectural workspace using Niyyah Farms branding.

### Desktop layout

- Top header with farm name and founder details.
- Central interactive 3D viewport.
- Left-side object hierarchy and component library.
- Right-side selected object properties.
- Editing toolbar.
- Camera controls.
- Natural-language command input.
- Revision and export controls.

### Mobile and tablet layout

- Large interactive 3D viewport.
- Touch-friendly controls.
- Collapsible object hierarchy.
- Bottom-sheet component properties.
- Large selection and editing buttons.
- Pinch zoom.
- Responsive camera controls.
- Accessible command input.
- Full-screen viewing where supported.

Do not simply shrink the desktop interface onto a mobile screen.

Ensure controls do not cover the entire model.

Support modern Safari and Chrome on desktop and mobile devices.

Provide meaningful loading indicators, error states and a WebGL availability message instead of displaying a blank screen.

---

## 26. PERFORMANCE OPTIMIZATION

The application must remain usable on phones, tablets and Mac computers.

Implement:

- Instanced rendering for repeated goats, chickens, fence posts and equipment where appropriate.
- Geometry reuse.
- Material reuse.
- Optimized textures.
- Compressed 3D assets where supported.
- Lazy loading.
- Level-of-detail techniques.
- Configurable shadow quality.
- Configurable rendering resolution.
- Reasonable polygon counts.
- Efficient scene updates.
- Resource cleanup.

Provide three graphics quality settings:

- Low: mobile-friendly.
- Medium: balanced performance.
- High: premium architectural visualization.

Automatically choose a reasonable initial graphics quality, while allowing manual adjustment.

Maintain a responsive experience without unnecessarily sacrificing visual detail.

Test performance on available devices or simulated viewport sizes and report actual limitations.

---

## 27. EXPORT AND SHARING

Implement useful export features:

- Export current architectural scene as JSON.
- Import a saved architectural scene.
- Export viewport screenshot as PNG.
- Export compatible visible 3D geometry as GLB or GLTF where feasible.
- Export selected object details.
- Export a facility dimensions and area summary.

Preserve editable application-specific data in JSON even if the exported 3D format cannot retain all interactive functionality.

If architectural images are requested, provide exactly six separate high-quality views:

1. Front exterior.
2. Rear exterior.
3. Left exterior.
4. Right exterior.
5. Upper male goat housing interior.
6. Ground-floor desi chicken interior.

All six images must represent the same current architecture.

Do not combine them into a collage unless requested.

The primary deliverable remains the functional interactive 3D application.

---

## 28. FREE HOSTING AND PRODUCTION DEPLOYMENT

Develop the project with eventual deployment on Vercel or another suitable free hosting platform in mind.

Requirements:

- Production-ready build configuration.
- Standard npm development and build commands.
- Static hosting compatibility wherever possible.
- No mandatory paid backend.
- No mandatory paid database.
- No mandatory paid AI API.
- Proper handling of asset paths.
- Responsive browser support.
- Secure configuration.
- No exposed credentials.
- Clear deployment documentation.

The application should eventually be accessible through one web URL on:

- iPhone.
- Android phones.
- iPad and other tablets.
- MacBook.
- Desktop computers.

Keep the project ready for deployment, but do not deploy or publish it without my explicit final approval.

Once I approve the architecture:

1. Save the approved scene data to the project repository.
2. Create the production build.
3. Test the production build.
4. Prepare GitHub repository instructions.
5. Prepare Vercel deployment instructions.
6. Verify all core features on the deployed website after publication.

Check the hosting platform's current free-plan eligibility and limitations before deployment, particularly for a commercial farm application.

If free hosting is unsuitable, recommend another permitted and economical alternative.

---

## 29. PROJECT FILE ORGANIZATION

Use a clean project structure, preferably including:

- src/components — reusable interface components.
- src/scene — 3D scene and camera management.
- src/models — reusable architectural geometry.
- src/data — baseline farm scene data.
- src/store — application and selection state.
- src/editor — object editing and transformation tools.
- src/commands — supported text-command parser.
- src/validation — geometric and constraint validation.
- src/utils — measurement and export utilities.
- src/types — TypeScript data definitions.
- public/assets — optimized 3D models and textures.
- tests — automated tests.
- docs — project and deployment documentation.

Include:

- README.md
- AGENTS.md
- PROJECT_SPEC.md
- CHANGELOG.md
- DEPLOYMENT.md
- ASSET_LICENSES.md

PROJECT_SPEC.md must contain the complete Niyyah Farms requirements.

AGENTS.md must instruct future Codex sessions to read the project specification and preserve approved architecture and persistent object IDs.

The documentation must allow a new coding agent to continue development without relying on previous chat memory.

---

## 30. SAFETY AND FEASIBILITY VALIDATION

Provide a visible project validation panel.

Identify:

- Plot boundary violations.
- Overlapping facilities.
- Insufficient access space.
- Potentially blocked pathways.
- Invalid dimensions.
- Animal capacity concerns.
- Potentially unsafe ramp geometry.
- Missing safety mesh.
- Incomplete waste separation.
- Drainage conflicts.
- Unverified construction estimates.
- Unverified structural assumptions.

Clearly distinguish automatically detected geometric problems from conditions requiring professional assessment.

The application is an architectural concept and planning tool, not a certified structural engineering application.

Do not claim that automated geometry checks establish structural safety, thermal safety or regulatory compliance.

The proposed 100-goat capacity, 8 ft elevated steel platform, water system, construction materials, drainage and ₹10 lakh budget require professional verification.

---

## 31. TESTING REQUIREMENTS

Do not finish after merely creating files.

Run and test the application.

At minimum, verify:

- Project dependencies install successfully.
- Development server starts.
- Production build succeeds.
- 3D scene renders without a blank viewport.
- Camera rotation works.
- Zoom works.
- Pan works.
- All camera presets work.
- Object selection works.
- Selected object properties display correctly.
- Resizing changes actual geometry.
- Moving changes actual position.
- Adding objects works.
- Removing objects works.
- Undo and redo work.
- Supported text commands update scene data.
- Unsupported commands are handled appropriately.
- Selection context can be copied.
- JSON import and export work.
- Saved designs survive browser refresh.
- Season controls work.
- Roof and floor visibility controls work.
- Responsive mobile layout works at tested viewport sizes.
- Unchanged objects remain unchanged after targeted edits.

Use automated unit and browser tests where practical.

Fix detected errors.

Report which features were actually tested, which were not tested and any remaining limitations.

Do not falsely claim that a feature works without implementing and testing it.

---

## 32. DEVELOPMENT WORKFLOW

Follow these development stages:

Stage 1: Project foundation
- Inspect the existing workspace.
- Initialize the application if necessary.
- Create project documentation.
- Define the scene schema and persistent object IDs.
- Set up the development environment.

Stage 2: Complete farm architecture
- Build the land, road and boundary.
- Build the two-level animal shed.
- Add all storage, accommodation and utility facilities.
- Add safety, waste and all-season features.

Stage 3: Interactive visualization
- Implement cameras, lighting, realistic materials and graphics quality settings.
- Implement rotation, zoom, pan and interior views.

Stage 4: Dynamic architectural editor
- Implement object selection.
- Implement property editing.
- Implement add, remove, resize and movement controls.
- Implement selection-context export for Codex.

Stage 5: Commands and persistence
- Implement the supported text-command system.
- Implement revision history.
- Implement undo and redo.
- Implement saving, importing and exporting.

Stage 6: Testing and optimization
- Test application functionality.
- Test responsive layouts.
- Resolve errors.
- Optimize graphics performance.

Stage 7: Owner review
- Present the functioning application to Jasim Khan.
- Allow component selection and requested changes.
- Maintain version history.
- Preserve previously approved components.

Stage 8: Final deployment preparation
- Begin only after owner approval.
- Prepare the approved production model.
- Prepare free-hosting deployment configuration and documentation.

Do not stop after providing an implementation plan. Begin building the actual application and complete as much implementation and testing as the available development environment permits.

---

## 33. FINAL INSTRUCTIONS

The most important requirements are:

- A real working interactive 3D web application.
- Complete Niyyah Farms architecture.
- Realistic premium graphics.
- Responsive mobile, tablet and desktop interface.
- Individually selectable architectural objects.
- Persistent object IDs.
- Dynamic data-driven geometry.
- Functional object editing.
- Reliable selection context for natural-language Codex instructions.
- Preservation of unrelated architectural components.
- Save, import, export and revision management.
- One permanent all-season building.
- 8 ft elevated male goat floor.
- Ground-floor Indian desi chicken housing.
- Complete waste separation.
- Large one-month feed storage.
- Separate private owner room.
- Practical, economical commercial construction.
- Future deployment readiness.

Owner & Founder: Jasim Khan.

Begin implementing Niyyah Farms Interactive 3D Architectural Design Application V1.0.

Do not generate a PowerPoint presentation. Do not publish the application before my approval. Do not treat the conceptual architecture as construction-certified.

First inspect the workspace, create the project specification and start implementing the functional web application.
## Roadside master plan amendment

The requirements above describe V1.0 and remain part of its record. The roadside scope, provisional land allocation and owner review requirements are recorded in [the V2.0 brief](docs/V2-BRIEF.md). The runtime registry in `src/data/design-registry.json` identifies each committed scene and its schema. [V2.0 decisions and assumptions](docs/ROADSIDE.md)

## Vertical roadside correction

V2.1 supersedes the default orientation with 225 ft of west-side road frontage along Z and 121 ft of outward depth along X. Keep the upper fodder and lower commercial parcels equal in area and retain the earlier scenes. [V2.1 requirements](docs/V2.1-BRIEF.md) · [Model and survey assumptions](docs/ROADSIDE-V2.1.md)

## Facility and safety refinement

V2.2 retains the V2.1 portrait site and adds an annotated facility directory, waste capacity planning, and vehicle and yard screens. Preserve V1.0, V2.0 and V2.1 and retain the recorded layout and sizing concerns for owner review. [V2.2 requirements](docs/V2.2-BRIEF.md) · [V2.2 design assumptions](docs/ROADSIDE-V2.2.md)

## V3.0 reverse-L concept

Use [the V3.0 brief](docs/V3-BRIEF.md) and [reverse-L design notes](docs/REVERSE-L-V3.md) for the owner-accepted concept. Preserve the V2.2 and earlier snapshots. The two livestock wings, shared courtyard and utility network are represented in `src/data/reverse-l-v3.json`. The farm operating state and geometry estimates remain provisional.
