import original from './baseline.json'
import roadside from './roadside.json'
import registry from './design-registry.json'
import {rebuildSite} from './site'
import type {Farm,Revision} from '../types/farm'

function freeze<T>(value:T):T {
  if(value&&typeof value==='object'&&!Object.isFrozen(value)){
    for(const child of Object.values(value))freeze(child)
    Object.freeze(value)
  }
  return value
}

const roadsideFarm=roadside as unknown as Farm
const scenes:Record<string,Farm>={
  'baseline.json':original as Farm,
  'roadside.json':rebuildSite(roadsideFarm,roadsideFarm.site!),
}

export const originalVersionId='v1.0'
export const roadsideVersionId='v2.0'
export const repositoryVersions:readonly Revision[]=freeze(registry.map(entry=>{
  const farm=scenes[entry.sceneFile]
  if(!farm||entry.sceneSchema!==farm.schema)throw Error(`Invalid scene registry entry ${entry.id}.`)
  return {...entry,farm}
}))
export const designBaseline=(farm:Farm)=>repositoryVersions.find(r=>r.farm.schema===farm.schema)!.farm
