import {validatePlanning} from './planning'
import source from './baseline.json'
import {rebuildSite,validateSite} from './site'
import {validateWasteAssumptions} from './waste'
import { kinds, zones, materials, layers, facilityGroups, type Farm, type Object3 } from '../types/farm'
export const baseline = source as Farm
export const byId = (farm: Farm) => new Map(farm.objects.map(o => [o.id, o]))
export function angle(deg: number) { return deg * Math.PI / 180 }
export function world(o: Object3, map: Map<string, Object3>): {x:number;z:number;elevation:number;rotation:number} {
  const p = o.parentId && map.get(o.parentId)
  if (!p) return {x:o.x,z:o.z,elevation:o.elevation,rotation:o.rotation}
  const v = world(p, map), a = angle(v.rotation)
  return {x:v.x + o.x*Math.cos(a) + o.z*Math.sin(a), z:v.z - o.x*Math.sin(a) + o.z*Math.cos(a), elevation:v.elevation+o.elevation, rotation:v.rotation+o.rotation}
}
export function descendants(id: string, farm: Farm) {
  const ids = new Set([id])
  for (let index = 0; index < farm.objects.length; index++) {
    const size = ids.size
    for (const o of farm.objects) if (o.parentId && ids.has(o.parentId)) ids.add(o.id)
    if (ids.size === size) break
  }
  return ids
}
export function importFarm(input: unknown): Farm {
  if (!input || typeof input !== 'object') throw Error('Choose a Niyyah Farms project JSON file.')
  const data = input as {farm?:unknown;schema?:number;label?:string;objects?:unknown[];site?: Farm['site'];wasteAssumptions?:unknown;planning?:unknown;designId?:unknown;viewerVersion?:unknown}
  if (data.farm) return importFarm(data.farm)
  if ((data.schema !== 1 && data.schema !== 2) || typeof data.label !== 'string' || !Array.isArray(data.objects) || data.objects.length > 1500) throw Error('Unsupported scene schema or object count.')
  if(data.schema===2){if(!data.site)throw Error('The roadside site settings are missing.');validateSite(data.site)}
  if(data.wasteAssumptions!==undefined)validateWasteAssumptions(data.wasteAssumptions)
  if(data.planning!==undefined)validatePlanning(data.planning)
  if(data.viewerVersion!==undefined&&((data.viewerVersion!=='3.0.1'&&data.viewerVersion!=='3.1.0')||data.designId!=='v3.0'))throw Error('Unsupported viewer revision.')
  const ids = new Set<string>()
  for (const raw of data.objects) {
    if (!raw || typeof raw !== 'object') throw Error('Invalid scene object.')
    const o = raw as Object3
    if (typeof o.id !== 'string' || !/^[\w-]{1,100}$/.test(o.id) || ids.has(o.id) || typeof o.name !== 'string' || o.name.length > 150 || !kinds.includes(o.kind) || !zones.includes(o.zone) || !materials.includes(o.material) || (o.layer && !layers.includes(o.layer)) || !/^#[0-9a-f]{6}$/i.test(o.color) || typeof o.visible !== 'boolean' || typeof o.locked !== 'boolean') throw Error('An object has invalid properties or a duplicate ID.')
    if ([o.x,o.z,o.elevation,o.rotation,o.width,o.length,o.height].some(v => !Number.isFinite(v) || Math.abs(v) > 10000) || [o.width,o.length,o.height].some(v => v < .05)) throw Error(`Invalid dimensions or transform on ${o.id}.`)
    if ((o.related && (!Array.isArray(o.related) || o.related.some(v=>typeof v!=='string'))) || (o.notes !== undefined && typeof o.notes !== 'string') || [o.rise,o.slope,o.landing,o.count,o.rowSpacing,o.yieldPerCut,o.cutsPerYear,o.dryMatterPercent,o.wheelbase,o.turnRadius].some(v=>v!==undefined && (!Number.isFinite(v) || v < 0 || v > 10000))) throw Error(`Invalid optional properties on ${o.id}.`)
    if((o.facility!==undefined&&!facilityGroups.includes(o.facility))||(o.facilityDetail!==undefined&&typeof o.facilityDetail!=='boolean'))throw Error('Invalid facility classification.')
    if(o.polygon&&(!Array.isArray(o.polygon)||o.polygon.length>16||o.polygon.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))))throw Error('Invalid object outline.')
    if(o.kind==='vehicle'&&(!(o.wheelbase&&o.wheelbase<o.length)||!(o.turnRadius&&o.turnRadius>=o.wheelbase)))throw Error('Invalid pickup wheelbase or turning radius.')
    if(o.kind==='crop'&&(!o.rowSpacing||o.rowSpacing<.5))throw Error('Invalid crop row spacing.')
    ids.add(o.id)
  }
  if (!ids.has('SITE-001') || !ids.has('ROAD-001')) throw Error('The plot and road datum are required.')
  const farm = data as Farm
  const map = byId(farm)
  for (const o of farm.objects) {
    const parents = new Set([o.id])
    let parent = o.parentId
    while (parent) {
      if (!map.has(parent) || parents.has(parent)) throw Error(`Missing or circular parent for ${o.id}.`)
      if (parents.size > 30) throw Error('The object hierarchy is too deep.')
      parents.add(parent)
      parent = map.get(parent)?.parentId
    }
  }
  return farm.schema===2&&farm.site?alignWaterConnections(rebuildSite(farm,farm.site)):farm
}

// Pipe location is derived from its connected facilities; diameter stays editable.
export function alignWaterConnections(farm:Farm):Farm {
  if(farm.designId!=='v3.0')return farm
  const map=byId(farm)
  return {...farm,objects:farm.objects.map(o=>{
    if(o.variant!=='linked-water')return o
    const a=map.get(o.related?.[0]??''),b=map.get(o.related?.[1]??'')
    if(!a||!b)return o
    const start=world(a,map),end=world(b,map)
    const low=start.elevation<=end.elevation?start:end
    const high=low===start?end:start
    return {...o,x:(start.x+end.x)/2,z:(start.z+end.z)/2,elevation:low.elevation,
      rotation:Math.atan2(low.z-high.z,high.x-low.x)*180/Math.PI,
      width:Math.max(.05,Math.hypot(end.x-start.x,end.z-start.z)),rise:high.elevation-low.elevation}
  })}
}
