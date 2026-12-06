import {version as appVersion} from '../package.json'
import CameraNavigation,{clearCameraInput,useWalkKeys} from './components/CameraNavigation'
import FarmTour,{useFarmTour} from './components/FarmTour'
import {FarmPlanning,yardModes,type YardMode} from './components/FarmPlanning'
import {farmPlanning} from './data/planning'
import type {Object3D} from 'three'
import {lazy,Suspense,useEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import {
  ArrowUpRight,Box,Check,ChevronDown,Clipboard,CloudRain,Command,Compass,Download,Focus,
  History,Layers3,MapPin,Maximize,Minimize,Minus,MousePointer2,Move,PanelLeft,PanelRight,Plus,Redo2,RotateCcw,
  RotateCw,Save,Scaling,ScanLine,Send,SlidersHorizontal,Snowflake,Sprout,Sun,TriangleAlert,Undo2,X
} from 'lucide-react'
import Explorer from './components/Explorer'
import Inspector from './components/Inspector'
import {Dialog,Exports,Revisions,Validation} from './components/Dialogs'
import {presets,type CameraInput,type CameraMode,type Preset,type WalkStart} from './scene/settings'
import type {CameraRequest,Inspection,Manipulation,RenderHandle} from './scene/Scene'
import {byId,descendants,importFarm,world} from './data/model'
import {repositoryVersions,designBaseline,refinedVersionId,reverseVersionId,verticalVersionId} from './data/versions'
import {rebuildSite} from './data/site'
import {vehiclePlan,routeId} from './data/vehicle'
import {Agriculture,SiteSettings,VehicleControls,siteLabel} from './components/MasterPlan'
import {duplicate,newObject,resetObject,updateObject,type LibraryKind} from './editor/operations'
import {parseCommand} from './commands/parse'
import {useWorkspace} from './store/workspace'
import {layers,type Layer,type Object3,type Quality,type Season,type Revision} from './types/farm'
import {context,copyText,download,json} from './utils/download'
import {facilityArea,facilityCapacities} from './data/facilities'
import {WasteCapacity,LabelControls,FacilityLabelOverlay} from './components/Facilities'
import type {LabelSettings} from './scene/FacilityLabels'
import {forwardExitScreen} from './validation/alternatives'
import {areas,capacities,validate} from './validation/checks'
import {number} from './utils/measure'

const Scene=lazy(()=>import('./scene/Scene'))
const defaultInspection:Inspection={hidden:[],cutaway:false,section:false,isolate:false,dimensions:false,waste:false,water:false,flowAnimation:true,expansion:false,curtain:-1}
const seasons=[['Summer',Sun],['Winter',Snowflake],['Monsoon',CloudRain]] as const
const transforms=[['Select',MousePointer2],['Move',Move],['Rotate',RotateCw],['Resize',Scaling]] as const
type Overlay='views'|'layers'|'quality'|'labels'|null
type DialogType='revisions'|'validation'|'exports'|'remove'|'reset'|'project'|'site'|'agriculture'|'waste-plan'|'farm-plan'|null

function Tool({title,active,disabled,onClick,children}:{title:string;active?:boolean;disabled?:boolean;onClick:()=>void;children:ReactNode}){
  return <button className={`icon-button ${active?'tool-active':''}`} title={title} aria-label={title} aria-pressed={active===undefined?undefined:active} disabled={disabled} onClick={onClick}>{children}</button>
}
function Logo(){return <div className="logo-mark" aria-hidden="true"><Sprout size={27} strokeWidth={1.35}/></div>}
export default function App(){
  const ws=useWorkspace()
  const selected=ws.farm.objects.find(o=>o.id===ws.selected)
  const versions=useMemo(()=>[...repositoryVersions,...ws.revisions],[ws.revisions])
  const revision=versions.find(r=>r.id===ws.current)
  const sourceVersion=versions.find(r=>r.id===ws.baseId)
  const revisionLabel=revision?.name??`Draft · ${sourceVersion?.name??ws.farm.label}`
  const reverse=ws.farm.designId===reverseVersionId
  const versionedViewer=ws.farm.viewerVersion==='3.0.1'
  const refined=reverse||ws.farm.designId===refinedVersionId
  const [yardMode,setYardMode]=useState<YardMode>(yardModes[0])
  const [yardCleared,setYardCleared]=useState(false)
  const plan=useMemo(()=>vehiclePlan(ws.farm,yardMode===yardModes[2]?'feed':'animals'),[ws.farm,yardMode])
  const vehicleAllowed=!reverse||(yardMode!==yardModes[0]&&yardCleared)
  const waterPlan=useMemo(()=>reverse?farmPlanning(ws.farm):undefined,[reverse,ws.farm])
  const exit=useMemo(()=>refined?forwardExitScreen(ws.farm):undefined,[refined,ws.farm])
  const labelNodes=useRef(new Map<string,HTMLButtonElement>())
  const [labelSettings,setLabelSettings]=useState<LabelSettings>({mode:'auto',dimensions:false,ids:false,details:true})
  const [vehicleOpen,setVehicleOpen]=useState(false)
  const [vehicleProgress,setVehicleProgress]=useState(0)
  const [vehiclePlaying,setVehiclePlaying]=useState(false)
  useEffect(()=>{
    if(!vehiclePlaying||!plan||!vehicleAllowed)return
    const timer=window.setInterval(()=>setVehicleProgress(progress=>Math.min(plan.stop,progress+.00625)),80)
    return ()=>window.clearInterval(timer)
  },[vehiclePlaying,plan,vehicleAllowed])
  useEffect(()=>{
    if(vehiclePlaying&&(!plan||vehicleProgress>=plan.stop))setVehiclePlaying(false)
  },[vehiclePlaying,vehicleProgress,plan])
  const findings=useMemo(()=>validate(ws.farm),[ws.farm])
  const conflicts=findings.filter(f=>f.level==='conflict').length
  const area=useMemo(()=>areas(ws.farm),[ws.farm])
  const stats=useMemo(()=>capacities(ws.farm),[ws.farm])
  const [season,setSeason]=useState<Season>('Summer')
  const [quality,setQuality]=useState<Quality>(()=>window.matchMedia('(pointer: coarse)').matches?'Low':'Medium')
  const [inspection,setInspection]=useState(defaultInspection)
  const defaultView=(farm:typeof ws.farm):Preset=>farm.designId===verticalVersionId||farm.designId===refinedVersionId||farm.designId===reverseVersionId?'Top view':'Aerial overview'
  const [preset,setPreset]=useState<CameraMode>(()=>defaultView(ws.farm))
  const [camera,setCamera]=useState<CameraRequest>(()=>({key:0,mode:defaultView(ws.farm)}))
  const [ortho,setOrtho]=useState(false)
  const [mode,setMode]=useState<Manipulation>('Select')
  const [overlay,setOverlay]=useState<Overlay>(null)
  const [dialog,setDialog]=useState<DialogType>(null)
  const [drawer,setDrawer]=useState<'objects'|'properties'|null>(null)
  const [zoom,setZoom]=useState(50)
  const [zoomKey,setZoomKey]=useState(0)
  const [command,setCommand]=useState('')
  const [feedback,setFeedback]=useState<{message:string;bad?:boolean}|null>(null)
  const [toast,setToast]=useState<{message:string;bad?:boolean}|null>(null)
  const [fullscreen,setFullscreen]=useState(false)
  const [presentationActive,setPresenting]=useState(false)
  const presenting=versionedViewer&&presentationActive
  const [navigationOpen,setNavigationOpen]=useState(false)
  const [walkSession,setWalkStart]=useState<(WalkStart&{key:number})|null>(null)
  const walkStart=versionedViewer?walkSession:null
  const cameraInput=useRef<CameraInput>({pulses:[],held:new Map()})
  const [presentationLabels,setPresentationLabels]=useState(true)
  const liveLabels=presenting
    ?{...labelSettings,mode:presentationLabels?(labelSettings.mode==='off'?'auto' as const:labelSettings.mode):'off' as const}
    :labelSettings
  const available=useMemo(()=>new Set(ws.farm.objects.map(o=>o.id)),[ws.farm])
  useWalkKeys(cameraInput,!!walkStart,!!dialog)
  const [pointerMode,setPointerMode]=useState<'orbit'|'pan'>('orbit')
  const handle=useRef<RenderHandle>(null)
  const view=useRef<HTMLDivElement>(null)
  const file=useRef<HTMLInputElement>(null)
  const commands=useRef<HTMLInputElement>(null)
  const nextNotice=useRef<ReturnType<typeof setTimeout>|undefined>(undefined)
  const notify=(message:string,bad=false)=>{
    clearTimeout(nextNotice.current)
    setToast({message,bad})
    nextNotice.current=setTimeout(()=>setToast(null),3800)
  }
  const errorMessage=(error:unknown)=>error instanceof Error?error.message:'The operation could not be completed.'
  const goTo=(m:CameraMode,facilityId?:string,duration?:number)=>{
    if(m!=='Focus selection'&&m!=='Fit farm')setPreset(m)
    if(m==='Water supply inspection')setInspection(i=>({...i,water:true,waste:false,cutaway:true}))
    if(m==='Waste inspection')setInspection(i=>({...i,waste:true,water:false,cutaway:true}))
    setWalkStart(null)
    clearCameraInput(cameraInput)
    setCamera(c=>({key:c.key+1,mode:m,facilityId,
      duration:window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:duration}))
    setOverlay(null)
  }
  const tour=useFarmTour(goTo)
  const launch=(m:CameraMode)=>{tour.dismiss();goTo(m)}
  const endWalk=()=>{
    if(!walkStart)return
    clearCameraInput(cameraInput)
    setWalkStart(null)
  }
  const enterWalk=(start:WalkStart)=>{
    tour.dismiss()
    clearCameraInput(cameraInput)
    setWalkStart(old=>({...start,key:(old?.key??0)+1}))
    setOverlay(null)
  }
  const present=()=>{
    setDrawer(null);setOverlay(null);setDialog(null)
    setVehiclePlaying(false);setVehicleOpen(false)
    setPresentationLabels(labelSettings.mode!=='off');setNavigationOpen(true);setPresenting(true)
  }
  useEffect(()=>{
    if(!presenting&&!walkStart)return
    const onEscape=(event:KeyboardEvent)=>{
      if(event.key!=='Escape')return
      if(walkStart){clearCameraInput(cameraInput);setWalkStart(null)}
      else setPresenting(false)
    }
    window.addEventListener('keydown',onEscape)
    return ()=>window.removeEventListener('keydown',onEscape)
  },[presenting,walkStart])
  const choose=(id:string|null)=>{ws.select(id);if(!id)setMode('Select')}
  const openVersion=(r:Revision,duplicate=false)=>{
    setPresenting(false);setNavigationOpen(false)
    if(duplicate)ws.fork(r)
    else ws.restore(r)
    setVehicleOpen(false);setVehiclePlaying(false);setVehicleProgress(0)
    setInspection(defaultInspection);setYardMode(yardModes[0]);setYardCleared(false);launch(defaultView(r.farm));setDialog(null)
  }
  const selectVehicle=(id:string)=>{
    choose(id)
    if(window.matchMedia('(max-width: 920px)').matches)setDrawer('properties')
  }
  const focus=(id:string)=>{choose(id);launch('Focus selection');setDrawer(null)}
  const setLayer=(layer:Layer)=>{
    setInspection(i=>({...i,hidden:i.hidden.includes(layer)?i.hidden.filter(l=>l!==layer):[...i.hidden,layer]}))
  }
  const edit=(id:string,patch:Partial<Object3>)=>{
    try{
      const fresh=useWorkspace.getState()
      const o=fresh.farm.objects.find(o=>o.id===id)
      fresh.commit(updateObject(fresh.farm,id,patch),`Edited · ${o?.name??id}`)
      return true
    }catch(e){notify(errorMessage(e),true);return false}
  }
  const add=(kind:LibraryKind)=>{
    const o=newObject(kind,selected)
    ws.commit({...ws.farm,objects:[...ws.farm.objects,o]},`Added · ${o.name}`,o.id)
    notify(`Added ${o.name}`)
  }
  const makeCopy=()=>{
    if(!selected)throw Error('Select an editable component first.')
    const group=duplicate(ws.farm,selected.id)
    ws.commit({...ws.farm,objects:[...ws.farm.objects,...group]},`Duplicated · ${selected.name}`,group.find(o=>o.name===selected.name+' copy')?.id)
  }
  const reset=()=>{
    if(!selected)throw Error('Select an editable component first.')
    ws.commit(resetObject(ws.farm,selected.id),`Reset · ${selected.name}`)
  }
  const remove=()=>{
    if(!selected||selected.locked||['site','road','parcel','corner'].includes(selected.kind))throw Error('Select an unlocked component that can be removed.')
    const ids=descendants(selected.id,ws.farm)
    ws.commit({...ws.farm,objects:ws.farm.objects.filter(o=>!ids.has(o.id))},`Removed · ${selected.name}`,null)
    setMode('Select')
  }
  const copy=async(request=false)=>{
    try{
      const selection=selected?context(ws.farm,selected,revisionLabel,revision?.id??ws.baseId):null
      if(!selection&&!request)throw Error('Select a component first.')
      const payload=request?{request:command.trim(),selection,revision:revisionLabel,versionId:revision?.id??ws.baseId}:selection
      if(request&&!command.trim())throw Error('Write your edit request first.')
      await copyText(JSON.stringify(payload,null,2))
      notify(request?'Edit request copied for Codex':'Selection context copied')
    }catch(e){notify(errorMessage(e),true)}
  }
  const performCommand=()=>{
    try{
      const parent=selected?.parentId?byId(ws.farm).get(selected.parentId):null
      const parsed=parseCommand(command,selected,parent?world(parent,byId(ws.farm)).rotation:0)
      switch(parsed.action){
        case 'add':add(parsed.kind);break
        case 'duplicate':makeCopy();break
        case 'reset':reset();break
        case 'remove':setDialog('remove');setFeedback(null);return
        case 'update':
          if(!selected)throw Error('Select a component first.')
          ws.commit(updateObject(ws.farm,selected.id,parsed.patch),`Command · ${command.trim()}`)
          break
      }
      setFeedback({message:'Command applied.'})
      setCommand('')
    }catch(e){setFeedback({message:errorMessage(e),bad:true})}
  }
  const fit=()=>launch('Fit farm')
  const zoomTo=(n:number)=>{setZoom(Math.max(0,Math.min(100,n)));setZoomKey(k=>k+1)}
  const full=async()=>{
    try{
      if(document.fullscreenElement){await document.exitFullscreen();return}
      if(fullscreen){setFullscreen(false);return}
      if(view.current?.requestFullscreen)await view.current.requestFullscreen()
      else setFullscreen(true)
    }catch{setFullscreen(f=>!f)}
  }
  const exportAction=async(id:string)=>{
    try{
      if(id==='import'){file.current?.click();return}
      if(id==='project')json('niyyah-farms-project.json',ws.farm)
      if(id==='selection'&&selected)json(`${selected.id}.json`,context(ws.farm,selected,revisionLabel,revision?.id??ws.baseId))
      if(id==='facility-schedule'){
        const caps=facilityCapacities(ws.farm)
        const rows=[['ID','Facility','Group','Length ft','Width ft','Area ft²','Capacity basis','Parent object'],
          ...ws.farm.objects.filter(o=>o.facility).map(o=>[o.id,o.name,o.facility,o.length,o.width,o.kind==='route'?'':facilityArea(o).toFixed(2),caps.get(o.id),o.parentId])]
        const csv=rows.map(row=>row.map(value=>'"'+String(value??'').replaceAll('"','""')+'"').join(',')).join('\n')
        download('niyyah-facility-schedule.csv',new Blob([csv],{type:'text/csv'}))
      }
      if(id==='summary'){
        const csv=(value:string|number)=>'"'+String(value).replaceAll('"','""')+'"'
        const rows=[['ID','Name','Zone','Width (ft)','Length (ft)','Height (ft)','Elevation (ft)','Area (ft²)'],...ws.farm.objects.map(o=>[o.id,o.name,o.zone,o.width,o.length,o.height,world(o,byId(ws.farm)).elevation,o.width*o.length])]
        download('niyyah-farms-schedule.csv',new Blob([rows.map(row=>row.map(csv).join(',')).join('\n')],{type:'text/csv'}))
      }
      if(id==='png'){
        const renderer=handle.current?.gl
        if(!renderer)throw Error('Wait for the 3D view to finish loading.')
        const image=await new Promise<Blob|null>(resolve=>renderer.domElement.toBlob(resolve))
        if(!image)throw Error('The viewport capture could not be created.')
        download('niyyah-farms-view.png',image)
      }
      if(id==='glb'){
        const geometry=handle.current?.geometry
        if(!geometry)throw Error('Wait for the 3D view to finish loading.')
        const [{GLTFExporter},T]=await Promise.all([import('three/addons/exporters/GLTFExporter.js'),import('three')])
        const clone=geometry.clone()
        const overlay:Object3D[]=[]
        clone.traverse(child=>{if(child.userData.editorOverlay)overlay.push(child)})
        overlay.forEach(child=>child.removeFromParent())
        const scene=new T.Scene()
        const conversion=new T.Group()
        conversion.scale.setScalar(.3048)
        conversion.add(clone)
        scene.add(conversion)
        const result=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true})
        if(!(result instanceof ArrayBuffer))throw Error('Binary export failed.')
        download('niyyah-farms-visible.glb',new Blob([result],{type:'model/gltf-binary'}))
      }
      setDialog(null)
      notify('Export ready')
    }catch(e){notify(errorMessage(e),true)}
  }

  useEffect(()=>{
    const fullChange=()=>setFullscreen(!!document.fullscreenElement)
    const storage=()=>notify('Browser storage is unavailable or full. Export the project to keep your edits.',true)
    const shortcut=(e:KeyboardEvent)=>{
      if(e.key==='Escape'){setOverlay(null);setDrawer(null);if(!document.fullscreenElement)setFullscreen(false)}
      if(e.target instanceof HTMLElement&&['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
        e.preventDefault()
        if(e.shiftKey)useWorkspace.getState().redo();else useWorkspace.getState().undo()
      }
      if(e.key==='/'){e.preventDefault();commands.current?.focus()}
    }
    window.addEventListener('keydown',shortcut)
    document.addEventListener('fullscreenchange',fullChange)
    window.addEventListener('niyyah-storage-error',storage)
    return ()=>{
      window.removeEventListener('keydown',shortcut)
      document.removeEventListener('fullscreenchange',fullChange)
      window.removeEventListener('niyyah-storage-error',storage)
      clearTimeout(nextNotice.current)
    }
  },[])
  const viewName=preset
  return <div className={`app${presenting?' is-presenting':''}`}>
    <header className="brandbar">
      <button className="brand" onClick={()=>setDialog('project')} aria-label="Niyyah Farms project information"><Logo/><span><strong>Niyyah Farms</strong><small>ARCHITECTURAL DESIGN STUDIO · APP v{appVersion}</small></span></button>
      <div className="brand-right"><span className="brand-location"><MapPin size={15}/> Ghazipur, Uttar Pradesh</span><span className="brand-divider"/><span className="owner"><span className="owner-icon">JK</span><span><strong>Jasim Khan</strong><small>Owner & Founder</small></span></span></div>
    </header>
    <div className="workspace-bar">
      <div className="workspace-title"><span className="workspace-icon"><Box size={20}/></span><div><h1>Farm workspace</h1><p>Site plan & livestock facilities</p></div></div>
      <div className="workspace-actions">
        {versionedViewer&&<button className="button outline-action presentation-action" aria-label="Presentation mode" onClick={present}><ScanLine size={16}/><span>Presentation</span></button>}
        <label className="version-select" title={revisionLabel}><span className={`status-dot ${revision?.approved?'approved':''}`}/><select aria-label="Design version" value={ws.current??''} onChange={event=>{const picked=versions.find(item=>item.id===event.target.value);if(picked)openVersion(picked)}}>
          {!ws.current&&<option value="">{revisionLabel}</option>}
          {versions.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
        </select></label>
        <button className="button outline-action" aria-label="Revisions" onClick={()=>setDialog('revisions')}><History size={16}/><span>Revisions</span></button>
        <button className="button outline-action" aria-label="Export" onClick={()=>setDialog('exports')}><Download size={16}/><span>Export</span></button>
        <button className="button primary save-button" aria-label="Save revision" onClick={()=>setDialog('revisions')}><Save size={16}/><span>Save revision</span></button>
      </div>
    </div>
    <div className="mobile-bar"><button className={`button ${drawer==='objects'?'tool-active':''}`} onClick={()=>setDrawer(drawer==='objects'?null:'objects')}><PanelLeft size={17}/> Components</button><button className={`button ${drawer==='properties'?'tool-active':''}`} onClick={()=>setDrawer(drawer==='properties'?null:'properties')}><PanelRight size={17}/> Properties</button></div>
    <main className="main">
      {drawer&&<button className="drawer-backdrop" aria-label="Close panel" onClick={()=>setDrawer(null)}/>}
      <aside className={`left-panel ${drawer==='objects'?'drawer-open':''}`} aria-label="Project explorer"><Explorer farm={ws.farm} selected={ws.selected} select={id=>{choose(id);if(drawer)setDrawer('properties')}} focus={focus} saveSchedule={()=>void exportAction('facility-schedule')} add={add}/></aside>
      <div className="studio">
        <div className="viewport-toolbar">
          <div className="tool-group" aria-label="Edit tools">{transforms.map(([m,Icon])=><Tool key={m} title={m} active={mode===m} disabled={m!=='Select'&&(!selected||selected.locked)} onClick={()=>setMode(m)}><Icon size={17}/></Tool>)}</div>
          <div className="tool-separator"/>
          <div className="tool-group"><Tool title="Undo" disabled={!ws.past.length} onClick={ws.undo}><Undo2 size={17}/></Tool><Tool title="Redo" disabled={!ws.future.length} onClick={ws.redo}><Redo2 size={17}/></Tool></div>
          <div className="toolbar-spacer"/>
          {ws.farm.site&&<div className="master-tools">
            <button className="button" aria-label="Site settings" onClick={()=>setDialog('site')}>Site</button>
            {refined&&<button className="button" aria-label="Facility labels" aria-expanded={overlay==='labels'} onClick={()=>setOverlay(overlay==='labels'?null:'labels')}>Labels</button>}
            <button className="button" aria-label="Fodder plots" onClick={()=>setDialog('agriculture')}>Fodder</button>
            {reverse&&<button className="button" onClick={()=>setDialog('farm-plan')}>Farm planning</button>}
            {plan&&<button className="button" aria-label="Vehicle simulation controls" aria-pressed={vehicleOpen} onClick={()=>{setVehicleOpen(open=>!open);setVehiclePlaying(false);if(!vehicleOpen){setVehicleProgress(0);choose(routeId);launch('Pickup access')}}}>Pickup</button>}
          </div>}
          <button className={`button toolbar-layers ${overlay==='layers'?'tool-active':''}`} aria-expanded={overlay==='layers'} onClick={()=>setOverlay(overlay==='layers'?null:'layers')}><Layers3 size={16}/><span>Layers</span><ChevronDown size={13}/></button>
          <button className={`button toolbar-layers ${overlay==='views'?'tool-active':''}`} aria-expanded={overlay==='views'} onClick={()=>setOverlay(overlay==='views'?null:'views')}><Compass size={16}/><span>Views</span><ChevronDown size={13}/></button>
        </div>
        <div className={`viewport ${fullscreen?'viewport-expanded':''}`} ref={view}>
          <div className="canvas-container"><Suspense fallback={<div className="graphics-message"><strong>Loading 3D model</strong><span>Preparing the site and architectural components…</span></div>}>
            <Scene farm={ws.farm} transport={reverse&&yardMode!==yardModes[0]} yardOpen={reverse&&vehicleAllowed} labelSettings={liveLabels} cameraInput={cameraInput} walkStart={walkStart} cameraPaused={tour.frozen} labelNodes={labelNodes} vehiclePlan={plan} vehicleProgress={vehicleOpen&&plan?Math.min(vehicleProgress,plan.stop):null} selected={ws.selected} select={choose} update={edit} inspection={inspection} season={season} quality={quality} camera={camera} ortho={ortho} zoom={zoom} zoomKey={zoomKey} syncZoom={setZoom} mode={presenting?'Select':mode} handle={handle} pan={pointerMode==='pan'}/>
          </Suspense></div>
          {refined&&<FacilityLabelOverlay farm={ws.farm} settings={liveLabels} selected={ws.selected} nodes={labelNodes} select={selectVehicle}/>}
          <div className="view-top">
            <div className="view-label"><span className="view-label-mark"><Box size={15}/></span><div><strong>3D site model</strong><small>{walkStart?'Walkthrough':ortho?'Orthographic':viewName}</small></div></div>
            <div className="season-controls" aria-label="Season mode">{seasons.map(([s,Icon])=><button key={s} aria-pressed={season===s} onClick={()=>setSeason(s)}><Icon size={15}/><span>{s}</span></button>)}</div>
          </div>
          {versionedViewer&&<CameraNavigation input={cameraInput} available={available} mode={camera.mode} walking={walkStart}
            open={navigationOpen} setOpen={setNavigationOpen} view={launch} reset={()=>launch(defaultView(ws.farm))}
            walk={enterWalk} endWalk={endWalk} tourAvailable={reverse} startTour={tour.start} onMotion={()=>{if(tour.state)tour.dismiss()}}/>}
          {presenting&&<div className="viewer-presentation-tools" data-label-obstacle>
            {refined&&<button type="button" className="button" aria-pressed={presentationLabels}
              onClick={()=>setPresentationLabels(show=>!show)}>Labels</button>}
            <button type="button" className="button" onClick={()=>{setPresenting(false);endWalk()}}><X size={15}/>Exit presentation</button>
          </div>}
          {versionedViewer&&<FarmTour tour={tour}/>}
          <div className={`view-right${walkStart?' viewer-walking':''}`}>
            <div className="camera-buttons">
              <Tool title="Fit entire farm" onClick={fit}><ScanLine size={18}/></Tool>
              <Tool title="Focus selection" disabled={!selected} onClick={()=>launch(selected?.id===routeId?'Pickup access':'Focus selection')}><Focus size={17}/></Tool>
              <Tool title={pointerMode==='pan'?'Use orbit drag':'Use pan drag'} active={pointerMode==='pan'} onClick={()=>setPointerMode(m=>m==='pan'?'orbit':'pan')}><Move size={17}/></Tool>
              <Tool title={fullscreen?'Exit full screen':'Full screen'} onClick={()=>void full()}>{fullscreen?<Minimize size={17}/>:<Maximize size={17}/>}</Tool>
            </div>
            <div className="camera-buttons zoom-buttons">
              <Tool title="Zoom in" onClick={()=>zoomTo(zoom+9)}><Plus size={18}/></Tool>
              <input type="range" min="0" max="100" value={zoom} aria-label="Camera zoom" onChange={e=>zoomTo(Number(e.target.value))}/>
              <Tool title="Zoom out" onClick={()=>zoomTo(zoom-9)}><Minus size={18}/></Tool>
            </div>
          </div>
          <div className="view-bottom">
            <div className="north-widget" title="Jump to top view"><button onClick={()=>launch('Top view')} aria-label="Top view"><span>N</span><Compass size={28} strokeWidth={1.4} style={{transform:`rotate(${ws.farm.site?.northBearing??0}deg)`}}/></button></div>
            <div className="view-bottom-tools"><button className="button viewport-badge" onClick={()=>setOverlay(overlay==='quality'?null:'quality')} aria-expanded={overlay==='quality'}><SlidersHorizontal size={14}/>{quality}<ChevronDown size={12}/></button><button className="button viewport-badge" onClick={()=>setOrtho(!ortho)} title="Switch camera projection"><Box size={14}/><span>{ortho?'Orthographic':'Perspective'}</span></button></div>
          </div>
          {vehicleOpen&&plan&&<VehicleControls plan={plan} exit={exit} progress={Math.min(vehicleProgress,plan.stop)} playing={vehiclePlaying}
            yard={reverse?{mode:yardMode,cleared:yardCleared,setMode:mode=>{setYardMode(mode);setVehiclePlaying(false);setVehicleProgress(0);setYardCleared(false)},setCleared:value=>{setYardCleared(value);if(!value){setVehiclePlaying(false);setVehicleProgress(0)}}}:undefined}
            play={()=>{if(!vehicleAllowed)return;if(vehicleProgress>=1)setVehicleProgress(0);setVehiclePlaying(true)}} pause={()=>setVehiclePlaying(false)}
            reset={()=>{setVehiclePlaying(false);setVehicleProgress(0)}} select={selectVehicle} close={()=>{setVehicleOpen(false);setVehiclePlaying(false)}}/>}
          {inspection.water&&waterPlan&&<div className="waste-legend"><span><b style={{background:'#368aca'}}/>Conceptual clean water flow</span><span>{number(waterPlan.p.tankL)} L nominal · {waterPlan.dailyWater===undefined?'Demand pending':number(waterPlan.dailyWater)+' L/day'}</span><button className="button" onClick={()=>setDialog('farm-plan')}>Water planning</button></div>}
          {inspection.waste&&<div className="waste-legend"><span>Waste flows</span>{[['Solids','#b77a32'],['Urine','#e7b845'],['Litter','#9e5b40'],['Wash water','#a17bc5'],['Rainwater','#4cace4'],['Road runoff','#73c6de'],['Field drainage','#68c8a4'],['Sanitary','#bd899e']].map(([label,c])=><span key={label}><b style={{background:c}}/>{label}</span>)}
            {refined&&<><span><b style={{background:'#7cad61'}}/>Compost and curing</span><span><b style={{background:'#d17cc0'}}/>Leachate</span><button className="button" onClick={()=>setDialog('waste-plan')}>Waste capacity</button></>}
          </div>}
          {overlay&&<div className={`view-popover popover-${overlay}`}>
            <header><strong>{overlay==='layers'?'Model layers':overlay==='views'?'Camera views':overlay==='labels'?'Facility labels':'Graphics quality'}</strong><Tool title="Close controls" onClick={()=>setOverlay(null)}><X size={16}/></Tool></header>
            {overlay==='views'&&<div className="popover-items">{presets.filter(p=>reverse||!['Water supply inspection','Goat floor interior B','Chicken floor interior B'].includes(p)).map(p=><button className={preset===p?'active':''} key={p} onClick={()=>launch(p)}><span>{p}</span>{preset===p&&<Check size={15}/>}</button>)}<button onClick={()=>launch(defaultView(ws.farm))}><span>Reset camera</span><RotateCcw size={14}/></button></div>}
            {overlay==='quality'&&<div className="popover-items">{(['Low','Medium','High'] as const).map(q=><button key={q} className={quality===q?'active':''} onClick={()=>{setQuality(q);setOverlay(null)}}><span>{q}</span>{quality===q&&<Check size={16}/>}</button>)}</div>}
            {overlay==='labels'&&<LabelControls settings={labelSettings} change={setLabelSettings}/>}
            {overlay==='layers'&&<div className="layer-options">
              <div className="layer-grid">{layers.map(layer=><label key={layer}><input type="checkbox" checked={!inspection.hidden.includes(layer)} onChange={()=>setLayer(layer)}/>{layer}</label>)}</div>
              <label className="curtain-slider"><span>Curtain deployment {inspection.curtain<0?'· Auto':`· ${inspection.curtain}%`}</span><input type="range" min="-1" max="100" value={inspection.curtain} onChange={e=>setInspection(i=>({...i,curtain:Number(e.target.value)}))}/></label>
              <div className="layer-grid layer-advanced">
                {([['dimensions','Dimensions'],['section','Cross-section'],['cutaway','Cutaway'],['waste','Drainage & waste'],['isolate','Isolate selection'],['expansion','Future expansion']] as const).map(([k,label])=><label key={k}><input type="checkbox" disabled={k==='isolate'&&!selected} checked={inspection[k]} onChange={()=>{setInspection(i=>({...i,[k]:!i[k]}));if(k==='expansion')launch('Aerial overview')}}/>{label}</label>)}
              </div>{refined&&<div className="layer-grid layer-advanced"><label><input type="checkbox" checked={inspection.flowAnimation} onChange={()=>setInspection(i=>({...i,flowAnimation:!i.flowAnimation}))}/>Animate waste arrows</label><button className="button" onClick={()=>{setOverlay(null);setDialog('waste-plan')}}>Waste capacity</button></div>}
              {reverse&&<button className="button" aria-pressed={inspection.water} onClick={()=>inspection.water?setInspection(i=>({...i,water:false})):launch('Water supply inspection')}>Water supply inspection</button>}
              <button className="button" onClick={()=>setInspection(defaultInspection)}>Show all layers</button>
            </div>}
          </div>}
        </div>
        <section className="command-panel">
          <div className="command-title"><span className="command-icon"><Command size={16}/></span><div><h2>Command editor</h2><p>Apply a local edit or copy a request for Codex.</p></div><button className="button command-copy" onClick={()=>void copy(true)}><Clipboard size={15}/><span>Copy for Codex</span></button></div>
          <form className="command-form" onSubmit={e=>{e.preventDefault();performCommand()}}><input value={command} ref={commands} aria-label="Edit command" onChange={e=>{setCommand(e.target.value);setFeedback(null)}} placeholder="Try “Increase width by 5 feet”"/><button className="button primary" aria-label="Run command" type="submit" disabled={!command.trim()}><Send size={17}/><span>Run</span></button></form>
          {feedback&&<p className={`command-feedback ${feedback.bad?'bad':''}`} role="status">{feedback.message}</p>}
        </section>
      </div>
      <aside className={`right-panel ${drawer==='properties'?'drawer-open':''}`} aria-label="Inspector"><Inspector o={selected} farm={ws.farm} version={revisionLabel} focus={()=>launch(selected?.id===routeId?'Pickup access':'Focus selection')} siteSettings={ws.farm.site?()=>setDialog('site'):undefined} findings={findings} edit={edit} deselect={()=>choose(null)} duplicate={()=>{try{makeCopy()}catch(e){notify(errorMessage(e),true)}}} remove={()=>setDialog('remove')} reset={()=>{try{reset()}catch(e){notify(errorMessage(e),true)}}} copy={()=>void copy()}/></aside>
    </main>
    <footer className="status-bar">
      <button className="status-site" onClick={()=>setDialog('project')}><MapPin size={14}/> <span>{siteLabel(ws.farm)}</span></button><span className="status-tally">{number(area.site)} ft²</span><span className="status-tally status-hide-mobile">{stats.headcount} goats proposed</span>
      {area.split&&<span className="status-tally status-hide-mobile">Farm {number(area.split.commercialArea)} · Fodder {number(area.split.fodderArea)} ft²</span>}
      <span className="status-grow"/><span className="concept-tag">Concept design</span><button className="validation-link" title={`${conflicts} geometry conflicts · ${findings.length-conflicts} items for review`} onClick={()=>setDialog('validation')}><TriangleAlert size={15}/><span>Validation</span><b>{findings.length}</b><ArrowUpRight size={13}/></button>
    </footer>
    <input ref={file} type="file" accept=".json,application/json" hidden onChange={async e=>{
      const picked=e.target.files?.[0];e.target.value=''
      if(!picked)return
      try{
        if(picked.size>12_000_000)throw Error('Select a JSON file smaller than 12 MB.')
        const payload=JSON.parse(await picked.text())
        const farm=importFarm(payload)
        if(payload.farm&&typeof payload.name==='string'){
          ws.importVersion({farm,id:typeof payload.id==='string'?payload.id:crypto.randomUUID(),name:payload.name,
            date:typeof payload.date==='string'&&!Number.isNaN(Date.parse(payload.date))?payload.date:new Date().toISOString(),
            approved:payload.approved===true,parentId:typeof payload.parentId==='string'?payload.parentId:undefined,
            summary:typeof payload.summary==='string'?payload.summary:undefined})
        }else ws.commit(farm,`Imported · ${picked.name}`,farm.objects.some(o=>o.id==='SHED-001')?'SHED-001':null)
        setVehicleOpen(false);setVehiclePlaying(false);setVehicleProgress(0)
        setDialog(null);fit();notify('Project imported')
      }catch(error){notify(errorMessage(error),true)}
    }}/>
    {dialog==='revisions'&&<Dialog title="Design revisions" subtitle="Open repository designs and compare or export saved working versions." close={()=>setDialog(null)}><Revisions farm={ws.farm} revisions={versions} baseId={ws.baseId} history={ws.history} save={(name,approved,summary)=>{ws.save(name,approved,summary);notify(approved?'Approved revision saved locally':'Revision saved locally');setDialog(null)}} restore={r=>openVersion(r)} fork={r=>openVersion(r,true)} exported={r=>json(`niyyah-${r.id.slice(0,8)}.json`,r)} reset={()=>setDialog('reset')}/></Dialog>}
    {dialog==='site'&&ws.farm.site&&<Dialog title="Site settings" close={()=>setDialog(null)}><SiteSettings site={ws.farm.site} apply={site=>{
      ws.commit(rebuildSite(ws.farm,site),'Updated property geometry')
      setDialog(null);fit()
    }}/></Dialog>}
    {dialog==='agriculture'&&<Dialog title="Fodder cultivation" close={()=>setDialog(null)}><Agriculture farm={ws.farm} select={id=>{setDialog(null);if(window.matchMedia('(max-width: 920px)').matches)selectVehicle(id);else focus(id)}}/></Dialog>}
    {dialog==='farm-plan'&&reverse&&<Dialog title="Farm planning" close={()=>setDialog(null)}><FarmPlanning farm={ws.farm} save={planning=>ws.commit({...ws.farm,planning},'Updated farm planning inputs')}/></Dialog>}
    {dialog==='waste-plan'&&refined&&<Dialog title="Waste capacity and handling" close={()=>setDialog(null)}><WasteCapacity farm={ws.farm} focus={id=>{setDialog(null);focus(id)}} save={wasteAssumptions=>ws.commit({...ws.farm,wasteAssumptions},'Updated local waste assumptions')}/></Dialog>}
    {dialog==='validation'&&<Dialog title="Project validation" subtitle="Geometry checks and items for professional assessment." close={()=>setDialog(null)}><Validation farm={ws.farm} findings={findings} focus={id=>{setDialog(null);focus(id)}}/></Dialog>}
    {dialog==='exports'&&<Dialog title="Import & export" subtitle="Save editable data or share the current model." close={()=>setDialog(null)}><Exports selected={!!selected} action={id=>void exportAction(id)}/></Dialog>}
    {dialog==='remove'&&<Dialog title="Remove component?" close={()=>setDialog(null)}><div className="dialog-body"><p>Remove <strong>{selected?.name}</strong> and its attached children from the working model. Undo restores the group.</p><div className="dialog-actions"><button className="button" onClick={()=>setDialog(null)}>Cancel</button><button className="button destructive" onClick={()=>{try{remove();setDialog(null)}catch(e){notify(errorMessage(e),true)}}}>Remove component</button></div></div></Dialog>}
    {dialog==='reset'&&<Dialog title="Restore baseline model?" close={()=>setDialog(null)}><div className="dialog-body"><p>Reset the working model to its source version.</p><div className="dialog-actions"><button className="button" onClick={()=>setDialog(null)}>Cancel</button><button className="button primary" onClick={()=>{sourceVersion?openVersion(sourceVersion):ws.commit(designBaseline(ws.farm),'Reset to baseline','SHED-001');setDialog(null)}}>Restore baseline</button></div></div></Dialog>}
    {dialog==='project'&&<Dialog title="Niyyah Integrated Livestock Farms" subtitle="Rooted in Purpose. Growing with Care." close={()=>setDialog(null)}><div className="dialog-body"><dl className="data-list zone-list"><div><dt>Owner & Founder</dt><dd>Jasim Khan</dd></div><div><dt>Ownership</dt><dd>Privately owned and self-funded</dd></div><div><dt>Location</dt><dd>Ghazipur, Uttar Pradesh, India</dd></div><div><dt>Site</dt><dd>{siteLabel(ws.farm)} · {number(area.site)} ft²</dd></div><div><dt>Elevation datum</dt><dd>Ground {ws.farm.site?.groundElevation??0} ft · Road {ws.farm.site?.roadElevation??2} ft · Goats +8 ft above ground</dd></div><div><dt>Initial target</dt><dd>100 male goats · Desi chicken ground floor</dd></div><div><dt>Budget target</dt><dd>Approximately ₹10 lakh</dd></div></dl><p className="muted">Concept design for owner review and professional verification before construction.</p></div></Dialog>}
    {toast&&<div className={`toast ${toast.bad?'toast-bad':''}`} role="status">{toast.bad?<TriangleAlert size={17}/>:<Check size={17}/>}<span>{toast.message}</span><Tool title="Dismiss notification" onClick={()=>setToast(null)}><X size={15}/></Tool></div>}
  </div>
}
