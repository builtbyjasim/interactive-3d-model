import {useEffect,useLayoutEffect,useMemo,useRef,type RefObject} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import {OrbitControls,OrthographicCamera,PerspectiveCamera} from '@react-three/drei'
import type {OrbitControls as OrbitApi} from 'three-stdlib'
import * as T from 'three'
import {angle,world} from '../data/model'
import type {Farm,Object3} from '../types/farm'
import {facilityViews,orbitActions,type CameraAction,type CameraInput,type CameraRequest,type WalkStart} from './settings'
import {advanceWalk,applyWalkView,collectWalkColliders,makeWalkSurfaces,makeWalkSweep,spawnWalk,type WalkPose} from './walkthrough'

type Props={
  farm:Farm; selected:string|null; camera:CameraRequest; ortho:boolean; inspection:{expansion:boolean};
  zoom:number;zoomKey:number;syncZoom:(n:number)=>void;pan:boolean;cameraPaused:boolean;
  walkStart:(WalkStart&{key:number})|null;cameraInput:RefObject<CameraInput>;
}
function framePosition(position:T.Vector3,target:T.Vector3,aspect:number,map:Map<string,Object3>,expansion:boolean,studio:boolean){
  const forward=target.clone().sub(position).normalize()
  const right=forward.clone().cross(new T.Vector3(0,1,0)).normalize()
  const up=right.clone().cross(forward)
  const vertical=Math.tan(angle(43/2))
  const horizontalFit=studio?.91:.82, verticalFit=studio?.81:.84
  const points:{x:number;y:number;depth:number}[]=[]
  let distance=0
  const include=(v:T.Vector3)=>{
    v.sub(target)
    const depth=v.dot(forward),x=v.dot(right),y=v.dot(up)
    if(studio)points.push({x,y,depth})
    distance=Math.max(distance,Math.abs(x)/(vertical*aspect*horizontalFit)-depth,Math.abs(y)/(vertical*verticalFit)-depth)
  }
  for(const o of map.values()){
    if(!o.visible||o.kind==='route'||studio&&o.variant==='linked-water')continue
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
  if(studio&&points.length){
    // Fit the projected bounds with an adjustable view centre to account for perspective asymmetry.
    const boundsAt=(radius:number)=>{
      let xMin=-Infinity,yMin=-Infinity,xMax=Infinity,yMax=Infinity
      for(const {x,y,depth} of points){
        const frustumHeight=(radius+depth)*vertical
        const horizontal=frustumHeight*aspect*horizontalFit
        const upper=frustumHeight*verticalFit
        const lower=frustumHeight*(verticalFit-.08)
        xMin=Math.max(xMin,x-horizontal);xMax=Math.min(xMax,x+horizontal)
        yMin=Math.max(yMin,y-upper);yMax=Math.min(yMax,y+lower)
      }
      return {xMin,xMax,yMin,yMax}
    }
    let near=Math.max(14,2-Math.min(...points.map(point=>point.depth))), far=Math.max(distance*1.2,near)
    for(let i=0;i<14;i++){
      const middle=(near+far)/2, limits=boundsAt(middle)
      if(limits.xMin<=limits.xMax&&limits.yMin<=limits.yMax)far=middle
      else near=middle
    }
    const centered=boundsAt(far)
    target.addScaledVector(right,(centered.xMin+centered.xMax)/2).addScaledVector(up,(centered.yMin+centered.yMax)/2)
    return {position:target.clone().addScaledVector(forward,-far),distance:far}
  }
  return {position:target.clone().addScaledVector(forward,-Math.max(distance,40)),distance}
}

type Transition={from:T.Spherical;to:T.Spherical;start:T.Vector3;end:T.Vector3;elapsed:number;duration:number;zoomFrom:number;zoomTo:number}

export default function CameraRig({props,map,geometry,visible}:{props:Props;map:Map<string,Object3>;geometry:RefObject<T.Group|null>;visible:Object3[]}){
  const transition=useRef<Transition|null>(null)
  const initialized=useRef(false)
  const manual=useRef(false)
  const lastView=useRef<CameraRequest|null>(null)
  const walker=useRef<WalkPose|null>(null)
  const sweep=useRef<ReturnType<typeof makeWalkSweep>>(()=>false)
  const support=useMemo(()=>makeWalkSurfaces(props.farm),[props.farm])
  const liveCamera=useRef<T.Camera|null>(null)
  const controls=useRef<OrbitApi>(null)
  const {camera,size}=useThree()
  const mapRef=useRef(map)
  const newest=useRef(props)
  useLayoutEffect(()=>{mapRef.current=map;newest.current=props})
  const {camera:request,ortho,walkStart,zoom,zoomKey}=props
  const zoomBase=useRef(145)
  const last=useRef(props.zoomKey)
  const motion=useRef({nextOffset:new T.Vector3(),spherical:new T.Spherical()})
  useLayoutEffect(()=>{
    if(!props.walkStart||!geometry.current)return
    sweep.current=makeWalkSweep(collectWalkColliders(geometry.current,map))
  },[props.walkStart,visible,geometry,map])
  useLayoutEffect(()=>{
    const pose=props.walkStart?spawnWalk(props.farm,props.walkStart):null
    if(pose)pose.foot=support(pose,pose.foot)??pose.foot
    walker.current=pose
  },[props.walkStart,props.farm,support])
  useLayoutEffect(()=>{
    const c=controls.current
    if(!c||walkStart)return
    const studio=newest.current.farm.viewerVersion==='3.1.0'
    if(studio&&manual.current&&lastView.current===request&&liveCamera.current===c.object)return
    lastView.current=request
    manual.current=false
    const m=mapRef.current
    const pose=(id:string,fallback:[number,number,number])=>{
      const o=m.get(id)
      if(!o)return {pos:new T.Vector3(...fallback),rotation:0,w:30,l:14}
      const v=world(o,m)
      return {pos:new T.Vector3(v.x,v.elevation,v.z),rotation:angle(v.rotation),w:o.width,l:o.length}
    }
    const {mode,facilityId,duration}=request
    const reverse=newest.current.farm.designId==='v3.0'
    let target=new T.Vector3(0,1,10),position=new T.Vector3(79,87,108)
    const aspect=size.width/Math.max(1,size.height)
    const fit=aspect<1.2?Math.min(1.62,1+(1.2-aspect)*.65):1
    const versionedViewer=!!newest.current.farm.viewerVersion
    const visit=versionedViewer?facilityViews.find(v=>v.mode===mode&&m.has(v.id)):undefined
    if(visit){
      const o=pose(visit.id,[0,0,0])
      const offset=(x:number,y:number,z:number)=>new T.Vector3(x,y,z).applyAxisAngle(new T.Vector3(0,1,0),o.rotation).add(o.pos)
      if(visit.floor==='upper'||visit.floor==='lower'){
        const upper=visit.floor==='upper'
        const y=upper?13.25:4.55,z=upper?0:o.l*(reverse?.30:.19)
        position=offset(-o.w*.39,y,z)
        target=offset(o.w*.37,y,z)
      }else if(visit.floor==='room'){
        position=offset(-o.w*.16,5.75,o.l*.42)
        target=offset(0,4.55,-o.l*.27)
      }else if(visit.floor==='utility'){
        const ground=newest.current.farm.site?.groundElevation??0
        target=new T.Vector3(o.pos.x,ground+10,o.pos.z-2)
        position=target.clone().add(new T.Vector3(-28,23,28))
      }else{
        target=offset(0,2,0)
        position=offset(-o.w*.28,Math.max(10,o.l*.63),o.l*.83+7)
      }
    }else switch(mode){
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
      case 'Facility overview':
      case 'Focus selection':{
        const id=facilityId??newest.current.selected??''
        const o=pose(id,[0,0,0])
        const selected=m.get(id)
        const elevation=Math.min(selected?.height??3,14)/2
        target=o.pos.clone().add(new T.Vector3(0,elevation,0))
        const d=Math.max(mode==='Facility overview'?19:5,o.w,o.l,selected?.height??0)*.91*fit
        position=target.clone().add(new T.Vector3(mode==='Facility overview'?-d*.72:d*.72,d*.54,d*.83))
        if(mode==='Facility overview'&&id==='FEED-DRY-001'){
          const bagged=m.get('FEED-GOAT-001')
          if(bagged){
            const other=pose(bagged.id,[0,0,0]).pos
            target.lerp(other,.45)
            position=target.clone().add(new T.Vector3(-33,31,40))
          }
        }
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
      if(studio){
        const site=m.get('SITE-001'), road=m.get('ROAD-001')
        target.set((site?.x??0)+(road?-.10*road.length:0),4,site?.z??0)
        const direction=aspect<.85?new T.Vector3(-95,185,158):
          aspect>1.95?new T.Vector3(-185,106,48):new T.Vector3(-141,159,88)
        position.copy(target).add(direction)
      }else{
        target.set(-8,3,2)
        reverse?position.set(-165,220,58):position.set(-125,220,170)
      }
    }
    const overview=mode==='Aerial overview'||mode==='Fit farm'||mode==='Top view'||(!!newest.current.farm.site&&mode.endsWith('exterior'))
    if(overview)position=framePosition(position,target,aspect,m,newest.current.inspection.expansion,studio).position
    else if(!visit&&!mode.includes('interior')&&mode!=='Waste inspection'&&mode!=='Focus selection')position.sub(target).multiplyScalar(fit).add(target)
    const object=c.object
    const distance=position.distanceTo(target)
    const zoomTo=object instanceof T.OrthographicCamera
      ?T.MathUtils.clamp(size.height/(visit?.floor==='room'||mode.includes('interior')?24:Math.max(19,distance*.79)),2,28):1
    zoomBase.current=object instanceof T.OrthographicCamera?zoomTo:distance
    if(!versionedViewer||!initialized.current||liveCamera.current!==object||duration===0){
      transition.current=null
      object.position.copy(position)
      c.target.copy(target)
      if(object instanceof T.OrthographicCamera){object.zoom=zoomTo;object.updateProjectionMatrix()}
      c.update()
    }else{
      const from=new T.Spherical().setFromVector3(object.position.clone().sub(c.target))
      const to=new T.Spherical().setFromVector3(position.clone().sub(target))
      to.theta=from.theta+T.MathUtils.euclideanModulo(to.theta-from.theta+Math.PI,Math.PI*2)-Math.PI
      transition.current={from,to,start:c.target.clone(),end:target,elapsed:0,duration:duration??.86,
        zoomFrom:object instanceof T.OrthographicCamera?object.zoom:1,zoomTo}
    }
    initialized.current=true
    liveCamera.current=object
    newest.current.syncZoom(50)
  },[request,ortho,walkStart,camera,size.width,size.height])
  useEffect(()=>{
    if(zoomKey===last.current)return
    last.current=zoomKey
    const c=controls.current;if(!c||walkStart)return
    transition.current=null
    manual.current=true
    const factor=Math.pow(2,(50-zoom)/23)
    if(c.object instanceof T.OrthographicCamera){c.object.zoom=T.MathUtils.clamp(zoomBase.current/factor,.4,160);c.object.updateProjectionMatrix()}
    else{
      const direction=c.object.position.clone().sub(c.target).normalize()
      c.object.position.copy(c.target).addScaledVector(direction,T.MathUtils.clamp(zoomBase.current*factor,.62,670))
    }
    c.update()
  },[zoomKey,zoom,walkStart])
  useFrame((_,delta)=>{
    if(document.hidden)return
    const c=controls.current
    if(!c)return
    const {nextOffset,spherical}=motion.current
    const input=props.cameraInput.current
    const now=performance.now()
    const actions=new Map<CameraAction,number>()
    for(const pulse of input.pulses.splice(0))actions.set(pulse,(actions.get(pulse)??0)+.145)
    const dt=Math.min(delta,.05)
    for(const {action,since} of input.held.values()){
      if(now-since>215)actions.set(action,Math.max(actions.get(action)??0,dt))
    }
    const weight=(positive:CameraAction,negative:CameraAction)=>(actions.get(positive)??0)-(actions.get(negative)??0)
    const player=walker.current
    if(player&&props.walkStart){
      transition.current=null
      player.yaw+=weight('Turn left','Turn right')*1.55
      player.pitch=T.MathUtils.clamp(player.pitch+weight('Look up','Look down')*1.3,-1.22,1.22)
      const forward=weight('Move forward','Move backward')
      const strafe=weight('Move right','Move left')
      if(forward||strafe){
        const s=Math.sin(player.yaw),k=Math.cos(player.yaw)
        const speed=7/Math.max(1,Math.hypot(forward,strafe)/Math.max(Math.abs(forward),Math.abs(strafe)))
        advanceWalk(player,(-s*forward+k*strafe)*speed,(-k*forward-s*strafe)*speed,support,sweep.current)
      }
      applyWalkView(c.object,player)
      return
    }
    if([...actions.keys()].some(action=>orbitActions.includes(action as typeof orbitActions[number]))){
      transition.current=null
      manual.current=true
      nextOffset.copy(c.object.position).sub(c.target)
      spherical.setFromVector3(nextOffset)
      spherical.theta+=weight('Rotate anticlockwise','Rotate clockwise')*1.6
      spherical.phi=T.MathUtils.clamp(spherical.phi+weight('Tilt camera up','Tilt camera down')*1.05,.008,Math.PI*.534)
      const zoom=weight('Zoom out','Zoom in')
      const scale=Math.exp(zoom*1.7)
      const panDistance=c.object instanceof T.OrthographicCamera?size.height/c.object.zoom:spherical.radius
      if(c.object instanceof T.OrthographicCamera){
        if(zoom){c.object.zoom=T.MathUtils.clamp(c.object.zoom/scale,.4,160);c.object.updateProjectionMatrix()}
      }else if(zoom)spherical.radius=T.MathUtils.clamp(spherical.radius*scale,.62,670)
      const strafe=weight('Pan right','Pan left')*panDistance*.40
      const forward=weight('Pan forward','Pan backward')*panDistance*.40
      c.target.x+=Math.cos(spherical.theta)*strafe-Math.sin(spherical.theta)*forward
      c.target.z-=Math.sin(spherical.theta)*strafe+Math.cos(spherical.theta)*forward
      c.object.position.copy(c.target).add(nextOffset.setFromSpherical(spherical))
      c.update()
      return
    }
    const flight=transition.current
    if(!flight||props.cameraPaused)return
    flight.elapsed+=delta
    const t=Math.min(1,flight.elapsed/flight.duration),ease=t*t*(3-2*t)
    c.target.lerpVectors(flight.start,flight.end,ease)
    spherical.set(T.MathUtils.lerp(flight.from.radius,flight.to.radius,ease),
      T.MathUtils.lerp(flight.from.phi,flight.to.phi,ease),T.MathUtils.lerp(flight.from.theta,flight.to.theta,ease))
    c.object.position.copy(c.target).add(nextOffset.setFromSpherical(spherical))
    if(c.object instanceof T.OrthographicCamera){
      c.object.zoom=T.MathUtils.lerp(flight.zoomFrom,flight.zoomTo,ease)
      c.object.updateProjectionMatrix()
    }
    c.update()
    if(t===1)transition.current=null
  })
  const sync=()=>{
    const c=controls.current;if(!c||transition.current||props.walkStart)return
    const ratio=c.object instanceof T.OrthographicCamera?zoomBase.current/c.object.zoom:c.object.position.distanceTo(c.target)/zoomBase.current
    props.syncZoom(Math.round(T.MathUtils.clamp(50-23*Math.log2(ratio),0,100)))
  }
  return <>
    {props.ortho&&!props.walkStart?<OrthographicCamera makeDefault near={.12} far={900} position={[82,73,94]}/>:<PerspectiveCamera makeDefault fov={43} near={.12} far={900} position={[82,73,94]}/>}
    <OrbitControls ref={controls} makeDefault enabled={!props.walkStart} onStart={()=>{transition.current=null;manual.current=true}} mouseButtons={{LEFT:props.pan?T.MOUSE.PAN:T.MOUSE.ROTATE,MIDDLE:T.MOUSE.DOLLY,RIGHT:T.MOUSE.PAN}} enableDamping dampingFactor={.09} minDistance={.58} maxDistance={690} minZoom={.4} maxZoom={160} maxPolarAngle={Math.PI*.535} onChange={sync}/>
  </>
}
