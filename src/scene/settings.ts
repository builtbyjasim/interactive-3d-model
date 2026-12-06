export const presets=['Aerial overview','Front exterior','Rear exterior','Left exterior','Right exterior','Goat floor interior','Chicken floor interior','Top view','Feed warehouse interior','Owner room interior','Waste inspection','Pickup access','Goat floor interior B','Chicken floor interior B','Water supply inspection'] as const
export type Preset=typeof presets[number]

export const exteriorViews = [
  ['Front view','Front exterior'], ['Rear view','Rear exterior'],
  ['Left view','Left exterior'], ['Right view','Right exterior'],
  ['Top view','Top view'], ['3D aerial view','Aerial overview'],
  ['Fit entire farm','Fit farm'],
] as const

export const facilityViews = [
  {name:'Goat Shed A interior', mode:'Goat floor interior', id:'SHED-001', floor:'upper'},
  {name:'Goat Shed B interior', mode:'Goat floor interior B', id:'SHED-001-B', floor:'upper'},
  {name:'Chicken Shed A interior', mode:'Chicken floor interior', id:'SHED-001', floor:'lower'},
  {name:'Chicken Shed B interior', mode:'Chicken floor interior B', id:'SHED-001-B', floor:'lower'},
  {name:'Feed House 1 interior', mode:'Feed warehouse interior', id:'FEED-DRY-001', floor:'room'},
  {name:'Feed House 2 interior', mode:'Feed House 2 interior', id:'FEED-GOAT-001', floor:'room'},
  {name:'Office and caretaker room interior', mode:'Owner room interior', id:'OWNER-ROOM-001', floor:'room'},
  {name:'Quarantine and isolation', mode:'Quarantine and isolation', id:'HEALTH-001', floor:'station'},
  {name:'Covered waste station', mode:'Covered waste station', id:'WASTE-STATION-001', floor:'station'},
  {name:'Summer shade shelter', mode:'Summer shade shelter', id:'SUN-SHELTER-001', floor:'station'},
  {name:'Water tank and borewell', mode:'Water tank and borewell', id:'WATER-TANK-001', floor:'utility'},
] as const

export type CameraMode = Preset | typeof facilityViews[number]['mode'] | 'Fit farm' | 'Focus selection' | 'Facility overview'
export type CameraRequest = {
  key:number
  mode:CameraMode
  facilityId?:string
  duration?:number
}
export const farmTour:readonly {name:string;mode:CameraMode;id?:string}[] = [
  {name:'Complete aerial overview',mode:'Aerial overview'},
  {name:'Main entrance',mode:'Facility overview',id:'GATE-001'},
  {name:'Fodder cultivation',mode:'Facility overview',id:'ZONE-FODDER'},
  {name:'Goat Shed A exterior',mode:'Facility overview',id:'SHED-001'},
  {name:'Goat Shed A interior',mode:'Goat floor interior'},
  {name:'Goat Shed B interior',mode:'Goat floor interior B'},
  {name:'Ground-floor chicken housing',mode:'Chicken floor interior'},
  {name:'Central exercise yard',mode:'Facility overview',id:'GOAT-YARD-001'},
  {name:'Feed houses',mode:'Facility overview',id:'FEED-DRY-001'},
  {name:'Summer shade shelter',mode:'Summer shade shelter'},
  {name:'Office and caretaker room',mode:'Owner room interior'},
  {name:'Water tank and borewell',mode:'Water tank and borewell'},
  {name:'Quarantine and isolation',mode:'Quarantine and isolation'},
  {name:'Covered waste management station',mode:'Covered waste station'},
  {name:'Final aerial overview',mode:'Aerial overview'},
]

export const orbitActions = [
  'Rotate clockwise','Rotate anticlockwise','Tilt camera up','Tilt camera down',
  'Pan left','Pan right','Pan forward','Pan backward','Zoom in','Zoom out',
] as const
export const walkActions = [
  'Move forward','Move backward','Move left','Move right','Turn left','Turn right','Look up','Look down',
] as const
export type CameraAction = typeof orbitActions[number] | typeof walkActions[number]
export type CameraInput = {
  pulses:CameraAction[]
  held:Map<string,{action:CameraAction;since:number}>
}
export type WalkStart = {id:string; floor:'upper'|'lower'|'room'|'entry'|'access'}
export const walkStarts:readonly (WalkStart & {name:string})[] = [
  {id:'ENTRY-001',floor:'entry',name:'Main entrance'},
  {id:'SHED-001',floor:'upper',name:'Goat Shed A'},
  {id:'SHED-001-B',floor:'upper',name:'Goat Shed B'},
  {id:'SHED-001',floor:'lower',name:'Chicken Shed A'},
  {id:'SHED-001-B',floor:'lower',name:'Chicken Shed B'},
  {id:'FEED-DRY-001',floor:'room',name:'Feed House 1'},
  {id:'FEED-GOAT-001',floor:'room',name:'Feed House 2'},
  {id:'OWNER-ROOM-001',floor:'room',name:'Office and caretaker room'},
  {id:'RAMP-001',floor:'access',name:'Goat access ramp'},
  {id:'STAIRS-001',floor:'access',name:'Worker stairs'},
  {id:'HEALTH-001',floor:'room',name:'Quarantine and isolation'},
  {id:'WASTE-STATION-001',floor:'room',name:'Covered waste station'},
  {id:'SUN-SHELTER-001',floor:'room',name:'Summer shade shelter'},
]
