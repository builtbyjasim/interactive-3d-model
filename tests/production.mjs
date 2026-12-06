import assert from 'node:assert/strict'
import {access,mkdir,readFile} from 'node:fs/promises'
import {platform} from 'node:os'
import {chromium,webkit} from 'playwright-core'

const base=process.env.NIYYAH_TEST_URL??'http://127.0.0.1:4173'
const engine=process.env.NIYYAH_BROWSER??'chromium'
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const apple=platform()==='darwin'&&await access(chrome).then(()=>true,()=>false)
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({
  executablePath:process.env.CHROME_BIN??(apple?chrome:undefined),
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader'],
})
const artifacts=process.env.NIYYAH_TEST_ARTIFACTS??'test-results'
const sizes=[[320,568],[375,667],[390,844],[430,932],[768,1024],[820,1180],[844,390],[1280,800],[1440,900],[1920,1080]]
const path=(width,height)=>`${artifacts}/v31-${engine}-${width}x${height}.png`
const click=(page,name)=>page.getByRole('button',{name,exact:true}).click()
const select=(page,name)=>page.getByRole('combobox',{name,exact:true})
const close=page=>page.getByTitle('Close dialog',{exact:true}).click()
const controls=page=>page.getByRole('navigation',{name:'Viewer controls'})
const planning=page=>page.getByRole('complementary',{name:'Planning workspace'})

async function rendered(page){
  await page.locator('.canvas-container canvas').waitFor()
  await page.waitForFunction(()=>{
    const canvas=document.querySelector('.canvas-container canvas')
    if(!canvas?.width||!canvas.height)return false
    const probe=document.createElement('canvas')
    probe.width=52;probe.height=40
    const context=probe.getContext('2d')
    context.drawImage(canvas,0,0,52,40)
    const pixels=context.getImageData(0,0,52,40).data
    const colors=new Set()
    for(let i=0;i<pixels.length;i+=4)colors.add(pixels[i]*65536+pixels[i+1]*256+pixels[i+2])
    return colors.size>45
  },{},{timeout:22000})
}

async function keepWithinPage(page){
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+1)
  assert.equal(overflow,false,'Horizontal page overflow')
}

async function responsive(page,width,height){
  await page.goto(base)
  await rendered(page)
  assert.equal(await select(page,'Design version').inputValue(),'v3.1.0')
  assert.equal(await page.getByRole('button',{name:'Explore',exact:true}).getAttribute('aria-pressed'),'true')
  await page.getByRole('complementary',{name:'Project explorer'}).waitFor({state:'hidden'})
  await page.getByRole('complementary',{name:'Inspector'}).waitFor({state:'hidden'})
  const view=await page.locator('.viewport').boundingBox()
  assert.ok(view.height>height*(width<920?.65:.85))
  const buttons=await controls(page).getByRole('button').all()
  const boxes=await Promise.all(buttons.map(button=>button.boundingBox()))
  for(const box of boxes){
    assert.ok(box&&box.x>=-1&&box.x+box.width<=width+1,'Viewer control escapes the screen')
    assert.ok(box.height>=(width<920?44:34),'Viewer control is too small')
  }
  await keepWithinPage(page)
  await page.screenshot({path:path(width,height)})

  await click(page,'Views')
  const panel=page.getByRole('region',{name:'Camera navigation'})
  await panel.getByRole('button',{name:'Top view',exact:true}).click()
  await panel.waitFor({state:'hidden'})
  await rendered(page)
  await click(page,'Edit')
  await click(page,'Command')
  await page.getByRole('textbox',{name:'Edit command'}).waitFor()
  await click(page,'Command')
  if(width<=920){
    await click(page,'Components')
    const explorer=page.getByRole('complementary',{name:'Project explorer'})
    await explorer.waitFor()
    const bounds=await explorer.boundingBox()
    assert.ok(bounds.y>=0&&bounds.y+bounds.height<=height+1)
    await click(page,'Close panel')
  }else{
    await click(page,'Components')
    await page.getByRole('complementary',{name:'Project explorer'}).waitFor({state:'hidden'})
    await page.locator('.viewport-toolbar').getByRole('button',{name:'Properties',exact:true}).click()
    await page.getByRole('complementary',{name:'Inspector'}).waitFor({state:'hidden'})
  }
  await click(page,'Planning')
  await planning(page).waitFor()
  await planning(page).getByRole('button',{name:'Site',exact:true}).click()
  await page.getByLabel('Road frontage (ft)',{exact:true}).waitFor()
  await keepWithinPage(page)
  console.log(`${engine} ${width}×${height}: framing, touch target bounds, navigation, edit and planning passed`)
}

async function features(page){
  await page.goto(base)
  await rendered(page)
  await controls(page).getByRole('button',{name:'Labels',exact:true}).click()
  await page.locator('.facility-label-layer').waitFor({state:'detached'})
  await controls(page).getByRole('button',{name:'Labels',exact:true}).click()
  await page.locator('.facility-label-layer button:visible').first().click()
  await page.getByRole('complementary',{name:'Selected facility'}).waitFor()
  assert.equal(await page.getByRole('complementary',{name:'Inspector'}).count(),0)
  await click(page,'Winter')
  assert.equal(await page.getByRole('button',{name:'Winter',exact:true}).getAttribute('aria-pressed'),'true')
  await click(page,'Inspection')
  await click(page,'Water supply inspection')
  await page.getByText('Conceptual clean water flow',{exact:true}).waitFor()
  await click(page,'Inspection')
  await click(page,'Waste inspection')
  await page.getByText('Waste flows',{exact:true}).waitFor()
  await controls(page).getByRole('button',{name:'Walkthrough',exact:true}).click()
  await click(page,'Enter walkthrough')
  await page.getByRole('button',{name:'Turn right',exact:true}).click()
  await click(page,'Exit walkthrough')
  await controls(page).getByRole('button',{name:'Walkthrough',exact:true}).click()
  await click(page,'Start Farm Tour')
  await page.getByRole('progressbar',{name:'Farm tour progress'}).waitFor()
  await click(page,'Pause tour')
  await click(page,'Next stop')
  await page.getByRole('region',{name:'Farm tour controls'}).getByText('Main entrance',{exact:true}).waitFor()
  await click(page,'Stop tour')
  await controls(page).waitFor()
  await click(page,'Planning')
  await planning(page).getByRole('button',{name:/Validation/}).click()
  await page.getByText('Professional assessment',{exact:true}).waitFor()
  await planning(page).getByRole('button',{name:'Waste',exact:true}).click()
  await page.getByText('Covered station',{exact:true}).waitFor()
  await click(page,'Explore')

  await click(page,'Project menu')
  await click(page,'Share design')
  const shared=await page.getByLabel('Link to this published design',{exact:true}).inputValue()
  assert.equal(new URL(shared).searchParams.get('design'),'v3.1.0')
  if(engine==='chromium'){
    await click(page,'Copy link')
    await page.getByText('Design link copied',{exact:true}).waitFor()
    assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),shared)
  }
  await close(page)
  const sharedPage=await page.context().newPage()
  await sharedPage.goto(shared)
  await select(sharedPage,'Design version').waitFor()
  assert.equal(await select(sharedPage,'Design version').inputValue(),'v3.1.0')
  await sharedPage.close()

  await click(page,'Project menu')
  await click(page,'Export')
  const pending=page.waitForEvent('download')
  await page.getByRole('button',{name:/Export project JSON/}).click()
  const payload=await readFile(await (await pending).path())
  const exported=JSON.parse(payload)
  assert.equal(exported.designId,'v3.0')
  assert.equal(exported.viewerVersion,'3.1.0')
  await click(page,'Project menu')
  await page.locator('input[type=file]').setInputFiles({name:'v31-transfer.json',mimeType:'application/json',buffer:payload})
  await page.getByText('Project imported',{exact:true}).waitFor()
  await page.reload()
  assert.equal(await select(page,'Design version').inputValue(),'')
  for(const id of ['v1.0','v2.0','v2.1','v2.2','v3.0','v3.0.1','v3.1.0']){
    await select(page,'Design version').selectOption(id)
    assert.equal(await select(page,'Design version').inputValue(),id)
  }
  await rendered(page)
  if(await page.getByRole('dialog').count())await close(page)
  console.log(`${engine}: selection, labels, season, inspections, walkthrough, tour, validation, export/import and versions passed`)
}

await mkdir(artifacts,{recursive:true})
try{
  const selection=process.env.NIYYAH_SIZES?.split(',').map(size=>size.split('x').map(Number))??sizes
  for(const [width,height] of selection){
    const context=await browser.newContext({
      viewport:{width,height},deviceScaleFactor:1,hasTouch:width<920,isMobile:width<920,
      permissions:engine==='chromium'?['clipboard-read','clipboard-write']:[],
    })
    const page=await context.newPage()
    page.setDefaultTimeout(15000)
    const errors=[]
    page.on('pageerror',error=>errors.push(error.stack??error.message))
    try{
      await responsive(page,width,height)
      if(width===1440)await features(page)
      assert.deepEqual(errors,[])
    }catch(error){
      await page.screenshot({path:`${artifacts}/v31-${engine}-failure-${width}x${height}.png`}).catch(()=>{})
      throw error
    }finally{await context.close()}
  }
}finally{await browser.close()}
