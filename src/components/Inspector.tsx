import {useEffect,useId,useState,type ReactNode} from 'react'
import {Box,Clipboard,Copy,Eye,EyeOff,Lock,LockOpen,RotateCcw,SlidersHorizontal,Trash2,TriangleAlert,X} from 'lucide-react'
import {byId,world} from '../data/model'
import {materials,type Farm,type Object3} from '../types/farm'
import {feet,number,parseFeet} from '../utils/measure'
import type {Finding} from '../validation/checks'
import {facilityCapacities} from '../data/facilities'
import {wastePlan} from '../data/waste'
import {polygonArea} from '../data/site'
import {cropChoices} from './MasterPlan'
import {ObjectIcon} from './Explorer'

function Field({label,value,apply,disabled,measurement=true}:{label:string;value:number;apply:(x:number)=>boolean;disabled?:boolean;measurement?:boolean}){
  const format=(n:number)=>measurement?feet(n):`${Number(n.toFixed(2))}°`
  const [draft,setDraft]=useState(format(value))
  const [error,setError]=useState(false)
  const id=useId()
  useEffect(()=>{setDraft(measurement?feet(value):`${Number(value.toFixed(2))}°`);setError(false)},[value,measurement])
  const commit=()=>{
    if(draft===format(value))return
    const v=measurement?parseFeet(draft):draft.trim()?Number(draft.replace('°','')):NaN
    if(v===undefined||!Number.isFinite(v)){setError(true);return}
    const applied=apply(v)
    setDraft(format(applied?v:value))
    setError(!applied)
  }
  return <label className="property-field" htmlFor={id}><span>{label}</span><input id={id} value={draft} disabled={disabled} aria-invalid={error} title={error?'Use decimal feet or feet and inches.':undefined} onChange={e=>{setDraft(e.target.value);setError(false)}} onBlur={commit} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/></label>
}
function Section({title,children}:{title:string;children:ReactNode}){return <section className="property-section"><h3>{title}</h3>{children}</section>}
export default function Inspector({o,farm,version,siteSettings,focus,findings,edit,deselect,duplicate,remove,reset,copy}:{o?:Object3;farm:Farm;version:string;siteSettings?:()=>void;focus:()=>void;findings:Finding[];edit:(id:string,p:Partial<Object3>)=>boolean;deselect:()=>void;duplicate:()=>void;remove:()=>void;reset:()=>void;copy:()=>void}){
  const [tab,setTab]=useState<'Properties'|'Constraints'>('Properties')
  const [name,setName]=useState(o?.name??'')
  useEffect(()=>{setName(o?.name??'');setTab('Properties')},[o?.name,o?.id])
  if(!o)return <div className="inspector-content"><div className="panel-heading"><div className="panel-icon"><SlidersHorizontal size={18}/></div><div><h2>Inspector</h2><p>Component properties</p></div></div><div className="empty-inspector"><Box size={29}/><h3>Select a component</h3><p>Choose an object in the model or project explorer to inspect and edit it.</p></div></div>
  const set=(patch:Partial<Object3>)=>edit(o.id,patch)
  const pose=world(o,byId(farm))
  const derived=!!farm.site&&['site','road','parcel','route'].includes(o.kind)
  const capacity=o.facility?facilityCapacities(farm).get(o.id):undefined
  const storage=o.facility==='Waste management'?wastePlan(farm)?.outputs.find(item=>item.id===o.id):undefined
  const related=findings.filter(i=>i.ids?.includes(o.id))
  return <div className="inspector-content">
    <div className="panel-heading"><div className="panel-icon"><SlidersHorizontal size={18}/></div><div><h2>Inspector</h2><p>Component properties</p></div><button className="icon-button close-selection" title="Clear selection" onClick={deselect}><X size={17}/></button></div>
    <div className="object-banner"><div className="object-glyph"><ObjectIcon kind={o.kind} size={23}/></div><div><strong>{o.name}</strong><code>{o.id}</code><small className="component-version">{version}</small></div></div>
    <div className="explorer-tabs inspector-tabs">{(['Properties','Constraints'] as const).map(t=><button className={tab===t?'active':''} key={t} onClick={()=>setTab(t)}>{t}{t==='Constraints'&&related.length>0&&<small>{related.length}</small>}</button>)}</div>
    <div className="inspector-scroll">
      {tab==='Properties'?<>
        {o.facility&&<Section title="Facility"><button className="button" onClick={focus}>Focus on Area</button>{capacity&&<p className="muted">{capacity}</p>}{storage?.capacity!==undefined&&<p className="muted">{number(storage.capacity)} {storage.unit} usable storage · {storage.days===undefined?'Holding interval pending':`${number(storage.days)} days to modeled capacity`}</p>}</Section>}
        {derived&&siteSettings&&o.kind!=='route'&&<Section title="Site configuration"><button className="button" onClick={siteSettings}>Edit boundary and levels</button></Section>}
        <Section title="Dimensions"><div className="input-grid">
          <Field label="Width" value={o.width} disabled={o.locked} apply={width=>set({width})}/>
          <Field label="Length" value={o.length} disabled={o.locked} apply={length=>set({length})}/>
          <Field label="Height" value={o.height} disabled={o.locked} apply={height=>set({height})}/>
        </div><div className="footprint-data"><span>Footprint</span><b>{number(o.polygon?polygonArea(o.polygon):o.width*o.length)} ft²</b></div></Section>
        <Section title={o.parentId?'Local transform':'Position & rotation'}><div className="input-grid transform-fields">
          <Field label="X east" value={o.x} disabled={o.locked} apply={x=>set({x})}/>
          <Field label="Z south" value={o.z} disabled={o.locked} apply={z=>set({z})}/>
          <Field label="Elevation" value={o.elevation} disabled={o.locked} apply={elevation=>set({elevation})}/>
          <Field label="Rotation" value={o.rotation} disabled={o.locked} apply={rotation=>set({rotation})} measurement={false}/>
        </div></Section>
        <Section title="Material"><div className="material-field"><select aria-label="Material" disabled={o.locked} value={o.material} onChange={e=>set({material:e.target.value as Object3['material']})}>{materials.map(m=><option key={m}>{m}</option>)}</select><input type="color" title="Colour" aria-label="Colour" disabled={o.locked} value={o.color} onChange={e=>set({color:e.target.value})}/></div></Section>
        {o.kind==='ramp'&&<Section title="Ramp parameters"><div className="input-grid">
          <Field label="Rise" value={o.rise??0} disabled={o.locked} apply={rise=>set({rise})}/>
          <Field label="Landing" value={o.landing??0} disabled={o.locked} apply={landing=>set({landing})}/>
          <label className="property-field"><span>Grade %</span><input aria-label="Grade %" key={o.slope} disabled={o.locked} type="number" min="1" max="80" step="1" defaultValue={Number(((o.slope??0)*100).toFixed(2))} onBlur={e=>{const slope=Number(e.target.value)/100;if(slope!==o.slope)set({slope})}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/></label>
        </div></Section>}
        {o.kind==='drain'&&o.variant==='falling'&&<Section title="Drainage grade"><label className="property-field"><span>Channel fall (%)</span><input key={o.slope} type="number" min="0" max="10" step=".1" aria-label="Channel fall (%)" defaultValue={(o.slope??0)*100} onBlur={e=>{const slope=e.currentTarget.valueAsNumber/100;if(slope!==o.slope)set({slope})}}/></label></Section>}
        {o.kind==='vehicle'&&<Section title="Pickup geometry"><div className="input-grid">
          <Field label="Wheelbase" value={o.wheelbase??0} apply={wheelbase=>set({wheelbase})} disabled={o.locked}/>
          <Field label="Turning radius" value={o.turnRadius??0} apply={turnRadius=>set({turnRadius})} disabled={o.locked}/>
        </div></Section>}
        {o.kind==='crop'&&<Section title="Cultivation">
          <label className="property-field"><span>Crop type</span><select aria-label="Crop type" value={o.crop} disabled={o.locked} onChange={e=>set({crop:e.target.value})}>{cropChoices.map(c=><option key={c}>{c}</option>)}</select></label>
          <Field label="Row spacing" value={o.rowSpacing??2.5} apply={rowSpacing=>set({rowSpacing})} disabled={o.locked}/>
          <label className="property-field"><span>Irrigation</span><select aria-label="Irrigation" value={o.irrigation} disabled={o.locked} onChange={e=>set({irrigation:e.target.value})}>{['Drip','Furrow','Sprinkler','Rainfed'].map(i=><option key={i}>{i}</option>)}</select></label>
          {([
            ['yieldPerCut','Fresh yield per cut (kg/m²)',1000],
            ['cutsPerYear','Cuts per year',365],
            ['dryMatterPercent','Dry matter (%)',100]
          ] as const).map(([key,label,max])=><label className="property-field" key={key}><span>{label}</span><input key={o[key]} type="number" step="any" min=".001" max={max} placeholder="Optional" defaultValue={o[key]} disabled={o.locked} onBlur={e=>{
            const value=e.currentTarget.value===''?undefined:e.currentTarget.valueAsNumber
            if(value!==o[key]&&!set({[key]:value}))e.currentTarget.value=String(o[key]??'')
          }}/></label>)}
        </Section>}
        <Section title="Identification">
          <label className="property-field"><span>Name</span><input value={name} disabled={o.locked} onChange={e=>setName(e.target.value)} onBlur={()=>{if(name.trim()&&name!==o.name)set({name:name.trim()})}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}}/></label>
          <dl className="data-list"><div><dt>Functional zone</dt><dd>{o.zone}</dd></div><div><dt>Parent group</dt><dd>{o.parentId?farm.objects.find(p=>p.id===o.parentId)?.name??o.parentId:'Farm site'}</dd></div>{o.parentId&&<div><dt>World elevation</dt><dd>{feet(pose.elevation)}</dd></div>}</dl>
        </Section>
      </>:<Section title="Component review">
        {o.notes&&<p className="muted">{o.notes}</p>}
        {!!o.related?.length&&<p className="muted">Connected components · {o.related.map(id=>farm.objects.find(item=>item.id===id)?.name??id).join(', ')}</p>}
        {related.length===0&&<p className="muted">No flagged checks for this component.</p>}
        {related.map(i=><article key={i.detail} className="small-finding"><TriangleAlert size={15}/><div><strong>{i.title}</strong><p>{i.detail}</p></div></article>)}
      </Section>}
    </div>
    <div className="inspector-actions"><div className="object-actions">
      <button className="icon-button" title={o.visible?'Hide object':'Show object'} onClick={()=>set({visible:!o.visible})}>{o.visible?<Eye size={16}/>:<EyeOff size={16}/>}</button>
      <button className="icon-button" disabled={derived} title={o.locked?'Unlock object':'Lock object'} onClick={()=>set({locked:!o.locked})}>{o.locked?<Lock size={16}/>:<LockOpen size={16}/>}</button>
      <button className="icon-button" title="Duplicate object" disabled={o.locked||o.kind==='corner'} onClick={duplicate}><Copy size={15}/></button>
      <button className="icon-button" title="Reset selected object" disabled={o.locked} onClick={reset}><RotateCcw size={15}/></button>
      <button className="icon-button destructive" title="Remove selected object" disabled={o.locked||o.kind==='corner'} onClick={remove}><Trash2 size={15}/></button>
    </div><button className="button context-button" onClick={copy}><Clipboard size={16}/> Copy selection context</button></div>
  </div>
}
