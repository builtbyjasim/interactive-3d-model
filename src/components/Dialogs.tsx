import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Camera,Check,FileBox,FileJson,Scale,Upload,X} from 'lucide-react'
import {byId,world} from '../data/model'
import {repositoryVersions} from '../data/versions'
import type {Farm,Revision} from '../types/farm'
import {landUse} from '../validation/landUse'
import {areas,capacities,type Finding} from '../validation/checks'
import {number,feet} from '../utils/measure'
export function Dialog({title,subtitle,close,children}:{title:string;subtitle?:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const dialog=ref.current;dialog?.showModal();return ()=>dialog?.close()},[])
  return <dialog ref={ref} className="dialog" aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="dialog-inner"><header><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><button className="icon-button" title="Close dialog" onClick={close}><X size={21}/></button></header>{children}</div>
  </dialog>
}
export function Revisions({farm,revisions,history,save,restore,fork,exported,reset,baseId}:{farm:Farm;revisions:readonly Revision[];history:string[];save:(n:string,a:boolean,summary:string)=>void;restore:(r:Revision)=>void;fork:(r:Revision)=>void;exported:(r:Revision)=>void;reset:()=>void;baseId:string}){
  const [name,setName]=useState('')
  const [summary,setSummary]=useState('')
  const [compare,setCompare]=useState(repositoryVersions.at(-1)!.id)
  const [approved,setApproved]=useState(false)
  const prior=revisions.find(r=>r.id===compare)?.farm??repositoryVersions.at(-1)!.farm
  const oldMap=byId(prior),newMap=byId(farm)
  const dims=(o:Farm['objects'][number])=>`${feet(o.width)} × ${feet(o.length)} × ${feet(o.height)}`
  const position=(o:Farm['objects'][number], map:typeof oldMap)=>{
    const p=world(o,map)
    return `${feet(p.x)}, ${feet(p.z)}, ${feet(p.elevation)} · ${Math.round(p.rotation*100)/100}°`
  }
  const modified=farm.objects.flatMap(o=>{
    const old=oldMap.get(o.id)
    if(!old)return [{o,detail:`Added · ${dims(o)}`}]
    const changes=[]
    if(dims(old)!==dims(o))changes.push(`${dims(old)} → ${dims(o)}`)
    const before=position(old,oldMap), after=position(o,newMap)
    if(before!==after)changes.push(`${before} → ${after}`)
    return changes.length?[{o,detail:changes.join(' · ')}]:[]
  })
  const removed=prior.objects.filter(o=>!newMap.has(o.id))
  const beforeArea=areas(prior),afterArea=areas(farm)
  return <div className="dialog-body revision-body">
    <form className="revision-form" onSubmit={e=>{e.preventDefault();if(name.trim())save(name.trim(),approved,summary)}}>
      <label className="property-field"><span>Revision name</span><input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Site review 01"/></label>
      <label className="property-field"><span>Change summary</span><input maxLength={250} value={summary} onChange={e=>setSummary(e.target.value)}/></label>
      <label className="check-field"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> Mark approved for owner review records</label>
      <button className="button primary" type="submit">Save revision</button>
    </form>
    <h3>Saved design versions</h3>
    {revisions.map(r=><article className="version-card" key={r.id}>
      <div><strong>{r.name}</strong><small>{new Date(r.date).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'})} · {r.approved?'Owner-approved':'Review'} · Schema {r.farm.schema}{r.parentId?` · From ${revisions.find(item=>item.id===r.parentId)?.name??r.parentId}`:''}</small><p>{r.summary}</p></div>
      <div className="version-actions"><button className="button" onClick={()=>exported(r)}>Export</button><button className="button" onClick={()=>fork(r)}>Duplicate</button><button className="button" onClick={()=>restore(r)}>Restore</button></div>
    </article>)}
    <h3>Compare land, positions and dimensions</h3>
    <select className="dialog-select" value={compare} aria-label="Compare working draft against" onChange={e=>setCompare(e.target.value)}>{revisions.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>
    <dl className="data-list zone-list">{([
      ['Plot',beforeArea.site,afterArea.site],['Commercial',beforeArea.split?.commercialArea??beforeArea.site,afterArea.split?.commercialArea??afterArea.site],
      ['Fodder',beforeArea.split?.fodderArea??0,afterArea.split?.fodderArea??0],['Facility footprints',beforeArea.footprint,afterArea.footprint]
    ] as const).map(([label,before,after])=><div key={label}><dt>{label}</dt><dd>{number(before)} → {number(after)} ft²</dd></div>)}</dl>
    {modified.length+removed.length===0&&<p className="muted">No component positions or dimensions differ.</p>}
    <div className="comparison">{modified.map(({o,detail})=><div key={o.id}><strong>{o.name}</strong><span>{detail}</span></div>)}{removed.map(o=><div key={o.id}><strong>{o.name}</strong><span>{dims(o)} → Removed</span></div>)}</div>
    <h3>Change history</h3>
    {history.length?<ul className="history-list">{history.map((item,i)=><li key={i}>{item}</li>)}</ul>:<p className="muted">Your edits will appear here.</p>}
    <button className="button destructive" onClick={reset}>Reset working copy to {revisions.find(r=>r.id===baseId)?.name??'its baseline'}</button>
  </div>
}
export function Validation({farm,findings,focus}:{farm:Farm;findings:Finding[];focus:(id:string)=>void}){
  const [tab,setTab]=useState<'Findings'|'Area & capacity'>('Findings')
  const area=areas(farm), c=capacities(farm)
  const use=tab==='Area & capacity'?landUse(farm):undefined
  return <div className="dialog-body">
    <div className="explorer-tabs validation-tabs">{(['Findings','Area & capacity'] as const).map(t=><button className={t===tab?'active':''} key={t} onClick={()=>setTab(t)}>{t}</button>)}</div>
    {tab==='Findings'?<>
      <h3>Geometric checks</h3>
      {findings.filter(f=>f.level==='conflict').length===0&&<div className="finding good"><Check size={16}/>No conflicts detected by the current checks.</div>}
      {findings.filter(f=>f.level==='conflict').map(f=><article className="finding conflict" key={f.title+f.detail}><div><strong>{f.title}</strong><p>{f.detail}</p></div>{f.ids?.find(id=>farm.objects.some(o=>o.id===id))&&<button className="button" onClick={()=>focus(f.ids!.find(id=>farm.objects.some(o=>o.id===id))!)}>Locate</button>}</article>)}
      <h3>Professional assessment</h3>
      {findings.filter(f=>f.level==='review').map(f=><article className="finding review" key={f.title}><div><strong>{f.title}</strong><p>{f.detail}</p></div></article>)}
      </>:<>
      <article className="summary-grid"><div><small>Plot area</small><strong>{number(area.site)} ft²</strong></div><div><small>Grouped footprints</small><strong>{number(area.footprint)} ft²</strong></div><div><small>Feed storage</small><strong>{number(c.feed)} ft²</strong></div></article>
      {area.split&&<p>Commercial {number(area.split.commercialArea)} ft² · Fodder {number(area.split.fodderArea)} ft²</p>}
    <dl className="data-list zone-list">{Object.entries(area.totals).map(([z,a])=><div key={z}><dt>{z}</dt><dd>{number(a)} ft²</dd></div>)}</dl>
      <p className="muted">Footprint totals sum facility areas. Overlaps, paths, setbacks and access clearances affect usable land.</p>
      {use&&<><h3>Commercial land use</h3>
        <dl className="data-list zone-list">{use.rows.map(row=><div key={row.name}><dt>{row.name}</dt><dd>{number(row.actual)}{farm.designId!=='v3.0'?' / '+number(row.target):''} ft²</dd></div>)}</dl>
        <p>{number(use.occupied)} ft² occupied by modeled facilities and routes after overlap removal. {number(use.unallocated)} ft² is clear in plan, with {number(use.clearInside)} ft² clear inside a provisional 2 ft inset. The inset strip covers {number(use.setback)} ft². {farm.designId==='v3.0'?'The shared courtyard appears once as exercise area.':'Each row compares modeled area with the planning allocation.'}</p></>}
      <h3>Concept capacity estimates</h3>
      {farm.designId==='v3.0'?<p>{c.headcount} male goats targeted across {c.pens} modules. The current benchmarks screen up to {c.adultGoatLimit} indoors across {number(c.usableGoat)} ft². Use Farm planning to compare active pens, yard space and water demand.</p>:<p>{c.headcount} male goats targeted in {c.pens} pens. At 2 m² per adult male, the <a href="https://www.cirg.res.in/assets/downloads/Technology/extension/English_50_25_10%20Goat%20housing.pdf#page=2" target="_blank" rel="noreferrer">ICAR–CIRG floor-area comparison</a> yields up to {c.adultGoatLimit} across {number(c.usableGoat)} ft² of modeled pen space. V2 deducts the trough footprint and an allowance for fixtures.</p>}
      <p>{number(c.netChicken)} ft² of estimated usable chicken area using 70% of gross enclosures. The <a href="https://www.dahd.gov.in/static/uploads/2026/06/7f33635042274f78dc386d8f6aadaa70.pdf#page=7" target="_blank" rel="noreferrer">DAHD backyard-coop reference</a> of 4 ft² per bird yields a floor-area estimate of {c.chickenDraft}. Outdoor access, ventilation and stocking practice still require assessment.</p>
      <p>Estimated dry fodder: {number(c.fodder)} kg. Illustrative 30-day demand: {number(c.targetFeed)} kg. Confirm actual ration, density, moisture and fire clearances.</p>
      </>}
  </div>
}
export function Exports({selected,action}:{selected:boolean;action:(id:string)=>void}){
  const entries=[['project','Export project JSON','Full editable model',FileJson],['import','Import project JSON','Restore an exported model',Upload],['png','Capture viewport PNG','Current camera and visibility',Camera],['glb','Export visible geometry','GLB model in metres',FileBox],['selection','Export selected object','Properties and connected objects',FileJson],['summary','Export area and dimension schedule','CSV for review',Scale]] as const
  return <div className="dialog-body export-list">{entries.map(([id,name,desc,Icon])=><button key={id} disabled={id==='selection'&&!selected} onClick={()=>action(id)}><span className="panel-icon"><Icon size={19}/></span><span><strong>{name}</strong><small>{desc}</small></span></button>)}</div>
}
