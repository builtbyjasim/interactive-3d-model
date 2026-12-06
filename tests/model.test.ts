import assert from 'node:assert/strict'
import {test} from 'node:test'
import {baseline,byId,descendants,importFarm,world} from '../src/data/model'
import {duplicate,newObject,resetObject,updateObject} from '../src/editor/operations'
import {parseCommand} from '../src/commands/parse'
import {feet,parseFeet} from '../src/utils/measure'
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
  useWorkspace.getState().save('Owner review snapshot',true)
  const state=storage()
  assert.equal(state.current,state.revisions[0].id)
  assert.equal(state.revisions[0].approved,true)
  assert.deepEqual(state.farm,state.revisions[0].farm)
  useWorkspace.getState().commit(baseline,'Restored baseline')
  assert.equal(storage().farm,undefined)
  assert.equal(storage().revisions.length,1)
})
