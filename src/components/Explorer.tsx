import {useMemo,useState} from 'react'
import {Box,ChevronDown,ChevronRight,DoorOpen,Droplets,Fence,Layers3,Map as MapIcon,Plus,Search,Warehouse} from 'lucide-react'
import {library,type LibraryKind} from '../editor/operations'
import {FacilityDirectory} from './Facilities'
import {zones,type Farm,type Object3} from '../types/farm'
export function ObjectIcon({kind,size=15}:{kind:string;size?:number}){
  const Icon=kind==='shed'||kind==='store'||kind==='station'?Warehouse:kind==='mesh'||kind==='pen'||kind==='chicken'?Fence:kind==='room'||kind==='door'?DoorOpen:kind==='tank'||kind==='drain'||kind==='pipe'?Droplets:kind==='site'||kind==='road'?MapIcon:Box
  return <Icon size={size} strokeWidth={1.65}/>
}
export default function Explorer({farm,selected,select,focus,saveSchedule,add}:{farm:Farm;selected:string|null;select:(id:string)=>void;focus:(id:string)=>void;saveSchedule:()=>void;add:(type:LibraryKind)=>void}){
  const [tab,setTab]=useState<'objects'|'library'|'directory'>('objects')
  const [query,setQuery]=useState('')
  const [open,setOpen]=useState(new Set(['Livestock housing']))
  const [branches,setBranches]=useState(new Set(['SHED-001']))
  const [details,setDetails]=useState(new Set<string>())
  const children=useMemo(()=>{
    const map=new Map<string,Object3[]>()
    for(const o of farm.objects)if(o.parentId)(map.get(o.parentId)??(map.set(o.parentId,[]),map.get(o.parentId)!)).push(o)
    return map
  },[farm])
  const toggle=(state:Set<string>,set:(next:Set<string>)=>void,id:string)=>{
    const next=new Set(state);if(next.has(id))next.delete(id);else next.add(id);set(next)
  }
  const q=query.toLowerCase().trim()
  const search=farm.objects.filter(o=>o.name.toLowerCase().includes(q)||o.id.toLowerCase().includes(q))
  const simple=(o:Object3,nesting=0)=>{
    const slots=children.get(o.id)
    const expanded=branches.has(o.id)
    const featured=slots?.filter(c=>['pen','chicken','roof','room','floor'].includes(c.kind)).sort((a,b)=>a.kind===b.kind?a.id.localeCompare(b.id):0)
    const grouped=featured&&featured.length>0&&slots&&featured.length<slots.length
    const primary=grouped?featured:slots
    const secondary=grouped?slots.filter(c=>!featured.includes(c)):[]
    return <div key={o.id}>
      <div className={`tree-row ${selected===o.id?'tree-selected':''} ${o.visible?'':'tree-hidden'}`} style={{paddingLeft:5+nesting*12}}>
        {slots?.length&&!q?<button type="button" className="tree-toggle" aria-label={expanded?'Collapse '+o.name:'Expand '+o.name} aria-expanded={expanded} onClick={()=>toggle(branches,setBranches,o.id)}>{expanded?<ChevronDown size={13}/>:<ChevronRight size={13}/>}</button>:<span className="tree-toggle"/>}
        <button className="tree-select" data-object-id={o.id} aria-pressed={selected===o.id} onClick={()=>select(o.id)}><ObjectIcon kind={o.kind}/><span>{o.name}</span></button>
      </div>
      {expanded&&!q&&primary?.map(c=>simple(c,nesting+1))}
      {expanded&&!q&&secondary.length>0&&<div className="tree-secondary">
        <button className="secondary-button" onClick={()=>toggle(details,setDetails,o.id)}>{details.has(o.id)?<ChevronDown size={13}/>:<ChevronRight size={13}/>} Fixtures & structure <span>{secondary.length}</span></button>
        {details.has(o.id)&&secondary.map(c=>simple(c,nesting+1))}
      </div>}
    </div>
  }
  const hasDirectory=farm.objects.some(object=>object.facility)
  const active=tab==='directory'&&!hasDirectory?'objects':tab
  return <div className="explorer-content">
    <div className="panel-heading"><div className="panel-icon"><Layers3 size={18}/></div><div><h2>Project explorer</h2><p>Site components</p></div></div>
    <div className="explorer-tabs"><button className={active==='objects'?'active':''} onClick={()=>{setTab('objects');setQuery('')}}>Hierarchy</button>{hasDirectory&&<button className={active==='directory'?'active':''} aria-label="Facility directory" onClick={()=>setTab('directory')}>Facilities</button>}<button className={active==='library'?'active':''} onClick={()=>{setTab('library');setQuery('')}}>Library</button></div>
    {active==='directory'?<FacilityDirectory farm={farm} selected={selected} focus={focus} saveSchedule={saveSchedule}/>:<>
    <label className="search-field"><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={active==='objects'?'Find a component…':'Find a template…'} aria-label="Find a component"/></label>
    <div className="tree-scroll">
      {active==='objects'&&(q?<>{search.map(o=>simple(o))}{search.length===0&&<p className="muted padded">No matching components.</p>}</>:zones.map(zone=>{
        const roots=farm.objects.filter(o=>o.zone===zone&&!o.parentId)
        if(!roots.length)return null
        return <section className="tree-group" key={zone}><button className="tree-zone" aria-expanded={open.has(zone)} onClick={()=>toggle(open,setOpen,zone)}>{open.has(zone)?<ChevronDown size={13}/>:<ChevronRight size={13}/>}<span>{zone}</span><small>{roots.length}</small></button>{open.has(zone)&&roots.map(o=>simple(o))}</section>
      }))}
      {active==='library'&&Object.entries(library).filter(([,o])=>o.name.toLowerCase().includes(q)).map(([key,o])=><button className="library-row" key={key} onClick={()=>add(key as LibraryKind)}><span className="panel-icon"><ObjectIcon kind={key}/></span><span>{o.name}<small>{o.width} × {o.length} ft</small></span><Plus size={15}/></button>)}
    </div>
    </>}
    <div className="explorer-foot"><span className="status-dot"/>{farm.objects.length} components</div>
  </div>
}
