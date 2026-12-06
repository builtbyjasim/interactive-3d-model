import type {Farm} from '../types/farm'

export const planningDefaults={
  currentGoats:0,targetGoats:100,chickens:0,activePens:0,indoorM2:2,outdoorM2:4,
  goatWaterL:0,chickenWaterL:0,domesticL:0,cleaningL:0,backupDays:1,tankL:3000,
  dryKgPerGoat:1.1,bulkKgM3:100,stackFt:5,usablePercent:50,
  minWaterDepthFt:0,requiredKPa:0,lossKPa:0,
}
export type FarmPlanning=typeof planningDefaults
export function validatePlanning(input:unknown){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid farm planning inputs.')
  const integral=['currentGoats','targetGoats','chickens','activePens']
  for(const [key,value] of Object.entries(input)){
    if(!Object.hasOwn(planningDefaults,key)||typeof value!=='number'||!Number.isFinite(value)||value<0||value>100000||integral.includes(key)&&!Number.isInteger(value))throw Error('Use finite, non-negative planning inputs and whole headcounts.')
  }
  const p={...planningDefaults,...input}
  if(p.currentGoats>p.targetGoats||!p.indoorM2||!p.outdoorM2||!p.backupDays||p.usablePercent>100)throw Error('Check headcounts, area benchmarks, backup days and usable storage percentage.')
}
const area=(o:{width:number;length:number}|undefined)=>o?o.width*o.length:0
export function farmPlanning(farm:Farm){
  const p={...planningDefaults,...farm.planning}
  const get=(id:string)=>farm.objects.find(o=>o.id===id)
  const pens=farm.objects.filter(o=>o.kind==='pen'&&/^GOAT-PEN-/.test(o.id))
  const usablePens=pens.map(o=>Math.max(0,area(o)-o.width*.72*.62-3))
  const activeCount=Math.min(p.activePens,pens.length)
  const modelIndoor=usablePens.reduce((a,b)=>a+b,0)
  const activeIndoor=usablePens.slice(0,activeCount).reduce((a,b)=>a+b,0)
  const yard=area(get('GOAT-YARD-001'))
  const lower=farm.objects.filter(o=>o.kind==='chicken'&&o.id.startsWith('CHICKEN-ZONE-')).reduce((sum,o)=>sum+area(o)*.70,0)
  const dailyWater=(p.currentGoats&&!p.goatWaterL||p.chickens&&!p.chickenWaterL||!(p.domesticL||p.cleaningL||p.goatWaterL||p.chickenWaterL))?undefined:
    p.currentGoats*p.goatWaterL+p.chickens*p.chickenWaterL+p.domesticL+p.cleaningL
  const highestDrinkerFt=Math.max(0,...pens.map(o=>o.elevation+1.25))
  const tank=get('WATER-TANK-001')
  const ground=farm.site?.groundElevation??0
  const minPlatformFt=p.requiredKPa?highestDrinkerFt+(p.requiredKPa+p.lossKPa)/2.989-p.minWaterDepthFt:undefined
  const stageWater=dailyWater===undefined?undefined:dailyWater*p.backupDays
  const dryDemand=p.currentGoats*p.dryKgPerGoat*30
  return {p,pens,activeCount,modelIndoor,activeIndoor,yard,lower,dailyWater,stageWater,minPlatformFt,tankPlatform:(tank?.elevation??ground)-ground,
    indoorLimit:usablePens.reduce((sum,a)=>sum+Math.floor(a*.3048**2/p.indoorM2),0),
    activeLimit:usablePens.slice(0,activeCount).reduce((sum,a)=>sum+Math.floor(a*.3048**2/p.indoorM2),0),
    outdoorLimit:Math.floor(yard*.3048**2/p.outdoorM2),dryDemand,
    dryStorage:area(get('FEED-DRY-001'))*p.usablePercent/100*p.stackFt*.3048**3*p.bulkKgM3}
}
