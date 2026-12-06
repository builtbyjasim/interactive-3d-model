import {create} from 'zustand'
import {persist} from 'zustand/middleware'
import {baseline} from '../data/model'
import type {Farm, Revision} from '../types/farm'
type Snapshot = {farm:Farm;action:string}
type Workspace = {
  farm:Farm; selected:string|null; past:Snapshot[]; future:Snapshot[]; revisions:Revision[]; current:string|null; history:string[];
  select:(id:string|null)=>void; commit:(farm:Farm, action:string, selected?:string|null)=>void;
  undo:()=>void; redo:()=>void; save:(name:string,approved:boolean)=>void; restore:(revision:Revision)=>void;
}
export const useWorkspace=create<Workspace>()(persist((set,get)=>({
  farm:baseline,selected:'SHED-001',past:[],future:[],revisions:[],current:null,history:[],
  select:selected=>set({selected}),
  commit:(farm,action,selected=get().selected)=>set(s=>({farm,selected: farm.objects.some(o=>o.id===selected)?selected:null,past:[...s.past.slice(-39),{farm:s.farm,action}],future:[],current:null,history:[action,...s.history].slice(0,60)})),
  undo:()=>set(s=>{
    const previous=s.past.at(-1)
    return previous?{farm:previous.farm,past:s.past.slice(0,-1),future:[...s.future,{farm:s.farm,action:previous.action}],selected:previous.farm.objects.some(o=>o.id===s.selected)?s.selected:null,current:null,history:[`Undo · ${previous.action}`,...s.history].slice(0,60)}:s
  }),
  redo:()=>set(s=>{
    const next=s.future.at(-1)
    return next?{farm:next.farm,future:s.future.slice(0,-1),past:[...s.past,{farm:s.farm,action:next.action}],selected:next.farm.objects.some(o=>o.id===s.selected)?s.selected:null,current:null,history:[`Redo · ${next.action}`,...s.history].slice(0,60)}:s
  }),
  save:(name,approved)=>{
    const id=crypto.randomUUID()
    set(s=>({current:id,revisions:[{id,name,date:new Date().toISOString(),approved,farm:s.farm},...s.revisions],history:[`${approved?'Approved':'Saved'} · ${name}`,...s.history].slice(0,60)}))
  },
  restore:revision=>{
    get().commit(revision.farm,`Restored · ${revision.name}`)
    set({current:revision.id})
  }
}),{
  name:'niyyah-farms-studio-v1',version:1,
  partialize:s=>({farm:s.farm===baseline&&!s.current?undefined:s.farm,revisions:s.revisions,current:s.current,history:s.history}),
  onRehydrateStorage:()=> (_state,error)=>{if(error) window.dispatchEvent(new CustomEvent('niyyah-storage-error'))},
  storage:{
    getItem:name=>{const value=localStorage.getItem(name);return value?JSON.parse(value):null},
    setItem:(name,value)=>{try{localStorage.setItem(name,JSON.stringify(value))}catch{window.dispatchEvent(new CustomEvent('niyyah-storage-error'))}},
    removeItem:name=>localStorage.removeItem(name),
  },
}))
