import assert from 'node:assert/strict'
import {access,mkdir,readFile} from 'node:fs/promises'
import {platform} from 'node:os'
import {chromium} from 'playwright-core'

const base=process.env.NIYYAH_TEST_URL??'http://127.0.0.1:5173'
const appleChrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const installed=platform()==='darwin'&&await access(appleChrome).then(()=>true,()=>false)
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN??(installed?appleChrome:undefined),args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
const desktop=await browser.newContext({viewport:{width:1440,height:900},permissions:['clipboard-read','clipboard-write']})
const page=await desktop.newPage()
page.setDefaultTimeout(18000)
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
const presets=['Front exterior','Rear exterior','Left exterior','Right exterior','Goat floor interior','Chicken floor interior','Aerial overview','Top view','Feed warehouse interior','Owner room interior','Waste inspection']
const artifacts=process.env.NIYYAH_TEST_ARTIFACTS??'test-results'
await mkdir(artifacts,{recursive:true})
const button=(name,p=page)=>p.getByRole('button',{name,exact:true})
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function signature(p=page){
  await wait(360)
  return p.locator('.canvas-container canvas').evaluate(canvas=>{
    const small=document.createElement('canvas');small.width=75;small.height=45
    const ctx=small.getContext('2d');ctx.drawImage(canvas,0,0,75,45)
    const pixels=ctx.getImageData(0,0,75,45).data
    let hash=2166136261
    const palette=new Set()
    for(let i=0;i<pixels.length;i+=4){
      const pixel=(pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]
      palette.add(pixel)
      hash=Math.imul(hash^pixel,16777619)
    }
    return {hash,colors:palette.size}
  })
}
async function ready(p=page){
  for(let i=0;i<20;i++){
    const current=await signature(p)
    if(current.colors>30)return current
  }
  throw Error('Timed out waiting for the 3D viewport to render.')
}
async function changed(previous,label,p=page){
  for(let i=0;i<5;i++){
    const current=await signature(p)
    if(current.hash!==previous.hash&&current.colors>12)return current
  }
  throw Error(label+' did not visibly change the 3D render')
}
async function choosePreset(name){await button('Views').click();await page.locator('.popover-views').getByRole('button',{name,exact:true}).click()}
async function typed(text,expectSuccess=true){
  await page.getByRole('textbox',{name:'Edit command'}).fill(text)
  await button('Run command').click()
  if(expectSuccess){
    await page.locator('.command-feedback').waitFor()
    assert.equal(await page.locator('.command-feedback').textContent(),'Command applied.')
  }
}
async function fieldIs(name,expected){
  const field=page.getByLabel(name,{exact:true})
  const id=await field.getAttribute('id')
  try{await page.waitForFunction(([id,value])=>document.getElementById(id)?.value===value,[id,expected],{timeout:3500})}
  catch{assert.equal(await field.inputValue(),expected)}
}
async function chooseComponent(name){
  const field=page.getByRole('textbox',{name:'Find a component'})
  await field.fill(name)
  await page.getByRole('button',{name,exact:true}).click()
}
async function exported(name){
  await button('Export').click()
  const pending=page.waitForEvent('download')
  await page.getByRole('button',{name:new RegExp(name)}).click()
  const download=await pending
  const path=await download.path()
  return readFile(path)
}
const closeDialog=()=>page.getByTitle('Close dialog',{exact:true}).click()
const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('niyyah-farms-studio-v1')).state)
try{
  await page.goto(base)
  await page.locator('.canvas-container canvas').waitFor()
  await page.getByRole('heading',{name:'Farm workspace'}).waitFor()
  let image=await ready()
  const design=page.getByRole('combobox',{name:'Design version'})
  assert.equal(await design.inputValue(),'v2.1')
  await page.getByText('Top view',{exact:true}).first().waitFor()
  await page.screenshot({path:`${artifacts}/roadside-vertical-top.png`})
  await button('Site settings').click()
  assert.equal(await page.getByLabel('Road frontage (ft)',{exact:true}).inputValue(),'225')
  assert.equal(await page.getByLabel('Mean property depth (ft)',{exact:true}).inputValue(),'121')
  await closeDialog()
  await chooseComponent('Main livestock shed')
  await button('Copy selection context').click()
  await page.getByText('Selection context copied',{exact:true}).waitFor()
  const verticalContext=JSON.parse(await page.evaluate(()=>navigator.clipboard.readText()))
  assert.equal(verticalContext.versionId,'v2.1')
  assert.equal(verticalContext.canonicalScene,'src/data/roadside-vertical.json')
  await button('Vehicle simulation controls').click()
  await button('Play').click()
  await page.waitForFunction(()=>document.querySelector('.vehicle-panel progress')?.value>.05)
  await button('Pause').click()
  await button('Close').click()
  await design.selectOption('v2.0')
  await changed(image,'Archived horizontal V2 design')
  await button('Site settings').click()
  assert.equal(await page.getByLabel('Road frontage (ft)',{exact:true}).inputValue(),'121')
  assert.equal(await page.getByLabel('Mean property depth (ft)',{exact:true}).inputValue(),'225')
  await closeDialog()
  console.log('V2.1 portrait Top view, dimensions, pickup playback and source context passed. V2.0 retains the horizontal footprint.')
  assert.equal(await design.inputValue(),'v2.0')
  await page.screenshot({path:`${artifacts}/roadside-aerial.png`})
  await choosePreset('Top view')
  await ready()
  await page.screenshot({path:`${artifacts}/roadside-top.png`})
  await button('Site settings').click()
  await page.getByLabel('Upper left X (ft)',{exact:true}).fill('-116')
  await button('Apply site settings').click()
  const boundary=await draft()
  assert.equal(boundary.farm.site.corners[0].x,-116)
  await button('Undo').click()
  assert.equal(await design.inputValue(),'v2.0')
  await button('Fodder plots').click()
  await page.getByText('13,612.5 ft²',{exact:true}).waitFor()
  await closeDialog()
  for(const id of ['SITE-001','CORNER-NW','ZONE-FARM','ZONE-FODDER','CROP-001','ROAD-001','GATE-AG-001','GATE-001','PICKUP-001','VEHICLE-ROUTE-001','ENTRY-001','PARKING-001','DISPATCH-APRON-001','HOLDING-001','RECEIVING-001','QUARANTINE-001','IRRIGATION-001','DRAIN-ENTRY','GOAT-YARD-001']){
    await page.getByRole('textbox',{name:'Find a component'}).fill(id)
    await page.locator(`button[data-object-id="${id}"]`).click()
    assert.equal(await page.locator('.object-banner code').textContent(),id)
  }
  await chooseComponent('Hybrid Napier grass')
  await page.getByLabel('Irrigation',{exact:true}).selectOption('Furrow')
  await button('Copy selection context').click()
  await page.getByText('Selection context copied',{exact:true}).waitFor()
  let copied=JSON.parse(await page.evaluate(()=>navigator.clipboard.readText()))
  assert.equal(copied.versionId,'v2.0')
  assert.equal(copied.properties.irrigation,'Furrow')
  await button('Vehicle simulation controls').click()
  await button('Play').click()
  await page.waitForFunction(()=>document.querySelector('.vehicle-panel progress')?.value>.05)
  await button('Pause').click()
  await button('Reset').click()
  assert.equal(await page.locator('.vehicle-panel progress').getAttribute('value'),'0')
  await button('Close').click()
  await button('Revisions').click()
  await page.getByText('7,200 → 27,225 ft²',{exact:true}).waitFor()
  const v1=()=>page.locator('.version-card').filter({has:page.getByText('V1.0 Original farm',{exact:true})})
  const pendingVersion=page.waitForEvent('download')
  await v1().getByRole('button',{name:'Export',exact:true}).click()
  const versionBuffer=await readFile(await (await pendingVersion).path())
  assert.equal(JSON.parse(versionBuffer).id,'v1.0')
  await v1().getByRole('button',{name:'Duplicate',exact:true}).click()
  assert.ok((await draft()).revisions.some(r=>r.name==='V1.0 Original farm copy'&&r.parentId==='v1.0'))
  await button('Export').click()
  await page.locator('input[type=file]').setInputFiles({name:'original-version.json',mimeType:'application/json',buffer:versionBuffer})
  await page.getByText('Project imported',{exact:true}).waitFor()
  assert.equal(await design.inputValue(),'v1.0')
  image=await changed(image,'V1 restored from its repository snapshot')
  console.log('V2 design switch, boundary edit and undo, fodder inspection, versioned context, pickup controls and immutable V1 fork passed.')
  await page.screenshot({path:`${artifacts}/desktop.png`})
  const rect=await page.locator('.canvas-container canvas').boundingBox()
  const drag=async(pointer='left')=>{
    await page.mouse.move(rect.x+rect.width*.48,rect.y+rect.height*.49)
    await page.mouse.down({button:pointer});await page.mouse.move(rect.x+rect.width*.62,rect.y+rect.height*.58,{steps:6});await page.mouse.up({button:pointer})
  }
  await drag()
  image=await changed(image,'Orbit')
  await drag('right')
  image=await changed(image,'Pan')
  await button('Zoom in').click()
  image=await changed(image,'Zoom')
  const captures=new Set()
  for(const preset of presets){
    await choosePreset(preset)
    image=await changed(image,preset)
    captures.add(image.hash)
    assert.ok((await page.locator('.view-label').textContent()).includes(preset))
  }
  assert.equal(captures.size,11)
  await button('Layers').click();await button('Show all layers').click();await button('Close controls').click()
  await choosePreset('Aerial overview')
  await button('Clear selection').click()
  let picked=false
  for(const [x,y] of [[.51,.47],[.56,.51],[.47,.52],[.65,.58]]){
    await page.mouse.click(rect.x+rect.width*x,rect.y+rect.height*y)
    if(await page.locator('.object-banner code').count()){picked=true;break}
  }
  assert.ok(picked,'raycasting a model surface selects an object')
  await chooseComponent('Dry fodder warehouse')
  assert.equal(await page.locator('.object-banner code').textContent(),'FEED-DRY-001')
  await fieldIs('Width','20′ 0″')
  await button('Focus selection').click()
  const before=await signature()
  await page.getByLabel('Width',{exact:true}).fill('23 ft 6 in');await page.getByLabel('Width',{exact:true}).press('Enter')
  await fieldIs('Width','23′ 6″')
  image=await changed(before,'Resize geometry')
  await typed('Move 3 feet north')
  await fieldIs('Z south','−20′ 0″')
  image=await changed(image,'Move geometry')
  const objects=(await draft()).farm.objects
  const baseline=JSON.parse(await readFile(new URL('../src/data/baseline.json',import.meta.url)))
  const changedIds=objects.filter(o=>JSON.stringify(o)!==JSON.stringify(baseline.objects.find(b=>b.id===o.id))).map(o=>o.id)
  assert.ok(changedIds.includes('FEED-DRY-001')&&changedIds.every(id=>id.startsWith('FEED-DRY-001')))
  await button('Undo').click()
  await fieldIs('Z south','−17′ 0″')
  await button('Redo').click()
  await fieldIs('Z south','−20′ 0″')
  await typed('Make this comfortable',false)
  await page.getByText(/copy this request for Codex/).waitFor()
  await button('Copy for Codex').click()
  await page.getByText('Edit request copied for Codex',{exact:true}).waitFor()
  const request=JSON.parse(await page.evaluate(()=>navigator.clipboard.readText()))
  assert.equal(request.request,'Make this comfortable')
  assert.equal(request.selection.selectedObjectId,'FEED-DRY-001')
  await button('Copy selection context').click()
  await page.getByText('Selection context copied',{exact:true}).waitFor()
  assert.equal(JSON.parse(await page.evaluate(()=>navigator.clipboard.readText())).selectedObjectId,'FEED-DRY-001')
  await typed('Add a fan')
  const newId=await page.locator('.object-banner code').textContent()
  assert.match(newId,/^FAN-/)
  await page.getByTitle('Remove selected object',{exact:true}).click();await button('Remove component').click()
  assert.ok(!(await draft()).farm.objects.some(o=>o.id===newId))
  await button('Save revision').click();await page.getByRole('textbox',{name:'Revision name'}).fill('QA revision')
  await page.getByRole('checkbox',{name:'Mark approved for owner review records'}).check()
  await page.getByRole('dialog').getByRole('button',{name:'Save revision',exact:true}).click()
  assert.equal((await draft()).revisions[0].approved,true)
  await page.reload();await page.locator('.canvas-container canvas').waitFor()
  await chooseComponent('Dry fodder warehouse')
  await fieldIs('Width','23′ 6″')
  const json=await exported('Export project JSON')
  assert.equal(JSON.parse(json).objects.find(o=>o.id==='FEED-DRY-001').width,23.5)
  const png=await exported('Capture viewport PNG')
  assert.equal(png.subarray(1,4).toString(),'PNG')
  const glb=await exported('Export visible geometry')
  assert.equal(glb.subarray(0,4).toString(),'glTF')
  const csv=await exported('Export area and dimension schedule')
  assert.ok(csv.toString().includes('FEED-DRY-001'))
  await typed('Increase width by 4 feet')
  await button('Export').click()
  await page.locator('input[type=file]').setInputFiles({name:'review.json',mimeType:'application/json',buffer:json})
  await chooseComponent('Dry fodder warehouse')
  await fieldIs('Width','23′ 6″')
  await typed('Set width to 25 ft')
  await button('Revisions').click();await page.locator('.version-card').filter({has:page.getByText('QA revision',{exact:true})}).getByRole('button',{name:'Restore',exact:true}).click()
  await fieldIs('Width','23′ 6″')
  await choosePreset('Aerial overview')
  image=await signature()
  await button('Winter').click()
  assert.equal(await button('Winter').getAttribute('aria-pressed'),'true')
  image=await changed(image,'Winter features')
  await button('Monsoon').click()
  image=await changed(image,'Monsoon features')
  await button('Layers').click();await page.getByRole('checkbox',{name:'Roof',exact:true}).uncheck()
  image=await changed(image,'Roof visibility')
  await page.getByRole('checkbox',{name:'Goat floor',exact:true}).uncheck()
  image=await changed(image,'Goat floor visibility')
  await page.getByRole('checkbox',{name:'Chicken floor',exact:true}).uncheck()
  image=await changed(image,'Chicken floor visibility')
  await button('Close controls').click()
  await page.getByRole('button',{name:/Validation/}).click()
  await button('Area & capacity').click()
  await page.getByText('7,200 ft²',{exact:true}).last().waitFor()
  await closeDialog()
  assert.deepEqual(errors,[])
  console.log('Desktop Chrome: 3D render, orbit, pan, zoom, 11 views, raycast selection, edits and scope, commands, clipboard, persistence, revisions, JSON, PNG, GLB, CSV, layers, seasons, and validation passed.')
  for(const size of [{width:390,height:844},{width:820,height:1180}]){
    const mobile=await browser.newContext({viewport:size,deviceScaleFactor:1,isMobile:true,hasTouch:true})
    const narrow=await mobile.newPage()
    await narrow.goto(base)
    await narrow.locator('.canvas-container canvas').waitFor()
    const result=await ready(narrow)
    assert.ok(result.colors>20)
    assert.equal(await narrow.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true)
    if(size.width<500){
      const canvas=await narrow.locator('.canvas-container canvas').boundingBox()
      const cdp=await mobile.newCDPSession(narrow)
      const x=canvas.x+canvas.width/2,y=canvas.y+canvas.height/2
      const touch=(d)=>[{x:x-d,y,id:1},{x:x+d,y,id:2}]
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:touch(30)})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:touch(54)})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:touch(75)})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await changed(result,'Pinch zoom',narrow)
      await button('Fit entire farm',narrow).tap()
      await ready(narrow)
      await cdp.detach()
    }
    await narrow.screenshot({path:`${artifacts}/responsive-${size.width}.png`})
    await button('Components',narrow).tap()
    await narrow.getByRole('textbox',{name:'Find a component'}).fill('Goat pen 01')
    await narrow.getByRole('button',{name:'Goat pen 01',exact:true}).tap()
    assert.equal(await narrow.locator('.object-banner code').textContent(),'GOAT-PEN-001')
    await mobile.close()
    console.log(`Chrome touch viewport ${size.width}×${size.height}: rendering, responsive layout and inspector passed.`)
  }
}catch(error){
  await page.screenshot({path:`${artifacts}/failure.png`}).catch(()=>{})
  throw error
}finally{await browser.close()}
