import {useEffect,useMemo,useState,type RefObject} from 'react'
import {Focus,Search} from 'lucide-react'
import {facilityArea,facilityCapacities} from '../data/facilities'
import {validateWasteAssumptions,wasteFields,wastePlan,wasteReservation} from '../data/waste'
import {landUse} from '../validation/landUse'
import {areas} from '../validation/checks'
import {number} from '../utils/measure'
import {facilityGroups,type Farm,type WasteAssumptions} from '../types/farm'
import type {LabelSettings} from '../scene/FacilityLabels'

export function FacilityLabelOverlay({farm,settings,selected,nodes,select}:{
  farm:Farm;settings:LabelSettings;selected:string|null;nodes:RefObject<Map<string,HTMLButtonElement>>;select:(id:string)=>void
}){
  const capacities=useMemo(()=>facilityCapacities(farm),[farm])
  if(settings.mode==='off')return null
  const names=settings.mode==='names'
  return <div className="facility-label-layer">
    {farm.objects.filter(o=>o.facility&&(settings.mode!=='selected'||o.id===selected)).map(object=><button key={object.id} type="button"
      className="facility-label" data-facility-label={object.id} aria-label={`Select ${object.name} from 3D label`} aria-pressed={selected===object.id}
      ref={el=>{if(el)nodes.current.set(object.id,el);else nodes.current.delete(object.id)}} title={object.name}
      onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();select(object.id)}}>
      <strong>{object.name}</strong>
      {!names&&settings.ids&&<small className="facility-label-id">{object.id}</small>}
      {!names&&settings.dimensions&&object.kind!=='route'&&<small>{number(object.length)} × {number(object.width)} ft · {number(facilityArea(object))} ft²</small>}
      {!names&&capacities.has(object.id)&&<small>{capacities.get(object.id)}</small>}
    </button>)}
  </div>
}

export function LabelControls({settings,change}:{settings:LabelSettings;change:(settings:LabelSettings)=>void}){
  const modes:readonly [LabelSettings['mode'],string][]=[
    ['auto','Automatic'],['all','Show all labels'],['off','Hide all labels'],['names','Area names only'],['selected','Selected object only'],
  ]
  return <div className="layer-options label-options">
    <label className="property-field"><span>Label visibility</span><select aria-label="Label visibility" value={settings.mode} onChange={e=>change({...settings,mode:e.target.value as LabelSettings['mode']})}>
      {modes.map(([mode,label])=><option value={mode} key={mode}>{label}</option>)}
    </select></label>
    {([['dimensions','Show dimensions'],['ids','Show object IDs'],['details','Show component labels when zoomed in']] as const).map(([key,label])=><label className="check-field" key={key}><input type="checkbox" checked={settings[key]} onChange={()=>change({...settings,[key]:!settings[key]})}/>{label}</label>)}
  </div>
}

export function FacilityDirectory({farm,selected,focus,saveSchedule}:{farm:Farm;selected:string|null;focus:(id:string)=>void;saveSchedule:()=>void}){
  const [query,setQuery]=useState('')
  const capacities=useMemo(()=>facilityCapacities(farm),[farm])
  const land=useMemo(()=>landUse(farm),[farm])
  const facilities=farm.objects.filter(object=>object.facility)
  const search=query.trim().toLowerCase()
  const shown=facilities.filter(object=>[object.name,object.id,object.facility,object.crop].some(value=>value?.toLowerCase().includes(search)))
  return <div className="facility-directory">
    <label className="search-field"><Search size={15}/><input aria-label="Search facilities" placeholder="Search name, ID or crop…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <div className="facility-schedule"><small>{number(land?.occupied??areas(farm).footprint)} ft² occupied in plan</small><button className="button" onClick={saveSchedule}>Area CSV</button></div>
    <div className="tree-scroll">
      {shown.length===0&&<p className="muted padded">No matching facilities.</p>}
      {facilityGroups.map(group=>{
        const matches=shown.filter(object=>object.facility===group)
        return matches.length?<section className="facility-group" key={group}><h3>{group}</h3>{matches.map(object=><button className="facility-row" key={object.id} data-directory-id={object.id} aria-pressed={selected===object.id} onClick={()=>focus(object.id)}>
          <span><strong>{object.name}</strong><small>{object.id} · {object.kind==='route'?'Swept-path preview':`${number(facilityArea(object))} ft²`}{capacities.get(object.id)?` · ${capacities.get(object.id)}`:''}</small></span><Focus size={15}/>
        </button>)}</section>:null
      })}
    </div>
  </div>
}

export function WasteCapacity({farm,save,focus}:{farm:Farm;save:(assumptions:WasteAssumptions)=>void;focus:(id:string)=>void}){
  const [draft,setDraft]=useState<WasteAssumptions>(()=>({...farm.wasteAssumptions}))
  const [error,setError]=useState('')
  const plan=wastePlan(farm)
  useEffect(()=>{setDraft({...farm.wasteAssumptions})},[farm.wasteAssumptions])
  if(!plan)return null
  return <div className="dialog-body">
    <article className="summary-grid"><div><small>Covered station</small><strong>{number(plan.area)} ft²</strong></div>
      <div><small>Brief reservation</small><strong>{farm.designId==='v3.0'?'450–600':wasteReservation} ft²</strong></div>
      <div><small>{farm.designId==='v3.0'?'Below range minimum':'Reservation shortfall'}</small><strong>{number(farm.designId==='v3.0'?Math.max(0,450-plan.area):plan.shortfall)} ft²</strong></div></article>
    <dl className="data-list zone-list">{plan.rows.map(row=><div key={row.name}><dt>{row.name}</dt><dd>{number(row.area)}{farm.designId!=='v3.0'?' / '+row.target:''} ft²</dd></div>)}</dl>
    <form className="revision-form" onSubmit={e=>{
      e.preventDefault()
      try{validateWasteAssumptions(draft);save(draft);setError('')}
      catch(error){setError(error instanceof Error?error.message:'Invalid waste assumptions.')}
    }}>
      <h3>Local waste assumptions</h3>
      <p className="muted">Enter locally supported rates, densities and fill limits. Estimates exclude rainfall, process losses and wash-water generation.</p>
      <div className="master-grid">{wasteFields.filter(field=>farm.designId!=='v3.0'||field.key!=='chickens').map(({key,label,max})=><label className="property-field" key={key}><span>{label}</span><input aria-label={label} type="number" step={key==='chickens'?1:'any'} max={max} min=".001" placeholder="Awaiting input" value={draft[key]??''} onChange={e=>{
        const n=e.currentTarget.valueAsNumber
        setDraft(previous=>({...previous,[key]:Number.isFinite(n)?n:undefined}))
      }}/></label>)}</div>
      {error&&<p role="alert" className="master-error">{error}</p>}
      <button className="button primary" type="submit">Apply waste assumptions</button>
    </form>
    {plan.outputs.map(row=><article className="finding review" key={row.id}><div><strong>{row.name}</strong>
      <p>{row.capacity===undefined?'Storage estimate pending':`${number(row.capacity)} ${row.unit} usable modeled storage`} · {row.daily===undefined?'Generation estimate pending':`${number(row.daily)} ${row.unit}/day estimated`}</p>
      {row.days!==undefined&&<p>{number(row.days)} days to modeled capacity{plan.interval?` · Planned collection every ${number(plan.interval)} days`:''}</p>}
      {row.days!==undefined&&plan.interval!==undefined&&row.days<plan.interval&&<p className="master-error">Planned interval exceeds modeled storage.</p>}
    </div><button className="button" onClick={()=>focus(row.id)}>Inspect</button></article>)}
    <p className="muted">Volume comes from editable bay dimensions. The covered tank uses its modeled cylindrical body. Verify actual liners, usable depths, containment, ventilation and collection arrangements.</p>
  </div>
}
