import type {ReactNode} from 'react'
import {Box, Clipboard, Download, Ellipsis, FileUp, History, Info, ListChecks, Map, ScanLine, Settings, Share2, Sprout, Wheat, Droplet, HardHat, Ruler, X} from 'lucide-react'
import type {Revision} from '../types/farm'

export type StudioMode='explore'|'edit'|'planning'
export type ProjectAction='revisions'|'exports'|'import'|'project'|'settings'|'share'|'presentation'
export type PlanningTab='overview'|'site'|'fodder'|'waste'|'validation'
const modes=[['explore','Explore'],['edit','Edit'],['planning','Planning']] as const
const planningTabs=[
  ['overview','Farm plan',HardHat],['site','Site',Map],['fodder','Fodder',Wheat],
  ['waste','Waste',Droplet],['validation','Validation',ListChecks],
] as const
const actions=[
  ['share','Share design',Share2],['presentation','Presentation',ScanLine],
  ['revisions','Revisions, save & compare',History],['import','Import project JSON',FileUp],
  ['exports','Export',Download],['settings','Application settings',Settings],['project','Project information',Info],
] as const
const shortVersion=(revision:Revision)=>revision.id.startsWith('v')&&/^v[\d.]+$/.test(revision.id)
  ?revision.id.toUpperCase()+' · '+(revision.id==='v3.1.0'?'Studio':revision.id==='v3.0.1'?'Navigation':revision.id==='v3.0'?'Reverse-L':revision.id==='v1.0'?'Original':'Roadside')
  :revision.name

export function StudioHeader({version,mode,setMode,versions,current,draft,choose,menu}:{version:string;mode:StudioMode;setMode:(mode:StudioMode)=>void;versions:readonly Revision[];current:string;draft:string;choose:(id:string)=>void;menu:()=>void}){
  return <header className="studio-header">
    <div className="studio-identity"><Sprout aria-hidden="true" size={24}/><div><h1>Niyyah Farms</h1><p><span className="studio-subtitle">Architecture Studio · </span><span>App v{version}</span></p></div></div>
    <nav className="studio-modes" aria-label="Workspace mode">
      {modes.map(([id,label])=><button type="button" key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}
    </nav>
    <div className="studio-header-actions">
      <select aria-label="Design version" title={versions.find(item=>item.id===current)?.name??draft} value={current} onChange={e=>choose(e.target.value)}>
        {!current&&<option value="">Local draft</option>}
        {versions.map(revision=><option key={revision.id} value={revision.id}>{shortVersion(revision)}</option>)}
      </select>
      <button className="studio-icon" type="button" title="Project menu" aria-label="Project menu" onClick={menu}><Ellipsis size={21}/></button>
    </div>
  </header>
}

export function ProjectActions({action}:{action:(id:ProjectAction)=>void}){
  return <div className="studio-project-actions">{actions.map(([id,label,Icon])=>
    <button type="button" key={id} className="studio-row" onClick={()=>action(id)}><Icon size={17}/>{label}</button>
  )}</div>
}

export function PlanningWorkspace({tab,change,count,children}:{tab:PlanningTab;change:(tab:PlanningTab)=>void;count:number;children:ReactNode}){
  return <aside className="studio-planning" aria-label="Planning workspace">
    <header><Ruler size={20}/><h2>Farm planning</h2></header>
    <nav aria-label="Planning section">{planningTabs.map(([id,name,Icon])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>change(id)}>
      <Icon size={15}/>{name}{id==='validation'&&<span className="planning-count">{count}</span>}</button>)}</nav>
    <div className="studio-planning-content" key={tab}>{children}</div>
  </aside>
}

export function FacilitySummary({name,close,focus}:{name:string;close:()=>void;focus:()=>void}){
  return <aside className="studio-facility-summary" aria-label="Selected facility" data-label-obstacle>
    <Box size={18}/><strong>{name}</strong>
    <button className="button" onClick={focus}>Focus</button>
    <button className="icon-button" aria-label="Clear facility selection" onClick={close}><X size={16}/></button>
  </aside>
}

export function ShareDesign({url,copy,share}:{url:string;copy:()=>void;share?:()=>void}){
  return <div className="dialog-body">
    <label className="property-field"><span>Link to this published design</span><input readOnly value={url} onFocus={event=>event.currentTarget.select()}/></label>
    <div className="dialog-actions"><button className="button primary" onClick={copy}><Clipboard size={16}/>Copy link</button>{share&&<button className="button" onClick={share}><Share2 size={16}/>Open share sheet</button>}</div>
    <p className="muted">Transfer local drafts using project JSON in the Project menu.</p>
  </div>
}
