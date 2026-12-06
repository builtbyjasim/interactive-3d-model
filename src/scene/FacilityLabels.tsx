import {useMemo,useRef,type RefObject} from 'react'
import {useFrame} from '@react-three/fiber'
import {Vector3} from 'three'
import {facilityArea} from '../data/facilities'
import {world} from '../data/model'
import type {Object3} from '../types/farm'

export type LabelSettings={
  mode:'auto'|'all'|'off'|'names'|'selected'; dimensions:boolean; ids:boolean; details:boolean
}

type Rect={left:number;right:number;top:number;bottom:number}
const overlaps=(a:Rect,b:Rect)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top

export default function FacilityLabels({map,objects,selected,settings,vehiclePose,nodes,interior,compact=false}:{
  map:Map<string,Object3>;objects:Object3[];selected:string|null;settings:LabelSettings;interior:boolean;compact?:boolean;
  vehiclePose?:{x:number;z:number;elevation:number};nodes:RefObject<Map<string,HTMLButtonElement>>
}){
  const position=useMemo(()=>new Vector3(),[])
  const last=useRef(-1)
  const entries=useMemo(()=>{
    if(settings.mode==='off')return []
    return objects.filter(o=>o.facility&&(settings.mode!=='selected'||o.id===selected)).map(object=>{
      const at=world(object,map)
      const h=object.kind==='ramp'?(object.rise??0)+(object.variant==='vehicle'?.35:4.6):object.height
      const priority=object.id===selected?10000:object.kind==='parcel'?200:object.id==='SITE-001'?190:
        object.kind==='shed'||object.kind==='station'?170:object.facilityDetail?0:Math.sqrt(facilityArea(object))
      return {object,at,h,priority,area:facilityArea(object)}
    }).sort((a,b)=>b.priority-a.priority)
  },[map,objects,selected,settings.mode])

  useFrame(({camera,size,clock,gl})=>{
    if(clock.elapsedTime-last.current<.038)return
    last.current=clock.elapsedTime
    const mobile=size.width<600
    const gap=mobile?5:8
    const maximum=settings.mode==='all'?entries.length:settings.mode==='selected'?1:compact?(mobile?4:7):mobile?5:12
    const reservations:Rect[]=[
      {left:0,right:size.width,top:0,bottom:58},
      {left:size.width-53,right:size.width,top:60,bottom:size.height-36},
      {left:0,right:size.width,top:size.height-43,bottom:size.height},
    ]
    const viewport=gl.domElement.closest('.viewport')
    if(viewport){
      const origin=viewport.getBoundingClientRect()
      for(const element of viewport.querySelectorAll('[data-label-obstacle]')){
        const box=element.getBoundingClientRect()
        reservations.push({left:box.left-origin.left,right:box.right-origin.left,
          top:box.top-origin.top,bottom:box.bottom-origin.top})
      }
    }
    const placed=new Map<string,{left:number;top:number;scale:number}>()
    for(const entry of entries){
      if(placed.size>=maximum)break
      const {object,h,area}=entry
      const at=object.kind==='vehicle'&&vehiclePose?vehiclePose:entry.at
      const active=object.id===selected
      const distance=camera.position.distanceTo(position.set(at.x,at.elevation+h,at.z))
      const orthographic='zoom' in camera&&!('fov' in camera)
      const projected=orthographic?Math.sqrt(area)*camera.zoom:Math.sqrt(area)*size.height/Math.max(1,distance)*1.07
      const force=settings.mode==='all'||settings.mode==='selected'||active
      if(!force&&interior&&(object.polygon||distance>40||Math.abs(camera.position.y-at.elevation)>8))continue
      if(!force&&(object.facilityDetail?(!settings.details||projected<34):projected<18))continue
      position.y+=object.polygon?.length?1:Math.min(2.3,.5+h*.11)
      position.project(camera)
      if(position.z<-1||position.z>1)continue
      const x=(position.x+1)*size.width/2,y=(1-position.y)*size.height/2
      const node=nodes.current.get(object.id)
      const scale=Math.max(mobile?.96:.91,Math.min(1.08,.89+projected/500))
      const width=(node?.offsetWidth??0)*scale,height=(node?.offsetHeight??0)*scale
      if(!width||!height||x<12||x>size.width-12||y<14||y>size.height-34)continue
      const left=Math.max(5,Math.min(size.width-width-5,x-width/2))
      const rect={left:left-gap,right:left+width+gap,top:y-height-gap,bottom:y+gap}
      if(reservations.some(box=>overlaps(box,rect)))continue
      reservations.push(rect)
      placed.set(object.id,{left,top:y-height,scale})
    }
    for(const [id,button] of nodes.current){
      const at=placed.get(id)
      button.style.visibility=at?'visible':'hidden'
      if(at)button.style.transform=`translate(${Math.round(at.left)}px,${Math.round(at.top)}px) scale(${at.scale})`
    }
  })

  return null
}
