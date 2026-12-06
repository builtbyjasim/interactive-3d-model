import assert from 'node:assert/strict'
import {test} from 'node:test'
import {BoxGeometry,Group,Mesh,MeshBasicMaterial} from 'three'
import {angle,byId,world} from '../src/data/model'
import {architecture} from '../src/models/geometry'
import {repositoryVersions} from '../src/data/versions'
import {advanceWalk,collectWalkColliders,makeWalkSurfaces,makeWalkSweep,spawnWalk} from '../src/scene/walkthrough'
import {farmTour,facilityViews} from '../src/scene/settings'

const farm=repositoryVersions[0].farm
const support=makeWalkSurfaces(farm)

test('walkthrough enters both livestock levels and the two warehouses at their modeled elevations',()=>{
  const map=byId(farm)
  for(const id of ['SHED-001','SHED-001-B']){
    for(const floor of ['upper','lower'] as const){
      const start=spawnWalk(farm,{id,floor})
      assert.ok(Math.abs((support(start,start.foot)??-10)-start.foot)<.08)
      assert.ok(floor==='upper'?start.foot>=8:start.foot<1)
    }
  }
  for(const id of ['FEED-DRY-001','FEED-GOAT-001']){
    const start=spawnWalk(farm,{id,floor:'room'})
    assert.equal(start.foot,world(map.get(id)!,map).elevation+.24)
  }
})

test('modeled ramps and stairs support ascent and descent and an elevated edge rejects unsupported steps',()=>{
  for(const id of ['RAMP-001','STAIRS-001']){
    const pose=spawnWalk(farm,{id,floor:'access'})
    const original=pose.x
    advanceWalk(pose,id==='RAMP-001'?39.9:12.5,0,support,()=>false)
    assert.ok(pose.foot>7.5, id)
    advanceWalk(pose,-(pose.x-original),0,support,()=>false)
    assert.ok(pose.foot<.1,id)
  }
  const perched={x:40,z:108,foot:8,yaw:0,pitch:0}
  advanceWalk(perched,0,6,support,()=>false)
  assert.ok(perched.z<111)
  assert.ok(perched.foot>=8&&perched.foot<8.10)
  assert.equal(support({x:200,z:200},0),undefined)
})

test('walkthrough sweeps its body radius against walls and allows travel through a modeled opening',()=>{
  const root=new Group(), wall=new Group()
  wall.userData.kind='room'
  const material=new MeshBasicMaterial(), geometry=new BoxGeometry(.15,7,4)
  for(const z of [-3.6,3.6]){
    const side=new Mesh(geometry,material)
    side.position.set(2,3.5,z)
    wall.add(side)
  }
  root.add(wall)
  const sweep=makeWalkSweep(collectWalkColliders(root))
  const blocked={x:0,z:3,foot:0,yaw:0,pitch:0}
  const opening={...blocked,z:0}
  advanceWalk(blocked,6,0,()=>0,sweep)
  advanceWalk(opening,6,0,()=>0,sweep)
  assert.ok(blocked.x<1.45)
  assert.ok(opening.x>5.99)
  geometry.dispose()
  material.dispose()
})

test('the V3 guided tour visits all 15 stops using facilities present in the immutable scene',()=>{
  const map=byId(farm)
  assert.equal(farmTour.length,15)
  assert.equal(farmTour[0].mode,'Aerial overview')
  assert.equal(farmTour.at(-1)?.mode,'Aerial overview')
  for(const stop of farmTour){
    const id=stop.id??facilityViews.find(visit=>visit.mode===stop.mode)?.id
    if(id)assert.ok(map.has(id),stop.name)
  }
})

test('a closed mesh gate blocks movement even when the visual mesh has sparse wires',()=>{
  const map=byId(farm)
  const gate=map.get('YARD-CLOSURE-001')!, at=world(gate,map)
  const root=new Group(), group=new Group()
  group.userData={id:gate.id,kind:gate.kind}
  group.position.set(at.x,at.elevation,at.z)
  group.rotation.y=at.rotation*Math.PI/180
  root.add(group)
  const pose={x:at.x-2,z:at.z,foot:at.elevation,yaw:0,pitch:0}
  advanceWalk(pose,5,0,()=>at.elevation,makeWalkSweep(collectWalkColliders(root,map)))
  assert.ok(pose.x<at.x-.55)
})

test('both V3 animal floors, access routes and feed aisles remain traversable with modeled collision geometry',()=>{
  const root=new Group(), material=new MeshBasicMaterial()
  const map=byId(farm)
  const kinds=new Set(['room','store','station','mesh','pen','chicken','door','gate','frame','floor','roof','stairs','ramp','equipment','tank','compost','vehicle'])
  for(const o of farm.objects){
    if(!o.visible||!kinds.has(o.kind)||o.variant==='transport-barrier')continue
    const group=new Group(), at=world(o,map)
    group.userData={id:o.id,kind:o.kind}
    group.position.set(at.x,at.elevation,at.z)
    group.rotation.y=angle(at.rotation)
    for(const {geometry} of architecture(o,{season:'Summer',curtain:-1,detail:false,equipment:true}))group.add(new Mesh(geometry,material))
    root.add(group)
  }
  try{
    const sweep=makeWalkSweep(collectWalkColliders(root,map))
    const routes=[
      ['RAMP-001','access',40],['STAIRS-001','access',12.5],
      ['SHED-001','upper',22],['SHED-001-B','upper',27],
      ['SHED-001','lower',22],['SHED-001-B','lower',27],
      ['FEED-DRY-001','room',8],['FEED-GOAT-001','room',8],
    ] as const
    for(const [id,floor,distance] of routes){
      const player=spawnWalk(farm,{id,floor}), before={...player}
      advanceWalk(player,-Math.sin(player.yaw)*distance,-Math.cos(player.yaw)*distance,support,sweep)
      assert.ok(Math.hypot(player.x-before.x,player.z-before.z)>distance-.15,id)
      if(floor==='access')assert.ok(player.foot>7.5,id)
      advanceWalk(player,before.x-player.x,before.z-player.z,support,sweep)
      assert.ok(Math.abs(player.foot-before.foot)<.10,id+' return elevation')
    }
  }finally{
    root.traverse(o=>{if(o instanceof Mesh)o.geometry.dispose()})
    material.dispose()
  }
})
