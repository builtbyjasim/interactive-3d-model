import {descendants} from '../data/model'
import {designBaseline} from '../data/versions'
import {cornerIds,rebuildSite} from '../data/site'
import {materials, type Farm, type Kind, type Object3} from '../types/farm'
export const library = {
  crop: {name:'Fodder plot',width:16,length:12,height:1,color:'#608048',material:'Compacted earth',crop:'Berseem',rowSpacing:2.2,irrigation:'Drip'},
  pen: {name:'Goat pen', width:12, length:10, height:4, color:'#737953', material:'Aluminium mesh',variant:'outdoor'},
  chicken: {name:'Chicken enclosure',width:10,length:8,height:5,color:'#907651',material:'Aluminium mesh'},
  room: {name:'Utility room',width:10,length:10,height:8,color:'#c1b290',material:'Insulated panel'},
  store: {name:'Feed store',width:12,length:10,height:8,color:'#b1a788',material:'Insulated panel'},
  ramp: {name:'Animal ramp',width:5.5,length:40,height:.33,color:'#897657',material:'Galvanized steel',rise:8,slope:.2,landing:5},
  mesh: {name:'Safety mesh',width:10,length:.25,height:4,color:'#657363',material:'Aluminium mesh',layer:'Safety mesh'},
  fan: {name:'Circulation fan',width:2.7,length:.5,height:2.7,color:'#607063',material:'Galvanized steel',layer:'Equipment'},
  tank: {name:'Water tank',width:5,length:5,height:4,color:'#455b4b',material:'HDPE',layer:'Plumbing'},
  drain: {name:'Drain channel',width:10,length:.8,height:.25,color:'#697d72',material:'Concrete',layer:'Plumbing'},
  pipe: {name:'Water pipe',width:10,length:.25,height:.25,color:'#407c83',material:'HDPE',layer:'Plumbing'},
  roof: {name:'Roof panel',width:12,length:8,height:1.5,color:'#d7d8c9',material:'Reflective GI',layer:'Roof',variant:'small'},
  frame: {name:'Steel column',width:.55,length:.55,height:8,color:'#58635c',material:'Galvanized steel',layer:'Structure',variant:'column'},
  gate: {name:'Service safety gate',width:4,length:.3,height:4,color:'#506658',material:'Aluminium mesh',layer:'Safety mesh'},
  door: {name:'Access door',width:3.4,length:.24,height:6.6,color:'#354d41',material:'Galvanized steel'},
  window: {name:'Ventilating window',width:3.1,length:.2,height:2.15,color:'#637d76',material:'Glass'},
  equipment: {name:'Utility cabinet',width:3,length:2,height:4,color:'#787e6d',material:'Galvanized steel',layer:'Equipment',variant:'cabinet'}
} satisfies Partial<Record<Kind, Partial<Object3>>>
export type LibraryKind = keyof typeof library
const idFor = (kind: string) => `${kind.toUpperCase()}-${crypto.randomUUID().slice(0,8).toUpperCase()}`
export function newObject(kind: LibraryKind, anchor?:Object3): Object3 {
  const p = library[kind]
  return {id:idFor(kind),kind,zone:kind==='crop'?'Fodder cultivation':anchor?.zone??'Site & access',parentId:anchor?.parentId,x:(anchor?.x??0)+3,z:(anchor?.z??0)+3,elevation:anchor?.elevation??0,rotation:0,visible:true,locked:false, footprint:['room','store','pen','chicken','tank'].includes(kind) && !anchor?.parentId,...p}
}
export function updateObject(farm: Farm, id: string, patch: Partial<Object3>): Farm {
  const original = farm.objects.find(o=>o.id===id)
  if (!original) throw Error('Select an object first.')
  if (original.locked && Object.keys(patch).some(key=>!['locked','visible'].includes(key))) throw Error('Unlock this object before editing.')
  const o = {...original,...patch,id:original.id}
  if(o.kind==='drain'&&o.slope!==undefined&&(!Number.isFinite(o.slope)||o.slope<0||o.slope>.1))throw Error('Use a nonnegative drainage fall up to 10%.')
  if(o.kind==='crop'){
    const assumptions=[o.yieldPerCut,o.cutsPerYear,o.dryMatterPercent]
    if(assumptions.some(n=>n!==undefined&&(!Number.isFinite(n)||n<=0))||(o.dryMatterPercent??0)>100||(o.cutsPerYear??0)>365)throw Error('Use positive yield assumptions, up to 365 cuts and 100% dry matter.')
  }
  if(o.kind==='crop'&&(!Number.isFinite(o.rowSpacing)||o.rowSpacing!<.5||o.rowSpacing!>40))throw Error('Use a crop row spacing from 0.5 to 40 ft.')
  if(o.kind==='vehicle'&&(!(o.wheelbase&&o.wheelbase<o.length)||!(o.turnRadius&&o.turnRadius>=o.wheelbase&&o.turnRadius<150)))throw Error('Use a wheelbase shorter than the vehicle and a turning radius at least as long as the wheelbase.')
  if(farm.site&&o.kind==='corner'&&(patch.x!==undefined||patch.z!==undefined)){
    const index=cornerIds.findIndex(corner=>corner===id)
    if(index>=0){
      const corners=structuredClone(farm.site.corners)
      corners[index]={x:o.x,z:o.z}
      return rebuildSite(farm,{...farm.site,corners})
    }
  }
  if ([o.x,o.z,o.elevation,o.rotation,o.width,o.length,o.height].some(v=>!Number.isFinite(v)||Math.abs(v)>10000) || Math.min(o.width,o.length,o.height)<.05) throw Error('Enter valid dimensions of at least 0.05 ft.')
  if (!o.name.trim() || o.name.length>150 || !materials.includes(o.material) || !/^#[0-9a-f]{6}$/i.test(o.color)) throw Error('Check the name, material and colour.')
  if (o.kind==='ramp' && o.rise !== undefined) {
    if (patch.slope !== undefined || patch.rise !== undefined) {
      if (!(o.slope && o.slope>0 && o.rise>0)) throw Error('Ramp rise and gradient must be positive.')
      o.length = o.rise/o.slope
    } else if (patch.length !== undefined) o.slope = o.rise/o.length
    if (o.length>10000 || o.length<.05 || (o.landing!==undefined && (!Number.isFinite(o.landing) || o.landing<0))) throw Error('Enter a valid ramp run and landing.')
  }
  // Assembly resizing updates the immediate structural and fixture attachments around its centre.
  const scale = {x:o.width/original.width,z:o.length/original.length}
  const assembly = ['shed','room','store'].includes(o.kind)
  const expanded = assembly && (scale.x!==1 || scale.z!==1)
  const changedHeight = assembly && o.height!==original.height
  if(changedHeight && o.kind==='shed' && o.height<13)throw Error('The shed model requires at least 13 ft total height to retain the 8 ft deck and upper geometry.')
  const upperScale = o.kind==='shed' ? (o.height-8)/(original.height-8) : 1
  const objects = farm.objects.map(item => {
    if (item.id===id) return {...o,revision:'Working draft'}
    if ((!expanded && !changedHeight) || item.parentId!==id || item.locked) return item
    const spanning = ['floor','path','mesh','roof','curtain','shade','tray','drain'].includes(item.kind) || ['beam','brace','truss'].includes(item.variant??'')
    const perpendicular = Math.abs(item.rotation%180)===90
    const tall = o.kind==='shed' && ['roof','frame','mesh','curtain','shade','drain','pipe'].includes(item.kind)
    const above = tall && item.elevation>=8
    const column = item.kind==='frame' && item.variant==='column' || item.kind==='pipe' && item.variant==='vertical'
    const elevation = changedHeight && above ? 8+(item.elevation-8)*upperScale :
      changedHeight && o.kind!=='shed' && item.kind==='roof' ? item.elevation+o.height-original.height : item.elevation
    const height = changedHeight && above ? item.height*upperScale :
      changedHeight && tall && column ? 8+(item.height-8)*upperScale : item.height
    return {...item,x:item.x*scale.x,z:item.z*scale.z,elevation,height,
      width:spanning?item.width*(perpendicular?scale.z:scale.x):item.width,
      length:spanning?item.length*(perpendicular?scale.x:scale.z):item.length,revision:'Working draft'}
  })
  const next={...farm,objects}
  return farm.site&&['GATE-001','GATE-AG-001','ENTRY-001','ENTRY-AG-001','DIVIDER-GATE-001'].includes(id)
    ?rebuildSite(next,farm.site):next
}
export function duplicate(farm: Farm,id:string) {
  const group = descendants(id,farm)
  const objects=farm.objects.filter(o=>group.has(o.id))
  const root=objects.find(o=>o.id===id)
  if(!root || root.locked || ['site','road','parcel','corner'].includes(root.kind)) throw Error('Unlock or select an editable object first.')
  const ids=new Map(objects.map(o=>[o.id,idFor(o.kind)]))
  return objects.map(o=>({...o,id:ids.get(o.id)!,parentId:ids.get(o.parentId??'')??o.parentId,related:o.related?.map(r=>ids.get(r)??r),...(o.id===id?{name:o.name+' copy',x:o.x+3,z:o.z+3}:{}),locked:false}))
}
export function resetObject(farm:Farm,id:string):Farm {
  const base=designBaseline(farm).objects.find(o=>o.id===id)
  if(!base) throw Error('This component has no baseline version.')
  const current=farm.objects.find(o=>o.id===id)
  if(current?.locked) throw Error('Unlock this object before editing.')
  if(base.parentId && !farm.objects.some(o=>o.id===base.parentId)) throw Error('Restore the parent assembly first.')
  if(farm.site&&base.kind==='corner')return updateObject(farm,id,{x:base.x,z:base.z})
  const synced = updateObject(farm,id,{width:base.width,length:base.length,height:base.height})
  return {...farm,objects:synced.objects.map(o=>o.id===id?base:o)}
}
