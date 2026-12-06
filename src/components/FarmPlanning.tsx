import {useState} from 'react'
import {farmPlanning,planningDefaults,validatePlanning,type FarmPlanning as Inputs} from '../data/planning'
import {wastePlan} from '../data/waste'
import {byId} from '../data/model'
import {polygonArea} from '../data/site'
import {footprintCorners,objectFootprint} from '../validation/footprints'
import {clipped,landUse} from '../validation/landUse'
import type {Farm} from '../types/farm'
import {number} from '../utils/measure'

export const yardModes=['Normal Farm Mode','Animal Transport Mode','Feed Delivery Mode'] as const
export type YardMode=typeof yardModes[number]

const inputGroups:readonly [string,readonly [keyof Inputs,string][]][]=[
  ['Livestock and space', [['currentGoats','Current male goats'],['targetGoats','Planned male goats'],['chickens','Current chickens'],
    ['activePens','Active pen modules'],['indoorM2','Covered area per goat (m²)'],['outdoorM2','Outdoor area per goat (m²)']]],
  ['Water and pressure', [['tankL','Nominal tank storage (L)'],['goatWaterL','Goat demand (L/head/day)'],['chickenWaterL','Chicken demand (L/head/day)'],
    ['domesticL','Domestic demand (L/day)'],['cleaningL','Cleaning demand (L/day)'],['backupDays','Backup storage (days)'],
    ['minWaterDepthFt','Minimum water depth above tank base (ft)'],['requiredKPa','Required outlet pressure (kPa)'],['lossKPa','Estimated pipe losses (kPa)']]],
  ['Dry fodder', [['dryKgPerGoat','Dry feed (kg/goat/day)'],['bulkKgM3','Bale bulk density (kg/m³)'],['stackFt','Usable stack height (ft)'],['usablePercent','Usable floor area (%)']]],
]
const ft=(v:number)=>`${number(v)} ft²`

export function FarmPlanning({farm,save}:{farm:Farm;save:(input:Inputs)=>void}){
  const [draft,setDraft]=useState({...planningDefaults,...farm.planning})
  const [error,setError]=useState('')
  const plan=farmPlanning(farm)
  const waste=wastePlan(farm)
  const use=landUse(farm)
  const object=(id:string)=>farm.objects.find(o=>o.id===id)
  const map=byId(farm)
  const a=map.get('SHED-001'),b=map.get('SHED-001-B')
  const overlap=a&&b?polygonArea(clipped(footprintCorners(objectFootprint(a,map)),footprintCorners(objectFootprint(b,map)))):0
  const schedule=['SHED-001','SHED-001-B','GOAT-YARD-001','SUN-SHELTER-001','FEED-DRY-001','FEED-GOAT-001','WASTE-STATION-001',
    'HEALTH-001','OWNER-ROOM-001','TANK-TOWER-001','BATH-001','BIKE-PARK-001','RAMP-001','STAIRS-001','ACCESS-001','WORKER-ACCESS-001']
  return <div className="dialog-body">
    <dl className="data-list zone-list">
      <div><dt>Current / planned goats</dt><dd>{plan.p.currentGoats} / {plan.p.targetGoats}</dd></div>
      <div><dt>Active / empty pens</dt><dd>{plan.activeCount} / {plan.pens.length-plan.activeCount}</dd></div>
      <div><dt>Average goats per active pen</dt><dd>{plan.activeCount?number(plan.p.currentGoats/plan.activeCount):'No active modules'}</dd></div>
      <div><dt>Usable goat pen area</dt><dd>{ft(plan.modelIndoor)} total · {ft(plan.activeIndoor)} active</dd></div>
      <div><dt>Indoor screen</dt><dd>{plan.indoorLimit} goats overall · {plan.activeLimit} in active modules</dd></div>
      <div><dt>Outdoor screen</dt><dd>{plan.outdoorLimit} goats · {ft(plan.yard)}</dd></div>
      <div><dt>Usable poultry enclosure area</dt><dd>{ft(plan.lower)}</dd></div>
      <div><dt>Dry fodder · 30 day demand / storage</dt><dd>{number(plan.dryDemand)} / {number(plan.dryStorage)} kg</dd></div>
      <div><dt>Daily clean water</dt><dd>{plan.dailyWater===undefined?'Awaiting demand inputs':`${number(plan.dailyWater)} L/day`}</dd></div>
      <div><dt>Backup water / nominal tank</dt><dd>{plan.stageWater===undefined?'Pending':`${number(plan.stageWater)} L`} / {number(plan.p.tankL)} L</dd></div>
      <div><dt>Minimum platform / modeled platform</dt><dd>{plan.minPlatformFt===undefined?'Pending pressure inputs':`${number(plan.minPlatformFt)} ft`} / {number(plan.tankPlatform)} ft</dd></div>
      {waste?.outputs.map(row=><div key={row.id}><dt>{row.name} generation</dt><dd>{row.daily===undefined?'Awaiting waste assumptions':`${number(row.daily)} ${row.unit}/day`}</dd></div>)}
    </dl>
    <p className="muted">Area and pressure screens are planning estimates. Confirm occupancy, water rates and pipe losses with the relevant specialists. Irrigation has its own control and is excluded from the stock and domestic tank estimate.</p>
    <form className="revision-form" onSubmit={e=>{
      e.preventDefault()
      try{validatePlanning(draft);if(draft.activePens>plan.pens.length)throw Error('Active pens exceed the number of pen modules.');save(draft);setError('')}
      catch(error){setError(error instanceof Error?error.message:'Invalid planning inputs.')}
    }}>
      {inputGroups.map(([group,fields])=><fieldset key={group}><legend>{group}</legend><div className="master-grid">{fields.map(([key,label])=>
        <label className="property-field" key={key}><span>{label}</span><input aria-label={label} type="number" min="0" step="any" required value={draft[key]} onChange={e=>setDraft(old=>({...old,[key]:e.target.value===''?'':e.target.valueAsNumber}))}/></label>
      )}</div></fieldset>)}
      {error&&<p role="alert" className="master-error">{error}</p>}
      <button className="button primary" type="submit">Apply planning inputs</button>
    </form>
    <details><summary>Facility area schedule</summary><dl className="data-list zone-list">
      {schedule.flatMap(id=>{const o=object(id);return o?[<div key={id}><dt>{o.name}</dt><dd>{number(o.width)} × {number(o.length)} ft · {ft(o.width*o.length)}</dd></div>]:[]})}
      {a&&b&&<><div><dt>Shared corner plan overlap</dt><dd>{ft(overlap)}</dd></div><div><dt>Combined two-wing footprint</dt><dd>{ft(a.width*a.length+b.width*b.length-overlap)}</dd></div></>}
      {use&&<div><dt>Commercial land unallocated by modeled footprints</dt><dd>{ft(use.unallocated)}</dd></div>}
    </dl></details>
    <details><summary>Construction phases and concept quantities</summary><dl className="data-list zone-list">
      <div><dt>Phase 1 · startup</dt><dd>Shell, occupied pens, feed stores, staff room, washroom, water, waste and health separation</dd></div>
      <div><dt>Phase 2 · fit-out</dt><dd>{plan.pens.length-plan.activeCount} spare pen modules, added outlets, equipment and backup storage</dd></div>
      <div><dt>Phase 3 · additional land</dt><dd>Extra housing, utilities and optional owner accommodation</dd></div>
      <div><dt>Modeled shed roof sheets · plan area</dt><dd>{ft(farm.objects.filter(o=>o.kind==='roof'&&o.parentId?.startsWith('SHED-')).reduce((sum,o)=>sum+o.width*o.length,0))}</dd></div>
      <div><dt>Modeled livestock columns</dt><dd>{farm.objects.filter(o=>o.kind==='frame'&&o.variant==='column'&&o.zone==='Livestock housing').length}</dd></div>
    </dl><p className="muted">The ₹10 lakh target needs engineered member sizes, foundation quantities, supplier rates and labour quotes.</p></details>
  </div>
}
