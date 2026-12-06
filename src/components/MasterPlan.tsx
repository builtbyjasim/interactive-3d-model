import {yardModes,type YardMode} from './FarmPlanning'
import {useState} from 'react'
import {bounds,polygonArea,resizeSite,siteSpans,siteZones} from '../data/site'
import {forwardExitScreen} from '../validation/alternatives'
import {roadRouteReview,type VehiclePlan} from '../data/vehicle'
import {number} from '../utils/measure'
import type {Farm,SitePlan} from '../types/farm'

export const cropChoices=['Hybrid Napier','Berseem','Fodder maize','Cowpea'] as const
const seasonByCrop:Record<string,string>={
  'Hybrid Napier':'Perennial plot · plan cutting intervals and regrowth locally.',
  Berseem:'Cool-season plot · confirm sowing and irrigation dates locally.',
  'Fodder maize':'Warm-season plot · confirm sowing and harvest windows locally.',
  Cowpea:'Warm-season plot · confirm sowing and harvest windows locally.',
}

function Numeric({label,value,change,step=.1}:{label:string;value:number;change:(number:number)=>void;step?:number}){
  return <label className="property-field"><span>{label}</span><input type="number" required step={step} value={Number.isFinite(value)?value:''} onChange={e=>change(e.currentTarget.valueAsNumber)}/></label>
}

export function SiteSettings({site,apply}:{site:SitePlan;apply:(site:SitePlan)=>void}){
  const [draft,setDraft]=useState(site)
  const original=siteSpans(site)
  const originalFrontage=Math.round(original.frontage*100)/100
  const originalDepth=Math.round(original.depth*100)/100
  const [frontage,setFrontage]=useState(originalFrontage)
  const [depth,setDepth]=useState(originalDepth)
  const [error,setError]=useState('')
  const change=(patch:Partial<SitePlan>)=>setDraft(s=>({...s,...patch}))
  return <form className="dialog-body" onSubmit={event=>{
    event.preventDefault()
    try{
      const changed=frontage!==originalFrontage||depth!==originalDepth
      apply(changed?resizeSite(draft,frontage,depth):draft)
    }catch(e){setError(e instanceof Error?e.message:'Could not apply site settings.')}
  }}>
    <p className="muted">Provisional property geometry. Dimension changes move the parcel boundary and roadside elements. Facility locations are checked against the updated layout.</p>
    <div className="master-grid">
      <Numeric label="Road frontage (ft)" value={frontage} change={setFrontage} step={.01}/>
      <Numeric label="Mean property depth (ft)" value={depth} change={setDepth} step={.01}/>
      <Numeric label="Road width (ft)" value={draft.roadWidth} change={roadWidth=>change({roadWidth})}/>
      <Numeric label="Road elevation (ft)" value={draft.roadElevation} change={roadElevation=>change({roadElevation})}/>
      <Numeric label="Ground elevation (ft)" value={draft.groundElevation} change={groundElevation=>change({groundElevation})}/>
      <Numeric label="North bearing (degrees)" value={draft.northBearing} change={northBearing=>change({northBearing})}/>
      <Numeric label="Commercial allocation (%)" value={draft.farmShare} change={farmShare=>change({farmShare})}/>
    </div>
    <h3>Boundary corners</h3>
    <div className="master-grid">{draft.corners.map((p,i)=>['x','z'].map(axis=><Numeric key={i+axis} step={.01}
      label={`${['Upper left','Upper right','Lower right','Lower left'][i]} ${axis.toUpperCase()} (ft)`}
      value={p[axis as 'x'|'z']} change={value=>{
        const corners=structuredClone(draft.corners)
        corners[i][axis as 'x'|'z']=value
        change({corners})
      }}/>))}</div>
    <p>Current polygon area <strong>{number(polygonArea(site.corners))} ft²</strong></p>
    {error&&<p role="alert" className="master-error">{error}</p>}
    <button className="button primary" type="submit">Apply site settings</button>
  </form>
}

export function Agriculture({farm,select}:{farm:Farm;select:(id:string)=>void}){
  if(!farm.site)return null
  const land=siteZones(farm.site)
  const plots=farm.objects.filter(o=>o.kind==='crop')
  const estimates=plots.flatMap(plot=>{
    if(!plot.yieldPerCut||!plot.cutsPerYear||!plot.dryMatterPercent)return []
    const fresh=plot.width*plot.length*.3048**2*plot.yieldPerCut*plot.cutsPerYear
    return [{id:plot.id,fresh,dry:fresh*plot.dryMatterPercent/100}]
  })
  const dry=estimates.reduce((total,estimate)=>total+estimate.dry,0)
  const adults=farm.objects.reduce((total,o)=>o.kind==='pen'?total+(o.count??0):total,0)
  const planningNeed=adults*1.1*365
  return <div className="dialog-body">
    <article className="summary-grid"><div><small>Fodder parcel</small><strong>{number(land.fodderArea)} ft²</strong></div>
      <div><small>Planting footprints</small><strong>{number(plots.reduce((total,p)=>total+p.width*p.length,0))} ft²</strong></div>
      <div><small>Candidate plots</small><strong>{plots.length}</strong></div></article>
    {plots.map(p=><article className="finding review" key={p.id}><div><strong>{p.name}</strong><p>{number(p.width*p.length)} ft² · {p.rowSpacing} ft rows · {p.irrigation??'Irrigation pending'}</p><p>{seasonByCrop[p.crop??'']}</p>{estimates.filter(estimate=>estimate.id===p.id).map(estimate=><p key={estimate.id}>{number(estimate.fresh)} kg fresh/year · {number(estimate.dry)} kg dry matter/year</p>)}</div><button className="button" onClick={()=>select(p.id)}>Inspect</button></article>)}
    {estimates.length>0&&planningNeed>0&&<p>Plots with supplied assumptions yield {number(dry)} kg of estimated dry matter per year, or {number(dry/planningNeed*100)}% of the current goat dry-fodder planning allowance. Verify usable yield, losses and ration suitability.</p>}
    <p className="muted">Enter local fresh yield per cut, cuts per year and dry-matter percentage in a crop's inspector to estimate harvest and feed contribution.</p>
  </div>
}

export function VehicleControls({plan,exit,progress,playing,play,pause,reset,select,close,yard}:{plan:VehiclePlan;exit?:ReturnType<typeof forwardExitScreen>;progress:number;playing:boolean;play:()=>void;pause:()=>void;reset:()=>void;select:(id:string)=>void;close:()=>void;yard?:{mode:YardMode;cleared:boolean;setMode:(mode:YardMode)=>void;setCleared:(value:boolean)=>void}}){
  const blocked=!!plan.problem&&progress>=plan.stop
  return <section className="vehicle-panel" aria-label="Vehicle simulation">
    <header><div><strong>Pickup route</strong><small>{blocked?'Stopped at obstruction':progress>=1?'Route complete':plan.pose(progress).phase}</small></div><button className="button" onClick={close}>Close</button></header>
    {yard&&<div className="yard-controls"><label>Courtyard operating mode <select aria-label="Courtyard operating mode" value={yard.mode} onChange={e=>yard.setMode(e.target.value as YardMode)}>{yardModes.map(mode=><option key={mode}>{mode}</option>)}</select></label>
      {yard.mode===yardModes[0]?<small>Exercise enabled · vehicle access closed. After delivery, remove barriers and clean and disinfect before releasing animals.</small>:<label className="check-field"><input type="checkbox" checked={yard.cleared} onChange={e=>yard.setCleared(e.target.checked)}/> Animals secured and yard clear</label>}
      {yard.mode===yardModes[1]&&<small>Use the temporary separator and supervised loading interface.</small>}
      {yard.mode===yardModes[2]&&<small>Unload at the shared feed stop. Clear the pickup before releasing animals.</small>}
    </div>}
    <progress max="1" value={progress} aria-label="Pickup route progress"/>
    <div className="vehicle-actions">
      <button className="button primary" disabled={blocked||!!yard&&(yard.mode===yardModes[0]||!yard.cleared)} onClick={playing?pause:play}>{playing?'Pause':'Play'}</button>
      <button className="button" onClick={reset}>Reset</button>
      <button className="button" onClick={()=>select(plan.vehicle.id)}>Dimensions</button>
    </div>
    {plan.problem&&<p className="master-error">Clearance conflict · {plan.problem.obstruction}</p>}
    {plan.issues.map(issue=><p key={issue} className="master-error">{issue}</p>)}
    {exit&&<details><summary>Forward-exit alternatives</summary><p>Screened circular sweep {number(exit.outsideDiameter)} ft across. The court's short side is {number(exit.courtWidth)} ft.</p>
      <p>Review a verified internal multi-point bay, a smaller suitable pickup, or a separate turnaround on additional land.</p></details>}
    <p>{roadRouteReview}</p>
  </section>
}

export function siteLabel(farm:Farm){
  if(!farm.site)return '120 × 60 ft site'
  if(farm.designId==='v2.1'||farm.designId==='v2.2'||farm.designId==='v3.0'){
    const {frontage,depth}=siteSpans(farm.site)
    return `${number(frontage)} ft frontage · ${number(depth)} ft depth`
  }
  const b=bounds(farm.site.corners)
  return `${number(b.east-b.west)} × ${number(b.south-b.north)} ft bounds`
}
