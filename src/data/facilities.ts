import {farmPlanning} from './planning'
import {wastePlan} from './waste'
import {number} from '../utils/measure'
import {polygonArea} from './site'
import type {Farm,Object3} from '../types/farm'
import {capacities} from '../validation/checks'

export const facilityArea=(object:Object3)=>object.polygon?polygonArea(object.polygon):object.width*object.length

export function facilityCapacities(farm:Farm){
  const capacity=capacities(farm)
  const result=new Map<string,string>()
  for(const object of farm.objects){
    if(object.kind==='pen'&&object.count)result.set(object.id,`${object.count} goats planned`)
    if(object.kind==='chicken'&&object.parentId==='SHED-001')result.set(object.id,`${Math.floor(facilityArea(object)*.70/4)} birds · floor-area screen`)
  }
  for(const id of ['SHED-001','FLOOR-001','GOAT-YARD-001'])result.set(id,`${capacity.headcount} goats planned`)
  result.set('FLOOR-002',`${capacity.chickenDraft} birds · floor-area screen`)
  if(farm.designId==='v3.0'){
    const plan=farmPlanning(farm)
    result.set('SHED-001',`${plan.pens.filter(o=>o.parentId==='SHED-001').length} modular pens`)
    result.set('SHED-001-B',`${plan.pens.filter(o=>o.parentId==='SHED-001-B').length} modular pens`)
    result.set('GOAT-YARD-001',`${plan.outdoorLimit} goats · area screen`)
    result.set('WATER-TANK-001',`${number(plan.p.tankL)} L nominal`)
    result.delete('FLOOR-001')
  }
  for(const item of wastePlan(farm)?.outputs??[])if(item.capacity!==undefined)result.set(item.id,`${number(item.capacity)} ${item.unit} usable storage`)
  return result
}
