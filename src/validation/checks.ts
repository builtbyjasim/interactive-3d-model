import {angle,byId,world} from '../data/model'
import type {Farm,Object3} from '../types/farm'
export type Finding={level:'conflict'|'review';title:string;detail:string;ids?:string[]}
import {axes,footprintCorners,intersects,objectFootprint,radius} from './footprints'
import {farmPlanning} from '../data/planning'
import {polygonArea,insidePolygon,siteZones} from '../data/site'
import {roadRouteReview,vehiclePlan} from '../data/vehicle'
import {forwardExitScreen,yardExtensionScreen} from './alternatives'
import {clipped,landUse} from './landUse'
import {stationId,wastePlan} from '../data/waste'
export {intersects} from './footprints'
export function validate(farm:Farm):Finding[]{
  const m=byId(farm)
  const items=farm.objects
  const site=m.get('SITE-001')
  const conflicts:Finding[]=[]
  const issue=(title:string,detail:string,ids:string[])=>conflicts.push({level:'conflict',title,detail,ids})
  const foot=(o:Object3)=>objectFootprint(o,m)
  const master=farm.site?siteZones(farm.site):null
  const ground=farm.site?.groundElevation??0
  const reverse=farm.designId==='v3.0'
  const buildings=items.filter(o=>o.footprint).map(foot)
  if(master&&farm.site){
    for(const o of items.filter(o=>(o.footprint||o.kind==='crop'||o.kind==='path'||o.id==='RAMP-001')&&!o.parentId)){
      const parcel=o.zone==='Fodder cultivation'?master.fodder:master.commercial
      if(footprintCorners(foot(o)).some(point=>!insidePolygon(point,parcel)))issue('Outside assigned parcel',o.name,[o.id])
    }
    const cropPlots=items.filter(o=>o.kind==='crop')
    const agriculturePaths=items.filter(o=>o.kind==='path'&&o.zone==='Fodder cultivation')
    cropPlots.forEach((plot,i)=>{
      for(const other of [...cropPlots.slice(i+1),...agriculturePaths]){
        if(intersects(foot(plot),foot(other)))issue('Cultivation overlap',`${plot.name} intersects ${other.name}.`,[plot.id,other.id])
      }
    })
    if(reverse){
      const feed=vehiclePlan(farm,'feed')
      if(feed?.problem)issue('Feed-delivery route obstructed',feed.problem.obstruction??'Route collision',['FEED-DROP-001',...(feed.problem.obstacleId?[feed.problem.obstacleId]:[])])
      if(!feed)issue('Feed delivery stop missing','Provide a shared stop inside the yard.',['FEED-DROP-001'])
    }
    const vehicle=vehiclePlan(farm)
    if(vehicle?.problem)issue('Pickup route obstructed',vehicle.problem.obstruction??'Route collision',['VEHICLE-ROUTE-001',...(vehicle.problem.obstacleId?[vehicle.problem.obstacleId]:[])])
    for(const warning of vehicle?.issues??[])issue('Vehicle access check',warning,['PICKUP-001','ENTRY-001'])
    if(!vehicle)issue('Pickup route incomplete','A vehicle, route, entrance, or loading bay is missing.',['VEHICLE-ROUTE-001'])
    for(const id of ['DRAIN-ENTRY','AG-DRAIN-001','WASH-SUMP-001','STORM-SUMP-001','SANITARY-SUMP-001']){
      if(!m.has(id))issue('Drainage circuit incomplete',`Required collection component ${id} is missing.`,[id])
    }
    if(items.filter(o=>o.zone==='Waste management'&&!o.parentId).some(o=>insidePolygon(o,master.fodder)))issue('Waste component in fodder parcel','Keep contaminated handling and collection within the commercial parcel.',['ZONE-FODDER'])
  }else if(site){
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
  for(const path of items.filter(o=>o.kind==='path'&&!o.parentId&&o.variant!=='parking'&&(!reverse||o.elevation<ground+1))){
    for(const b of buildings.filter(b=>intersects(foot(path),b)))issue('Potentially blocked route',`${path.name} intersects ${b.name}.`,[path.id,b.id])
  }
  if((m.get('ACCESS-001')?.length??0)<7)issue('Feed access clearance','The provisional delivery lane is 7 ft wide. Check equipment turning and delivery clearance.',['ACCESS-001'])
  const floor=m.get('FLOOR-001')
  if(!floor||Math.abs(world(floor,m).elevation-ground-8)>.001)issue('Goat floor datum changed','Confirmed goat floor elevation is exactly +8 ft.',['FLOOR-001'])
  const road=m.get('ROAD-001')
  if(!road||Math.abs(road.elevation+road.height-(farm.site?.roadElevation??2))>.001)issue('Road datum changed','The road surface must match the site road datum.',['ROAD-001'])
  if(!m.has('RAMP-001'))issue('Goat access missing','Provide animal access and evacuation from the upper level.',['RAMP-001'])
  for(const r of items.filter(o=>o.kind==='ramp'&&o.variant!=='vehicle')){
    const actual=(r.rise??0)/r.length
    if(actual>.20+.0001||actual<=0||r.width<5||!r.landing||r.landing<5)issue('Ramp geometry needs review','Concept thresholds are 1:5 maximum grade, 5 ft clear width and a 5 ft landing. Confirm safe dimensions for animals and evacuation.',[r.id])
    if(r.id==='RAMP-001'){
      const landing=m.get('LANDING-001'), wr=world(r,m)
      const end={x:wr.x+Math.cos(angle(wr.rotation))*r.length/2,z:wr.z-Math.sin(angle(wr.rotation))*r.length/2}
      if(!landing||Math.abs(wr.elevation+(r.rise??0)-world(landing,m).elevation)>.15||!insidePolygon(end,footprintCorners(foot(landing)),.2))issue('Ramp and landing disconnected','Align the ramp end with the upper landing and goat floor.',['RAMP-001','LANDING-001'])
      if(!m.has('RAMP-MESH-001'))issue('Landing guard missing','Replace protective mesh and railings.',['LANDING-001'])
      for(const b of buildings.filter(b=>intersects(foot(r),b)))issue('Ramp footprint obstructed',`${r.name} crosses ${b.name}.`,[r.id,b.id])
    }
  }
  const requiredMesh=['MESH-UP-1-WEST','MESH-UP-1-EAST','MESH-UP-3-WEST','MESH-UP-3-EAST','MESH-END-1-UP','MESH-END-3-UP','GATE-GOAT-001']
  if(requiredMesh.some(id=>!m.has(id)))issue('Upper safety enclosure incomplete','A protective mesh panel or access gate is missing.',requiredMesh.filter(id=>!m.has(id)))
  const essentialWaste=['DECK-001','TRAY-001','TRAY-002','TRAY-003','TRAY-004','TRAY-005','WASTE-LINE-001','URINE-001','COMPOST-001','WASH-SUMP-001']
  if(essentialWaste.some(id=>!m.has(id)))issue('Waste separation incomplete','Dedicated trays, sealed deck, collection and covered treatment are required.',essentialWaste.filter(id=>!m.has(id)))
  const deck=m.get('DECK-001')
  if(deck&&floor&&(deck.width+.01<floor.width||deck.length+.01<floor.length||Math.abs(deck.x-floor.x)>.05||Math.abs(deck.z-floor.z)>.05||world(deck,m).elevation+deck.height>world(floor,m).elevation))issue('Separation deck misaligned','The entire occupied upper floor requires containment above a sealed chicken ceiling.',['DECK-001','FLOOR-001'])
  if(!m.has('STORM-SUMP-001')||!m.has('DRAIN-ENTRY'))issue('Stormwater interception incomplete','Provide an entry interceptor and verify a separate outlet or pumped sump.',['STORM-SUMP-001','DRAIN-ENTRY'])
  for(const o of items)if([o.width,o.length,o.height].some(v=>!Number.isFinite(v)||v<.05))issue('Invalid dimensions',o.name,[o.id])
  if(reverse){
    if(farm.site?.farmShare!==50)issue('Commercial split differs from brief','The concept reserves exactly half the land for fodder cultivation.',['ZONE-FARM','ZONE-FODDER'])
    for(const [first,second] of [['FLOOR-001','SHED-001'],['FLOOR-001-B','SHED-001-B']]){
      const sub=m.get(first),shell=m.get(second)
      if(!sub||!shell||Math.abs(world(sub,m).elevation-ground-8)>.001)issue('Goat floor datum or wing missing',second,[first,second])
      const deck=m.get(first.endsWith('-B')?'DECK-001-B':'DECK-001')
      if(!sub||!deck||deck.width<sub.width||deck.length<sub.length||deck.elevation+deck.height>=sub.elevation)
        issue('Wing waste separation incomplete',second,[first,deck?.id??second])
      if(shell&&sub&&(shell.width+.01<sub.width||shell.length+.01<sub.length))issue('Wing floor exceeds shell',second,[first,second])
      if(shell&&items.filter(o=>o.parentId===shell.id&&o.kind==='mesh'&&o.layer==='Safety mesh').length<5)
        issue('Wing protective mesh incomplete',second,[second])
    }
    const a=m.get('SHED-001'),b=m.get('SHED-001-B')
    if(a&&b){
      const p=footprintCorners(foot(a)),q=footprintCorners(foot(b))
      const nearest=Math.min(...p.flatMap(u=>q.map(v=>Math.hypot(u.x-v.x,u.z-v.z))))
      if(nearest>1.5||!m.has('L-JUNCTION-001'))issue('Reverse-L junction needs review','Connect the frames and retain an unobstructed upper aisle.',['SHED-001','SHED-001-B'])
    }
    for(const o of items.filter(o=>o.variant==='linked-water')){
      if(o.related?.length!==2||o.related.some(id=>!m.has(id)))issue('Disconnected clean-water pipe',o.name,[o.id])
    }
  }
  if(farm.designId==='v2.2'||reverse){
    const station=m.get(stationId)
    const required=[stationId,'WASTE-ROOF-001','GOAT-DUNG-BAY-001','CHICKEN-LITTER-BAY-001','CURING-BAY-001','LEACHATE-001','WASTE-AISLE-001']
    for(const id of required)if(!m.has(id))issue('Waste containment component missing',id,[stationId,id])
    if(station){
      const outline=footprintCorners(foot(station))
      const parts=items.filter(o=>o.parentId===stationId&&['compost','tank','equipment'].includes(o.kind))
      for(const o of parts)if(footprintCorners(foot(o)).some(point=>!insidePolygon(point,outline)))issue('Waste equipment outside containment',o.name,[stationId,o.id])
      const above=parts.filter(o=>o.elevation>=0)
      for(const [index,o] of above.entries())for(const other of above.slice(index+1)){
        if(intersects(foot(o),foot(other)))issue('Waste compartment overlap',`${o.name} intersects ${other.name}.`,[o.id,other.id])
      }
    }
  }
  const c=capacities(farm)
  const welfare:Finding[]=[]
  const shortage=(title:string,detail:string,ids:string[])=>welfare.push({level:'review',title,detail,ids})
  if(reverse){
    const p=farmPlanning(farm)
    if(p.p.targetGoats>p.outdoorLimit)shortage('Outdoor area limits the planned herd',
      `The yard screens ${p.outdoorLimit} adult goats at ${p.p.outdoorM2} m² per animal. The owner target is ${p.p.targetGoats}. Add suitable outdoor land or reduce the planned cohort.`,['GOAT-YARD-001'])
    if(p.p.currentGoats>p.activeLimit)shortage('Active modules constrain the current herd','Allocate and fit out enough modular pens before increasing occupancy.',['SHED-001','SHED-001-B'])
    if(p.stageWater!==undefined&&p.stageWater>p.p.tankL)shortage('Water reserve below selected backup demand','Review the usable tank volume and backup duration.',['WATER-TANK-001'])
    if(p.minPlatformFt!==undefined&&p.minPlatformFt>p.tankPlatform)shortage('Insufficient calculated gravity head','Check tower height, pipe losses and the booster option.',['WATER-TANK-001'])
    const bore=m.get('BOREWELL-001'),sanitary=m.get('SANITARY-SUMP-001')
    if(bore&&sanitary){const a=world(bore,m),b=world(sanitary,m)
      shortage('Borewell and sanitary siting requires verification',`Candidate source and provisional sanitary point are ${Math.hypot(a.x-b.x,a.z-b.z).toFixed(1)} ft apart in plan. Verify groundwater flow and applicable siting rules. Consider a verified external or piped source if separation fails.`,[bore.id,sanitary.id])}
  }
  if(!reverse&&c.headcount>c.adultGoatLimit)shortage('100-goat target needs more pen area',
    `The adult-male area screen yields up to ${c.adultGoatLimit} from the modeled pen areas. For owner review: enlarge pens or use additional land, or consider a smaller first cohort. Confirm the age and size of animals.`,['SHED-001','GOAT-YARD-001'])
  if(!reverse&&c.yardArea<c.targetPaddock)shortage('Outdoor goat area is constrained',
    `The modeled yard is ${Math.round(c.yardArea)} ft². The CIRG adult-male open-paddock comparison is about ${Math.round(c.targetPaddock)} ft² at the proposed headcount. Review supplemental land or a managed outdoor program.`,['GOAT-YARD-001'])
  if(c.fodder<c.targetFeed)shortage('Dry fodder storage needs a top-up',
    `The current assumptions leave approximately ${Math.round(c.targetFeed-c.fodder)} kg of the 30-day dry fodder demand uncovered. For owner review: confirm actual bale density and stacking clearance or schedule supplemental dry deliveries.`,['FEED-DRY-001'])
  const waste=wastePlan(farm)
  const exit=farm.designId==='v2.2'||reverse?forwardExitScreen(farm):undefined
  const extension=farm.designId==='v2.2'?yardExtensionScreen(farm,c.targetPaddock):undefined
  if(waste&&waste.shortfall>0&&!reverse)shortage('Covered waste reservation is constrained',
    `Modeled station ${waste.area.toFixed(0)} ft². The brief reserves 564 ft². Confirm collection intervals or allocate additional space before construction.`,[stationId])
  for(const stream of waste?.outputs??[]){
    if(stream.days!==undefined&&waste?.interval!==undefined&&stream.days<waste.interval)shortage('Collection interval exceeds modeled storage',
      `${stream.name} fills in approximately ${stream.days.toFixed(1)} days at the entered assumptions.`,[stream.id])
  }
  if(exit?.shortfall)shortage('Forward pickup turn needs more space',
    `The modeled body and clearance envelope needs about ${exit.outsideDiameter.toFixed(1)} ft across for a circular turn. The short side of the court is ${exit.courtWidth.toFixed(1)} ft. Review an internal multi-point bay with a verified sweep, a smaller verified vehicle, or a turnaround on additional land.`,[reverse?'GOAT-YARD-001':'VEHICLE-COURT-001','PICKUP-001'])
  if(extension&&extension.shortfall>0&&(extension.outside||extension.conflicts.length))shortage('North yard extension conflicts with existing use',
    `About ${extension.extension.toFixed(1)} ft of extra yard length is needed at the current width. The screened extension crosses ${[...extension.conflicts.map(o=>o.name),...(extension.outside?['the commercial parcel boundary']:[])].join(', ')}. Consider additional land or a professionally reviewed lower first cohort.`,['GOAT-YARD-001',...extension.conflicts.map(o=>o.id)])
  return [...conflicts,...welfare,
    ...(master?[{level:'review' as const,title:'Vehicle manoeuvre and road interface',detail:roadRouteReview,ids:['VEHICLE-ROUTE-001']}]:[]),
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
  const split=farm.site?siteZones(farm.site):null
  if(farm.designId==='v3.0'){
    const map=byId(farm),a=map.get('SHED-001'),b=map.get('SHED-001-B')
    if(a&&b)totals['Livestock housing']-=polygonArea(clipped(footprintCorners(objectFootprint(a,map)),footprintCorners(objectFootprint(b,map))))
    if(map.has('GOAT-YARD-001'))totals['Animal movement']=(totals['Animal movement']??0)+map.get('GOAT-YARD-001')!.width*map.get('GOAT-YARD-001')!.length
  }
  return {site:split?.total??(site?site.width*site.length:0),totals,split,
    footprint:(farm.designId==='v3.0'?landUse(farm)?.occupied:undefined)??Object.values(totals).reduce((a,b)=>a+b,0)}
}
export function capacities(farm:Farm){
  if(farm.designId==='v3.0'){
    const p=farmPlanning(farm)
    return {headcount:p.p.targetGoats,pens:p.pens.length,usableGoat:p.modelIndoor,adultGoatLimit:p.indoorLimit,
      yardArea:p.yard,targetPaddock:p.p.targetGoats*p.p.outdoorM2/.3048**2,netChicken:p.lower,chickenDraft:Math.floor(p.lower/4),
      fodder:p.dryStorage,feed:farm.objects.filter(o=>o.kind==='store').reduce((sum,o)=>sum+o.width*o.length,0),targetFeed:p.dryDemand}
  }
  const goats=farm.objects.filter(o=>o.kind==='pen'&&o.count)
  const chicken=farm.objects.filter(o=>o.kind==='chicken'&&o.parentId==='SHED-001').reduce((a,o)=>a+o.width*o.length,0)
  const dry=farm.objects.find(o=>o.id==='FEED-DRY-001')
  const feed=farm.objects.filter(o=>o.kind==='store').reduce((a,o)=>a+o.width*o.length,0)
  const headcount=goats.reduce((a,o)=>a+(o.count??0),0)
  const netChicken=chicken*.70
  const fodder=(dry?dry.width*dry.length:0)*.50*5*.028316846592*100
  const adultFt2=2/.3048**2
  const netGoat=(o:Object3)=>Math.max(0,o.width*o.length-(farm.site?o.width*.72*.62+3:0))
  const adultGoatLimit=goats.reduce((a,o)=>a+Math.floor(netGoat(o)/adultFt2),0)
  const usableGoat=goats.reduce((a,o)=>a+netGoat(o),0)
  const yardArea=farm.objects.filter(o=>o.kind==='pen'&&o.zone==='Animal movement'&&(!farm.site||o.id==='GOAT-YARD-001')).reduce((a,o)=>a+o.width*o.length,0)
  return {headcount,pens:goats.length,usableGoat,adultGoatLimit,yardArea,targetPaddock:headcount*adultFt2*2,netChicken,chickenDraft:Math.floor(netChicken/4),fodder,feed,targetFeed:headcount*30*1.1}
}
