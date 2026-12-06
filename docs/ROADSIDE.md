# V2.0 Roadside master plan

This document describes the archived horizontal scene. The current orientation is recorded in [V2.1](ROADSIDE-V2.1.md).

## Owner requirements

The road-facing agricultural property in Ghazipur is approximately one bigha. Preserve an independent road entrance for each parcel and approximately half the land for fodder. The commercial plan targets 100 male goats above the desi chicken level and retains the ₹10 lakh budget target. Reserve additional land for the long-term target of 500 male goats. The owner approves the final architecture before hosting.

## Modeled assumptions

- The supplied brief describes the reference layout in words. The default drawing uses a 225 ft depth across the road and 121 ft frontage on the left in Top view. Site settings accept an ordered convex four-corner boundary. Road width defaults to 24 ft, road level to +2 ft, and ground to 0 ft. Compass bearing is provisional and rotates the north indicator. The split is solved by polygon area at 50%, yielding 13,612.5 ft² per parcel.
- The 90 × 40 ft shed reuses V1 steel, ventilation, curtains, gutters, slatted goat floor, and sealed deck and waste fixtures. The upper floor stays 8 ft above the ground setting. The goat-yard footprint is 3,200 ft². The indoor estimate deducts modeled trough space and a 3 ft²-per-pen fixture allowance. Verify usable area, stocking, evacuation, flood levels, ventilation and veterinary separation.
- Road-facing facilities include a feed apron and raised 800 ft² of dry fodder, goat concentrate and chicken feed stores, plus independent owner, caretaker and sanitary facilities. The proposal shows a 16 ft gate, 18 ft entrance ramp, 30 × 40 ft court, pickup loading ramp, receiving and dispatch pens, and a quarantine pen on the far side. The dry feed store is independent of the owner's room.
- The pickup uses Bolero Pik-Up family proportions and a provisional 19 ft centerline turning radius. The route uses a quarter circle, a loading stop and reverse-out traversal. The clearance pass samples the oriented pickup envelope with a 0.35 ft margin against modeled solid footprints and checks the gate and outer road edge. It omits steering transition dynamics, vertical vehicle clearance, traffic and drivers' view. The loading ramp ends alongside the pickup and still needs a verified transfer interface. [Mahindra Bolero Pik-Up brochure](https://auto.mahindra.com/on/demandware.static/-/Sites-amc-Library/en_IN/-/media/project/mahindra/dotcom/mahindra/download-brochure/bolero-pick-up-brochure/pik-up/pikup-english-bro.pdf#page=4)
- Clean stormwater, field drainage, animal waste, contaminated wash water and sanitary collection have separate modeled connections. Channel falls, runoff routes, the sump/pump, waste containment and flood levels require civil verification. The drainage layer is a schematic routing inspection.
- Crop plots show editable varieties, row spacing and irrigation methods. Enter measured or locally supported yield, cut frequency and dry-matter assumptions to see a conditional annual harvest and dry-fodder contribution. Confirm the inputs with an agronomist. The fodder field receives no modeled untreated wastewater flow.
- The area schedule clips footprints to the commercial parcel, removes geometric overlaps from overall occupied area and screens the residual space against a conceptual 2 ft inset. Facility allocations in the brief are planning reservations. Individual geometry, yard area, clear routes and residual land remain visible for review.

## Versions and portability

`baseline.json` retains the original V1 working scene. `roadside.json` stores the V2 source scene and its editable site parameters. `design-registry.json` records the saved version IDs, dates, parent, scene schema and approval state. The editor reads old schema 1 JSON and the schema 2 roadside scene. Edits use working copies. Record significant future versions by adding immutable scene and registry entries in Git. Export browser versions as JSON to carry them to another device or add them to the repository for review.

The Git tags `v1.0.0` and `v2.0.0` identify the application snapshots. Git history tracks the application separately from browser design approvals. Approval recorded in the app is a local review annotation carried by exported JSON.
