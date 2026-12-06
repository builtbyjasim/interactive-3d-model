import {create} from 'zustand'
import {persist} from 'zustand/middleware'
import {alignWaterConnections,importFarm} from '../data/model'
import {repositoryVersions,sourceDesignId} from '../data/versions'
import type {Farm, Revision} from '../types/farm'

type Snapshot = {farm:Farm;action:string;current:string|null;baseId:string}
type Workspace = {
  farm:Farm; selected:string|null; past:Snapshot[]; future:Snapshot[]; revisions:Revision[]; current:string|null; baseId:string; history:string[];
  select:(id:string|null)=>void; commit:(farm:Farm, action:string, selected?:string|null)=>void;
  undo:()=>void; redo:()=>void; save:(name:string,approved:boolean,summary?:string)=>void;
  restore:(revision:Revision)=>void; fork:(revision:Revision)=>void; importVersion:(revision:Revision)=>void;
}
const linkedDesignId=typeof window==='undefined'?null:new URLSearchParams(window.location.search).get('design')
const publicLink=repositoryVersions.find(revision=>revision.id===linkedDesignId)
const latest=publicLink??repositoryVersions[0]
const frame=(s:Workspace,action:string):Snapshot=>({farm:s.farm,current:s.current,baseId:s.baseId,action})
const matchingSelection=(farm:Farm,id:string|null)=>farm.objects.some(o=>o.id===id)?id:null
const addHistory=(items:string[],item:string)=>[item,...items].slice(0,60)

export const useWorkspace=create<Workspace>()(persist((set,get)=>({
  farm:latest.farm, selected:'SHED-001',past:[],future:[],revisions:[],current:latest.id,baseId:latest.id,history:[],
  select:selected=>set({selected}),
  commit:(farm,action,selected=get().selected)=>set(s=>({
    farm:alignWaterConnections(farm),selected:matchingSelection(farm,selected),past:[...s.past.slice(-39),frame(s,action)],future:[],
    current:null,baseId:sourceDesignId(farm)===sourceDesignId(s.farm)?s.baseId:sourceDesignId(farm),history:addHistory(s.history,action)
  })),
  undo:()=>set(s=>{
    const previous=s.past.at(-1)
    return previous?{farm:previous.farm,past:s.past.slice(0,-1),future:[...s.future,frame(s,previous.action)],
      selected:matchingSelection(previous.farm,s.selected),current:previous.current,baseId:previous.baseId,history:addHistory(s.history,`Undo · ${previous.action}`)}:s
  }),
  redo:()=>set(s=>{
    const next=s.future.at(-1)
    return next?{farm:next.farm,future:s.future.slice(0,-1),past:[...s.past,frame(s,next.action)],
      selected:matchingSelection(next.farm,s.selected),current:next.current,baseId:next.baseId,history:addHistory(s.history,`Redo · ${next.action}`)}:s
  }),
  save:(name,approved,summary)=>set(s=>{
    const id=crypto.randomUUID()
    const revision:Revision={id,name,date:new Date().toISOString(),approved,parentId:s.current??s.baseId,
      summary:summary?.trim()||s.history[0]||'Saved working design',farm:structuredClone(s.farm)}
    return {current:id,baseId:id,revisions:[revision,...s.revisions],history:addHistory(s.history,`${approved?'Approved':'Saved'} · ${name}`)}
  }),
  restore:revision=>set(s=>({
    farm:structuredClone(revision.farm),current:revision.id,baseId:revision.id,selected:matchingSelection(revision.farm,s.selected)??matchingSelection(revision.farm,'SHED-001'),
    past:[...s.past.slice(-39),frame(s,`Opened · ${revision.name}`)],future:[],history:addHistory(s.history,`Opened · ${revision.name}`)
  })),
  fork:revision=>{
    const imported:Revision={...revision,id:crypto.randomUUID(),parentId:revision.id,name:`${revision.name} copy`,
      date:new Date().toISOString(),summary:`Editable copy of ${revision.name}`,approved:false,farm:structuredClone(revision.farm)}
    get().importVersion(imported)
  },
  importVersion:revision=>{
    const snapshot={...revision,farm:structuredClone(revision.farm)}
    const matches=[...repositoryVersions,...get().revisions].find(item=>item.id===snapshot.id)
    if(matches&&JSON.stringify(matches.farm)===JSON.stringify(snapshot.farm)&&matches.approved===snapshot.approved){
      get().restore(matches)
      return
    }
    if(matches)snapshot.id=crypto.randomUUID()
    set(s=>({revisions:[snapshot,...s.revisions]}))
    get().restore(snapshot)
  }
}),{
  name:publicLink?`niyyah-farms-shared-${publicLink.id}`:'niyyah-farms-studio-v1',version:2,
  migrate:(stored)=>{
    const old=stored as Partial<Workspace>
    return {...old,baseId:old.current??(old.farm?sourceDesignId(old.farm):latest.id),
      current:old.current??(old.farm?null:latest.id)}
  },
  partialize:s=>{
    const canonical=repositoryVersions.find(v=>v.id===s.current)
    return {farm:canonical?undefined:s.farm,revisions:s.revisions,current:s.current,baseId:s.baseId,history:s.history}
  },
  merge:(stored,current)=>{
    const data=stored as Partial<Workspace>|undefined
    const canonical=repositoryVersions.find(v=>v.id===data?.current)
    return {...current,...data,farm:canonical?.farm??(data?.farm?importFarm(data.farm):current.farm)}
  },
  onRehydrateStorage:()=> (_state,error)=>{if(error&&typeof window!=='undefined')window.dispatchEvent(new CustomEvent('niyyah-storage-error'))},
  storage:{
    getItem:name=>{const value=localStorage.getItem(name);return value?JSON.parse(value):null},
    setItem:(name,value)=>{try{localStorage.setItem(name,JSON.stringify(value))}catch{window.dispatchEvent(new CustomEvent('niyyah-storage-error'))}},
    removeItem:name=>localStorage.removeItem(name),
  },
}))
