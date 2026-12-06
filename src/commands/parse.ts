import {library, type LibraryKind} from '../editor/operations'
import {materials, type Object3} from '../types/farm'
import {parseFeet} from '../utils/measure'
export type Command = { action:'update';patch:Partial<Object3> } | {action:'add';kind:LibraryKind} | {action:'duplicate'|'remove'|'reset'}
export function parseCommand(text:string, selected?:Object3, parentRotation=0):Command {
  const input=text.trim().toLowerCase().replace(/[.!]$/,'')
  const add=input.match(/^add\s+(?:(?:a|an|another)\s+)?(?:goat\s+)?(.+)$/)
  if(add) {
    const names:Record<string,LibraryKind>={'safety mesh':'mesh','chicken enclosure':'chicken','water tank':'tank','roof panel':'roof','steel column':'frame','feed store':'store','animal ramp':'ramp'}
    const kind=names[add[1]]??add[1]
    if(Object.hasOwn(library,kind)) return {action:'add',kind:kind as LibraryKind}
  }
  if(!selected) throw Error('Select a component, or use “Add a pen”.')
  const update=(patch:Partial<Object3>):Command=>({action:'update',patch})
  const size=input.match(/^(increase|decrease|set|resize)\s+(width|length|height|elevation)\s+(by|to)\s+(.+)$/)
  if(size) {
    const n=parseFeet(size[4]), key=size[2] as 'width'|'length'|'height'|'elevation'
    if(n!==undefined) return update({[key]:size[3]==='to'?n:selected[key]+(size[1]==='decrease'?-n:n)})
  }
  const move=input.match(/^move\s+(.+?)\s+(north|south|east|west|up|down)$/)
  if(move) {
    const n=parseFeet(move[1])
    const dir=move[2]
    if(n!==undefined && n>0) {
      if(dir==='up'||dir==='down') return update({elevation:selected.elevation+(dir==='up'?n:-n)})
      const a=parentRotation*Math.PI/180
      const dx=dir==='east'?n:dir==='west'?-n:0
      const dz=dir==='south'?n:dir==='north'?-n:0
      return update({x:selected.x+dx*Math.cos(a)-dz*Math.sin(a),z:selected.z+dx*Math.sin(a)+dz*Math.cos(a)})
    }
  }
  const rotate=input.match(/^rotate(?:\s+(by|to))?\s+(-?\d+(?:\.\d+)?)\s*(?:degrees?|°)?$/)
  if(rotate) return update({rotation:Number(rotate[2])+(rotate[1]==='to'?0:selected.rotation)})
  const material=input.match(/^(?:change|set) material to (.+)$/)
  if(material) {
    const name=materials.find(m=>m.toLowerCase()===material[1])
    if(name) return update({material:name})
  }
  const color=input.match(/^(?:change|set) colou?r to (#[\da-f]{6})$/)
  if(color) return update({color:color[1]})
  if(/^(hide|show)(?: (?:this|selected)(?: object| component)?)?$/.test(input)) return update({visible:input.startsWith('show')})
  if(/^duplicate(?: (?:this|selected)(?: object| component| pen)?)?$/.test(input)) return {action:'duplicate'}
  if(/^(?:delete|remove)(?: (?:this|selected)(?: object| component| pen)?)?$/.test(input)) return {action:'remove'}
  if(/^reset(?: (?:this|selected)(?: object| component| pen)?)?$/.test(input)) return {action:'reset'}
  throw Error('Try “Increase width by 5 feet”, “Move 3 ft north”, or copy this request for Codex.')
}
