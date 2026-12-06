import original from './baseline.json'
import roadside from './roadside.json'
import vertical from './roadside-vertical.json'
import refined from './roadside-refined.json'
import reverseL from './reverse-l-v3.json'
import registry from './design-registry.json'
import {rebuildSite} from './site'
import {alignWaterConnections} from './model'
import type {Farm,Revision} from '../types/farm'

function freeze<T>(value:T):T {
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    for(const child of Object.values(value))freeze(child)
    Object.freeze(value)
  }
  return value
}

function roadsideSnapshot(scene:unknown){
  const farm=scene as Farm
  return alignWaterConnections(rebuildSite(farm,farm.site!))
}
const scenes:Record<string,Farm>={
  'baseline.json':original as Farm,
  'roadside.json':roadsideSnapshot(roadside),
  'roadside-vertical.json':roadsideSnapshot(vertical),
  'roadside-refined.json':roadsideSnapshot(refined),
  'reverse-l-v3.json':roadsideSnapshot(reverseL),
}

export const originalVersionId='v1.0'
export const roadsideVersionId='v2.0'
export const verticalVersionId='v2.1'
export const refinedVersionId='v2.2'
export const reverseVersionId='v3.0'
export const viewerVersionId='v3.0.1'
export const studioVersionId='v3.1.0'
export const repositoryVersions:readonly Revision[]=freeze(registry.map(entry=>{
  const farm=scenes[entry.sceneFile]
  if(!farm||entry.sceneSchema!==farm.schema)throw Error(`Invalid scene registry entry ${entry.id}.`)
  const viewerVersion=entry.id===studioVersionId?'3.1.0':entry.id===viewerVersionId?'3.0.1':undefined
  return {...entry,farm:viewerVersion?{...farm,viewerVersion}:farm}
}))
export const sourceDesignId=(farm:Farm)=>farm.schema===1?originalVersionId:farm.designId===reverseVersionId?(farm.viewerVersion==='3.1.0'?studioVersionId:farm.viewerVersion==='3.0.1'?viewerVersionId:reverseVersionId):farm.designId===refinedVersionId?refinedVersionId:farm.designId===verticalVersionId?verticalVersionId:roadsideVersionId
export const designBaseline=(farm:Farm)=>repositoryVersions.find(r=>r.id===sourceDesignId(farm))!.farm
export const sceneFileFor=(farm:Farm)=>registry.find(r=>r.id===sourceDesignId(farm))!.sceneFile
