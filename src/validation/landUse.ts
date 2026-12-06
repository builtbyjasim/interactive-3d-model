import {byId} from '../data/model'
import {polygonArea,siteZones} from '../data/site'
import type {Farm,Object3,Point} from '../types/farm'
import {footprintCorners,objectFootprint} from './footprints'

const allocations=[
  ['Livestock shed',3600],['Goat exercise',3200],['Feed storage',800],['Accommodation',500],
  ['Vehicle access and loading',1800],['Quarantine and treatment',600],['Water, waste and utilities',600],
  ['Pathways, chicken run and flexible space',2512.5]
] as const

export const vehicleIds=new Set(['ENTRY-001','ACCESS-001','VEHICLE-COURT-001','LOADING-001','PARKING-001','DISPATCH-APRON-001','UNLOADING-APRON-001','LOADING-RAMP-001'])
function allocationIndex(o:Object3){
  if(o.parentId||o.zone==='Fodder cultivation')return -1
  if(o.id==='SHED-001'||o.id==='SHED-001-B')return 0
  if(o.id==='GOAT-YARD-001')return 1
  if(o.kind==='store'||o.id==='FODDER-PREP-001')return 2
  if(o.kind==='room')return 3
  if(vehicleIds.has(o.id))return 4
  if(o.zone==='Health & quarantine')return 5
  if(['Water & utilities','Waste management'].includes(o.zone)&&o.kind!=='pipe'&&o.kind!=='drain')return 6
  if(o.kind==='path'||o.kind==='ramp'||o.footprint)return 7
  return -1
}

export function clipped(subject:Point[],boundary:Point[],buffer=0){
  return boundary.reduce((polygon,a,index)=>{
    const b=boundary[(index+1)%boundary.length]
    const limit=Math.hypot(b.x-a.x,b.z-a.z)*buffer
    const side=(p:Point)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)-limit
    return polygon.flatMap((p,i)=>{
      const q=polygon[(i+1)%polygon.length]
      const start=side(p),end=side(q)
      const next:Point[]=start>=0?[p]:[]
      if((start>=0)!==(end>=0)){
        const t=start/(start-end)
        next.push({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t})
      }
      return next
    })
  },subject)
}

// A vertical slice changes linearly between polygon vertices and edge intersections.
export function unionArea(polygons:Point[][]){
  const edges=polygons.flatMap(p=>p.map((a,i)=>({a,b:p[(i+1)%p.length]})))
  const xs=new Set(polygons.flatMap(p=>p.map(v=>v.x)))
  for(const [index,{a,b}] of edges.entries())for(const {a:c,b:d} of edges.slice(index+1)){
    const dx=b.x-a.x,dz=b.z-a.z,ex=d.x-c.x,ez=d.z-c.z
    const det=dx*ez-dz*ex
    if(Math.abs(det)<1e-9)continue
    const t=((c.x-a.x)*ez-(c.z-a.z)*ex)/det
    const u=((c.x-a.x)*dz-(c.z-a.z)*dx)/det
    if(t>0&&t<1&&u>0&&u<1)xs.add(a.x+dx*t)
  }
  const breaks=[...xs].sort((a,b)=>a-b)
  return breaks.slice(1).reduce((area,x,i)=>{
    const mid=(x+breaks[i])/2
    const slices=polygons.flatMap(p=>{
      const heights=p.flatMap((a,j)=>{
        const b=p[(j+1)%p.length]
        return mid>Math.min(a.x,b.x)&&mid<Math.max(a.x,b.x)?[a.z+(b.z-a.z)*(mid-a.x)/(b.x-a.x)]:[]
      }).sort((a,b)=>a-b)
      return heights.length>1?[[heights[0],heights[heights.length-1]]]:[]
    }).sort((a,b)=>a[0]-b[0])
    let len=0,end=-Infinity
    for(const [low,high] of slices){
      if(high>end){len+=high-Math.max(end,low);end=high}
    }
    return area+len*(x-breaks[i])
  },0)
}

export function landUse(farm:Farm){
  if(!farm.site)return
  const {commercial,commercialArea}=siteZones(farm.site)
  const map=byId(farm)
  const groups=allocations.map(()=>[] as Point[][])
  for(const o of farm.objects){
    const index=allocationIndex(o)
    if(index<0)continue
    const polygon=clipped(footprintCorners(objectFootprint(o,map)),commercial)
    if(polygon.length>2)groups[index].push(polygon)
  }
  // The 2 ft inset is a conceptual review allowance across every parcel edge.
  const inset=clipped(commercial,commercial,2)
  const occupied=unionArea(groups.flat())
  const clearInside=polygonArea(inset)-unionArea(groups.flat().map(p=>clipped(p,inset)).filter(p=>p.length>2))
  return {occupied,setback:commercialArea-polygonArea(inset),unallocated:Math.max(0,commercialArea-occupied),
    clearInside:Math.max(0,clearInside), rows:allocations.map(([name,target],i)=>({name,target,actual:unionArea(groups[i])}))}
}
