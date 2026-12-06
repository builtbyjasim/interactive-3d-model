# Architecture and concept assumptions

## Geometry and data

The model uses feet internally. X increases east, Z increases south and Y measures elevation. Local child transforms are relative to the parent and inherit yaw. World transforms appear in exported selection context. Geometry builders interpret dimensions by component type. Ramp length is horizontal run, with a grade ratio equal to rise divided by run. The GLB export applies a factor of 0.3048 for metres.

Baseline plot ground is 0 ft, road finish is +2 ft and slatted goat finish is +8 ft. The hardstand footprint is a concept placement, with the route intersections screened in plan. The model contains a separate sealed deck, sloped tray spaces, collection routes and significant review requirements around tray accessibility and service clearance.

Shed and room planar dimensions propagate to directly attached structures, stored children and roof clearances according to the component generator. The editor validates the working state after each targeted change. Resizing assemblies may require independent adjustments to a connected landing, service path or gate. Scope changes appear in the edit history and geometry checks.

Inspection visibility considers parent groups and active layers. It is independent of the editable object visibility property. Exterior roof panels, upper and lower levels, weather features and circulation equipment share one baseline across seasonal modes.

## Planning computations

- The CIRG comparison for adult male goats uses 2 m² per head in the shelter and twice that area in the open paddock. The model screens each proposed pen at its gross footprint. The baseline ten pens provide 1,747.9 ft² before deductions and screen at up to 80 adult males in groups of eight. The 100-goat target remains visible for planning. [ICAR–CIRG goat housing extension note](https://www.cirg.res.in/assets/downloads/Technology/extension/English_50_25_10%20Goat%20housing.pdf#page=2)
- The chicken estimate takes 70% of the four modeled enclosures as an initial usable-area assumption and applies the DAHD backyard coop reference of 4 ft² per bird. This yields an indoor floor-area screen of 268 birds. The small outdoor run, ventilation, housing system and flock management need separate assessment before an occupancy decision. [DAHD poultry management guide](https://www.dahd.gov.in/static/uploads/2026/06/7f33635042274f78dc386d8f6aadaa70.pdf#page=7)
- The 400 ft² dry fodder store screens at about 2,832 kg with 50% stackable floor, 5 ft stack height and 100 kg/m³ bulk density. An illustrative 1.1 kg of dry fodder per goat per day implies 3,300 kg for 100 goats over 30 days. These assumptions are planning inputs. Measure actual bale density and ration, plan concentrate separately and confirm aisle and fire clearances. The feed loading area includes daily green fodder delivery.
- Indoor capacity, the limited yard, quarantined animal segregation and the ₹10 lakh budget are unresolved feasibility decisions. The expansion view shows four off-plot conceptual modules. Sizing additional land and infrastructure depends on the verified capacity of the approved module.

## Rendering scope

Meshes use shared material parameters and merged geometry within architectural components. Animal groups use instanced rendering. Low graphics mode reduces repeated detail, eliminates dynamic shadows and uses device pixel ratio 1. Medium and High enable progressively larger shadow maps and render resolution. The renderer independently selects actual model components, with sparse geometry for mesh walls to preserve access to underlying spaces.

The GLB is a visual export. Inspection overlays, clipping and approval metadata live in the editor and project JSON. Hardware-accelerated WebGL is required for the viewport. The editor includes a WebGL fallback message.
