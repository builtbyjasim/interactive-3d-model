import {planningDefaults} from './planning'
import {wasteAssumptionKeys,type Farm,type WasteAssumptions} from '../types/farm'

export const stationId='WASTE-STATION-001'
export const wasteReservation=564
const stationBays=[
  {name:'Goat dung storage',ids:['GOAT-DUNG-BAY-001'],target:120},
  {name:'Chicken litter storage',ids:['CHICKEN-LITTER-BAY-001'],target:80},
  {name:'Compost and curing',ids:['COMPOST-001','CURING-BAY-001'],target:200},
  {name:'Covered urine tank',ids:['URINE-001'],target:64},
  {name:'Cleaning and handling',ids:['WASH-001','WASTE-AISLE-001'],target:100},
]

export const wasteFields:readonly {key:keyof WasteAssumptions;label:string;max:number}[]=[
  {key:'goatSolidsKg',label:'Goat solids (kg per goat per day)',max:20},
  {key:'goatUrineL',label:'Goat urine (L per goat per day)',max:30},
  {key:'chickens',label:'Chicken count used for estimates',max:5000},
  {key:'chickenLitterKg',label:'Chicken litter (kg per bird per day)',max:5},
  {key:'dungBulkDensity',label:'Dung bulk density (kg/m³)',max:2000},
  {key:'litterBulkDensity',label:'Litter bulk density (kg/m³)',max:2000},
  {key:'fillPercent',label:'Usable fill (%)',max:100},
  {key:'intervalDays',label:'Planned collection interval (days)',max:365},
]

export function validateWasteAssumptions(value:unknown){
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Invalid waste planning assumptions.')
  const data=value as WasteAssumptions
  for(const key of Object.keys(data)){
    if(!wasteAssumptionKeys.includes(key as keyof WasteAssumptions))throw Error('Unknown waste assumption.')
  }
  for(const {key,max,label} of wasteFields){
    const limit=data[key]
    if(limit!==undefined&&(!Number.isFinite(limit)||limit<=0||limit>max||key==='chickens'&&!Number.isInteger(limit)))throw Error(`Enter a valid value for ${label} up to ${max}.`)
  }
}

export function wastePlan(farm:Farm){
  const map=new Map(farm.objects.map(o=>[o.id,o]))
  const station=map.get(stationId)
  if(!station)return
  const assumptions={...farm.wasteAssumptions}
  if(farm.designId==='v3.0')assumptions.chickens=farm.planning?.chickens??planningDefaults.chickens
  const area=station.width*station.length
  const rows=stationBays.map(row=>({...row,area:row.ids.reduce((sum,id)=>{
    const o=map.get(id)
    return sum+(o?o.width*o.length:0)
  },0)}))
  const fill=assumptions.fillPercent?assumptions.fillPercent/100:undefined
  const goats=farm.designId==='v3.0'?(farm.planning?.currentGoats??planningDefaults.currentGoats):farm.objects.filter(o=>o.kind==='pen').reduce((sum,o)=>sum+(o.count??0),0)
  const solids=(id:string,density:number|undefined)=>{
    const o=map.get(id)
    return o&&fill&&density?o.width*o.length*o.height*.3048**3*fill*density:undefined
  }
  const urine=map.get('URINE-001')
  const urineCapacity=urine&&fill?Math.PI*(Math.min(urine.width,urine.length)*.43)**2*Math.max(0,urine.height-.15)*.88*.3048**3*1000*fill:undefined
  const outputs=[
    {id:'GOAT-DUNG-BAY-001',name:'Goat dung',unit:'kg',capacity:solids('GOAT-DUNG-BAY-001',assumptions.dungBulkDensity),daily:assumptions.goatSolidsKg&&goats*assumptions.goatSolidsKg},
    {id:'CHICKEN-LITTER-BAY-001',name:'Chicken litter',unit:'kg',capacity:solids('CHICKEN-LITTER-BAY-001',assumptions.litterBulkDensity),daily:assumptions.chickens&&assumptions.chickenLitterKg&&assumptions.chickens*assumptions.chickenLitterKg},
    {id:'URINE-001',name:'Goat urine',unit:'L',capacity:urineCapacity,daily:assumptions.goatUrineL&&goats*assumptions.goatUrineL},
  ].map(row=>({...row,days:row.capacity!==undefined&&row.daily?row.capacity/row.daily:undefined}))
  return {area,rows,outputs,interval:assumptions.intervalDays,shortfall:Math.max(0,wasteReservation-area)}
}
