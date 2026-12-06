import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Pause,Play,RotateCcw,SkipBack,SkipForward,Square} from 'lucide-react'
import {farmTour,type CameraMode} from '../scene/settings'

const secondsPerStop=5.5
const flightSeconds=1.15
const motionPreference=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches
type Launch=(mode:CameraMode,facilityId?:string,duration?:number)=>void

export function useFarmTour(launch:Launch){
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
  useLayoutEffect(()=>{nextRef.current=go})

  useEffect(()=>{
    if(!state?.playing)return
    let last=performance.now()
    const tick=window.setInterval(()=>{
      const now=performance.now()
      elapsed.current+=(now-last)*speed/1000
      last=now
      if(elapsed.current<secondsPerStop)return
      window.clearInterval(tick)
      if(state.index===farmTour.length-1){setState({...state,playing:false});return}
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

export default function FarmTour({tour}:{tour:ReturnType<typeof useFarmTour>}){
  if(!tour.state)return null
  const {index,playing}=tour.state
  return <section className="viewer-tour" aria-label="Farm tour controls" data-label-obstacle>
    <div className="viewer-tour-heading" aria-live="polite"><small>{index+1} / {farmTour.length}</small><strong>{farmTour[index].name}</strong></div>
    <div className="viewer-tour-buttons">
      <button className="button" aria-label="Previous stop" title="Previous stop" disabled={index===0} onClick={tour.previous}><SkipBack size={16}/></button>
      <button className="button primary" aria-label={playing?'Pause tour':'Play tour'} title={playing?'Pause tour':'Play tour'} onClick={playing?tour.pause:tour.play}>{playing?<Pause size={16}/>:<Play size={16}/>}</button>
      <button className="button" aria-label="Next stop" title="Next stop" disabled={index===farmTour.length-1} onClick={tour.next}><SkipForward size={16}/></button>
      <button className="button" aria-label="Restart tour" title="Restart tour" onClick={tour.restart}><RotateCcw size={16}/></button>
      <button className="button" aria-label="Stop tour" title="Stop tour" onClick={tour.stop}><Square size={15}/></button>
      <label>Speed <select aria-label="Farm tour speed" value={tour.speed} onChange={e=>tour.setSpeed(Number(e.target.value))}>
        {[.5,.75,1,1.5,2].map(speed=><option key={speed} value={speed}>{speed}×</option>)}
      </select></label>
    </div>
  </section>
}
