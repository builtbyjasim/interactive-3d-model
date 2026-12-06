import {angle,world} from '../data/model'
import type {Object3} from '../types/farm'

type Foot={id:string;name:string;x:number;z:number;width:number;length:number;rotation:number}
export const axes=(a:number)=>[[Math.cos(a),-Math.sin(a)],[Math.sin(a),Math.cos(a)]]
export function radius(o:Foot, ax:number,az:number){
  const [u,v]=axes(angle(o.rotation))
  return (Math.abs(u[0]*ax+u[1]*az)*o.width+Math.abs(v[0]*ax+v[1]*az)*o.length)/2
}

export function intersects(a:Foot,b:Foot){
  return [...axes(angle(a.rotation)),...axes(angle(b.rotation))].every(([x,z])=>
    Math.abs((a.x-b.x)*x+(a.z-b.z)*z)<radius(a,x,z)+radius(b,x,z)-.08)
}

export function objectFootprint(o:Object3,map:Map<string,Object3>){
  const alongX=['ramp','stairs','vehicle'].includes(o.kind)
  return {...o,...world(o,map),width:alongX?o.length:o.width,length:alongX?o.width:o.length}
}

export function footprintCorners(o:Foot){
  const [a,b]=axes(angle(o.rotation))
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>({
    x:o.x+(i*a[0]*o.width+j*b[0]*o.length)/2,
    z:o.z+(i*a[1]*o.width+j*b[1]*o.length)/2,
  }))
}
