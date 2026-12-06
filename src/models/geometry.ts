import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Object3, Season} from '../types/farm'

type Style = 'steel'|'rough'|'glass'|'shade'|'earth'|'lit'
type Point = [number,number,number]
const shaftAxis=new T.Vector3(0,1,0)

class Parts {
  groups=new Map<string,T.BufferGeometry[]>()
  part(geometry:T.BufferGeometry, p:Point, color:string, style:Style='rough', rotation?:T.Quaternion) {
    const key=`${style}|${color}`
    const list=this.groups.get(key)??[]
    if(rotation) geometry.applyQuaternion(rotation)
    geometry.translate(...p)
    const flat=geometry.index?geometry.toNonIndexed():geometry
    if(flat!==geometry) geometry.dispose()
    list.push(flat)
    this.groups.set(key,list)
  }
  box(x:number,y:number,z:number,w:number,h:number,l:number,color:string,style:Style='rough',rotation?:T.Quaternion){
    this.part(new T.BoxGeometry(Math.max(.012,w),Math.max(.012,h),Math.max(.012,l)),[x,y,z],color,style,rotation)
  }
  round(x:number,y:number,z:number,r:number,h:number,color:string,style:Style='rough',rotation?:T.Quaternion,top=r){
    this.part(new T.CylinderGeometry(top,r,h,14),[x,y,z],color,style,rotation)
  }
  egg(x:number,y:number,z:number,w:number,h:number,l:number,color:string){
    this.part(new T.SphereGeometry(.5,9,7).scale(w,h,l),[x,y,z],color)
  }
  beam(a:Point,b:Point,w:number,color:string,l=w,style:Style='steel'){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start)
    if(delta.length()<.001) return
    const center=start.lerp(end,.5)
    this.box(center.x,center.y,center.z,w,delta.length(),l,color,style,new T.Quaternion().setFromUnitVectors(shaftAxis,delta.normalize()))
  }
  finish(){
    return [...this.groups].map(([key,geometries])=>{
      const geometry=mergeGeometries(geometries)!
      geometries.forEach(g=>g.dispose())
      geometry.computeBoundingSphere()
      const [style,color]=key.split('|') as [Style,string]
      return {key,geometry,style,color}
    })
  }
}

const steel='#515a52', foundation='#999482', dark='#3f4d3e'
const tilt=(value:number)=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),value)
function fence(p:Parts,w:number,h:number,x=0,z=0,y=0,rotation=0,color=steel,dense=true){
  const local=(u:number,v:number):Point=>[x+u*Math.cos(rotation),y+v,z-u*Math.sin(rotation)]
  const posts=Math.max(1,Math.ceil(w/7))
  for(let i=0;i<=posts;i++){
    const [px,,pz]=local(-w/2+w*i/posts,0)
    p.box(px,y+h/2,pz,.13,h,.13,color,'steel')
  }
  for(const ratio of [.035,.49,.98]) p.beam(local(-w/2,h*ratio),local(w/2,h*ratio),.095,color)
  if(!dense)return
  const steps=Math.min(210,Math.ceil(w/.58))
  for(let i=1;i<steps;i++) p.beam(local(-w/2+w*i/steps,.04),local(-w/2+w*i/steps,h-.04),.022,color,.022)
  for(let i=.48;i<h-.1;i+=.52) p.beam(local(-w/2,i),local(w/2,i),.018,color,.018)
}
function enclosed(p:Parts,w:number,l:number,h:number,color:string){
  for(const side of [-1,1]){
    fence(p,l,h,side*w/2,0,0,Math.PI/2,color)
    if(side<0) fence(p,w,h,0,side*l/2,0,0,color)
  }
  const opening=Math.min(2.7,w*.4)
  fence(p,w-opening,h,-opening/2,l/2,0,0,color)
  fence(p,opening,h*.91,(w-opening)/2,l/2,0,0,dark)
}
function roofSlope(p:Parts,w:number,l:number,rise:number,sign:number,color:string,ribs:boolean,base=0){
  const slope=Math.atan2(rise,l), span=Math.hypot(l,rise)
  p.box(0,base+rise/2,0,w,.14,span,color,'steel',tilt(sign*slope))
  p.box(0,base+rise/2-.13,0,w,.11,span,'#b1a88e','rough',tilt(sign*slope))
  const count=Math.min(260,Math.ceil(w/(ribs?.62:2.4)))
  for(let i=0;i<=count;i++) p.box(-w/2+w*i/count,base+rise/2+.105,0,.073,.07,span,'#bbc0ac','steel',tilt(sign*slope))
  for(const z of [-l/2,l/2]) p.box(0,base+(z*sign<0?rise:0)+.02,z,w,.19,.22,color,'steel')
}
function furniture(p:Parts,w:number,l:number,variant:string|undefined){
  if(variant==='bath'){
    p.box(-w*.23,.04,-l*.2,w*.42,.08,l*.43,'#a9b4a6')
    p.box(-w*.02,2.6,-l*.2,.11,5.2,l*.43,'#6c8e87','glass')
    p.round(w*.23,.48,-l*.26,.69,.92,'#e2ddd0')
    p.box(w*.23,1.16,-l*.34,1.35,1,.52,'#e2ddd0')
    p.box(w*.28,2.45,l*.16,1.7,.38,1.28,'#d8d9c8')
  }else{
    p.box(-w*.24,.45,-l*.22,w*.38,.85,l*.45,'#645741')
    p.box(-w*.24,1,-l*.22,w*.37,.33,l*.44,'#a6a988')
    p.box(-w*.24,1.22,-l*.38,w*.29,.2,.75,'#e6ddc6')
    p.box(w*.29,1.55,-l*.3,1.5,3.1,1.05,'#77684d')
    if(variant==='owner'){
      p.box(w*.23,2.45,l*.1,w*.34,.2,2,'#896c46')
      for(const a of [-1,1]) p.box(w*(.23+a*.13),1.2,l*.1,.13,2.4,1.7,steel)
      p.box(w*.25,1.55,l*.28,1.35,.15,1.25,'#65705b')
      p.box(w*.25,2,l*.32,1.35,1.1,.14,'#65705b')
    }
  }
}
function building(p:Parts,o:Object3,equipment:boolean){
  const {width:w,length:l,height:h,color,variant,kind}=o
  p.box(0,.12,0,w,.24,l,foundation)
  p.box(0,h*.54,-l/2,w,h*.92,.19,color)
  for(const side of [-1,1]){
    p.box(side*w/2,h*.54,0,.19,h*.92,l,color)
    p.box(side*w/2,.36,0,.23,.7,l,'#938772')
    for(const z of [-l/2,l/2]) p.box(side*w/2,h/2,z,.24,h,.24,'#5b6252','steel')
  }
  for(const [x,span] of [[-w*.43,w*.14],[0,w*.14],[w*.44,w*.12]]) p.box(x,h*.53,l/2,span,h*.92,.18,color)
  p.box(0,h-.55,l/2,w,1,.19,color)
  p.box(w*.23,1.95,l/2,w*.34,3.4,.17,color)
  p.box(0,h-.12,0,w+.19,.23,l+.18,'#788372','steel')
  if(!equipment)return
  if(kind==='room'){if(variant!=='bath-fitted')furniture(p,w,l,variant)}
  else for(const side of [-1,1]) for(let j=0;j<Math.max(1,Math.floor(l/4));j++){
    const x=side*w*.31,z=-l*.37+j*3.4
    p.box(x,.34,z,w*.26,.22,2.6,'#887252')
    for(let tier=0;tier<3;tier++){
      const colors=['#ae9356','#c0a468','#9b854e']
      if(o.facility&&tier===0){
        for(const slat of [-.8,0,.8])p.box(x,.46,z+slat,w*.255,.06,.16,'#9a825e')
      }
      if(variant==='dry'){
        p.box(x,.82+tier*.75,z,w*.245,.69,2.45,colors[(j+tier)%3])
        for(const horizontal of [-.72,.72]) p.box(x,.82+tier*.75,z+horizontal,w*.25,.71,.035,'#6a5b3e')
      }else for(const skew of [-.56,.56]) p.egg(x,.67+tier*.47,z+skew,w*.2,.57,1.32,colors[(j+tier)%3])
    }
  }
}
function animal(p:Parts,variant:string|undefined,seed:number,high:boolean,refined:boolean){
  const goat=variant==='goats', fur=goat?['#c4af90','#ddd0b4','#674e3a','#9c7957'][seed%4]:['#93704b','#3e3f35','#e3c8a5','#a0462e'][seed%4]
  if(goat){
    p.egg(0,1.46,0,1.03,.88,2.48,fur)
    p.egg(0,1.65,.78,.75,.83,.8,fur)
    p.egg(0,2.02,1.17,.61,.63,.79,fur)
    for(const sx of [-1,1]){
      for(const z of [-.69,.71]) p.beam([sx*.31,.1,z],[sx*.36,1.35,z],.14,fur,.14,'rough')
      p.egg(sx*.4,2.04,1.22,.45,.18,.27,fur)
      if(refined){
        const darkMark=seed===2?'#352e26':'#625342'
        for(const z of [-.69,.71])p.egg(sx*.31,.1,z+.04,.22,.18,.29,darkMark)
        p.egg(sx*.287,2.09,1.35,.081,.08,.112,'#322a22')
        p.egg(sx*.39,1.56,-.34,.27,.35,1.04,seed===2?'#92765b':'#e0d0b4')
      }
      if(high) p.beam([sx*.15,2.2,1.11],[sx*.2,2.57,.93],.085,'#796f59',.075,'rough')
    }
    p.egg(0,1.91,1.55,.47,.3,.22,'#4c4034')
    p.beam([0,1.57,-.99],[0,1.96,-1.37],.13,fur,.13,'rough')
  }else{
    p.egg(0,.48,0,.59,.57,.89,fur)
    p.egg(0,.7,.25,.35,.5,.42,fur)
    p.egg(0,.93,.39,.27,.27,.29,fur)
    if(refined){
      const feather=['#654a33','#57594b','#b79471','#753d31'][seed%4]
      p.egg(0,.71,-.36,.22,.26,.45,feather)
      for(const sx of [-1,1]){
        p.egg(sx*.22,.5,-.04,.19,.34,.64,feather)
        p.egg(sx*.128,.962,.436,.044,.047,.048,'#322a22')
      }
    }
    if(high){
      p.egg(0,1.075,.36,.06,.13,.17,'#a54931')
      p.egg(0,.91,.53,.11,.08,.16,'#c09d56')
      for(const sx of [-1,1]) p.beam([sx*.12,.035,.07],[sx*.12,.35,.02],.046,'#b18c54',.04,'rough')
    }
  }
}
export function animalGeometry(variant:string|undefined,seed:number,high:boolean,refined:boolean){const p=new Parts();animal(p,variant,seed,high,refined);return p.finish()}

function pickup(parts:Parts,o:Object3){
  const {width:w,length:l,height:h,color}=o
  const tire=h*.175
  const base='#252924',glass='#586c70'
  parts.box(0,h*.30,0,l*.94,h*.18,w*.91,base)
  parts.box(l*.23,h*.49,0,l*.48,h*.23,w*.93,color,'steel')
  parts.box(l*.14,h*.78,0,l*.29,h*.31,w*.87,glass,'glass')
  parts.box(l*.14,h*.95,0,l*.32,h*.08,w*.91,color,'steel')
  parts.box(-l*.23,h*.41,0,l*.47,h*.10,w*.89,'#786c54')
  for(const side of [-1,1]){
    parts.box(-l*.23,h*.53,side*w*.45,l*.48,h*.25,w*.09,color,'steel')
    parts.box(l*.14,h*.65,side*w*.45,l*.29,h*.13,w*.035,color,'steel')
    parts.box(l*.03,h*.77,side*w*.46,.11,h*.32,.12,color,'steel')
    parts.box(l*.28,h*.76,side*w*.51,.36,.24,.34,base)
    parts.box(l*.488,h*.47,side*w*.32,.12,.39,w*.22,'#f2db9e','lit')
    parts.box(-l*.491,h*.48,side*w*.43,.12,.43,.30,'#9b3b2f','lit')
    for(const axle of [-1,1]){
      const x=axle*(o.wheelbase??l*.61)/2
      const wheel=tilt(Math.PI/2)
      parts.round(x,tire,side*w*.40,tire,w*.17,'#252622','rough',wheel)
      parts.round(x,tire,side*w*.49,tire*.57,.12,'#a1a59e','steel',wheel)
      if(o.facility)parts.round(x,tire,side*w*.56,tire*.18,.04,'#666d67','steel',wheel)
    }
  }
  parts.box(l*.49,h*.45,0,.11,h*.16,w*.47,base)
  parts.box(l*.50,h*.33,0,.2,.22,w*.96,'#454840','steel')
  parts.box(-l*.48,h*.51,0,.15,h*.20,w*.96,color,'steel')
  parts.box(-l*.492,h*.35,0,.15,.24,w*.6,'#4e5148')
}

function crops(parts:Parts,o:Object3,detail:boolean){
  const {width:w,length:l,color}=o
  parts.box(0,.035,0,w,.065,l,'#807053','earth')
  const rows=Math.min(92,Math.max(1,Math.floor(l/(o.rowSpacing??2.5))))
  const plant=o.crop==='Fodder maize'?1.4:o.crop==='Hybrid Napier'?1.0:.48
  const colors=[color,new T.Color(color).multiplyScalar(1.14).getStyle(),new T.Color(color).multiplyScalar(.84).getStyle()]
  for(let row=0;row<rows;row++){
    const z=-l/2+(row+.5)*l/rows
    parts.box(0,.10,z,w*.96,.17,Math.min(.75,l/rows*.44),'#675840')
    const plants=Math.min(65,Math.max(1,Math.floor(w/(detail?2.1:3.6))))
    for(let index=0;index<plants;index++){
      const x=(index+.5)*w*.95/plants-w*.475,h=plant*(.82+((row*13+index*7)%11)*.037)
      parts.box(x,h*.45,z,.15,h*.86,.13,colors[row%3])
      for(const side of [-1,1])parts.beam([x,h*.36,z],[x+side*.33,h,z+side*.20],.15,colors[(index+row)%3],.09,'rough')
    }
    if(o.irrigation==='Drip')parts.box(0,.19,z+.22,w*.95,.026,.026,'#4b6b66')
  }
}
export function architecture(o:Object3, options:{season:Season;curtain:number;detail:boolean;equipment:boolean}){
  const p=new Parts()
  const {width:w,length:l,height:h,color:c,variant}=o
  const metal=o.material.includes('steel')||o.material==='Reflective GI'||o.material==='Aluminium mesh'
  const materialStyle:Style=metal?'steel':o.material==='Glass'?'glass':o.material==='Compacted earth'||o.material==='Dry litter'?'earth':'rough'
  switch(o.kind){
    case 'vehicle': pickup(p,o);break
    case 'crop': crops(p,o,options.detail);break
    case 'corner':
      p.box(0,h/2,0,w,h,l,c)
      p.box(0,h*.8,0,w*1.16,.17,l*1.16,'#e9e0ca')
      break
    case 'station':
      p.box(0,.07,0,w,.14,l,'#9f9783')
      p.box(0,h*.33,-l/2,w,h*.66,.15,'#9a927f')
      for(const side of [-1,1]){
        p.box(side*w/2,.31,0,.14,.45,l,c)
        for(const z of [-l/2,l/2])p.box(side*w/2,h*.47,z,.14,h*.94,.14,steel,'steel')
      }
      for(const x of [-w*.22,w*.22])p.box(x,h*.47,l/2-.18,.14,h*.94,.14,steel,'steel')
      p.box(0,h*.91,l/2,w,.16,.16,steel,'steel')
      break
    case 'parcel': case 'route': break
    case 'site':
      if(o.polygon)break
      p.box(0,h/2,0,w,h,l,'#9e9278','earth')
      p.box(0,h-.045,0,w,.09,l,c,'earth')
      break
    case 'road':
      p.box(0,-.65,0,w,1.55,l,'#b3a48a','earth')
      p.box(0,h/2,0,w,h,l,c,'earth')
      for(let x=-w/2+4;x<w/2-2;x+=9) p.box(x,h+.01,0,4,.025,.11,'#c4bea4')
      for(const side of [-1,1]) p.box(0,h+.01,side*(l/2-.35),w,.025,.07,'#c5c0ab')
      break
    case 'shed':
      for(const x of [-w/2,w/2]) for(const z of [-l/2,l/2]) p.box(x,.1,z,.65,.2,.65,foundation)
      break
    case 'path':
      p.box(0,h/2,0,w,h,l,c,materialStyle)
      if(variant==='parking')for(const side of [-1,1])p.box(0,h+.015,side*(l/2-.22),w-.3,.025,.13,'#e9dda8')
      break
    case 'floor':
      p.box(0,variant==='slatted'||variant==='finished'?-h/2:h/2,0,w,h,l,c,materialStyle)
      if(variant==='slatted'){
        const count=Math.ceil(l/(options.detail?.42:.78))
        for(let i=0;i<count;i++) p.box(0,.001,-l/2+(i+.5)*l/count,w,.012,.028,'#665943')
      }
      break
    case 'frame':
      if(variant==='tank-support'){
        p.box(0,h-.16,0,w,.30,l,c,'steel')
        for(const x of [-w*.42,w*.42])for(const z of [-l*.42,l*.42]){
          p.box(x,h*.5,z,.32,h,.32,c,'steel')
          p.beam([x,h*.04,z],[x,h*.84,-z],.14,c)
          p.box(x,h*.5,z,.24,.20,l*.88,c,'steel')
          p.beam([x,h,z],[x,h+3.3,z],.12,c)
          p.beam([x,h+3.3,z],[-x,h+3.3,z],.11,c)
        }
      }else if(variant==='column'){
        p.box(0,.17,0,w*3,.34,l*3,foundation)
        p.box(0,.37,0,w*1.75,.13,l*1.75,c,'steel')
        p.box(0,h/2,0,w*.37,h,l,c,'steel')
        for(const z of [-l*.41,l*.41]) p.box(0,h/2,z,w,h,l*.18,c,'steel')
        if(options.detail) for(const x of [-w*.6,w*.6]) for(const z of [-l*.6,l*.6]) p.round(x,.49,z,.054,.12,'#393e36','steel')
      } else if(variant==='truss'){
        p.beam([0,0,-l/2],[0,0,l/2],w,c)
        for(const s of [-1,1]){
          p.beam([0,0,s*l/2],[0,h,0],w,c)
          p.beam([0,0,s*l/4],[0,h,0],w*.57,c)
          p.beam([0,0,s*l/4],[0,h*.5,s*l/4],w*.52,c)
          p.beam([0,0,0],[0,h*.5,s*l/4],w*.48,c)
        }
        p.beam([0,0,0],[0,h,0],w*.55,c)
      } else if(variant==='brace'){
        p.beam([-w/2,.1,0],[w/2,h,0],l,c)
        p.beam([w/2,.1,0],[-w/2,h,0],l,c)
        p.box(0,h/2,0,.85,.7,l*1.5,'#686b5c','steel')
      } else p.box(0,h/2,0,w,h,l,c,materialStyle)
      break
    case 'roof':
      if(variant==='small'){
        const L=l/2
        for(const s of [-1,1]){
          const panel=new Parts()
          roofSlope(panel,w,L,h,s,c,options.detail)
          for(const {geometry,color,style} of panel.finish()) p.part(geometry,[0,0,s*L/2],color,style)
        }
        p.box(0,h+.08,0,w,.15,.32,c,'steel')
      }else roofSlope(p,w,l,h,variant==='back'?-1:1,c,options.detail)
      break
    case 'pen':
    case 'chicken':
      p.box(0,.032,0,w,.06,l,o.kind==='chicken'?'#b99765':'#9a8561','earth')
      if(variant==='exercise'){
        fence(p,l,h,w/2,0,0,Math.PI/2,c)
        for(const side of [-1,1])fence(p,w,h,0,side*l/2,0,0,c)
        const gateZ=8.65, gateWidth=5
        for(const [a,b] of [[-l/2,gateZ-gateWidth/2],[gateZ+gateWidth/2,l/2]])if(b>a)fence(p,b-a,h,-w/2,(a+b)/2,0,Math.PI/2,c)
      }else if(variant==='exercise-front'){
        for(const side of [-1,1])fence(p,l,h,side*w/2,0,0,Math.PI/2,c)
        fence(p,w,h,0,-l/2,0,0,c)
        const opening=5,gateX=w*.19
        for(const [start,end] of [[-w/2,gateX-opening/2],[gateX+opening/2,w/2]]){
          if(end>start)fence(p,end-start,h,(start+end)/2,l/2,0,0,c)
        }
      }else enclosed(p,w,l,h,c)
      if(options.equipment&&variant!=='fitted'){
        if(o.kind==='pen'){
          p.box(-w*.2,.18,-l*.29,w*.48,.31,l*.31,'#aa9473')
          p.box(0,.63,l/2-.35,w*.72,.2,.62,'#8b9285','steel')
          for(const z of [l/2-.08,l/2-.64]) p.box(0,.79,z,w*.72,.33,.075,'#788074','steel')
          p.round(w*.37,.47,-l*.32,.47,.23,'#537b7b')
        } else {
          for(const x of [-w*.24,w*.21]){
            p.round(x,.2,0,.63,.19,'#a66341')
            p.round(x,.55,0,.43,.69,'#d3c3a0','rough',undefined,.23)
          }
          for(const z of [-l*.34,-l*.21]) p.box(0,1.22,z,w*.73,.11,.15,'#77664e')
          p.box(0,1.12,-l*.35,w*.66,.11,.14,'#77664e')
        }
      }
      break
    case 'mesh':
      fence(p,w,h,0,0,0,0,c,options.detail||variant!=='boundary')
      if(variant==='boundary') for(const s of [-1,1]) p.beam([s*w/2,h*.8,0],[s*(w/2-1.15),.13,0],.09,c)
      break
    case 'gate':
      if(variant==='drive-through'){
        for(const side of [-1,1]){
          p.box(side*w/2,h*.53,0,.35,h*1.06,.35,c,'steel')
          fence(p,w/2-.4,h*.89,side*w/2,side*(w/4-.20),0,Math.PI/2,c,true)
        }
        break
      }
      fence(p,w,h,0,0,0,0,c,true)
      p.beam([-w/2,0,0],[0,h,0],.11,c)
      p.beam([0,h,0],[w/2,0,0],.11,c)
      break
    case 'door':
      p.box(0,h/2,0,w,h,l,c,materialStyle)
      p.box(0,h*.67,l*.53,w*.77,h*.48,.05,'#536556','steel')
      p.box(w*.34,h*.45,l*.69,.12,.19,.12,'#c3a779','steel')
      for(const x of [-w/2,w/2]) p.box(x,h/2,l*.55,.105,h,.09,'#37453c','steel')
      break
    case 'window':
      p.box(0,h/2,0,w,h,l,c,'glass')
      for(const x of [-w/2,0,w/2]) p.box(x,h/2,l*.52,.1,h,.09,'#444f44','steel')
      for(const y of [0,h*.5,h]) p.box(0,y,l*.52,w,.085,.1,'#444f44','steel')
      p.box(0,-.05,0,w+.22,.13,l+.26,'#958d73')
      break
    case 'room':case 'store':
      building(p,o,options.equipment)
      break
    case 'ramp': {
      const rise=o.rise??8,slope=Math.atan2(rise,l),span=Math.hypot(l,rise)
      const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),slope)
      p.box(0,rise/2-h/2,0,span,h,w,c,materialStyle,rotation)
      if(variant==='vehicle') break
      for(let x=-l/2+.4;x<l/2;x+=.7) p.box(x,(x/l+.5)*rise+.025,0,.055,.065,w,'#685c48')
      for(const s of [-1,1]){
        const z=s*w/2
        for(let i=0;i<=Math.ceil(l/5);i++){
          const x=(i/Math.ceil(l/5)-.5)*l,y=(x/l+.5)*rise
          p.box(x,(y+4.3)/2,z,.13,y+4.3,.13,steel,'steel')
          if(i%2===0) p.box(x,.13,z,.58,.26,.55,foundation)
        }
        for(let y=.5;y<=4.5;y+=.5) p.beam([-l/2,y,z],[l/2,rise+y,z],y>4?.12:.025,steel)
        for(let x=-l/2;x<l/2;x+=.52){const y=(x/l+.5)*rise;p.beam([x,y+.3,z],[x,y+4.2,z],.024,steel)}
      }
      if(variant==='loading')break
      p.box(0,rise/2+5.05,0,span+.35,.12,w+.8,'#959e89','steel',rotation)
      for(let x=-l/2;x<l/2;x+=.75) p.box(x,(x/l+.5)*rise+5.12,0,.055,.07,w+.8,'#bcc0a9','steel')
      break
    }
    case 'stairs':{
      if(variant==='tower-switchback'){
        const steps=Math.ceil(h/4/.61), run=l*.72
        for(let flight=0;flight<4;flight++){
          const direction=flight%2?-1:1,z=(flight%2-.5)*w*.54,y=flight*h/4
          for(let step=0;step<steps;step++)p.box(direction*((step+.5)*run/steps-run/2),y+(step+1)*h/4/steps,z,run/steps+.04,.14,w*.5,c,'steel')
          p.box(direction*run*.58,y+h/4,0,l*.23,.16,w,c,'steel')
          for(const side of [-1,1])p.beam([-direction*run/2,y+3,z+side*w*.28],[direction*run/2,y+h/4+3,z+side*w*.28],.10,c)
        }
        break
      }
      const steps=Math.ceil(h/.61)
      for(let i=0;i<steps;i++) p.box((i+.5)*l/steps-l/2,(i+1)*h/steps-.075,0,l/steps+.05,.15,w,c,'steel')
      for(const z of [-w/2,w/2]){
        p.beam([-l/2,0,z],[l/2,h,z],.19,c)
        p.beam([-l/2,3,z],[l/2,h+3,z],.13,c)
        for(const x of [-l/2,0,l/2])p.beam([x,(x/l+.5)*h,z],[x,(x/l+.5)*h+3,z],.12,c)
      }
      break
    }
    case 'fan': {
      const rot=tilt(Math.PI/2)
      p.round(0,h/2,0,w/2,l,c,'steel',rot)
      p.round(0,h/2,l*.53,w*.44,.07,'#3f4c40','steel',rot)
      p.round(0,h/2,l*.65,w*.105,.17,'#898c75','steel',rot)
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5
        const orient=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),a)
        p.box(-Math.sin(a)*h*.24,h/2+Math.cos(a)*h*.24,l*.68,w*.15,h*.29,.1,'#a5a992','steel',orient)
      }
      break
    }
    case 'curtain': {
      const fraction=options.curtain>=0?options.curtain/100:options.season==='Winter'?.68:options.season==='Monsoon'?.52:.04
      p.round(0,h,0,.13,w,c,'rough',new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2))
      if(fraction>.01) p.box(0,h*(1-fraction/2),0,w,h*fraction,l,c)
      p.box(0,h*(1-fraction),0,w,.08,.12,'#70634e')
      break
    }
    case 'shade':
      if(options.season==='Summer')p.box(0,h/2,0,w,h,l,c,'shade')
      else p.box(0,h,0,w,.16,.2,c)
      break
    case 'tank': {
      if(variant==='buried-tank'){
        p.box(0,h-.04,0,w,.08,l,'#aaa194')
        p.round(0,h,0,Math.min(w,l)*.29,.07,'#554e4c','steel')
        p.box(0,h+.05,0,.36,.06,.07,'#767c72','steel')
        break
      }
      const support=variant==='tower'?h*.53:.15,r=Math.min(w,l)*.43,body=h-support
      if(variant==='tower') for(const x of [-w*.39,w*.39]) for(const z of [-l*.39,l*.39]){
        p.box(x,.18,z,.55,.36,.55,foundation)
        p.box(x,support/2,z,.17,support,.17,steel,'steel')
        p.beam([x,.2,z],[-x,support,z],.09,steel)
      }
      p.box(0,support,0,w,.16,l,foundation)
      p.round(0,support+body*.46,0,r,body*.88,c,materialStyle)
      for(const ratio of [.17,.38,.63,.81]) p.round(0,support+body*ratio,0,r*1.045,.1,c,materialStyle)
      p.round(0,support+body*.92,0,r,body*.15,c,materialStyle,undefined,r*.69)
      p.round(0,h,0,r*.28,.14,dark)
      if(o.facility){
        p.beam([0,support+.24,r*.90],[0,support+.24,l*.55],.13,'#76858c')
        p.box(0,support+.24,l*.55,.24,.20,.24,'#747568','steel')
      }
      break
    }
    case 'pipe':
      if(variant==='linked-water'){
        p.beam([-w/2,0,0],[-w/2,o.rise??0,0],l,c)
        p.beam([-w/2,o.rise??0,0],[w/2,o.rise??0,0],l,c)
      }else if(variant==='vertical') p.round(0,h/2,0,w/2,h,c,materialStyle)
      else p.round(0,h/2,0,l/2,w,c,materialStyle,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2))
      break
    case 'drain': {
      const pitch=variant==='falling'?new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-Math.atan(o.slope??0)):undefined
      p.box(0,.06,0,w,.12,l,'#7a7b66','rough',pitch)
      for(const z of [-l*.42,l*.42])p.box(0,h/2,z,w,h,.12,c,materialStyle,pitch)
      if(variant!=='rainwater'&&variant!=='falling')for(let x=-w/2+.13;x<w/2;x+=.38)p.box(x,h,0,.06,.035,l,c)
      break
    }
    case 'tray':
      p.box(0,h/2,0,w,.13,l,c,'rough',tilt(.005))
      for(const x of [-w/2,w/2])p.box(x,h/2,0,.11,h*.85,l,c)
      break
    case 'compost':
      p.box(0,.14,0,w,.28,l,foundation)
      for(const x of [-w/2,w/2]){
        for(const z of [-l/2,l/2])p.box(x,h/2,z,.13,h,.13,steel,'steel')
        p.box(x,1.16,0,.16,2.3,l,c)
      }
      p.box(0,1.16,-l/2,w,2.3,.16,c)
      for(let i=0;i<7;i++)p.egg((i%3-1)*w*.21,.65,-l*.22+(i%2)*l*.3,w*.37,1.2,l*.47,variant==='contained-bay'?c:'#63543a')
      if(variant==='contained-bay')p.box(0,.23,l/2,w,.20,.18,'#a49a86')
      else roofSlope(p,w+.4,l+.4,.56,1,'#b0b6a0',options.detail,h-.5)
      break
    case 'equipment':
      if(variant==='nipple-rail'){
        p.box(0,h*.72,0,w,.10,.14,'#4381a7','steel')
        for(let i=0;i<Math.max(2,Math.floor(w));i++){
          const x=((i+.5)/Math.max(2,Math.floor(w))-.5)*w
          p.round(x,h*.57,0,.049,.15,'#b7b6ad','steel')
          p.round(x,h*.45,0,.105,.055,'#b35539')
        }
      }else if(variant==='valve'||variant==='pump'){
        p.round(0,h*.45,0,Math.min(w,l)*.34,h*.75,c,'steel')
        p.box(0,h*.89,0,w*.66,.11,l*.23,'#4d96bb','steel')
        p.box(0,h*.33,l*.38,w*.23,.16,l*.36,'#808f89','steel')
      }else if(variant==='motorcycle'){
        for(const z of [-l*.32,l*.32]) {
          const axle=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2)
          p.round(0,h*.23,z,h*.23,w*.21,'#272c29','rough',axle)
          p.round(0,h*.23,z,h*.13,w*.23,'#9b9f91','steel',axle)
        }
        p.beam([0,h*.27,l*.32],[0,h*.79,l*.21],w*.21,steel)
        p.beam([0,h*.34,-l*.32],[0,h*.62,l*.13],w*.19,steel)
        p.egg(0,h*.68,l*.08,w*.58,h*.29,l*.34,'#605b4c')
        p.box(0,h*.63,-l*.19,w*.39,.14,l*.24,'#32352e')
        p.box(0,h*.85,l*.21,w*.8,.11,.15,'#9c9c8c','steel')
      }else if(variant==='drinker'){
        p.round(0,.45,0,w*.48,.23,c)
        p.round(0,.57,0,w*.40,.045,'#81a6a1')
      }else if(variant==='trough'){
        p.box(0,.63,0,w,.20,l,c,'steel')
        for(const z of [-l*.43,l*.43])p.box(0,.79,z,w,.33,.075,c,'steel')
      }else if(variant==='shower'){
        p.box(0,.04,0,w,.08,l,'#a9b4a6')
        p.box(w/2,2.6,0,.11,5.2,l,'#6c8e87','glass')
        p.box(-w*.37,4.7,-l*.34,.19,.13,.25,'#818984','steel')
      }else if(variant==='toilet'){
        p.round(0,.48,0,.69,.92,'#e2ddd0')
        p.box(0,1.16,-l*.27,1.35,1,.52,'#e2ddd0')
      }else if(variant==='sink'){
        p.box(0,2.45,0,w,.38,l,c)
        p.box(0,1.12,0,.38,2.22,.36,'#b9beaf')
        p.box(0,2.69,-l*.32,.12,.28,.15,'#7d8989','steel')
      }else if(variant==='cart'){
        p.box(0,h*.55,0,w,h*.71,l,c,'steel')
        p.box(0,h*.94,0,w+.06,.12,l+.06,'#8b8369','steel')
        for(const x of [-w*.38,w*.38])for(const z of [-l*.33,l*.33])p.round(x,.18,z,.17,.11,'#3f4239','rough',tilt(Math.PI/2))
      }else if(variant==='extinguisher'){
        p.round(0,h*.42,0,w*.35,h*.73,c,'steel')
        p.box(0,h*.53,w*.35,w*.38,.27,.025,'#e1dbc8')
        p.box(0,h*.91,0,.18,.17,.12,'#444940','steel')
      }else if(variant==='light'){
        p.round(0,h/2,0,.085,h,steel,'steel')
        p.beam([0,h,0],[0,h,.67],.11,steel)
        p.box(0,h,.69,w,.19,l,'#737e72','steel')
        p.box(0,h-.12,.7,w*.81,.05,l*.8,'#e5d9b2','lit')
      }else if(variant==='wash'){
        p.box(0,.13,0,w,.26,l,foundation)
        p.box(0,h*.62,-l*.25,w*.78,.18,l*.3,'#9baba1','steel')
        for(const x of [-w*.31,w*.31])p.box(x,h*.3,-l*.25,.15,h*.6,.1,steel)
        p.beam([0,h*.64,-l*.35],[0,h,-l*.35],.075,steel)
        p.beam([0,h,-l*.35],[0,h,-l*.23],.075,steel)
      }else{
        p.box(0,h/2,0,w,h,l,c,materialStyle)
        p.box(0,h*.73,l*.51,w*.62,h*.22,.04,'#384a3e')
        p.box(w*.29,h*.55,l*.55,.1,h*.11,.1,'#c9aa78','steel')
        if(variant==='medicine'){
          p.box(0,h*.58,l*.54,w*.08,h*.25,.05,'#9a4e49')
          p.box(0,h*.58,l*.54,w*.38,h*.05,.05,'#9a4e49')
        }
      }
      break
    case 'sign':
      for(const x of [-w*.39,w*.39])p.box(x,h/2,0,.2,h,.24,steel,'steel')
      p.box(0,h*.68,0,w,h*.58,l*.43,c)
      for(const y of [h*.4,h*.96])p.box(0,y,l*.24,w,.09,.06,'#d8b878')
      break
    default: break
  }
  return p.finish()
}
