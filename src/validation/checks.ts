import {angle,byId,world} from '../data/model'
import type {Farm,Object3} from '../types/farm'
export type Finding={level:'conflict'|'review';title:string;detail:string;ids?:string[]}
type Foot={id:string;name:string;x:number;z:number;width:number;length:number;rotation:number}
const axes=(a:number)=>[[Math.cos(a),-Math.sin(a)],[Math.sin(a),Math.cos(a)]]
function radius(o:Foot, ax:number,az:number){
  const [u,v]=axes(angle(o.rotation))
  return (Math.abs(u[0]*ax+u[1]*az)*o.width+Math.abs(v[0]*ax+v[1]*az)*o.length)/2
}
export function intersects(a:Foot,b:Foot){
  return [...axes(angle(a.rotation)),...axes(angle(b.rotation))].every(([x,z])=>Math.abs((a.x-b.x)*x+(a.z-b.z)*z)<radius(a,x,z)+radius(b,x,z)-.08)
}
export function validate(farm:Farm):Finding[]{
  const m=byId(farm)
  const items=farm.objects
  const site=m.get('SITE-001')
  const conflicts:Finding[]=[]
  const issue=(title:string,detail:string,ids:string[])=>conflicts.push({level:'conflict',title,detail,ids})
  const foot=(o:Object3):Foot=>({...o,...world(o,m),...(o.kind==='ramp'||o.kind==='stairs'?{width:o.length,length:o.width}:{})})
  const buildings=items.filter(o=>o.footprint).map(foot)
  if(site){
    const out=items.filter(o=>o.kind!=='site'&&o.kind!=='road'&&o.id!=='ENTRY-001'&&o.layer!=='Boundary').filter(o=>{
      const a=foot(o)
      const direction=axes(angle(site.rotation))
      const limits=[site.width/2,site.length/2]
      return direction.some(([x,z],i)=>Math.abs((a.x-site.x)*x+(a.z-site.z)*z)+radius(a,x,z)>limits[i]+.12)
    })
    for(const o of out) issue('Outside plot boundary',o.name,[o.id])
    if(site.width!==120||site.length!==60||site.elevation+site.height!==0) issue('Confirmed plot datum changed','Required plot: 120 × 60 ft at finished ground datum 0 ft.',[site.id])
  }
  for(const [i,a] of buildings.entries())for(const b of buildings.slice(i+1))if(intersects(a,b)) {
    issue('Facility overlap',`${a.name} overlaps ${b.name}. Rezone or assess additional land.`,[a.id,b.id])
  }
  for(const path of items.filter(o=>o.kind==='path'&&!o.parentId)){
    for(const b of buildings.filter(b=>intersects(foot(path),b)))issue('Potentially blocked route',`${path.name} intersects ${b.name}.`,[path.id,b.id])
  }
  if((m.get('ACCESS-001')?.length??0)<7)issue('Feed access clearance','The provisional delivery lane is 7 ft wide. Check equipment turning and delivery clearance.',['ACCESS-001'])
  const floor=m.get('FLOOR-001')
  if(!floor||Math.abs(world(floor,m).elevation-8)>.001)issue('Goat floor datum changed','Confirmed goat floor elevation is exactly +8 ft.',['FLOOR-001'])
  const road=m.get('ROAD-001')
  if(!road||Math.abs(road.elevation+road.height-2)>.001)issue('Road datum changed','Adjoining road is +2 ft above existing ground.',['ROAD-001'])
  if(!m.has('RAMP-001'))issue('Goat access missing','Provide animal access and evacuation from the upper level.',['RAMP-001'])
  for(const r of items.filter(o=>o.kind==='ramp'&&o.variant!=='vehicle')){
    const actual=(r.rise??0)/r.length
    if(actual>.20+.0001||actual<=0||r.width<5||!r.landing||r.landing<5)issue('Ramp geometry needs review','Concept thresholds are 1:5 maximum grade, 5 ft clear width and a 5 ft landing. Confirm safe dimensions for animals and evacuation.',[r.id])
    if(r.id==='RAMP-001'){
      const landing=m.get('LANDING-001'), wr=world(r,m)
      const end={x:wr.x+Math.cos(angle(wr.rotation))*r.length/2,z:wr.z-Math.sin(angle(wr.rotation))*r.length/2}
      if(!landing||Math.abs(wr.elevation+(r.rise??0)-world(landing,m).elevation)>.15||Math.abs(end.x-landing.x)>landing.width/2+.2||Math.abs(end.z-landing.z)>landing.length/2+.2)issue('Ramp and landing disconnected','Align the ramp end with the upper landing and goat floor.',['RAMP-001','LANDING-001'])
      if(!m.has('RAMP-MESH-001'))issue('Landing guard missing','Replace protective mesh and railings.',['LANDING-001'])
      for(const b of buildings.filter(b=>intersects(foot(r),b)))issue('Ramp footprint obstructed',`${r.name} crosses ${b.name}.`,[r.id,b.id])
    }
  }
  const requiredMesh=['MESH-UP-1-WEST','MESH-UP-1-EAST','MESH-UP-3-WEST','MESH-UP-3-EAST','MESH-END-1-UP','MESH-END-3-UP','GATE-GOAT-001']
  if(requiredMesh.some(id=>!m.has(id)))issue('Upper safety enclosure incomplete','A protective mesh panel or access gate is missing.',requiredMesh.filter(id=>!m.has(id)))
  const waste=['DECK-001','TRAY-001','TRAY-002','TRAY-003','TRAY-004','TRAY-005','WASTE-LINE-001','URINE-001','COMPOST-001','WASH-SUMP-001']
  if(waste.some(id=>!m.has(id)))issue('Waste separation incomplete','Dedicated trays, sealed deck, collection and covered treatment are required.',waste.filter(id=>!m.has(id)))
  const deck=m.get('DECK-001')
  if(deck&&floor&&(deck.width+.01<floor.width||deck.length+.01<floor.length||Math.abs(deck.x-floor.x)>.05||Math.abs(deck.z-floor.z)>.05||world(deck,m).elevation+deck.height>world(floor,m).elevation))issue('Separation deck misaligned','The entire occupied upper floor requires containment above a sealed chicken ceiling.',['DECK-001','FLOOR-001'])
  if(!m.has('STORM-SUMP-001')||!m.has('DRAIN-ENTRY'))issue('Stormwater interception incomplete','Provide an entry interceptor and verify a separate outlet or pumped sump.',['STORM-SUMP-001','DRAIN-ENTRY'])
  for(const o of items)if([o.width,o.length,o.height].some(v=>!Number.isFinite(v)||v<.05))issue('Invalid dimensions',o.name,[o.id])
  const c=capacities(farm)
  const welfare:Finding[]=[]
  const shortage=(title:string,detail:string,ids:string[])=>welfare.push({level:'review',title,detail,ids})
  if(c.headcount>c.adultGoatLimit)shortage('100-goat target needs more pen area',
    `The adult-male area screen yields up to ${c.adultGoatLimit} from gross pen areas. For owner review: enlarge pens or use additional land, or consider a smaller first cohort. Confirm the age and size of animals.`,['SHED-001','GOAT-YARD-001'])
  if(c.yardArea<c.targetPaddock)shortage('Outdoor goat area is constrained',
    `The modeled yard is ${Math.round(c.yardArea)} ft². The CIRG adult-male open-paddock comparison is about ${Math.round(c.targetPaddock)} ft² at the proposed headcount. Review supplemental land or a managed outdoor program.`,['GOAT-YARD-001'])
  if(c.fodder<c.targetFeed)shortage('Dry fodder storage needs a top-up',
    `The current assumptions leave approximately ${Math.round(c.targetFeed-c.fodder)} kg of the 30-day dry fodder demand uncovered. For owner review: confirm actual bale density and stacking clearance or schedule supplemental dry deliveries.`,['FEED-DRY-001'])
  return [...conflicts,...welfare,
    {level:'review',title:'Livestock welfare and site capacity',detail:'Verify stocking density, individual pen usable area, exercise area, quarantine separation, evacuation, and chicken capacity before approving occupancy.',ids:['SHED-001','GOAT-YARD-001']},
    {level:'review',title:'Structural steel and foundations',detail:'Engineer the elevated 8 ft deck, livestock loads, bracing, mesh fixings, wind uplift, foundations and tank support.'},
    {level:'review',title:'Biosecurity and evacuation',detail:'Check quarantine and recovery separation, staff movement, a second safe animal evacuation strategy and clean versus contaminated routes.'},
    {level:'review',title:'Monsoon drainage and waste containment',detail:'Survey levels and check separation integrity, falls, sump sizing, runoff, maintenance clearances and sanitary disposal.'},
    {level:'review',title:'Feed and ₹10 lakh target',detail:'Confirm local rates, feed intake, usable stacking volume, fire safety and feed rotation. The budget remains an owner target.'},
    {level:'review',title:'Ventilation and water demand',detail:'Verify heat stress, humidity, fresh-air opening, backup power, and daily demand and storage.'}
  ]
}
export function areas(farm:Farm) {
  const site=farm.objects.find(o=>o.id==='SITE-001')
  const totals:Record<string,number>={}
  for(const o of farm.objects.filter(o=>o.footprint))
    totals[o.zone]=(totals[o.zone]??0)+o.width*o.length
  return {site:site?site.width*site.length:0,totals,footprint:Object.values(totals).reduce((a,b)=>a+b,0)}
}
export function capacities(farm:Farm){
  const goats=farm.objects.filter(o=>o.kind==='pen'&&o.count)
  const chicken=farm.objects.filter(o=>o.kind==='chicken'&&o.parentId==='SHED-001').reduce((a,o)=>a+o.width*o.length,0)
  const dry=farm.objects.find(o=>o.id==='FEED-DRY-001')
  const feed=farm.objects.filter(o=>o.kind==='store').reduce((a,o)=>a+o.width*o.length,0)
  const headcount=goats.reduce((a,o)=>a+(o.count??0),0)
  const netChicken=chicken*.70
  const fodder=(dry?dry.width*dry.length:0)*.50*5*.028316846592*100
  const adultFt2=2/.3048**2
  const adultGoatLimit=goats.reduce((a,o)=>a+Math.floor(o.width*o.length/adultFt2),0)
  const yardArea=farm.objects.filter(o=>o.kind==='pen'&&o.zone==='Animal movement').reduce((a,o)=>a+o.width*o.length,0)
  return {headcount,pens:goats.length,adultGoatLimit,yardArea,targetPaddock:headcount*adultFt2*2,netChicken,chickenDraft:Math.floor(netChicken/4),fodder,feed,targetFeed:headcount*30*1.1}
}
