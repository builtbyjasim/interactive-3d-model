import type {Farm,Object3,Point,SitePlan} from '../types/farm'

export function polygonArea(points:Point[]){
  return Math.abs(points.reduce((sum,p,index)=>{
    const next=points[(index+1)%points.length]
    return sum+p.x*next.z-next.x*p.z
  },0))/2
}

export function siteSpans(site:SitePlan){
  const [nw,ne,se,sw]=site.corners
  return {frontage:dist(nw,sw),depth:(dist(nw,ne)+dist(sw,se))/2}
}

export function bounds(points:Point[]){
  const xs=points.map(p=>p.x), zs=points.map(p=>p.z)
  return {west:Math.min(...xs),east:Math.max(...xs),north:Math.min(...zs),south:Math.max(...zs)}
}

function clipAt(points:Point[], z:number, keepNorth:boolean){
  const within=(p:Point)=>keepNorth?p.z<=z:p.z>=z
  return points.flatMap((p,i)=>{
    const q=points[(i+1)%points.length]
    const result:Point[]=within(p)?[p]:[]
    if(within(p)!==within(q))result.push({x:p.x+(q.x-p.x)*(z-p.z)/(q.z-p.z),z})
    return result
  })
}

export function siteZones(site:SitePlan){
  const total=polygonArea(site.corners)
  const {north,south}=bounds(site.corners)
  let low=north,high=south
  for(let step=0;step<50;step++){
    const z=(low+high)/2
    if(polygonArea(clipAt(site.corners,z,false))>total*site.farmShare/100)low=z
    else high=z
  }
  const split=(low+high)/2
  const fodder=clipAt(site.corners,split,true), commercial=clipAt(site.corners,split,false)
  return {total,split,fodder,commercial,fodderArea:polygonArea(fodder),commercialArea:polygonArea(commercial)}
}

export function validateSite(site:SitePlan){
  if(!site||!Array.isArray(site.corners)||site.corners.length!==4)throw Error('Enter four boundary corners in order from top left.')
  if(site.corners.some(point=>!point||!Number.isFinite(point.x)||!Number.isFinite(point.z)||Math.abs(point.x)>1500||Math.abs(point.z)>1500))throw Error('Boundary corner coordinates must be finite and within 1,500 ft of the origin.')
  const turns=site.corners.map((a,i)=>{
    const b=site.corners[(i+1)%4], c=site.corners[(i+2)%4]
    return (b.x-a.x)*(c.z-b.z)-(b.z-a.z)*(c.x-b.x)
  })
  const [nw,ne,se,sw]=site.corners
  if(turns.some(t=>t<=1)||nw.x>=ne.x||sw.x>=se.x||nw.z>=sw.z||ne.z>=se.z)throw Error('Use a convex boundary with top-left, top-right, bottom-right and bottom-left corners in order.')
  if(![site.farmShare,site.roadWidth,site.roadElevation,site.groundElevation,site.northBearing].every(Number.isFinite))throw Error('Enter finite site settings.')
  if(site.farmShare<10||site.farmShare>90||site.roadWidth<10||site.roadWidth>100||site.roadElevation<=site.groundElevation||Math.abs(site.groundElevation)>300||Math.abs(site.roadElevation)>300||Math.abs(site.northBearing)>360)throw Error('Use a 10–90% farm allocation, a 10–100 ft road, and a road level above ground.')
  const {split}=siteZones(site)
  if(split<=Math.max(nw.z,ne.z)+2||split>=Math.min(sw.z,se.z)-2)throw Error('Both parcels must reach the road and the far boundary.')
}

const midpoint=(a:Point,b:Point)=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2})
const lerp=(a:Point,b:Point,t:number)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t})
const dist=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.z-a.z)
const heading=(a:Point,b:Point)=>Math.atan2(a.z-b.z,b.x-a.x)*180/Math.PI
const atZ=(a:Point,b:Point,z:number)=>lerp(a,b,(z-a.z)/(b.z-a.z))
export const cornerIds=['CORNER-NW','CORNER-NE','CORNER-SE','CORNER-SW'] as const

export function rebuildSite(farm:Farm, site:SitePlan):Farm {
  validateSite(site)
  const [nw,ne,se,sw]=site.corners
  const shift=site.groundElevation-(farm.site?.groundElevation??0)
  const y=site.groundElevation
  const objects=new Map(farm.objects.map(o=>[o.id,{...o,elevation:o.elevation+(o.parentId?0:shift)}]))
  const set=(id:string,fields:Partial<Object3>, defaults:Partial<Object3>={})=>{
    const current=objects.get(id)
    objects.set(id,{id,name:id,kind:'mesh',zone:'Site & access',x:0,z:0,elevation:y,rotation:0,width:1,length:.18,height:.2,
      material:'Aluminium mesh',color:'#58634e',visible:true,locked:true,...defaults,...current,...fields})
  }
  const areas=siteZones(site)
  const box=(points:Point[])=>{
    const b=bounds(points)
    return {x:(b.west+b.east)/2,z:(b.north+b.south)/2,width:b.east-b.west,length:b.south-b.north}
  }
  set('SITE-001',{...box(site.corners),elevation:y-.12,height:.12,polygon:site.corners,locked:true})
  set('ZONE-FARM',{...box(areas.commercial),polygon:areas.commercial,elevation:y+.015},{name:'Commercial livestock parcel',kind:'parcel',material:'Compacted earth',color:'#b6a47c'})
  set('ZONE-FODDER',{...box(areas.fodder),polygon:areas.fodder,elevation:y+.015},{name:'Fodder cultivation parcel',kind:'parcel',zone:'Fodder cultivation',material:'Compacted earth',color:'#8c875b'})
  cornerIds.forEach((id,index)=>set(id,{...site.corners[index],elevation:y+.02},{name:`Property corner ${['upper left','upper right','lower right','lower left'][index]}`,kind:'corner',width:.75,length:.75,height:1.5,locked:false,color:'#ddbd73'}))

  const frontage=dist(nw,sw)
  const west={x:(nw.z-sw.z)/frontage,z:(sw.x-nw.x)/frontage}
  const road=objects.get('ROAD-001')!
  const center=midpoint(nw,sw)
  const roadRotation=heading(nw,sw)
  set(road.id,{x:center.x+west.x*site.roadWidth/2,z:center.z+west.z*site.roadWidth/2,
    width:frontage+32,length:site.roadWidth,elevation:site.roadElevation-road.height,rotation:roadRotation,locked:true})
  const divideWest=atZ(nw,sw,areas.split),divideEast=atZ(ne,se,areas.split)
  const fence=(id:string,a:Point,b:Point,name:string)=>{
    const width=dist(a,b)
    if(width<.05){objects.delete(id);return}
    set(id,{...midpoint(a,b),width,rotation:heading(a,b),elevation:y},{name,variant:'boundary',height:4,length:.24,layer:'Boundary'})
  }
  fence('FENCE-N',nw,ne,'Upper boundary fence')
  fence('FENCE-E',ne,se,'Far boundary fence')
  fence('FENCE-SW',sw,se,'Lower boundary fence')

  const commercial=lerp(divideWest,sw,.54545), agricultural=lerp(nw,divideWest,.438)
  for(const [gateId,rampId,p] of [['GATE-001','ENTRY-001',commercial],['GATE-AG-001','ENTRY-AG-001',agricultural]] as const){
    const gate=objects.get(gateId),ramp=objects.get(rampId)
    if(gate)set(gateId,{...p,rotation:roadRotation,elevation:site.roadElevation})
    if(ramp){
      const rise=site.roadElevation-y
      set(rampId,{x:p.x-west.x*ramp.length/2,z:p.z-west.z*ramp.length/2,elevation:y,rotation:Math.atan2(-west.z,west.x)*180/Math.PI,rise,slope:rise/ramp.length})
    }
  }
  const gap=(a:Point,b:Point,g:Point,id:string)=> {
    const width=objects.get(id)?.width??0
    const t=dist(a,g)/dist(a,b), pad=width/(2*dist(a,b))
    if(t-pad<=0||t+pad>=1)throw Error('The gate opening exceeds the available boundary frontage.')
    return [lerp(a,b,t-pad),lerp(a,b,t+pad)] as const
  }
  const [ag0,ag1]=gap(nw,sw,agricultural,'GATE-AG-001')
  const [farm0,farm1]=gap(nw,sw,commercial,'GATE-001')
  if(ag1.z>=farm0.z)throw Error('Agricultural and commercial gate openings overlap.')
  fence('FENCE-W-N',nw,ag0,'Road fence before agricultural gate')
  fence('FENCE-W-M',ag1,farm0,'Road fence between gates')
  fence('FENCE-W-S',farm1,sw,'Road fence beyond commercial gate')
  const transfer=lerp(divideWest,divideEast,.22)
  const divider=objects.get('DIVIDER-GATE-001')
  if(divider)set(divider.id,{...transfer,elevation:y,rotation:heading(divideWest,divideEast)})
  const [d0,d1]=gap(divideWest,divideEast,transfer,'DIVIDER-GATE-001')
  fence('FENCE-DIVIDER-W',divideWest,d0,'Farm and fodder separation fence west')
  fence('FENCE-DIVIDER-E',d1,divideEast,'Farm and fodder separation fence east')
  if(objects.has('DRAIN-ENTRY'))set('DRAIN-ENTRY',{x:commercial.x-west.x*1.7,z:commercial.z-west.z*1.7,rotation:roadRotation,width:objects.get('GATE-001')?.width??16})
  const route=objects.get('VEHICLE-ROUTE-001')
  if(route)set(route.id,{x:commercial.x,z:commercial.z,elevation:y})
  return {...farm,site,objects:[...objects.values()]}
}

export function resizeSite(site:SitePlan, frontage:number, depth:number):SitePlan {
  if(!Number.isFinite(frontage)||!Number.isFinite(depth)||frontage<10||depth<10)throw Error('Enter frontage and property depth of at least 10 ft.')
  const [nw,, ,sw]=site.corners
  const edge=dist(nw,sw), oldDepth=(dist(nw,site.corners[1])+dist(sw,site.corners[2]))/2
  const along={x:(sw.x-nw.x)/edge,z:(sw.z-nw.z)/edge}
  const inward={x:along.z,z:-along.x}
  const corners=site.corners.map(point=>{
    const x=point.x-nw.x,z=point.z-nw.z
    const length=(x*along.x+z*along.z)*frontage/edge
    const across=(x*inward.x+z*inward.z)*depth/oldDepth
    return {x:nw.x+length*along.x+across*inward.x,z:nw.z+length*along.z+across*inward.z}
  }) as SitePlan['corners']
  return {...site,corners}
}

export function insidePolygon(point:Point, polygon:Point[], tolerance=.08){
  return polygon.every((p,i)=>{
    const q=polygon[(i+1)%polygon.length]
    return (q.x-p.x)*(point.z-p.z)-(q.z-p.z)*(point.x-p.x)>=-tolerance*dist(p,q)
  })
}
