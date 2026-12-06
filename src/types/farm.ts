import type {FarmPlanning} from '../data/planning'

export const kinds = ['site','road','path','shed','floor','roof','frame','mesh','gate','pen','chicken','room','store','ramp','stairs','fan','curtain','shade','tank','pipe','drain','tray','compost','door','window','equipment','sign','animals','parcel','corner','crop','vehicle','route','station'] as const
export const zones = ['Site & access','Livestock housing','Feed storage','Accommodation','Health & quarantine','Waste management','Water & utilities','Animal movement','Fodder cultivation'] as const
export const layers = ['Roof','Goat floor','Chicken floor','Structure','Safety mesh','Boundary','Curtains','Shade nets','Animals','Equipment','Plumbing','Electrical','Waste'] as const
export const materials = ['Galvanized steel','Reflective GI','Aluminium mesh','Concrete','Timber','Compacted earth','Dry litter','HDPE','Insulated panel','Glass','Asphalt'] as const
export type Kind = typeof kinds[number]
export type Zone = typeof zones[number]
export type Layer = typeof layers[number]
export type Material = typeof materials[number]
export const facilityGroups=['Animal housing','Human accommodation','Feed storage','Agriculture','Waste management','Vehicle circulation','Health and biosecurity','Water and utilities','Site'] as const
export type FacilityGroup=typeof facilityGroups[number]
export const wasteAssumptionKeys=['goatSolidsKg','goatUrineL','chickenLitterKg','chickens','dungBulkDensity','litterBulkDensity','fillPercent','intervalDays'] as const
export type WasteAssumptions=Partial<Record<typeof wasteAssumptionKeys[number],number>>
export type Point = {x:number; z:number}
export type SitePlan = {
  corners: [Point, Point, Point, Point];
  farmShare:number; roadWidth:number; roadElevation:number; groundElevation:number; northBearing:number;
}
export type Object3 = {
  id: string; name: string; kind: Kind; zone: Zone; parentId?: string; layer?: Layer;
  x: number; z: number; elevation: number; width: number; length: number; height: number; rotation: number;
  material: Material; color: string; visible: boolean; locked: boolean; footprint?: boolean;
  variant?: string; rise?: number; slope?: number; landing?: number; count?: number;
  polygon?: Point[]; crop?: string; rowSpacing?: number; irrigation?: string; yieldPerCut?: number; cutsPerYear?: number; dryMatterPercent?: number; wheelbase?: number; turnRadius?: number;
  facility?:FacilityGroup; facilityDetail?:boolean; notes?: string; related?: string[]; revision?: string;
}
export type Farm = { schema: 1 | 2; label: string; designId?: string; viewerVersion?: '3.0.1' | '3.1.0'; objects: Object3[]; site?: SitePlan; wasteAssumptions?:WasteAssumptions; planning?:Partial<FarmPlanning> }
export type Revision = { id: string; name: string; date: string; approved: boolean; farm: Farm; parentId?: string; summary?: string }
export type Quality = 'Low' | 'Medium' | 'High'
export type Season = 'Summer' | 'Winter' | 'Monsoon'
