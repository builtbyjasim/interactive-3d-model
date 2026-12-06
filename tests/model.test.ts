import {farmPlanning} from '../src/data/planning'
import assert from 'node:assert/strict'
import {test} from 'node:test'
import {baseline,byId,descendants,importFarm,world} from '../src/data/model'
import {duplicate,newObject,resetObject,updateObject} from '../src/editor/operations'
import {parseCommand} from '../src/commands/parse'
import {feet,parseFeet} from '../src/utils/measure'
import {designBaseline,repositoryVersions,sceneFileFor} from '../src/data/versions'
import {bounds,rebuildSite,resizeSite,siteSpans,siteZones} from '../src/data/site'
import {wastePlan,validateWasteAssumptions} from '../src/data/waste'
import {forwardExitScreen,yardExtensionScreen} from '../src/validation/alternatives'
import {vehiclePlan} from '../src/data/vehicle'
import {landUse} from '../src/validation/landUse'
import {areas,capacities,validate} from '../src/validation/checks'

test('baseline IDs, elevations, plot and program are consistent',()=>{
  assert.equal(importFarm(baseline).objects.length,179)
  const map=byId(baseline)
  assert.equal(areas(baseline).site,7200)
  assert.equal(world(map.get('FLOOR-001')!,map).elevation,8)
  assert.equal(map.get('ROAD-001')!.elevation+map.get('ROAD-001')!.height,2)
  assert.equal(capacities(baseline).headcount,100)
  assert.equal(capacities(baseline).feed,620)
  assert.ok(capacities(baseline).chickenDraft>0)
  assert.deepEqual(validate(baseline).filter(f=>f.level==='conflict'),[])
})
test('architectural units and local compass commands',()=>{
  assert.equal(feet(-1.5),'−1′ 6″')
  assert.equal(parseFeet('−1′ 6″'),-1.5)
  assert.equal(parseFeet('6 inches'),.5)
  assert.equal(parseFeet('2 ft 3 in'),2.25)
  assert.equal(parseFeet('all'),undefined)
  const o=byId(baseline).get('GOAT-PEN-001')!
  const result=parseCommand('Move 3 feet north',o,90)
  assert.equal(result.action,'update')
  if(result.action==='update')assert.ok(Math.abs(result.patch.x!-(o.x+3))<1e-9)
  assert.deepEqual(parseCommand('Change material to galvanized steel.',o),{action:'update',patch:{material:'Galvanized steel'}})
  assert.deepEqual(parseCommand('Add another goat pen here'.replace(' here',''),o),{action:'add',kind:'pen'})
  assert.throws(()=>parseCommand('Move it further away',o))
})
test('targeted edits preserve unrelated objects and report new conflicts',()=>{
  const map=byId(baseline)
  const edited=updateObject(baseline,'FEED-DRY-001',{width:29,x:56})
  const result=byId(edited)
  assert.equal(result.get('FEED-DRY-001')!.width,29)
  assert.equal(result.get('FEED-DRY-001-ROOF')!.width,21.25*29/20)
  assert.equal(result.get('OWNER-ROOM-001'),map.get('OWNER-ROOM-001'))
  assert.ok(validate(edited).some(f=>f.title==='Outside plot boundary'))
  assert.throws(()=>updateObject(baseline,'SITE-001',{width:121}))
  assert.throws(()=>updateObject(baseline,'FEED-DRY-001',{width:-1}))
  assert.equal(byId(resetObject(edited,'FEED-DRY-001')).get('FEED-DRY-001'),map.get('FEED-DRY-001'))
})
test('ramp run derives from grade, producing actionable disconnected landing findings',()=>{
  const result=updateObject(baseline,'RAMP-001',{slope:.25})
  assert.equal(byId(result).get('RAMP-001')!.length,32)
  const findings=validate(result)
  assert.ok(findings.some(f=>f.title==='Ramp geometry needs review'))
  assert.ok(findings.some(f=>f.title==='Ramp and landing disconnected'))
  const without={...baseline,objects:baseline.objects.filter(o=>o.id!=='DECK-001')}
  assert.ok(validate(without).some(f=>f.title==='Waste separation incomplete'))
})
test('groups clone with remapped IDs and imported data is validated',()=>{
  const copy=duplicate(baseline,'OWNER-ROOM-001')
  assert.equal(copy.length,4)
  const root=copy.find(o=>!o.parentId)!
  assert.ok(copy.filter(o=>o.parentId===root.id).length===3)
  const added=newObject('fan')
  const farm=importFarm({farm:{...baseline,objects:[...baseline.objects,...copy,added]}})
  assert.equal(descendants(root.id,farm).size,4)
  assert.throws(()=>importFarm({...farm,objects:[...farm.objects,root]}))
  assert.throws(()=>importFarm({...farm,objects:farm.objects.map(o=>o.id===root.id?{...o,parentId:root.id}:o)}))
})

test('a named baseline revision keeps its exact scene in local persistence',async()=>{
  const saved=new Map<string,string>()
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:(key:string)=>saved.get(key)??null,
    setItem:(key:string,value:string)=>saved.set(key,value),
    removeItem:(key:string)=>saved.delete(key)
  }})
  const {useWorkspace}=await import('../src/store/workspace')
  const storage=()=>JSON.parse(saved.get('niyyah-farms-studio-v1')!).state
  useWorkspace.getState().restore(repositoryVersions.find(revision=>revision.id==='v1.0')!)
  useWorkspace.getState().save('Owner review snapshot',true)
  const state=storage()
  assert.equal(state.current,state.revisions[0].id)
  assert.equal(state.revisions[0].approved,true)
  assert.deepEqual(state.farm,state.revisions[0].farm)
  useWorkspace.getState().restore(repositoryVersions.find(revision=>revision.id==='v1.0')!)
  assert.equal(storage().farm,undefined)
  assert.equal(storage().revisions.length,1)
})


const roadside=repositoryVersions.find(revision=>revision.id==='v2.0')!.farm
test('roadside master plan meets provisional areas and keeps distinct gates',()=>{
  const site=siteZones(roadside.site!)
  assert.equal(site.total,27225)
  assert.ok(Math.abs(site.commercialArea-13612.5)<1e-6)
  assert.ok(Math.abs(site.fodderArea-13612.5)<1e-6)
  const map=byId(roadside)
  assert.ok(map.get('GATE-AG-001')!.z<site.split)
  assert.ok(map.get('GATE-001')!.z>site.split)
  assert.equal(map.get('VET-001')!.zone,'Health & quarantine')
  assert.equal(map.get('SHED-001')!.width*map.get('SHED-001')!.length,3600)
  assert.equal(capacities(roadside).feed,800)
  assert.equal(capacities(roadside).yardArea,3200)
  assert.ok(landUse(roadside)!.occupied<site.commercialArea)
  assert.deepEqual(validate(roadside).filter(f=>f.level==='conflict'),[])
})
test('boundary edits recalculate polygon areas, gate locations and vertical datums',()=>{
  const changed=updateObject(roadside,'CORNER-NW',{x:-122.5})
  assert.notEqual(areas(changed).site,27225)
  assert.equal(areas(roadside).site,27225)
  const footprint=resizeSite(roadside.site!,135,240)
  const next=rebuildSite(changed,{...footprint,farmShare:58,groundElevation:1,roadElevation:3.75})
  const map=byId(next), zones=siteZones(next.site!)
  assert.ok(Math.abs(zones.commercialArea/zones.total-.58)<1e-8)
  assert.equal(world(map.get('FLOOR-001')!,map).elevation,9)
  assert.equal(map.get('ENTRY-001')!.rise,2.75)
  assert.equal(world(map.get('ROAD-001')!,map).elevation+map.get('ROAD-001')!.height,3.75)
  assert.equal(importFarm(JSON.parse(JSON.stringify(next))).schema,2)
  assert.throws(()=>updateObject(roadside,'CORNER-NW',{x:900}))
})
test('pickup animation completes the baseline route and stops at a new physical obstruction',()=>{
  const base=vehiclePlan(roadside)!
  assert.equal(base.stop,1)
  assert.ok(base.pose(.6).elevation<base.pose(0).elevation)
  assert.equal(base.pose(.60).phase,'Parked at loading bay')
  assert.equal(base.pose(.85).phase,'Reversing to road')
  const fixture=newObject('tank')
  const stopped={...roadside,objects:[...roadside.objects,{...fixture,x:-90,z:33,parentId:undefined}]}
  const blocked=vehiclePlan(stopped)!
  assert.equal(blocked.problem?.obstacleId,fixture.id)
  assert.ok(blocked.stop>0&&blocked.stop<.54)
  assert.ok(validate(stopped).some(f=>f.title==='Pickup route obstructed'))
})
test('fork and restore retain immutable snapshot lineage',async()=>{
  const {useWorkspace}=await import('../src/store/workspace')
  const original=repositoryVersions.find(revision=>revision.id==='v1.0')!
  const pristine=JSON.stringify(original.farm)
  useWorkspace.getState().fork(original)
  const state=useWorkspace.getState()
  const fork=state.revisions.find(r=>r.id===state.current)!
  assert.equal(fork.parentId,original.id)
  assert.equal(fork.approved,false)
  state.commit(updateObject(state.farm,'FEED-DRY-001',{width:31}),'Changed warehouse')
  assert.equal(JSON.stringify(original.farm),pristine)
  assert.equal(byId(fork.farm).get('FEED-DRY-001')!.width,20)
  state.restore(original)
  assert.equal(byId(useWorkspace.getState().farm).get('FEED-DRY-001')!.width,20)
})


test('V2.1 has a 225 ft west road frontage, 121 ft of depth and equal north and south parcels',()=>{
  const vertical=repositoryVersions.find(revision=>revision.id==='v2.1')!
  const farm=vertical.farm
  const site=farm.site!
  const box=bounds(site.corners)
  const split=siteZones(site)
  assert.equal(vertical.parentId,'v2.0')
  assert.deepEqual(siteSpans(site),{frontage:225,depth:121})
  assert.equal(box.east-box.west,121)
  assert.equal(box.south-box.north,225)
  assert.equal(split.total,27225)
  assert.ok(Math.abs(split.fodderArea-13612.5)<1e-7)
  assert.ok(Math.abs(split.commercialArea-13612.5)<1e-7)
  assert.ok(split.fodder.every(point=>point.z<=split.split))
  assert.ok(split.commercial.every(point=>point.z>=split.split))
  const map=byId(farm),road=map.get('ROAD-001')!, field=map.get('GATE-AG-001')!, entry=map.get('GATE-001')!
  assert.equal(road.rotation,-90)
  assert.equal(road.x+site.roadWidth/2,box.west)
  assert.ok(road.width>=225)
  assert.equal(field.x,box.west)
  assert.equal(entry.x,box.west)
  assert.ok(field.z<split.split&&entry.z>split.split)
  assert.equal(road.elevation+road.height-site.groundElevation,2)
  assert.equal(world(map.get('FLOOR-001')!,map).elevation-site.groundElevation,8)
  assert.equal(vehiclePlan(farm)?.stop,1)
  assert.deepEqual(validate(farm).filter(f=>f.level==='conflict'),[])
  assert.equal(capacities(farm).yardArea,3200)
  assert.equal(capacities(farm).feed,800)
  const old=byId(roadside)
  for(const object of farm.objects.filter(o=>['shed','store','room','pen','chicken','ramp','stairs'].includes(o.kind))){
    const before=old.get(object.id)
    if(before)assert.deepEqual([object.width,object.length,object.height],[before.width,before.length,before.height],object.id)
  }
  assert.deepEqual(siteSpans(roadside.site!),{frontage:121,depth:225})
  assert.equal(sceneFileFor(importFarm(JSON.parse(JSON.stringify(farm)))),'roadside-vertical.json')
  assert.equal(designBaseline(roadside),roadside)
  assert.equal(designBaseline(farm),farm)
  const altered=updateObject(farm,'SHED-001',{width:96})
  assert.equal(byId(resetObject(altered,'SHED-001')).get('SHED-001')!.rotation,90)
  const obstacle=newObject('tank')
  const blocked={...farm,objects:[...farm.objects,{...obstacle,x:-49,z:entry.z,parentId:undefined}]}
  assert.equal(vehiclePlan(blocked)?.problem?.obstacleId,obstacle.id)
})


test('V2.2 keeps the vertical plot and contains the compact waste station',()=>{
  const refined=repositoryVersions.find(r=>r.id==='v2.2')!
  const vertical=repositoryVersions.find(r=>r.id==='v2.1')!
  assert.equal(refined.parentId,'v2.1')
  assert.deepEqual(refined.farm.site,vertical.farm.site)
  assert.equal(refined.approved,false)
  assert.equal(sceneFileFor(refined.farm),'roadside-refined.json')
  const map=byId(refined.farm)
  assert.equal(map.get('COMPOST-001')?.parentId,'WASTE-STATION-001')
  assert.equal(map.get('URINE-001')?.parentId,'WASTE-STATION-001')
  assert.equal(wastePlan(refined.farm)?.area,348)
  assert.equal(wastePlan(refined.farm)?.shortfall,216)
  assert.ok(wastePlan(refined.farm)?.outputs.every(row=>row.capacity===undefined))
  assert.ok(forwardExitScreen(refined.farm)!.outsideDiameter>forwardExitScreen(refined.farm)!.courtWidth)
  assert.equal(vehiclePlan(refined.farm)?.stop,1)
  assert.ok(yardExtensionScreen(refined.farm,4306)?.conflicts.some(o=>o.id==='WASTE-STATION-001'))
  assert.deepEqual(validate(refined.farm).filter(f=>f.level==='conflict'),[])
  const before=byId(vertical.farm)
  for(const id of ['SHED-001','GOAT-YARD-001','FLOOR-001','OWNER-ROOM-001','FEED-DRY-001']){
    const a=map.get(id)!, b=before.get(id)!
    assert.deepEqual([a.width,a.length,a.height,a.x,a.z],[b.width,b.length,b.height,b.x,b.z])
  }
})

test('V2.2 waste estimates require supported assumptions and update with editable dimensions',()=>{
  const base=repositoryVersions.find(r=>r.id==='v2.2')!.farm
  const wasteAssumptions={goatSolidsKg:1,dungBulkDensity:600,fillPercent:80,intervalDays:30}
  validateWasteAssumptions(wasteAssumptions)
  assert.throws(()=>validateWasteAssumptions({fillPercent:110}))
  const modeled=importFarm(JSON.parse(JSON.stringify({...base,wasteAssumptions})))
  const dung=wastePlan(modeled)!.outputs[0]
  const bigger=wastePlan(updateObject(modeled,'GOAT-DUNG-BAY-001',{width:6}))!.outputs[0]
  assert.equal(dung.daily,100)
  assert.ok(dung.capacity!>0&&dung.days!<30)
  assert.ok(bigger.capacity!>dung.capacity!)
  assert.ok(validate(modeled).some(f=>f.title==='Collection interval exceeds modeled storage'))
})

test('V3 preserves the site and connects two independently editable, non-overlapping livestock wings',()=>{
  const scene=repositoryVersions.find(version=>version.id==='v3.0')!
  const farm=importFarm(scene.farm)
  const map=byId(farm)
  assert.equal(scene.id,'v3.0')
  assert.equal(scene.approved,false)
  assert.equal(sceneFileFor(farm),'reverse-l-v3.json')
  assert.deepEqual(farm.site,repositoryVersions.find(v=>v.id==='v2.2')?.farm.site)
  for(const id of ['FLOOR-001','FLOOR-001-B']) assert.equal(world(map.get(id)!,map).elevation,8)
  assert.equal(areas(farm).totals['Livestock housing'],4950)
  assert.deepEqual(farm.objects.filter(o=>o.kind==='store').map(o=>o.id),['FEED-DRY-001','FEED-GOAT-001'])
  assert.equal(farm.objects.filter(o=>o.id==='WASTE-STATION-001').length,1)
  const strip=['BATH-001','WATER-TANK-001','OWNER-ROOM-001','SUN-SHELTER-001','SHED-001-B']
  const positions=strip.map(id=>world(map.get(id)!,map).x)
  assert.deepEqual(positions,[...positions].sort((a,b)=>a-b))
  assert.deepEqual(validate(farm).filter(f=>f.level==='conflict'),[])
  assert.equal(vehiclePlan(farm)?.stop,1)
  assert.equal(vehiclePlan(farm,'feed')?.stop,1)
  assert.notEqual(vehiclePlan(farm,'feed')?.pose(.54).z,vehiclePlan(farm)?.pose(.54).z)
  assert.ok(forwardExitScreen(farm)!.shortfall>0)
  const moved=updateObject(farm,'SHED-001-B',{x:90})
  assert.ok(validate(moved).some(f=>f.title==='Outside assigned parcel'))
})

test('V3 links water geometry and separates occupancy, area and entered demand',()=>{
  const farm=repositoryVersions[0].farm
  const updated=importFarm({...updateObject(farm,'BOREWELL-001',{x:-42}),planning:{
    currentGoats:20,chickens:30,activePens:4,goatWaterL:5,chickenWaterL:1,domesticL:30,backupDays:2,
  }})
  assert.ok(byId(updated).get('WATER-CONNECTION-001')!.x>byId(farm).get('WATER-CONNECTION-001')!.x)
  const p=farmPlanning(updated)
  assert.equal(p.activeCount,4)
  assert.equal(p.outdoorLimit,61)
  assert.equal(p.dailyWater,160)
  assert.equal(p.stageWater,320)
  assert.equal(p.dryDemand,660)
  assert.equal(wastePlan({...updated,wasteAssumptions:{goatSolidsKg:1}})?.outputs[0].daily,20)
  assert.throws(()=>importFarm({...updated,planning:{currentGoats:120,targetGoats:100}}))
})

test('V3.0.1 is selectable separately and round-trips without creating a new architectural snapshot',()=>{
  const viewer=repositoryVersions.find(version=>version.id==='v3.0.1')!
  const original=repositoryVersions.find(version=>version.id==='v3.0')!
  assert.equal(viewer.id,'v3.0.1')
  assert.equal(viewer.parentId,original.id)
  assert.equal(viewer.farm.designId,original.farm.designId)
  assert.equal(original.farm.viewerVersion,undefined)
  assert.equal(viewer.farm.viewerVersion,'3.0.1')
  assert.equal(viewer.farm.objects,original.farm.objects)
  assert.equal(sceneFileFor(viewer.farm),sceneFileFor(original.farm))
  const draft=importFarm(JSON.parse(JSON.stringify(updateObject(viewer.farm,'BOREWELL-001',{x:-42}))))
  assert.equal(designBaseline(draft),viewer.farm)
  assert.equal(byId(draft).get('BOREWELL-001')?.x,-42)
})

test('V3.1 opens the shared reverse-L snapshot and round-trips as a separate studio release',()=>{
  const studio=repositoryVersions[0]
  const canonical=repositoryVersions.find(revision=>revision.id==='v3.0')!
  const navigation=repositoryVersions.find(revision=>revision.id==='v3.0.1')!
  assert.equal(studio.id,'v3.1.0')
  assert.equal(studio.parentId,navigation.id)
  assert.equal(studio.farm.objects,canonical.farm.objects)
  assert.equal(studio.farm.site,canonical.farm.site)
  assert.equal(sceneFileFor(studio.farm),'reverse-l-v3.json')
  assert.equal(designBaseline(importFarm(JSON.parse(JSON.stringify(studio.farm)))),studio.farm)
})
