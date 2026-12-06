import type {Farm,Object3} from '../types/farm'
import {byId} from './model'
import {footprintCorners,intersects,objectFootprint} from '../validation/footprints'

export const vehicleId='PICKUP-001'
export const routeId='VEHICLE-ROUTE-001'
const steps=240
export type VehiclePose = {x:number;z:number;elevation:number;rotation:number;phase:string}

export function vehiclePlan(farm:Farm,delivery:'animals'|'feed'='animals'){
  const site=farm.site
  const objects=byId(farm)
  const vehicle=objects.get(vehicleId),gate=objects.get('GATE-001'),ramp=objects.get('ENTRY-001'),bay=objects.get(delivery==='feed'&&farm.designId==='v3.0'?'FEED-DROP-001':'DISPATCH-APRON-001')
  if(!site||!vehicle||!gate||!ramp||!bay||!objects.has(routeId))return
  const [a,,,b]=site.corners
  const span=Math.hypot(b.x-a.x,b.z-a.z)
  const south={x:(b.x-a.x)/span,z:(b.z-a.z)/span}
  const east={x:south.z,z:-south.x}
  const along=(x:number,z:number)=>x*east.x+z*east.z
  const across=(x:number,z:number)=>x*south.x+z*south.z
  const radius=vehicle.turnRadius??19
  const roadCenter=-site.roadWidth/2
  const park=along(bay.x-gate.x,bay.z-gate.z)
  const bayOffset=across(bay.x-gate.x,bay.z-gate.z)
  const turnEnd=roadCenter+radius
  const start=radius+22
  const turnLength=radius*Math.PI/2
  const approach=Math.max(2,park-turnEnd)
  const total=22+turnLength+approach
  const elevationAt=(u:number)=>site.groundElevation+(site.roadElevation-site.groundElevation)*Math.max(0,Math.min(1,1-u/ramp.length))
  const inbound=(distance:number)=>{
    let u=roadCenter,v=start-distance,angle=-Math.PI/2
    if(distance>=22&&distance<22+turnLength){
      const sweep=(distance-22)/radius
      u=roadCenter+radius*(1-Math.cos(sweep));v=radius*(1-Math.sin(sweep));angle=sweep-Math.PI/2
    }
    if(distance>=22+turnLength){
      const part=(distance-22-turnLength)/approach
      u=turnEnd+part*approach;v=bayOffset*part*part
      angle=Math.atan2(2*bayOffset*part,approach)
    }
    return {u,v,angle}
  }
  const pose=(progress:number):VehiclePose=>{
    const outbound=progress>.66
    const drive=outbound?(1-progress)/.34:Math.min(1,progress/.54)
    const {u,v,angle}=inbound(Math.max(0,drive)*total)
    const dx=east.x*Math.cos(angle)+south.x*Math.sin(angle)
    const dz=east.z*Math.cos(angle)+south.z*Math.sin(angle)
    return {x:gate.x+east.x*u+south.x*v,z:gate.z+east.z*u+south.z*v,elevation:elevationAt(u)+.035,
      rotation:Math.atan2(-dz,dx)*180/Math.PI,phase:outbound?'Reversing to road':progress>=.54?(delivery==='feed'?'Stopped at shared feed-delivery position':'Parked at loading bay'):u<0?'Approaching gate':u<ramp.length?'Descending entrance':'Approaching loading bay'}
  }
  const obstacles=farm.objects.filter(o=>o.id!==vehicleId&&o.variant!=='yard-closure'&&([
    'shed','room','store','station','compost','tank','pen','chicken','frame','equipment','stairs','sign','mesh','gate'
  ].includes(o.kind)||o.kind==='ramp'&&o.id!==ramp.id)&&!o.parentId&&o.id!==gate.id)
  const footprints=obstacles.map(o=>objectFootprint(o,objects))
  const gateOpening=gate.width
  const extraClearance=.35
  const rows=Array.from({length:steps+1},(_,index)=>{
    const progress=index/steps
    const position=pose(progress)
    const body={...vehicle,...position,width:vehicle.length+extraClearance*2,length:vehicle.width+extraClearance*2}
    const corners=footprintCorners(body)
    const hit=footprints.find(obstacle=>intersects(body,obstacle))
    let obstruction=hit?.name
    if(!obstruction&&corners.some(point=>along(point.x-gate.x,point.z-gate.z)<-site.roadWidth))obstruction='Outside the available road width'
    if(!obstruction&&corners.some(point=>Math.abs(along(point.x-gate.x,point.z-gate.z))<.45&&Math.abs(across(point.x-gate.x,point.z-gate.z))>gateOpening/2))obstruction='Commercial gate opening'
    return {progress,position,corners,obstruction,obstacleId:hit?.id}
  })
  const problem=rows.find(r=>r.obstruction)
  const stop=problem?Math.max(0,problem.progress-1/steps):1
  const issues:string[]=[]
  if(gate.width<vehicle.width+2||ramp.width<vehicle.width+2)issues.push('Gate or ramp leaves less than 1 ft of lateral clearance per side.')
  if((ramp.rise??0)/ramp.length>.125)issues.push('Entrance grade exceeds the 12.5% concept screening threshold. Check transitions and loaded ground clearance.')
  if((vehicle.wheelbase??0)>=vehicle.length||radius<(vehicle.wheelbase??0))issues.push('Wheelbase or turning radius is inconsistent with the pickup length.')
  if(farm.designId==='v2.2'){
    for(const id of ['PARKING-001','DISPATCH-APRON-001']){
      const area=objects.get(id)
      if(!area)continue
      if(Math.max(area.width,area.length)<vehicle.length+extraClearance*2||Math.min(area.width,area.length)<vehicle.width+extraClearance*2){
        issues.push(`${area.name} is smaller than the pickup envelope with the modeled clearance buffer.`)
      }
    }
  }
  if(park<turnEnd+vehicle.length/2)issues.push('Loading bay is too close to the end of the turn for a straight approach.')
  return {vehicle,pose,rows,problem,stop,issues}
}

export type VehiclePlan=NonNullable<ReturnType<typeof vehiclePlan>>
export const roadRouteReview='Illustrative reverse-out manoeuvre. Verify road traffic control, actual steering limits, grade transitions, and a forward-exit alternative before use.'
export const hasRoadsidePickup=(objects:Object3[])=>objects.some(o=>o.id===vehicleId)
