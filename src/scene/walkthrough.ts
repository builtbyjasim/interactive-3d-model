import {Box3,Matrix4,Mesh,Ray,Raycaster,Vector3} from 'three'
import type {Group,Object3D} from 'three'
import type {Farm,Object3,Point} from '../types/farm'
import {angle,byId,world} from '../data/model'
import {insidePolygon} from '../data/site'
import type {WalkStart} from './settings'

const eyeHeight=5.45
const bodyRadius=.61
const maxStep=.72
const maxDrop=.68
const walkableKinds=new Set(['room','store','station','floor','path','ramp','stairs','road'])
const blockerKinds=new Set(['room','store','station','mesh','pen','chicken','door','gate','frame','floor','roof','stairs','ramp','equipment','tank','compost','vehicle'])
type Surface={object:Object3; at:ReturnType<typeof world>; along:number; across:number}
type Collider={mesh:Mesh;box:Box3}|{local:Box3;inverse:Matrix4;box:Box3}
export type WalkPose={x:number;z:number;foot:number;yaw:number;pitch:number}

function local(point:Point,at:ReturnType<typeof world>){
  const r=angle(at.rotation),c=Math.cos(r),s=Math.sin(r),x=point.x-at.x,z=point.z-at.z
  return {x:x*c-z*s,z:x*s+z*c}
}

export function makeWalkSurfaces(farm:Farm){
  const map=byId(farm)
  const ground=farm.site?.groundElevation??0
  const site=map.get('SITE-001')
  const siteAt=site?world(site,map):undefined
  const surfaces:Surface[]=farm.objects.flatMap(object=>{
    if(!walkableKinds.has(object.kind)||object.id.startsWith('DECK-')||object.id==='TANK-STAIRS-001')return []
    const slope=object.kind==='ramp'||object.kind==='stairs'
    return [{object,at:world(object,map),along:slope?object.length:object.width,across:slope?object.width:object.length}]
  })
  return (point:Point,foot:number)=>{
    const inPlot=farm.site?insidePolygon(point,farm.site.corners,-.08):
      site&&siteAt&&Math.abs(point.x-siteAt.x)<site.width/2&&Math.abs(point.z-siteAt.z)<site.length/2
    let incline:number|undefined
    let best=inPlot&&ground>=foot-maxDrop&&ground<=foot+maxStep?ground:undefined
    for(const {object:o,at,along,across} of surfaces){
      if(at.elevation>foot+maxStep||at.elevation<foot-maxDrop-24)continue
      const p=local(point,at)
      if(Math.abs(p.x)>along/2+.04||Math.abs(p.z)>across/2+.04)continue
      let y=at.elevation
      if(o.kind==='ramp')y+=Math.max(0,Math.min(1,p.x/along+.5))*(o.rise??8)
      else if(o.kind==='stairs'){
        const steps=Math.ceil(o.height/.61)
        const step=Math.max(1,Math.min(steps,Math.floor((p.x/along+.5)*steps)+1))
        y+=step*o.height/steps
      }else if(o.kind==='floor')y+=o.variant==='finished'||o.variant==='slatted'?0:o.height
      else if(o.kind==='room'||o.kind==='store')y+=.24
      else if(o.kind==='station')y+=.14
      else y+=o.height
      if(y<foot-maxDrop||y>foot+maxStep)continue
      if(o.kind==='ramp'||o.kind==='stairs')incline=incline===undefined?y:Math.max(incline,y)
      if(best===undefined||y>best)best=y
    }
    // Follow the tread profile where a modeled landing overlaps the last steps.
    return incline??best
  }
}

export function spawnWalk(farm:Farm,start:WalkStart):WalkPose{
  const map=byId(farm)
  const o=map.get(start.id)
  const ground=farm.site?.groundElevation??0
  if(!o)return {x:0,z:12,foot:ground,yaw:0,pitch:0}
  const at=world(o,map), r=angle(at.rotation)
  let dx=0,dz=0,foot=at.elevation,yaw=r-Math.PI/2
  if(start.floor==='upper'||start.floor==='lower'){
    dx=-o.width*.34
    dz=start.floor==='lower'?o.length*(farm.designId==='v3.0'?.30:.19):0
    const floor=map.get(start.floor==='upper'
      ?(o.id.endsWith('-B')?'FLOOR-001-B':'FLOOR-001')
      :(o.id.endsWith('-B')?'FLOOR-002-B':'FLOOR-002'))
    foot=floor?world(floor,map).elevation+(start.floor==='lower'?floor.height:0):ground+(start.floor==='upper'?8:0)
  }else if(start.floor==='room'){
    dx=-o.width*.14;dz=o.length*(o.id==='FEED-GOAT-001'&&map.has('FEED-PARTITION-001')?.05:.3)
    foot+=o.kind==='station'?.14:.24
    yaw=r
  }else if(start.floor==='access'){
    dx=-o.length/2-.75
    foot=ground
  }else{
    dx=-o.length*.32
    yaw=r+Math.PI/2
    foot+=Math.max(0,dx/o.length+.5)*(o.rise??2)
  }
  return {x:at.x+dx*Math.cos(r)+dz*Math.sin(r),z:at.z-dx*Math.sin(r)+dz*Math.cos(r),foot,yaw,pitch:0}
}

export function collectWalkColliders(root:Group,map?:ReadonlyMap<string,Object3>){
  root.updateWorldMatrix(true,true)
  const colliders:Collider[]=[]
  for(const group of root.children){
    if(!blockerKinds.has(group.userData.kind))continue
    const data=map?.get(group.userData.id)
    if(data){
      const side=(x:number,z:number,width:number,depth:number)=>{
        const panel=new Box3(new Vector3(x-width/2,0,z-depth/2),new Vector3(x+width/2,data.height,z+depth/2))
        colliders.push({local:panel,inverse:group.matrixWorld.clone().invert(),box:panel.clone().applyMatrix4(group.matrixWorld)})
      }
      if(data.kind==='mesh'||data.kind==='gate'&&data.variant!=='drive-through'){
        side(0,0,data.width,Math.max(.13,data.length))
      }else if((data.kind==='pen'||data.kind==='chicken')&&!data.variant?.startsWith('exercise')){
        // The enclosure gate is visually closed in the model. Mesh wires cannot be walked through.
        for(const direction of [-1,1]){
          side(direction*data.width/2,0,.13,data.length)
          side(0,direction*data.length/2,data.width,.13)
        }
      }
    }
    for(const child of group.children){
      if(!(child instanceof Mesh))continue
      if(!child.geometry.boundingBox)child.geometry.computeBoundingBox()
      const box=child.geometry.boundingBox?.clone().applyMatrix4(child.matrixWorld)
      if(box&&!box.isEmpty())colliders.push({mesh:child,box})
    }
  }
  return colliders
}

export function makeWalkSweep(colliders:Collider[]){
  const ray=new Raycaster(), direction=new Vector3(), start=new Vector3(), sweep=new Box3()
  const localRay=new Ray(),localHit=new Vector3()
  return (from:WalkPose,to:WalkPose)=>{
    const length=Math.hypot(to.x-from.x,to.z-from.z)
    if(length<1e-6)return false
    direction.set((to.x-from.x)/length,0,(to.z-from.z)/length)
    const foot=Math.max(from.foot,to.foot)
    const reach=length+bodyRadius
    sweep.min.set(Math.min(from.x,to.x)-bodyRadius,foot+.18,Math.min(from.z,to.z)-bodyRadius)
    sweep.max.set(Math.max(from.x,to.x)+bodyRadius,foot+eyeHeight+.22,Math.max(from.z,to.z)+bodyRadius)
    const candidates=colliders.filter(c=>c.box.intersectsBox(sweep))
    for(const offset of [-.48,-.24,0,.24,.48]){
      for(const height of [.74,1.65,3.2,4.7,eyeHeight+.15]){
        start.set(from.x+direction.z*offset,foot+height,from.z-direction.x*offset)
        ray.set(start,direction)
        ray.far=reach
        for(const collider of candidates){
          if(!ray.ray.intersectsBox(collider.box))continue
          if('mesh' in collider){
            if(ray.intersectObject(collider.mesh,false).length)return true
          }else{
            localRay.copy(ray.ray).applyMatrix4(collider.inverse)
            const hit=localRay.intersectBox(collider.local,localHit)
            if(collider.local.containsPoint(localRay.origin)||hit&&hit.distanceTo(localRay.origin)<=reach)return true
          }
        }
      }
    }
    return false
  }
}

export function advanceWalk(pose:WalkPose,dx:number,dz:number,
  support:(point:Point,foot:number)=>number|undefined,blocked:(from:WalkPose,to:WalkPose)=>boolean){
  const tryStep=(x:number,z:number)=>{
    const foot=support({x,z},pose.foot)
    if(foot===undefined)return false
    const next={...pose,x,z,foot}
    if(blocked(pose,next))return false
    Object.assign(pose,next)
    return true
  }
  const distance=Math.hypot(dx,dz)
  const steps=Math.max(1,Math.ceil(distance/.30))
  for(let i=0;i<steps;i++){
    const x=dx/steps,z=dz/steps
    if(!tryStep(pose.x+x,pose.z+z)){
      if(Math.abs(x)>.001)tryStep(pose.x+x,pose.z)
      if(Math.abs(z)>.001)tryStep(pose.x,pose.z+z)
    }
  }
}

export function applyWalkView(camera:Object3D,pose:WalkPose){
  const {x,z,foot,yaw,pitch}=pose
  camera.position.set(x,foot+eyeHeight,z)
  camera.lookAt(x-Math.sin(yaw)*Math.cos(pitch),foot+eyeHeight+Math.sin(pitch),z-Math.cos(yaw)*Math.cos(pitch))
}
