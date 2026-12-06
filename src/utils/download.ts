import type {Farm,Object3} from '../types/farm'
import {byId,world} from '../data/model'
import {sceneFileFor} from '../data/versions'
import {validate} from '../validation/checks'
export function download(name:string, data:Blob){
  const url=URL.createObjectURL(data), link=document.createElement('a')
  link.href=url
  link.download=name
  link.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
}
export function json(name:string, value:unknown){
  download(name,new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'}))
}
export function context(farm:Farm,o:Object3,revision:string,versionId?:string){
  const m=byId(farm)
  return {
    project:'Niyyah Farms',canonicalScene:`src/data/${sceneFileFor(farm)}`,revision,versionId,sceneSchema:farm.schema,units:'feet and degrees',selectedObjectId:o.id,
    properties:o,worldTransform:world(o,m),parent:o.parentId?m.get(o.parentId):null,
    connectedObjects:farm.objects.filter(p=>o.related?.includes(p.id)||p.parentId===o.id||p.related?.includes(o.id)),
    constraints:validate(farm).filter(f=>f.ids?.includes(o.id)),
    browserEdits:'Browser draft is local. Export JSON alongside this request when editing a browser-only object or draft.',
  }
}
export async function copyText(text:string){
  if(navigator.clipboard){await navigator.clipboard.writeText(text);return}
  const area=document.createElement('textarea')
  area.value=text
  document.body.append(area)
  area.select()
  const copied=document.execCommand('copy')
  area.remove()
  if(!copied)throw Error('Clipboard access is unavailable.')
}
