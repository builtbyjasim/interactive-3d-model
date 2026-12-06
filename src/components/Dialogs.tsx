import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Camera,Check,FileBox,FileJson,History,Scale,Upload,X} from 'lucide-react'
import {baseline} from '../data/model'
import type {Farm,Revision} from '../types/farm'
import {areas,capacities,type Finding} from '../validation/checks'
import {number,feet} from '../utils/measure'
export function Dialog({title,subtitle,close,children}:{title:string;subtitle?:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const dialog=ref.current;dialog?.showModal();return ()=>dialog?.close()},[])
  return <dialog ref={ref} className="dialog" aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===e.currentTarget)close()}}>
    <div className="dialog-inner"><header><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><button className="icon-button" title="Close dialog" onClick={close}><X size={21}/></button></header>{children}</div>
  </dialog>
}
export function Revisions({farm,revisions,history,save,restore,exported,reset}:{farm:Farm;revisions:Revision[];history:string[];save:(n:string,a:boolean)=>void;restore:(r:Revision)=>void;exported:(r:Revision)=>void;reset:()=>void}){
  const [name,setName]=useState('')
  const [compare,setCompare]=useState('baseline')
  const [approved,setApproved]=useState(false)
  const prior=revisions.find(r=>r.id===compare)?.farm??baseline
  const ids=new Map(prior.objects.map(o=>[o.id,o]))
  const modified=farm.objects.filter(o=>{
    const p=ids.get(o.id);return !p||p.width!==o.width||p.length!==o.length||p.height!==o.height
  })
  const removed=prior.objects.filter(o=>!farm.objects.some(c=>c.id===o.id))
  const dims=(o:Farm['objects'][number])=>`${feet(o.width)} × ${feet(o.length)} × ${feet(o.height)}`
  return <div className="dialog-body revision-body">
    <form className="revision-form" onSubmit={e=>{e.preventDefault();if(name.trim()){save(name.trim(),approved);setName('');setApproved(false)}}}>
      <label className="property-field"><span>Revision name</span><input required maxLength={80} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Site review 01"/></label>
      <label className="check-field"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/> Mark approved for owner review records</label>
      <button className="button primary" type="submit">Save revision</button>
    </form>
    <h3>Saved revisions</h3>
    {revisions.length===0&&<p className="muted">No locally saved revisions yet.</p>}
    {revisions.map(r=><div className="revision-row" key={r.id}><History size={18}/><div><strong>{r.name}</strong><small>{new Date(r.date).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}{r.approved?' · Approved':''}</small></div><button className="button" onClick={()=>exported(r)}>Export</button><button className="button" onClick={()=>restore(r)}>Restore</button></div>)}
    <h3>Compare dimensions</h3>
    <select className="dialog-select" value={compare} aria-label="Compare working draft against" onChange={e=>setCompare(e.target.value)}><option value="baseline">Baseline 1.0</option>{revisions.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select>
    {modified.length+removed.length===0&&<p className="muted">No dimensions differ from the selected revision.</p>}
    <div className="comparison">{modified.map(o=><div key={o.id}><strong>{o.name}</strong><span>{ids.has(o.id)?dims(ids.get(o.id)!):'Added'} → {dims(o)}</span></div>)}{removed.map(o=><div key={o.id}><strong>{o.name}</strong><span>{dims(o)} → Removed</span></div>)}</div>
    <h3>Change history</h3>
    {history.length?<ul className="history-list">{history.map((item,i)=><li key={i}>{item}</li>)}</ul>:<p className="muted">Your edits will appear here.</p>}
    <button className="button destructive" onClick={reset}>Reset working model to baseline</button>
  </div>
}
export function Validation({farm,findings,focus}:{farm:Farm;findings:Finding[];focus:(id:string)=>void}){
  const [tab,setTab]=useState<'Findings'|'Area & capacity'>('Findings')
  const area=areas(farm), c=capacities(farm)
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
      <dl className="data-list zone-list">{Object.entries(area.totals).map(([z,a])=><div key={z}><dt>{z}</dt><dd>{number(a)} ft²</dd></div>)}</dl>
      <p className="muted">Footprint totals sum facility areas. Overlaps, paths, setbacks and access clearances affect usable land.</p>
      <h3>Concept capacity estimates</h3>
      <p>{c.headcount} male goats targeted in {c.pens} pens. At 2 m² per adult male, the <a href="https://www.cirg.res.in/assets/downloads/Technology/extension/English_50_25_10%20Goat%20housing.pdf#page=2" target="_blank" rel="noreferrer">ICAR–CIRG floor-area comparison</a> yields up to {c.adultGoatLimit} across individual gross pen areas. Troughs and resting fixtures reduce usable area.</p>
      <p>{number(c.netChicken)} ft² of estimated usable chicken area using 70% of gross enclosures. The <a href="https://www.dahd.gov.in/static/uploads/2026/06/7f33635042274f78dc386d8f6aadaa70.pdf#page=7" target="_blank" rel="noreferrer">DAHD backyard-coop reference</a> of 4 ft² per bird yields a floor-area estimate of {c.chickenDraft}. Outdoor access, ventilation and stocking practice still require assessment.</p>
      <p>Estimated dry fodder: {number(c.fodder)} kg with 50% stackable area, 5 ft stacks and 100 kg/m³ bulk density. Illustrative 30-day demand: {number(c.targetFeed)} kg at 1.1 kg of dry fodder per goat per day. Confirm actual ration, density, moisture and fire clearances.</p>
      </>}
  </div>
}
export function Exports({selected,action}:{selected:boolean;action:(id:string)=>void}){
  const entries=[['project','Export project JSON','Full editable model',FileJson],['import','Import project JSON','Restore an exported model',Upload],['png','Capture viewport PNG','Current camera and visibility',Camera],['glb','Export visible geometry','GLB model in metres',FileBox],['selection','Export selected object','Properties and connected objects',FileJson],['summary','Export area and dimension schedule','CSV for review',Scale]] as const
  return <div className="dialog-body export-list">{entries.map(([id,name,desc,Icon])=><button key={id} disabled={id==='selection'&&!selected} onClick={()=>action(id)}><span className="panel-icon"><Icon size={19}/></span><span><strong>{name}</strong><small>{desc}</small></span></button>)}</div>
}
