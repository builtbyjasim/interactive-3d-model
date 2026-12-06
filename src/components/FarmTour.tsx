import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Pause,Play,RotateCcw,SkipBack,SkipForward,Square} from 'lucide-react'
import {farmTour,type CameraMode} from '../scene/settings'

const secondsPerStop=5.5
const flightSeconds=1.15
const motionPreference=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches
type Launch=(mode:CameraMode,facilityId?:string,duration?:number)=>void

export function useFarmTour(launch:Launch,completed?:()=>void){
  const [state,setState]=useState<{index:number;playing:boolean}|null>(null)
  const [speed,setSpeed]=useState(1)
  const [frozen,setFrozen]=useState(false)
  const elapsed=useRef(0)
  const go=(index:number,playing:boolean)=>{
    const stop=farmTour[index]
    elapsed.current=0
    setFrozen(false)
    setState({index,playing})
    launch(stop.mode,stop.id,motionPreference()?0:flightSeconds/speed)
  }
  const nextRef=useRef(go)
  const onComplete=useRef(completed)
  useLayoutEffect(()=>{nextRef.current=go;onComplete.current=completed})

  useEffect(()=>{
    if(!state?.playing)return
    let last=performance.now()
    const tick=window.setInterval(()=>{
      const now=performance.now()
      if(!document.hidden)elapsed.current+=Math.min(now-last,180)*speed/1000
      last=now
      if(elapsed.current<secondsPerStop)return
      window.clearInterval(tick)
      if(state.index===farmTour.length-1){setState(onComplete.current?null:{...state,playing:false});onComplete.current?.();return}
      nextRef.current(state.index+1,true)
    },80)
    return ()=>window.clearInterval(tick)
  },[state,speed])

  return {
    state,speed,setSpeed,frozen,
    start:()=>go(0,true),
    restart:()=>go(0,true),
    stop:()=>{setState(null);setFrozen(true);elapsed.current=0},
    dismiss:()=>{setState(null);setFrozen(false);elapsed.current=0},
    pause:()=>{if(state){setState({...state,playing:false});setFrozen(true)}},
    play:()=>{if(state){
      if(state.index===farmTour.length-1&&elapsed.current>=secondsPerStop)go(0,true)
      else{setState({...state,playing:true});setFrozen(false)}
    }},
    next:()=>{if(state&&state.index<farmTour.length-1)go(state.index+1,state.playing)},
    previous:()=>{if(state&&state.index>0)go(state.index-1,state.playing)},
  }
}

const descriptions=[
  'The complete farm and its two roadside parcels.',
  'The commercial access from the main road.',
  'Five plots support a phased fodder plan.',
  'The wider wing spans the rear boundary.',
  'An elevated aisle connects the modular goat pens.',
  'The second wing meets the first at the corner.',
  'Desi chicken enclosures sit under the sealed deck.',
  'One yard serves exercise and scheduled loading.',
  'Separate warehouses hold dry and bagged feed.',
  'A covered resting area beside the shared yard.',
  'One room serves site management and the caretaker.',
  'A separate tower supplies the farm water network.',
  'A shared building contains two isolated compartments.',
  'Bays and tanks collect and separate waste streams.',
  'The full reverse-L layout and fodder parcel.',
] as const

export default function FarmTour({tour,compact=false,stop=tour.stop}:{tour:ReturnType<typeof useFarmTour>;compact?:boolean;stop?:()=>void}){
  if(!tour.state)return null
  const {index,playing}=tour.state
  return <section className={`viewer-tour${compact?' studio-tour':''}`} aria-label="Farm tour controls" data-label-obstacle>
    <div className="viewer-tour-heading" aria-live="polite"><small>{index+1} / {farmTour.length}</small><strong>{farmTour[index].name}</strong></div>
    {compact&&<><p className="studio-tour-description">{descriptions[index]}</p><progress aria-label="Farm tour progress" value={index+1} max={farmTour.length}/></>}
    <div className="viewer-tour-buttons">
      <button className="button" aria-label="Previous stop" title="Previous stop" disabled={index===0} onClick={tour.previous}><SkipBack size={16}/></button>
      <button className="button primary" aria-label={playing?'Pause tour':'Play tour'} title={playing?'Pause tour':'Play tour'} onClick={playing?tour.pause:tour.play}>{playing?<Pause size={16}/>:<Play size={16}/>}</button>
      <button className="button" aria-label="Next stop" title="Next stop" disabled={index===farmTour.length-1} onClick={tour.next}><SkipForward size={16}/></button>
      {!compact&&<button className="button" aria-label="Restart tour" title="Restart tour" onClick={tour.restart}><RotateCcw size={16}/></button>}
      <button className="button" aria-label="Stop tour" title="Stop tour" onClick={stop}><Square size={15}/></button>
      <label>Speed <select aria-label="Farm tour speed" value={tour.speed} onChange={e=>tour.setSpeed(Number(e.target.value))}>
        {[.5,.75,1,1.5,2].map(speed=><option key={speed} value={speed}>{speed}×</option>)}
      </select></label>
    </div>
  </section>
}
