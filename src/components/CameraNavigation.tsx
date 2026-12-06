import {useEffect,useState,type RefObject} from 'react'
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,ChevronDown,Compass,Footprints,Minus,Plus,RotateCcw,RotateCw} from 'lucide-react'
import {exteriorViews,facilityViews,orbitActions,walkActions,walkStarts,type CameraAction,type CameraInput,type CameraMode,type WalkStart} from '../scene/settings'

const Keys:Partial<Record<string,CameraAction>>={
  KeyW:'Move forward',KeyS:'Move backward',KeyA:'Move left',KeyD:'Move right',
  ArrowLeft:'Turn left',ArrowRight:'Turn right',ArrowUp:'Look up',ArrowDown:'Look down',
}
type Input=RefObject<CameraInput>

function hold(input:Input,key:string,action:CameraAction){
  if(input.current.held.has(key))return
  input.current.pulses.push(action)
  input.current.held.set(key,{action,since:performance.now()})
}
export function clearCameraInput(input:Input){
  input.current.held.clear()
  input.current.pulses.length=0
}
export function useWalkKeys(input:Input,walking:boolean,shortcutBlocked:boolean){
  useEffect(()=>{
    const keydown=(event:KeyboardEvent)=>{
      if(!walking||shortcutBlocked||event.ctrlKey||event.altKey||event.metaKey)return
      if(event.target instanceof HTMLElement&&event.target.closest('input, textarea, select, [contenteditable]'))return
      const action=Keys[event.code]
      if(!action)return
      event.preventDefault()
      if(!event.repeat)hold(input,event.code,action)
    }
    const keyup=(event:KeyboardEvent)=>{input.current.held.delete(event.code)}
    const release=()=>clearCameraInput(input)
    window.addEventListener('keydown',keydown)
    window.addEventListener('keyup',keyup)
    window.addEventListener('blur',release)
    return ()=>{
      window.removeEventListener('keydown',keydown)
      window.removeEventListener('keyup',keyup)
      window.removeEventListener('blur',release)
      release()
    }
  },[input,walking,shortcutBlocked])
}

const icons=[RotateCw,RotateCcw,ArrowUp,ArrowDown,ArrowLeft,ArrowRight,ArrowUp,ArrowDown,Plus,Minus] as const
const walkIcons=[ArrowUp,ArrowDown,ArrowLeft,ArrowRight,RotateCcw,RotateCw,ArrowUp,ArrowDown] as const
function Movement({actions,input,walking,onMotion}:{actions:readonly CameraAction[];input:Input;walking?:boolean;onMotion:()=>void}){
  useEffect(()=>()=>clearCameraInput(input),[input])
  return <div className="viewer-movement">
    {actions.map((action,i)=>{
      const Icon=(walking?walkIcons:icons)[i]
      const release=(pointer:number)=>input.current.held.delete('pointer-'+pointer)
      return <button type="button" className="button" key={action} onPointerDown={e=>{
        if(e.button!==0)return
        e.currentTarget.setPointerCapture(e.pointerId)
        onMotion()
        hold(input,'pointer-'+e.pointerId,action)
      }} onPointerUp={e=>release(e.pointerId)} onPointerCancel={e=>release(e.pointerId)} onLostPointerCapture={e=>release(e.pointerId)} onClick={e=>{
        if(e.detail!==0)return
        onMotion()
        input.current.pulses.push(action)
      }}><Icon size={15} aria-hidden="true"/><span>{action}</span></button>
    })}
  </div>
}

type Props={
  input:Input;available:ReadonlySet<string>;walking:WalkStart|null;open:boolean;setOpen:(open:boolean)=>void;
  view:(mode:CameraMode)=>void; mode:CameraMode;reset:()=>void;walk:(start:WalkStart)=>void;endWalk:()=>void;
  startTour:()=>void;tourAvailable:boolean;onMotion:()=>void;embedded?:boolean;startTab?:'views'|'walk';
}
export default function CameraNavigation({input,available,walking,open,setOpen,view,mode,reset,walk,endWalk,startTour,tourAvailable,onMotion,embedded=false,startTab='views'}:Props){
  const [tab,setTab]=useState<'views'|'interiors'|'move'|'walk'>(startTab)
  const [start,setStart]=useState('ENTRY-001:entry')
  const starts=walkStarts.filter(place=>available.has(place.id))
  const activeTab=walking?'walk':tab
  const defaultStart=starts.find(item=>item.id+':'+item.floor===start)??starts[0]
  return <section className="viewer-navigation" aria-label="Camera navigation">
    {!embedded&&<button type="button" className="button viewer-navigation-toggle" aria-expanded={open} aria-controls="viewer-camera-panel" onClick={()=>setOpen(!open)}>
      <Compass size={17} aria-hidden="true"/><span>Camera navigation</span><ChevronDown size={14} aria-hidden="true"/>
    </button>}
    {open&&<div className="viewer-camera-panel" id="viewer-camera-panel" data-label-obstacle>
      <div className="viewer-camera-tabs" aria-label="Navigation controls">
        <button className="button" aria-pressed={activeTab==='views'} onClick={()=>{endWalk();setTab('views')}}>Exterior</button>
        <button className="button" aria-pressed={activeTab==='interiors'} onClick={()=>{endWalk();setTab('interiors')}}>Interiors</button>
        <button className="button" aria-pressed={activeTab==='move'} onClick={()=>{endWalk();setTab('move')}}>Move camera</button>
        <button className="button" aria-pressed={activeTab==='walk'} onClick={()=>setTab('walk')}>Walkthrough</button>
      </div>
      <div className="viewer-camera-scroll">
        {activeTab==='views'&&<>
          <div className="viewer-view-grid">
            {exteriorViews.map(([label,destination])=><button key={label} className="button" aria-pressed={mode===destination} onClick={()=>view(destination)}>{label}</button>)}
            <button className="button" onClick={reset}>Reset camera</button>
          </div>
        </>}
        {activeTab==='interiors'&&<>
          <div className="viewer-view-grid">
            {facilityViews.filter(item=>available.has(item.id)).map(item=><button key={item.mode} className="button" aria-pressed={mode===item.mode} onClick={()=>view(item.mode)}>{item.name}</button>)}
          </div>
        </>}
        {activeTab==='move'&&<>
          <Movement input={input} actions={orbitActions} onMotion={onMotion}/>
          <button className="button viewer-reset" onClick={reset}>Reset camera</button>
        </>}
        {activeTab==='walk'&&<>
          <label className="viewer-walk-start">Starting point
            <select aria-label="Walkthrough starting point" value={defaultStart?defaultStart.id+':'+defaultStart.floor:''} onChange={e=>setStart(e.target.value)}>
              {starts.map(item=><option value={item.id+':'+item.floor} key={item.id+':'+item.floor}>{item.name}</option>)}
            </select>
          </label>
          <div className="viewer-walk-actions">
            <button className="button primary" disabled={!defaultStart} onClick={()=>{if(defaultStart)walk(defaultStart)}}><Footprints size={15}/>{walking?'Go to starting point':'Enter walkthrough'}</button>
            {walking&&<button className="button" onClick={endWalk}>Exit walkthrough</button>}
          </div>
          {walking&&<><Movement input={input} walking actions={walkActions} onMotion={onMotion}/>
            <small className="viewer-key-hint">WASD to move. Arrow keys to turn and look.</small></>}
        </>}
      </div>
      {tourAvailable&&<button className="button primary viewer-tour-start" onClick={startTour}>Start Farm Tour</button>}
    </div>}
  </section>
}
