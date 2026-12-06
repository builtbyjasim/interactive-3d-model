import {angle,byId} from '../data/model'
import type {Farm} from '../types/farm'
import {insidePolygon,siteZones} from '../data/site'
import {axes,footprintCorners,intersects,objectFootprint} from './footprints'

export function forwardExitScreen(farm:Farm){
  const map=byId(farm), pickup=map.get('PICKUP-001'),court=map.get(farm.designId==='v3.0'?'GOAT-YARD-001':'VEHICLE-COURT-001')
  if(!pickup||!court)return
  // Outside front/rear body corner, using the same buffer as the route sweep.
  const outsideRadius=Math.hypot((pickup.turnRadius??19)+pickup.width/2+.35,pickup.length/2+.35)
  const outsideDiameter=outsideRadius*2
  const courtWidth=Math.min(court.width,court.length)
  return {outsideDiameter,courtWidth,shortfall:Math.max(0,outsideDiameter-courtWidth)}
}

export function yardExtensionScreen(farm:Farm,target:number){
  const map=byId(farm),yard=map.get('GOAT-YARD-001')
  if(!yard||!farm.site)return
  const area=yard.width*yard.length
  const shortfall=Math.max(0,target-area)
  const current=objectFootprint(yard,map)
  const [u,v]=axes(angle(current.rotation))
  const useWidth=Math.abs(u[1])>=Math.abs(v[1])
  const axis=useWidth?u:v
  const extension=shortfall/(useWidth?yard.length:yard.width)
  const offset=-Math.sign(axis[1])*extension/2
  const candidate={...current,x:current.x+axis[0]*offset,z:current.z+axis[1]*offset,
    width:current.width+(useWidth?extension:0),length:current.length+(useWidth?0:extension)}
  const parcel=siteZones(farm.site).commercial
  const outside=footprintCorners(candidate).some(p=>!insidePolygon(p,parcel))
  const conflicts=farm.objects.filter(o=>o.id!==yard.id&&o.footprint&&!o.parentId&&intersects(candidate,objectFootprint(o,map)))
  return {area,shortfall,extension,conflicts,outside}
}
