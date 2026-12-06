# NIYYAH FARMS — V2.0 ROADSIDE COMMERCIAL FARM MASTER PLAN

## 1. PROJECT CONTEXT

Continue working on my existing Niyyah Farms interactive 3D architectural web application.

Current local development URL: http://127.0.0.1:5174/

Project identity:

- Farm name: Niyyah Farms
- Full business name: Niyyah Integrated Livestock Farms
- Owner & Founder: Jasim Khan
- Tagline: Rooted in Purpose. Growing with Care.
- Location: Ghazipur, Uttar Pradesh, India.
- Ownership: Privately owned and self-funded.
- Initial budget target: approximately ₹10 lakh.
- Initial capacity target: 100 male goats with Indian desi chickens.
- Future expansion target: 500 male goats.

This is an upgrade to the existing working application. Do not create a separate project from scratch.

First inspect the existing source code, application architecture, scene data, dependencies, AGENTS.md, PROJECT_SPEC.md and current functionality.

Preserve all working features unless a change is explicitly requested.

## 2. CRITICAL: PRESERVE ALL PREVIOUS DESIGN VERSIONS

Before making any modifications, create a complete recoverable snapshot of the current working application and its original architectural design.

Preserve the existing 120 × 60 ft farm architecture as Version 1.0, or retain its existing version identifier if versioning already exists.

The new roadside master plan should become Version 2.0.

Implement two separate levels of version management:

### A. Source code version management

- Inspect the existing Git repository and commit history.
- Initialize Git if it is not already configured.
- Preserve the existing working source code before modifying it.
- Create meaningful commits and version tags.
- Do not delete or overwrite previous commits.
- Do not use destructive Git reset or force-push operations.
- Preserve original scene data, assets and configuration required to recover earlier designs.

### B. In-application architectural version management

Add a prominent design version selector within the application header.

The user must be able to:

- Open any previously saved architectural version.
- Inspect older versions in interactive 3D.
- Compare different versions.
- View version names, dates and change summaries.
- Restore a previous design.
- Duplicate an older version to create a new editable version.
- Save the current working design as a new version.
- Export individual architectural versions as JSON.
- Import previously exported versions.
- Compare land utilization, component positions and dimensions between versions.
- Mark a version as owner-approved.

Previously saved versions must remain immutable.

Restoring or modifying an old version must create a new working copy without destroying the original version.

Store each important design snapshot in the project repository so it remains available after deployment and across devices.

Browser storage may be used for drafts, but it must not be the only permanent storage mechanism.

Maintain a version registry containing:

- Version ID.
- Version name.
- Parent version.
- Creation date.
- Modification summary.
- Architectural scene snapshot.
- Scene schema version.
- Approval status.

Ensure older scene versions remain renderable after future application updates. Implement schema migration or compatibility handling where necessary.

Do not remove previous designs when introducing new functionality.

## 3. UPDATED LAND INFORMATION

The original 120 × 60 ft site is no longer the full master-plan boundary.

My actual property is approximately 1 bigha of road-facing agricultural land in Ghazipur, Uttar Pradesh.

Use the attached reference image as the preferred layout and zoning arrangement.

Land characteristics:

- Road runs along one full side of the property.
- Existing farm ground is approximately 2 ft below road level.
- Property boundaries may be slightly irregular.
- Exact surveyed boundary dimensions and compass orientation are not yet available.

For preliminary visualization, use the following provisional calculation:

- Total land area: 27,225 sq ft.
- Fodder cultivation area: 13,612.5 sq ft.
- Commercial livestock farm area: 13,612.5 sq ft.

These calculations assume the local pakka bigha conversion. Do not treat them as verified land survey measurements.

Create an adjustable property boundary polygon instead of permanently hardcoding a rectangular plot.

Allow me to modify:

- Road frontage length.
- Property depth.
- Boundary corner positions.
- Road width.
- Road elevation.
- Ground elevation.
- Compass orientation.
- Farm and fodder division percentage.

Automatically recalculate the actual polygon area when its dimensions change.

## 4. MASTER SITE DIVISION — 50% FARM AND 50% FODDER

Divide the property into two approximately equal sections:

- 50% dedicated to green fodder cultivation.
- 50% dedicated to commercial goat and desi chicken farming.

Follow the attached site layout reference:

- Road on the left side in the initial top-view orientation.
- Fodder cultivation in the upper half.
- Commercial livestock farm in the lower half.
- Independent road access for the agricultural section.
- Independent road access for the commercial farm.

Both sections should have direct road frontage.

Do not place the fodder section behind the commercial farm in a way that forces agricultural vehicles to cross the animal housing area.

Calculate both sections using their actual polygon areas rather than simply dividing their visual lengths.

Include a visible internal separation fence and a controlled connecting gate for convenient fodder transportation.

Preserve the overall zoning shown in the attached reference image unless a practical or safety conflict requires a proposed adjustment.

## 5. COMMERCIAL FARM AREA DISTRIBUTION

Use the following preliminary land allocation:

| Facility | Proposed area |
|---|---:|
| Two-level animal shed, 90 × 40 ft | 3,600 sq ft |
| Outdoor goat exercise area | 3,200 sq ft |
| Feed storage facilities | 800 sq ft |
| Owner room, caretaker room and bathroom | 500 sq ft |
| Vehicle access, parking, turning and loading | 1,800 sq ft |
| Quarantine, isolation and treatment facilities | 600 sq ft |
| Water, waste and utility facilities | 600 sq ft |
| Pathways, chicken run and flexible space | 2,512.5 sq ft |
| Total commercial farm area | 13,612.5 sq ft |

These are provisional planning allocations, not fixed or certified dimensions.

Validate that every facility fits within the allocated farm zone without overlaps or blocked access.

Include actual building footprints, ramp footprints, circulation areas and setbacks in the area calculations.

If a proposed layout does not fit, identify the conflict and propose alternatives for my approval.

## 6. FOLLOW THE REFERENCE IMAGE LAYOUT

Arrange the commercial farm using the following general positions:

### Near the road-facing entrance

- Main commercial vehicle gate.
- Security and biosecurity entry point.
- Vehicle parking and manoeuvring area.
- Owner's private room.
- Separate caretaker room.
- Bathroom and toilet.
- Convenient feed delivery access.

### Central commercial farm

- Main raised two-level livestock shed.
- Large feed warehouse.
- Protected goat access ramp.
- Animal movement pathways.
- Goat exercise area.

### Animal receiving and dispatch area

- Dedicated animal loading and unloading zone.
- Temporary animal holding pen.
- Separate quarantine enclosure.
- Safe connections to animal housing.

### Far-side utility and service zone

- Water storage and distribution.
- Independent service pathway.
- Waste collection.
- Covered compost area.
- Covered urine collection tank.
- Equipment cleaning and wash area.
- Drainage infrastructure.

Keep clean feed routes, human accommodation, incoming animals and contaminated waste routes appropriately separated.

Quarantine must be physically separated from the ordinary loading holding pen and established animal groups.

## 7. COMMERCIAL VEHICLE ACCESS

This is a major new requirement.

Design the property for practical vehicle movements, including:

- Pickup trucks transporting goats.
- Feed delivery vehicles.
- Agricultural vehicles.
- Veterinary visits.
- Manure collection vehicles.
- Emergency access.

Use a realistic Indian commercial pickup vehicle as a reference model.

Provisional entrance specifications:

- Main commercial gate: approximately 16 ft wide.
- Vehicle access lane: approximately 14–16 ft wide.
- Initial vehicle manoeuvring reservation: 30 × 40 ft.

These dimensions must be adjustable and checked against the selected vehicle dimensions and turning requirements.

Include:

- Safe sloped entrance from road level +2 ft to farm ground level.
- Suitable vehicle ramp gradient and transitions.
- Road runoff interception drain.
- Non-slip access surface.
- Loading and unloading area.
- Temporary vehicle parking.
- Adequate turning and reversing space.
- Protected pedestrian routes.
- Clear emergency access.
- Lockable gates.

Vehicles must not need to enter the main animal pens.

Avoid unnecessary full-site concrete paving. Use economical surfaces appropriate for the expected vehicle loads, drainage and cleaning requirements.

## 8. INTERACTIVE VEHICLE MOVEMENT SIMULATION

Add a selectable 3D pickup vehicle to the architectural scene.

Provide a vehicle simulation mode that demonstrates:

1. Pickup arriving from the main road.
2. Entering through the commercial farm gate.
3. Descending the entrance slope.
4. Reaching the animal loading area.
5. Parking at the loading point.
6. Turning or reversing safely.
7. Exiting the farm.

Include:

- Play, pause and reset controls.
- Adjustable vehicle length and width.
- Adjustable wheelbase and turning radius.
- Visible vehicle route.
- Swept-path or clearance visualization where feasible.
- Collision and obstruction warnings.

Do not allow the simulation to ignore buildings, fences or other obstacles.

If a realistic swept-path calculation has not been implemented, clearly label the simulation as illustrative rather than verified vehicle access.

## 9. ANIMAL LOADING, UNLOADING AND BIOSECURITY

Design a dedicated commercial animal handling system.

For newly purchased goats:

- Vehicle arrival.
- Controlled unloading.
- Temporary receiving enclosure.
- Health examination.
- Separate quarantine.
- Transfer to established goat pens only after clearance.

For goats being sold or transported:

- Movement from the upper animal floor.
- Temporary dispatch holding pen.
- Protected loading route.
- Safe transfer into the pickup vehicle.

Include:

- Animal-safe loading ramps.
- Non-slip flooring.
- Continuous protective railings and mesh.
- Adjustable loading interface where practical.
- Lockable animal gates.
- Worker protection.
- Vehicle cleaning and disinfection provision.

The ramp used to reach the 8 ft elevated goat floor and the ramp used to load animals into a pickup are separate functional components.

Prevent animals from escaping onto the main road during loading and unloading.

## 10. UPDATED TWO-LEVEL ANIMAL SHED

Upgrade the original proposed 80 × 30 ft shed to a provisional 90 × 40 ft shed.

Maintain:

- Structural steel construction.
- Upper goat floor exactly 8 ft above existing farm ground level.
- Initial target of 100 male goats upstairs.
- Indian desi chickens downstairs.
- Multiple goat pens, provisionally 10 groups of 10 goats.
- Central feeding and service aisle.
- Animal-safe flooring.
- Full safety mesh.
- Secure railings.
- Protected non-slip animal ramp.
- Dry resting platforms.
- Feeding troughs.
- Drinking water arrangements.
- Independent chicken ventilation.
- Waterproof separation between both animal levels.

Use the additional available space to improve animal comfort, circulation, ventilation and maintenance access.

Calculate actual usable animal pen area after excluding aisles, equipment and structural elements.

Determine appropriate chicken capacity separately.

Do not assume the additional space automatically establishes adequate animal welfare.

## 11. KEEP ALL PREVIOUS ALL-SEASON SAFETY REQUIREMENTS

Preserve the single permanent all-season building concept.

Summer protection:

- Reflective insulated GI roofing.
- High roof and covered ridge ventilation.
- Cross ventilation.
- Agricultural circulation fans.
- External shade nets.
- Roof overhangs.
- Continuous drinking water.
- Temperature and humidity monitoring.
- Emergency power backup provision.

Winter protection:

- Permanently installed roll-down weather curtains.
- Cold-wind protection.
- Dry resting platforms and bedding.
- Controlled ventilation.
- Protected treatment areas.
- Localized emergency heating provision where required.

Monsoon protection:

- Waterproof roofing.
- Gutters and downpipes.
- Wind-driven rain protection.
- Dry storage.
- Protected animal ramps.
- Flood prevention.
- Independent stormwater drainage.

Both animal levels must receive suitable climate protection.

Changing the season mode must operate or visualize features of the same permanent structure.

Do not create different farm buildings for different seasons.

## 12. WASTE MANAGEMENT AND SITE DRAINAGE

Preserve and improve the existing waste-management architecture.

Include:

- Sealed waterproof waste separation deck.
- Goat dung collection trays and channels.
- Independent urine drainage.
- Covered urine collection tank.
- Covered compost facilities.
- Chicken litter removal.
- Contaminated wash-water collection.
- Separate clean rainwater drainage.
- Safe maintenance access.

Goat waste must never fall directly onto chickens.

Because the land is 2 ft below the road, explicitly model:

- Roadside runoff interception.
- Internal drainage slopes.
- Perimeter drainage.
- Drainage collection points.
- Sump and pump provision where gravity drainage is insufficient.
- Raised feed storage floors.
- Flood protection for chicken housing and accommodation.

Do not direct untreated contaminated wastewater into the fodder cultivation field.

Use safe, appropriately treated manure and agricultural nutrient-management arrangements subject to professional verification.

Include a selectable drainage inspection mode with colour-coded flow paths.

## 13. LARGE ONE-MONTH FEED WAREHOUSE

Increase the preliminary total storage allocation from 620 sq ft to approximately 800 sq ft.

Keep separate sections for:

- Dry fodder and hay.
- Goat concentrate feed.
- Chicken feed.
- Feed handling and internal circulation.

Provide realistic storage interiors showing:

- Fodder bales.
- Feed sacks.
- Pallets.
- Storage racks where appropriate.
- Ventilation.
- Rodent protection.
- Moisture protection.
- Secure doors.
- Loading and unloading access.

Include a practical fodder-cutting and preparation area.

Maintain safe separation between feed, medicines, cleaning chemicals and waste.

Fresh green fodder should be harvested according to daily requirements or appropriately preserved. Do not assume it can be stored for a month in an ordinary dry warehouse.

Keep the feed warehouse physically separate from Jasim Khan's private room.

## 14. OWNER AND CARETAKER ACCOMMODATION

Preserve separate facilities for:

### Jasim Khan — Owner & Founder

- Private owner room.
- Proposed size: 12 × 14 ft.
- Independent entrance.
- Bed or resting area.
- Desk and chair.
- Storage.
- Natural ventilation and lighting.
- Privacy.

### Caretaker accommodation

- Separate room.
- Proposed size: 10 × 12 ft.
- Suitable overnight facilities.

### Bathroom and toilet

- Proposed combined size: 8 × 8 ft.
- Bathing facilities.
- Toilet.
- Handwashing.
- Clean water supply.
- Separate sanitary wastewater disposal.

Keep accommodation away from the contaminated waste-management zone and animal quarantine facilities.

Do not add unnecessary luxury or decorative construction.

## 15. FODDER CULTIVATION ZONE

Develop the other 50% of the property as an interactive agricultural cultivation area.

Include:

- Multiple selectable cultivation plots.
- Seasonal fodder crop sections.
- Perennial fodder grass sections.
- Irrigation water lines.
- Water distribution valves.
- Agricultural pathways.
- Harvesting access.
- Independent roadside agricultural gate.
- Controlled access to the feed preparation area.
- Agricultural drainage.

Represent potential crops such as:

- Hybrid Napier grass.
- Berseem.
- Fodder maize.
- Cowpea.

These are candidate crops, not a finalized agricultural production plan.

Make crop type, plot size, row spacing and irrigation arrangements editable.

Provide an agricultural information panel showing:

- Total cultivation area.
- Individual crop plot area.
- Estimated harvest quantities when supporting assumptions are available.
- Seasonal crop schedule.
- Estimated contribution to animal feed requirements.

Do not claim that half a bigha can supply the entire annual feed requirement of 100 goats without a verified calculation.

The objective is to reduce purchased fodder expenses.

## 16. FUTURE EXPANSION AND COMMERCIAL SCALABILITY

Maintain the long-term target of 500 male goats.

Include an optional future expansion visualization.

Show how additional modules could connect to:

- Animal housing.
- Feed storage.
- Water distribution.
- Electricity.
- Drainage.
- Manure processing.
- Vehicle access.

Do not overcrowd the current land to accommodate 500 goats.

Future expansion must assume additional land or a separately approved site allocation.

Keep the initial 50% fodder cultivation requirement intact unless I explicitly approve a different division.

## 17. PRESERVE ALL EXISTING INTERACTIVE FEATURES

Do not remove working application features.

Retain or improve:

- 360-degree rotation.
- Smooth zoom.
- Pinch zoom.
- Pan.
- Camera presets.
- Front, rear, left and right views.
- Goat interior view.
- Chicken interior view.
- Aerial view.
- Warehouse interior.
- Owner room inspection.
- Roof removal.
- Floor visibility.
- Cutaway mode.
- Waste inspection mode.
- Seasonal visualization.
- Object hierarchy.
- Object selection.
- Object highlighting.
- Property editing.
- Natural-language command workflow.
- Undo and redo.
- Save and restore.
- JSON import and export.

Maintain the responsive interface for phone, tablet, Mac and desktop browsers.

## 18. EXPAND OBJECT SELECTION AND EDITING

Every new master-plan component must be individually selectable.

Include:

- Complete land boundary.
- Individual property boundary corners.
- Commercial farm zone.
- Fodder cultivation zone.
- Individual crop plots.
- Road.
- Agricultural gate.
- Commercial gate.
- Vehicle.
- Vehicle route.
- Vehicle ramp.
- Parking area.
- Loading area.
- Holding pen.
- Quarantine enclosure.
- Irrigation lines.
- Drainage channels.
- Exercise yard.
- All existing buildings and utility components.

When I select an object, display:

- Persistent object ID.
- Object name.
- Current design version.
- Dimensions.
- Area.
- Position.
- Elevation.
- Material.
- Relevant constraints.
- Connected components.

Allow direct property editing and supported text commands.

Preserve the existing Copy Selection Context and Copy Edit Request workflow for Codex.

Include the selected object's design version in every exported edit request.

This is essential so Codex knows exactly which object and which architectural version I want to change.

Examples:

- Increase the commercial entrance width by 4 feet.
- Move this feed warehouse closer to the agricultural gate.
- Make the selected vehicle ramp less steep.
- Move my private room away from the animal shed.
- Increase the selected fodder plot.
- Add another drainage channel here.
- Remove this unnecessary structure.
- Increase the loading area for a bigger pickup.

During local development, implement a reliable method for transferring selection context to Codex where supported.

Otherwise, use the structured copy-and-paste workflow.

Do not claim that Codex automatically knows what I selected in the browser unless this integration has been implemented and verified.

## 19. VISUAL QUALITY AND USER INTERFACE

Maintain the existing Niyyah Farms branding:

- Forest Green: #14392D
- Royal Gold: #D8B878
- Warm Ivory: #F5F0E3
- Charcoal: #292D30

The new architecture should have premium, realistic 3D graphics with:

- Realistic agricultural land.
- Detailed fodder crop rows.
- Realistic road surface.
- Accurate relative elevations.
- Detailed pickup vehicle.
- Structural steel.
- Corrugated roofs.
- Aluminium boundary mesh.
- Realistic goat and chicken models.
- Natural lighting and shadows.

Do not add ornamental landscaping, expensive decorative walls or luxury construction.

Add the following interface modules:

- Design version selector.
- Version history panel.
- Site area breakdown.
- Farm/fodder allocation display.
- Vehicle movement controls.
- Agricultural cultivation controls.
- Site elevation controls.
- Drainage inspection controls.
- Geometry validation panel.

Preserve a clean, professional and responsive interface.

## 20. PROJECT DOCUMENTATION AND PERSISTENT MEMORY

Update the project documentation so future Codex sessions can understand the complete project without previous chat memory.

Update:

- AGENTS.md
- PROJECT_SPEC.md
- README.md
- CHANGELOG.md
- DEPLOYMENT.md
- Scene data documentation.
- Version registry.
- Asset license records.

Store the approved requirements, proposed dimensions and owner decisions separately from temporary design assumptions.

Record all V2.0 changes.

Preserve the original V1.0 architectural requirements and scene snapshot.

## 21. TESTING AND VALIDATION

Before completing the upgrade, test:

- Original design remains accessible.
- Version switching works.
- Previous design snapshots remain unchanged.
- Restoring an earlier version works.
- Creating a new version from an earlier version works.
- Both land sections calculate correctly.
- Boundary modifications update the total area.
- Vehicle movements and clearance warnings work as implemented.
- Object selection works for all new components.
- Natural-language selection-context export includes the correct version.
- Adding, moving, resizing and deleting objects work.
- Undo and redo work.
- Seasonal visualization works.
- Roof and floor visibility work.
- Existing interior views work.
- Responsive mobile and desktop layouts work.
- Development server runs.
- Production build succeeds.

Check for:

- Building overlaps.
- Boundary violations.
- Blocked vehicle routes.
- Unsafe animal ramp geometry.
- Insufficient animal space.
- Missing protective mesh.
- Waste separation problems.
- Drainage conflicts.

Distinguish automated geometry checks from professional structural, veterinary, agricultural and civil engineering verification.

Do not represent conceptual validation as certified safety approval.

## 22. DEPLOYMENT

Continue developing and testing locally.

Keep the application compatible with eventual deployment through Vercel or another suitable free hosting platform.

All important saved architectural versions should remain accessible through the final hosted application.

Do not publish or deploy the project until Jasim Khan explicitly approves the final architecture.

Do not introduce mandatory paid APIs, databases or hosting services for core functionality.

## 23. EXECUTION INSTRUCTIONS

Begin with the following sequence:

1. Inspect the existing working project.
2. Preserve the current architecture and source code.
3. Implement permanent architectural version management.
4. Create V2.0 as a new design derived from the existing project.
5. Update the property boundary and roadside layout using the attached reference image.
6. Implement the 50% farm and 50% fodder land division.
7. Update the commercial farm layout and vehicle access.
8. Add agricultural cultivation and irrigation features.
9. Preserve and improve all animal safety features.
10. Implement all new selectable and editable objects.
11. Test the existing and new designs.
12. Update documentation.
13. Run the local application and present V2.0 for owner review.

Do not stop after providing a development plan. Implement the actual upgrade.

Do not overwrite previous designs.

Do not create a PowerPoint presentation.

Do not publish the website without approval.

Project: Niyyah Farms Architecture Studio — V2.0 Roadside Master Plan.

Owner & Founder: Jasim Khan.

Rooted in Purpose. Growing with Care.