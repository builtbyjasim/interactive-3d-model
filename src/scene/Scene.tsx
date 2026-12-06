import {Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject} from 'react'
import {Canvas, useFrame, useThree, type ThreeEvent} from '@react-three/fiber'
import {Html, OrbitControls, PerspectiveCamera, OrthographicCamera, Grid, TransformControls} from '@react-three/drei'
import type {OrbitControls as OrbitApi} from 'three-stdlib'
import * as T from 'three'
import {architecture,animalGeometry} from '../models/geometry'
import {angle,byId,descendants,world} from '../data/model'
import {vehicleId,routeId,type VehiclePlan} from '../data/vehicle'
import {feet} from '../utils/measure'
import type {Farm,Layer,Object3,Quality,Season} from '../types/farm'

import FacilityLabels, {type LabelSettings} from './FacilityLabels'
import type {Preset} from './settings'
export type CameraRequest={key:number;mode:Preset|'Fit farm'|'Focus selection'}
export type Inspection={hidden:Layer[];cutaway:boolean;section:boolean;isolate:boolean;dimensions:boolean;waste:boolean;water:boolean;flowAnimation:boolean;expansion:boolean;curtain:number}
export type Manipulation='Select'|'Move'|'Rotate'|'Resize'
export type RenderHandle={gl:T.WebGLRenderer;geometry:T.Group}
type Props={
  farm:Farm; transport:boolean; yardOpen:boolean; labelSettings:LabelSettings; labelNodes:RefObject<Map<string,HTMLButtonElement>>; vehiclePlan?:VehiclePlan; vehicleProgress:number|null;selected:string|null;select:(id:string|null)=>void;update:(id:string,patch:Partial<Object3>)=>void;
  inspection:Inspection;season:Season;quality:Quality;camera:CameraRequest;ortho:boolean;
  zoom:number;zoomKey:number;syncZoom:(n:number)=>void;mode:Manipulation;pan:boolean;handle:RefObject<RenderHandle|null>
}
const clip=new T.Plane(new T.Vector3(0,0,-1),0)
const clipPlanes=[clip]
let earth:T.CanvasTexture|undefined
function noiseTexture(){
  if(earth) return earth
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ctx=canvas.getContext('2d')!
  const pixels=ctx.createImageData(128,128)
  let seed=331
  for(let i=0;i<pixels.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const v=185+(seed%70)
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=v
    pixels.data[i+3]=255
  }
  ctx.putImageData(pixels,0,0)
  earth=new T.CanvasTexture(canvas)
  earth.wrapS=earth.wrapT=T.RepeatWrapping
  earth.repeat.set(14,8)
  earth.colorSpace=T.SRGBColorSpace
  return earth
}
function panelTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=250
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#14392d';ctx.fillRect(0,0,1024,250)
  ctx.strokeStyle='#d8b878';ctx.lineWidth=5;ctx.strokeRect(12,12,1000,226)
  ctx.textAlign='center';ctx.fillStyle='#ead19b';ctx.font='94px Georgia';ctx.fillText('NIYYAH FARMS',512,125)
  ctx.font='27px Arial';ctx.fillText('ROOTED IN PURPOSE. GROWING WITH CARE.',512,183)
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
  return texture
}
function AnimalInstances({o,detail,refined}:{o:Object3;detail:boolean;refined:boolean}){
  const groups=useMemo(()=>Array.from({length:4},(_,i)=>animalGeometry(o.variant,i,detail,refined)),[o.variant,detail,refined])
  useEffect(()=>()=>groups.flat().forEach(p=>p.geometry.dispose()),[groups])
  const count=Math.min(50,Math.max(0,Math.floor(o.count??3)))
  const matrices=useMemo(()=>Array.from({length:count},(_,i)=>{
    const spread=Math.ceil(Math.sqrt(count)), t=new T.Object3D()
    t.position.set(((i%spread+.45)/spread-.5)*o.width,0,((Math.floor(i/spread)+.75)/spread-.5)*o.length)
    t.rotation.y=i*2.39996
    t.updateMatrix()
    return t.matrix
  }),[count,o.width,o.length])
  return groups.flatMap((group,i)=>group.map(p=><Repeated key={i+p.key} geometry={p.geometry} color={p.color} matrices={matrices.filter((_,k)=>k%4===i)}/>))
}
function Repeated({geometry,color,matrices}:{geometry:T.BufferGeometry;color:string;matrices:T.Matrix4[]}){
  const ref=useRef<T.InstancedMesh>(null)
  useLayoutEffect(()=>{const mesh=ref.current;if(mesh){matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere()}},[matrices])
  if(!matrices.length)return null
  return <instancedMesh ref={ref} args={[geometry,undefined,matrices.length]} castShadow receiveShadow><meshStandardMaterial color={color} roughness={.86}/></instancedMesh>
}
function PolygonSurface({o,selected}:{o:Object3;selected:boolean}){
  const geometry=useMemo(()=>{
    const shape=new T.Shape()
    o.polygon?.forEach((p,i)=>i?shape.lineTo(p.x-o.x,p.z-o.z):shape.moveTo(p.x-o.x,p.z-o.z))
    shape.closePath()
    return new T.ShapeGeometry(shape)
  },[o.polygon,o.x,o.z])
  const edges=useMemo(()=>new T.EdgesGeometry(geometry),[geometry])
  useEffect(()=>()=>{geometry.dispose();edges.dispose()},[geometry,edges])
  return <group rotation-x={Math.PI/2}>
    <mesh geometry={geometry} receiveShadow><meshStandardMaterial color={o.color} side={T.DoubleSide} roughness={.93}/></mesh>
    {selected&&<lineSegments geometry={edges} position-z={-.07}><lineBasicMaterial color="#f1be63" depthTest={false}/></lineSegments>}
  </group>
}

function VehicleRoute({plan,selected,onSelect}:{plan:VehiclePlan;selected:boolean;onSelect:()=>void}){
  const geometry=useMemo(()=>{
    const positions:number[]=[]
    for(const row of plan.rows.filter((item,i)=>item.progress<.54&&i%4===0)){
      const points=row.corners
      for(const index of [0,1,2,0,2,3])positions.push(points[index].x,row.position.elevation+.045,points[index].z)
    }
    const buffer=new T.BufferGeometry()
    buffer.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    buffer.computeVertexNormals()
    return buffer
  },[plan])
  const line=useMemo(()=>new T.BufferGeometry().setFromPoints(plan.rows.filter(r=>r.progress<=.54).map(r=>new T.Vector3(r.position.x,r.position.elevation+.08,r.position.z))),[plan])
  const centerline=useMemo(()=>new T.Line(line,new T.LineBasicMaterial({color:plan.problem?'#dc7b46':'#ffd68b'})),[line,plan.problem])
  useEffect(()=>()=>{geometry.dispose();line.dispose();centerline.material.dispose()},[geometry,line,centerline])
  return <group onClick={e=>{e.stopPropagation();onSelect()}} userData={{editorOverlay:true}}>
    <mesh geometry={geometry}><meshBasicMaterial color={plan.problem?'#cd7950':'#e4bc5a'} side={T.DoubleSide} transparent opacity={selected?.31:.15} depthWrite={false}/></mesh>
    <primitive object={centerline}/>
  </group>
}

function Item({o,transform,quality,season,inspection,selected,select,refined}:{o:Object3;transform:ReturnType<typeof world>;quality:Quality;season:Season;inspection:Inspection;selected:boolean;select:Props['select'];refined:boolean}){
  const {curtain,section,hidden,dimensions}=inspection
  const equipment=!hidden.includes('Equipment')
  const detail=quality!=='Low'
  const parts=useMemo(()=>architecture(o,{season,curtain,detail,equipment}),[o,season,curtain,detail,equipment])
  useEffect(()=>()=>parts.forEach(part=>part.geometry.dispose()),[parts])
  const sign=useMemo(()=>o.kind==='sign'?panelTexture():null,[o.kind])
  useEffect(()=>()=>sign?.dispose(),[sign])
  const selectMesh=(e:ThreeEvent<MouseEvent>)=>{
    if(e.delta>6)return
    if(section&&e.point.z>0)return
    if(e.nativeEvent.altKey&&o.parentId){e.stopPropagation();select(o.parentId);return}
    e.stopPropagation();select(o.id)
  }
  const ramp=o.kind==='ramp'||o.kind==='stairs'||o.kind==='vehicle'
  const w=ramp?o.length:o.width,l=ramp?o.width:o.length,h=o.kind==='ramp'?o.height+(o.rise??0)+(o.variant==='vehicle'?0:o.variant==='loading'?4.5:5.2):o.height
  const outlineOffset=o.variant==='slatted'||o.variant==='finished'?-o.height:0
  const metallic=o.material==='Galvanized steel'?.48:o.material==='Aluminium mesh'?.34:.23
  return <group position={[transform.x,transform.elevation,transform.z]} rotation-y={angle(transform.rotation)} userData={{id:o.id,kind:o.kind}} name={o.name} onClick={selectMesh}>
    {o.polygon&&<PolygonSurface o={o} selected={selected}/>}
    {parts.map(({key,geometry,style,color})=><mesh key={key} geometry={geometry} castShadow={o.kind!=='site'&&o.kind!=='path'&&o.kind!=='road'} receiveShadow>
      <meshStandardMaterial color={color} metalness={style==='steel'?metallic:0} roughness={style==='steel'?(metallic>.24?.43:.76):style==='glass'?.3:.89}
        map={style==='earth'?noiseTexture():null} roughnessMap={style==='steel'&&o.facility&&detail?noiseTexture():null} clippingPlanes={section?clipPlanes:null}
        opacity={style==='shade'?.32:style==='glass'?.85:1} transparent={style==='shade'||style==='glass'}
        emissive={style==='lit'?color:'#000000'} emissiveIntensity={style==='lit'?.24:0}/>
    </mesh>)}
    {o.kind==='animals'&&<AnimalInstances o={o} detail={detail} refined={refined&&quality==='High'}/>}
    {sign&&<mesh position={[0,o.height*.68,o.length*.23]}><planeGeometry args={[o.width*.96,o.height*.51]}/><meshBasicMaterial map={sign}/></mesh>}
    {selected&&!o.polygon&&<group position-y={outlineOffset}><Selection w={w} l={l} h={h}/></group>}
    {dimensions&&!o.facility&&((o.footprint&&o.kind!=='pen')||selected)&&<Html center position={[0,h+.35,0]} zIndexRange={[3,0]}><div className="dimension-tag">{feet(w)} × {feet(l)}</div></Html>}
  </group>
}
function Selection({w,h,l}:{w:number;h:number;l:number}){
  const edges=useMemo(()=>{const box=new T.BoxGeometry(w+.35,h+.34,l+.35);const result=new T.EdgesGeometry(box);box.dispose();return result},[w,h,l])
  useEffect(()=>()=>edges.dispose(),[edges])
  return <lineSegments geometry={edges} position-y={h/2} renderOrder={9} raycast={()=>null} userData={{editorOverlay:true}}><lineBasicMaterial color="#f1be63" transparent opacity={.91} depthTest={false}/></lineSegments>
}
const flows=[
  {id:'Solids',color:'#b77a32',objects:['TRAY-003','COMPOST-001']},
  {id:'Urine',color:'#e7b845',objects:['WASTE-LINE-001','URINE-001']},
  {id:'Litter',color:'#9e5b40',objects:['CHICKEN-ZONE-004','DOOR-CHICKEN-001','COMPOST-001']},
  {id:'Wash water',color:'#a17bc5',objects:['WASH-001','WASH-SUMP-001']},
  {id:'Rainwater',color:'#4cace4',objects:['GUTTER-1','DOWNPIPE-1-2','DRAIN-N','STORM-SUMP-001']},
  {id:'Road runoff',color:'#73c6de',objects:['ROAD-001','DRAIN-ENTRY','DRAIN-N','STORM-SUMP-001']},
  {id:'Field drainage',color:'#68c8a4',objects:['AG-DRAIN-001','DRAIN-W']},
  {id:'Sanitary',color:'#bd899e',objects:['BATH-001','SANITARY-SUMP-001']},
]
function Flow({points,color,offset,animate}:{points:T.Vector3[];color:string;offset:number;animate:boolean}){
  const arrow=useRef<T.Mesh>(null)
  const line=useMemo(()=>new T.BufferGeometry().setFromPoints(points),[points])
  const path=useMemo(()=>new T.CurvePath<T.Vector3>(),[])
  useEffect(()=>{
    path.curves=[]
    for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]))
    path.updateArcLengths()
  },[points,path])
  useEffect(()=>()=>line.dispose(),[line])
  useFrame(({clock})=>{
    if(!arrow.current||!path.curves.length)return
    const t=animate?(clock.elapsedTime*.16+offset)%1:.55
    arrow.current.position.copy(path.getPoint(t))
    const dir=path.getTangent(t).normalize()
    arrow.current.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir)
  })
  return <group><lineSegments geometry={segments(line,points)} renderOrder={10}><lineBasicMaterial color={color} depthTest={false}/></lineSegments><mesh ref={arrow} renderOrder={10}><coneGeometry args={[.48,1.5,8]}/><meshBasicMaterial color={color} depthTest={false}/></mesh></group>
}
function segments(line:T.BufferGeometry,points:T.Vector3[]){
  line.setIndex(points.slice(1).flatMap((_,i)=>[i,i+1]));return line
}
function WaterFlows({map,selected,animate}:{map:Map<string,Object3>;selected:string|null;animate:boolean}){
  const pipes=[...map.values()].filter(o=>o.variant==='linked-water'&&
    (o.id===selected||o.related?.includes(selected??'')||Number(o.id.split('-').at(-1))<=9))
  return <group userData={{editorOverlay:true}}>{pipes.map((pipe,index)=>{
    const a=map.get(pipe.related?.[0]??''),b=map.get(pipe.related?.[1]??'')
    if(!a||!b)return null
    const from=world(a,map),to=world(b,map),y=Math.max(from.elevation,to.elevation)+.12
    const points=[new T.Vector3(from.x,from.elevation+.12,from.z),new T.Vector3(from.x,y,from.z),
      new T.Vector3(to.x,y,to.z),new T.Vector3(to.x,to.elevation+.12,to.z)]
      .filter((p,i,list)=>i===0||p.distanceTo(list[i-1])>.01)
    return points.length>1?<Flow key={pipe.id} points={points} color="#349fdf" offset={index*.13} animate={animate}/>:null
  })}</group>
}
function Waste({map,vertical,refined,reverse,animate}:{map:Map<string,Object3>;vertical:boolean;refined:boolean;reverse:boolean;animate:boolean}){
  const flowPoint=(id:string,along=0)=>{
    const object=map.get(id)
    if(!object)return []
    const t=world(object,map), rotation=angle(t.rotation)
    return [new T.Vector3(t.x+along*Math.cos(rotation),t.elevation+object.height*(object.variant==='buried-tank'?1.08:.55),t.z-along*Math.sin(rotation))]
  }
  const channel=(id:string,direction:1|-1)=>flowPoint(id,(map.get(id)?.width??0)/2*direction)
  const reviewedFlows=refined?[
    ...flows.map(flow=>{
      if(flow.id==='Solids')return {...flow,objects:['FLOOR-001','TRAY-003','SOLIDS-TRANSFER-001','WASTE-SERVICE-001','GOAT-DUNG-BAY-001']}
      if(flow.id==='Urine')return {...flow,objects:['TRAY-002','WASTE-LINE-001','URINE-INLET-001','URINE-001']}
      if(flow.id==='Litter')return {...flow,objects:['CHICKEN-ZONE-004','LITTER-TRANSFER-001','WASTE-SERVICE-001','CHICKEN-LITTER-BAY-001']}
      if(flow.id==='Wash water')return {...flow,objects:['WASH-001','WASH-PIPE-001','WASH-SUMP-001']}
      return flow
    }),
    {id:'Compost and curing',color:'#7cad61',objects:['GOAT-DUNG-BAY-001','COMPOST-001','CURING-BAY-001']},
    {id:'Leachate',color:'#d17cc0',objects:['COMPOST-001','LEACHATE-CHANNEL-001','LEACHATE-001']},
  ]:flows
  const allFlows=reverse?[...reviewedFlows.map(flow=>{
    if(flow.id==='Solids')return {...flow,objects:['FLOOR-001','TRAY-003','WASTE-TRANSFER-A','GOAT-DUNG-BAY-001']}
    if(flow.id==='Urine')return {...flow,objects:['TRAY-002','WASTE-LINE-001','URINE-001']}
    if(flow.id==='Litter')return {...flow,objects:['CHICKEN-ZONE-004','WASTE-TRANSFER-A','CHICKEN-LITTER-BAY-001']}
    if(flow.id==='Sanitary')return {...flow,objects:['BATH-001','SANITARY-PIPE-001','SANITARY-SUMP-001']}
    return flow
  }),{id:'Wing B solids',color:'#b77a32',objects:['FLOOR-001-B','TRAY-003-B','WASTE-TRANSFER-B','WASTE-TRANSFER-A','GOAT-DUNG-BAY-001']},
  {id:'Wing B urine',color:'#e7b845',objects:['TRAY-002-B','WASTE-LINE-001-B','URINE-001']},
  {id:'Wing B litter',color:'#9e5b40',objects:['CHICKEN-ZONE-002-B','WASTE-TRANSFER-B','CHICKEN-LITTER-BAY-001']},
  {id:'Wing B stormwater',color:'#4cace4',objects:['DOWNPIPE-3-1-B','DRAIN-N','DRAIN-E','STORM-SUMP-001']}]:reviewedFlows
  return <group userData={{editorOverlay:true}}>{allFlows.map((flow,index)=>{
    let points=flow.objects.flatMap(id=>flowPoint(id))
    if(vertical&&flow.id==='Rainwater')points=[...flowPoint('DOWNPIPE-1-2'),...channel('DRAIN-N',-1),...channel('DRAIN-N',1),
      ...channel('DRAIN-E',-1),...channel('DRAIN-E',1),...flowPoint('STORM-SUMP-001')]
    if(vertical&&flow.id==='Road runoff')points=[...flowPoint('ROAD-001'),...flowPoint('DRAIN-ENTRY'),...channel('DRAIN-N',-1),...channel('DRAIN-N',1),
      ...channel('DRAIN-E',-1),...channel('DRAIN-E',1),...flowPoint('STORM-SUMP-001')]
    if(vertical&&flow.id==='Field drainage')points=[...channel('AG-DRAIN-001',-1),...channel('AG-DRAIN-001',1),...channel('DRAIN-W',1)]
    return points.length>1?<Flow key={flow.id} points={points} color={flow.color} offset={index*.14} animate={animate}/>:null
  })}</group>
}
function Expansion({roadside}:{roadside:boolean}){
  return <group position={roadside?[172,-.4,52]:[-103,-.4,-26]}>
    <mesh position={[0,0,-60]}><boxGeometry args={[72,.28,180]}/><meshStandardMaterial color="#b4b9a0" transparent opacity={.48}/></mesh>
    {Array.from({length:4},(_,i)=><group key={i} position={[0,0,-121+i*36]}>
      <mesh position={[0,5,0]}><boxGeometry args={[65,10,28]}/><meshStandardMaterial color="#7b936d" transparent opacity={.47} wireframe/></mesh>
      <mesh rotation-z={Math.PI/2} rotation-y={Math.PI/4} position={[0,11,0]}><cylinderGeometry args={[17,17,65,4,1]}/><meshStandardMaterial color="#769067" transparent opacity={.2}/></mesh>
    </group>)}
    {roadside&&[[-31,'#d0b88a'],[-23,'#4f94ae'],[-17,'#c3a645'],[-12,'#9a7bac']].map(([x,color])=><mesh key={String(x)} position={[Number(x),.2,-60]}>
      <boxGeometry args={[.65,.12,172]}/><meshStandardMaterial color={String(color)}/>
    </mesh>)}
    <Html position={[0,12,12]} center><span className="dimension-tag">Additional land · access, water, power and drainage corridors</span></Html>
  </group>
}
function framePosition(position:T.Vector3,target:T.Vector3,aspect:number,map:Map<string,Object3>,expansion:boolean){
  const forward=target.clone().sub(position).normalize()
  const right=forward.clone().cross(new T.Vector3(0,1,0)).normalize()
  const up=right.clone().cross(forward)
  const vertical=Math.tan(angle(43/2))
  let distance=0
  const include=(v:T.Vector3)=>{
    v.sub(target)
    const depth=v.dot(forward)
    distance=Math.max(distance,Math.abs(v.dot(right))/(vertical*aspect*.82)-depth,Math.abs(v.dot(up))/(vertical*.84)-depth)
  }
  for(const o of map.values()){
    if(!o.visible||o.kind==='route')continue
    const v=world(o,map)
    const rad=angle(v.rotation)
    const ramp=o.kind==='ramp'||o.kind==='stairs'||o.kind==='vehicle'
    const w=ramp?o.length:o.width
    const l=ramp?o.width:o.length
    const top=o.kind==='ramp'?(o.rise??0)+(o.variant==='vehicle'?o.height:5.2):o.height
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const x=sx*w/2,z=sz*l/2
      const wx=v.x+x*Math.cos(rad)+z*Math.sin(rad),wz=v.z-x*Math.sin(rad)+z*Math.cos(rad)
      include(new T.Vector3(wx,v.elevation,wz))
      include(new T.Vector3(wx,v.elevation+top,wz))
    }
  }
  if(expansion){
    const roadside=map.has('ZONE-FARM')
    for(const x of roadside?[136,208]:[-140,-67])for(const z of roadside?[-98,82]:[-177,-26])include(new T.Vector3(x,11,z))
  }
  return {position:target.clone().addScaledVector(forward,-Math.max(distance,40)),distance}
}

function CameraRig({props,map}:{props:Props;map:Map<string,Object3>}){
  const controls=useRef<OrbitApi>(null)
  const {camera,size}=useThree()
  const mapRef=useRef(map); mapRef.current=map
  const newest=useRef(props); newest.current=props
  const zoomBase=useRef(145)
  const last=useRef(props.zoomKey)
  useLayoutEffect(()=>{
    const c=controls.current
    if(!c)return
    const m=mapRef.current
    const pose=(id:string,fallback:[number,number,number])=>{
      const o=m.get(id)
      if(!o)return {pos:new T.Vector3(...fallback),rotation:0,w:30,l:14}
      const v=world(o,m)
      return {pos:new T.Vector3(v.x,v.elevation,v.z),rotation:angle(v.rotation),w:o.width,l:o.length}
    }
    const {mode}=props.camera
    const reverse=newest.current.farm.designId==='v3.0'
    let target=new T.Vector3(0,1,10),position=new T.Vector3(79,87,108)
    const aspect=size.width/Math.max(1,size.height)
    const fit=aspect<1.2?Math.min(1.62,1+(1.2-aspect)*.65):1
    switch(mode){
      case 'Pickup access':{
        const gate=pose('GATE-001',[-112,0,33]).pos
        target=gate.clone().add(new T.Vector3(0,-2,8))
        position=target.clone().add(new T.Vector3(-54,66,80))
        break
      }
      case 'Front exterior':reverse?position.set(-115,22,3):position.set(7,22,110);break
      case 'Rear exterior':reverse?position.set(115,24,-3):position.set(-12,24,-110);break
      case 'Left exterior':reverse?position.set(7,22,-110):position.set(-115,22,3);break
      case 'Right exterior':reverse?position.set(7,22,110):position.set(115,22,2);break
      case 'Top view':
        if(newest.current.farm.site){target.z=0;reverse?position.set(-.05,240,0):position.set(0,240,.05)}
        else position.set(0,143,.05)
        break
      case 'Water supply inspection':{
        target=pose('WATER-TANK-001',[-44,20,99]).pos.clone().add(new T.Vector3(16,-13,-17))
        position=target.clone().add(new T.Vector3(-40,67,51))
        break
      }
      case 'Feed warehouse interior':
      case 'Owner room interior':
      case 'Goat floor interior':
      case 'Chicken floor interior':
      case 'Goat floor interior B':
      case 'Chicken floor interior B':
      case 'Waste inspection':{
        if(mode==='Waste inspection'&&(reverse||newest.current.farm.designId==='v2.2')){
          const station=pose('WASTE-STATION-001',[45,0,25]).pos
          target=station.clone().add(new T.Vector3(-7,2,5))
          position=target.clone().add(new T.Vector3(33,45,55))
          break
        }
        const room=mode==='Feed warehouse interior'||mode==='Owner room interior'
        const id=mode==='Feed warehouse interior'?'FEED-DRY-001':mode==='Owner room interior'?'OWNER-ROOM-001':mode.endsWith(' B')?'SHED-001-B':'SHED-001'
        const o=pose(id,[0,0,0])
        const y=mode.startsWith('Goat floor')?12.45:mode==='Waste inspection'?6.5:4.2
        const offset=(x:number,z:number)=>new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),o.rotation).add(o.pos)
        position=offset(room?0:-o.w*.43,room?o.l*.34:mode.startsWith('Chicken floor')?8:0)
        target=offset(room?-.4:o.w*.37,room?-o.l*.31:mode.startsWith('Chicken floor')?2:0)
        break
      }
      case 'Focus selection':{
        const o=pose(newest.current.selected??'',[0,0,0])
        const selected=m.get(newest.current.selected??'')
        const elevation=Math.min(selected?.height??3,14)/2
        target=o.pos.clone().add(new T.Vector3(0,elevation,0))
        const d=Math.max(5,o.w,o.l,selected?.height??0)*.91*fit
        position=target.clone().add(new T.Vector3(d*.72,d*.54,d*.83))
        break
      }
      case 'Fit farm':
        position.set(91,90,113);break
      default:
        if(newest.current.inspection.expansion){
          if(newest.current.farm.site){target.set(35,0,-4);position.set(-120,222,160)}
          else {target.set(-43,0,-62);position.set(109,164,149)}
        }
    }
    if(newest.current.farm.site&&mode!=='Top view'&&['Aerial overview','Fit farm'].includes(mode)&&!newest.current.inspection.expansion){
      target.set(-8,3,2)
      reverse?position.set(-165,220,58):position.set(-125,220,170)
    }
    const overview=mode==='Aerial overview'||mode==='Fit farm'||mode==='Top view'||(!!newest.current.farm.site&&mode.endsWith('exterior'))
    if(overview)position=framePosition(position,target,aspect,m,newest.current.inspection.expansion).position
    else if(!mode.includes('interior')&&mode!=='Waste inspection'&&mode!=='Focus selection')position.sub(target).multiplyScalar(fit).add(target)
    zoomBase.current=position.distanceTo(target)
    c.object.position.copy(position)
    c.target.copy(target)
    c.object.up.set(0,1,0)
    if(c.object instanceof T.OrthographicCamera){
      c.object.zoom=Math.min(28,Math.max(2,size.height/(mode.includes('interior')?24:Math.max(19,zoomBase.current*.79))))
      c.object.updateProjectionMatrix()
      zoomBase.current=c.object.zoom
    }
    c.update()
    props.syncZoom(50)
  },[props.camera.key,props.ortho,camera,size.width,size.height])
  useEffect(()=>{
    if(props.zoomKey===last.current)return
    last.current=props.zoomKey
    const c=controls.current;if(!c)return
    const factor=Math.pow(2,(50-props.zoom)/23)
    if(c.object instanceof T.OrthographicCamera){c.object.zoom=T.MathUtils.clamp(zoomBase.current/factor,.4,160);c.object.updateProjectionMatrix()}
    else{
      const direction=c.object.position.clone().sub(c.target).normalize()
      c.object.position.copy(c.target).addScaledVector(direction,T.MathUtils.clamp(zoomBase.current*factor,.62,670))
    }
    c.update()
  },[props.zoomKey,props.zoom])
  const sync=()=>{
    const c=controls.current;if(!c)return
    const ratio=c.object instanceof T.OrthographicCamera?zoomBase.current/c.object.zoom:c.object.position.distanceTo(c.target)/zoomBase.current
    props.syncZoom(Math.round(T.MathUtils.clamp(50-23*Math.log2(ratio),0,100)))
  }
  return <>
    {props.ortho?<OrthographicCamera makeDefault near={.12} far={900} position={[82,73,94]}/>:<PerspectiveCamera makeDefault fov={43} near={.12} far={900} position={[82,73,94]}/>}
    <OrbitControls ref={controls} makeDefault mouseButtons={{LEFT:props.pan?T.MOUSE.PAN:T.MOUSE.ROTATE,MIDDLE:T.MOUSE.DOLLY,RIGHT:T.MOUSE.PAN}} enableDamping dampingFactor={.09} minDistance={.58} maxDistance={690} minZoom={.4} maxZoom={160} maxPolarAngle={Math.PI*.535} onChange={sync}/>
  </>
}
function Gizmo({o,map,mode,update}:{o:Object3;map:Map<string,Object3>;mode:Manipulation;update:Props['update']}){
  const ref=useRef<T.Group>(null)
  const v=world(o,map)
  const ramp=o.kind==='ramp'||o.kind==='stairs'||o.kind==='vehicle'
  const center=v.elevation+o.height/2
  const start=()=>{
    const g=ref.current;if(!g)return
    const parent=o.parentId?map.get(o.parentId):null
    const parentPose=parent?world(parent,map):null
    const a=angle(parentPose?.rotation??0)
    const dx=g.position.x-(parentPose?.x??0),dz=g.position.z-(parentPose?.z??0)
    if(mode==='Move')update(o.id,{x:dx*Math.cos(a)-dz*Math.sin(a),z:dx*Math.sin(a)+dz*Math.cos(a),elevation:g.position.y-(parentPose?.elevation??0)-o.height/2})
    if(mode==='Rotate')update(o.id,{rotation:T.MathUtils.radToDeg(g.rotation.y)- (parentPose?.rotation??0)})
    if(mode==='Resize')update(o.id,{width:o.width*Math.max(.05,ramp?g.scale.z:g.scale.x),height:o.height*Math.max(.05,g.scale.y),length:o.length*Math.max(.05,ramp?g.scale.x:g.scale.z)})
    g.scale.set(1,1,1)
  }
  return <TransformControls mode={mode==='Move'?'translate':mode==='Rotate'?'rotate':'scale'} showX={mode!=='Rotate'} showY showZ={mode!=='Rotate'} size={.7} onMouseUp={start}>
    <group ref={ref} position={[v.x,center,v.z]} rotation-y={angle(v.rotation)}/>
  </TransformControls>
}
function World(props:Props){
  const {gl}=useThree()
  const content=useRef<T.Group>(null)
  const map=useMemo(()=>byId(props.farm),[props.farm])
  const selected=props.selected?map.get(props.selected):undefined
  const {inspection}=props
  const visible=useMemo(()=>{
    const isolated=inspection.isolate&&props.selected?descendants(props.selected,props.farm):null
    return props.farm.objects.filter(o=>{
      if(o.variant==='transport-barrier'&&!props.transport||o.variant==='yard-closure'&&props.yardOpen)return false
      if(o.variant==='linked-water'&&!inspection.water&&o.id!==props.selected)return false
      if(o.kind==='route'||(isolated&&!isolated.has(o.id)))return false
      if(inspection.cutaway&&(o.id==='ROOF-002'||o.layer==='Roof'&&o.parentId!=='SHED-001'||o.layer==='Safety mesh'&&o.z>0||o.layer==='Curtains'||o.layer==='Shade nets'))return false
      let current:Object3|undefined=o
      while(current){
        if(!current.visible||(current.layer&&inspection.hidden.includes(current.layer)))return false
        current=current.parentId?map.get(current.parentId):undefined
      }
      return true
    })
  },[props.farm,props.selected,inspection.hidden,inspection.cutaway,inspection.isolate,inspection.water,props.transport,props.yardOpen,map])
  useEffect(()=>{
    if(content.current)props.handle.current={gl,geometry:content.current}
    return ()=>{props.handle.current=null}
  },[gl,props.handle])
  const reverse=props.farm.designId==='v3.0'
  const refined=reverse||props.farm.designId==='v2.2'
  const activePose=props.vehicleProgress===null?undefined:props.vehiclePlan?.pose(props.vehicleProgress)
  const ground=props.farm.site?.groundElevation??0
  const extent=props.farm.site?156:97
  const background=props.season==='Monsoon'?'#c2c9bb':props.season==='Winter'?'#d5d6c6':'#d6dbcc'
  const resolution=props.quality==='High'?2048:1024
  return <>
    <color attach="background" args={[background]}/>
    <fog attach="fog" args={[background,props.farm.site?490:230,props.farm.site?960:590]}/>
    <hemisphereLight args={['#fcf3dc','#77715d',2.14]}/>
    <directionalLight key={resolution} position={[-48,83,45]} intensity={props.season==='Monsoon'?1.65:2.85} color="#fff0d7" castShadow={props.quality!=='Low'} shadow-mapSize={[resolution,resolution]}
      shadow-camera-left={-extent} shadow-camera-right={extent} shadow-camera-top={extent} shadow-camera-bottom={-extent} shadow-camera-far={250} shadow-normalBias={.14} shadow-bias={-.00027}/>
    <directionalLight position={[45,25,-50]} intensity={.65} color="#e2eddf"/>
    <mesh rotation-x={-Math.PI/2} position-y={ground-1.15} receiveShadow><planeGeometry args={[1800,1800]}/><meshStandardMaterial color="#b5bfad" roughness={1}/></mesh>
    <Grid position={[0,ground-1.111,0]} args={[300,300]} infiniteGrid cellSize={4} cellThickness={.6} cellColor="#9da992" sectionSize={20} sectionThickness={1} sectionColor="#929f89" fadeDistance={270} fadeStrength={1.35}/>
    <group ref={content}>
      {visible.map(o=><Item key={o.id} o={o} transform={o.id===vehicleId&&activePose?activePose:world(o,map)} selected={props.selected===o.id} select={props.select} quality={props.quality} season={props.season} inspection={inspection} refined={refined}/>)}
    </group>
    {props.vehiclePlan&&(props.vehicleProgress!==null||props.selected===routeId)&&<VehicleRoute plan={props.vehiclePlan} selected={props.selected===routeId} onSelect={()=>props.select(routeId)}/>}
    {inspection.water&&reverse&&<WaterFlows map={map} selected={props.selected} animate={inspection.flowAnimation}/>}
    {inspection.waste&&<Waste map={map} reverse={reverse} vertical={props.farm.designId==='v2.1'||refined} refined={refined} animate={inspection.flowAnimation}/>}
    {inspection.expansion&&<Expansion roadside={!!props.farm.site}/>}
    {selected&&!selected.locked&&props.mode!=='Select'&&visible.includes(selected)&&<Gizmo key={selected.id} o={selected} map={map} mode={props.mode} update={props.update}/>}
    {props.farm.objects.some(o=>o.facility)&&<FacilityLabels map={map} objects={visible}
      interior={reverse&&props.camera.mode.includes('interior')} settings={props.labelSettings} selected={props.selected} vehiclePose={activePose} nodes={props.labelNodes}/>}
    <CameraRig props={props} map={map}/>
  </>
}
class GraphicsBoundary extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?<div className="graphics-message"><strong>3D rendering unavailable</strong><span>Enable hardware acceleration and reload. The hierarchy and property editor remain available.</span></div>:this.props.children}
}
export default function Scene(props:Props){
  return <GraphicsBoundary><Suspense fallback={<div className="graphics-message">Preparing the farm model…</div>}>
    <Canvas aria-label="Interactive 3D farm model" shadows={props.quality!=='Low'} dpr={[1,props.quality==='High'?1.65:props.quality==='Medium'?1.25:1]} gl={{antialias:true,preserveDrawingBuffer:true,localClippingEnabled:true}} onPointerMissed={()=>props.select(null)} fallback={<div className="graphics-message">WebGL could not start on this device.</div>}>
      <World {...props}/>
    </Canvas>
  </Suspense></GraphicsBoundary>
}
