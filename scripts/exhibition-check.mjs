/* global document */
import {chromium} from '@playwright/test';
import {pathToFileURL,URL} from 'node:url';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import process from 'node:process';
const path=/^https?:/.test(process.argv[2])?new URL(process.argv[2]):pathToFileURL(process.argv[2]),out=process.argv[3],only=process.argv[4];
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:1200,height:675},reducedMotion:'reduce'});
const page=await context.newPage();
const errors=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
const launch='ツクヨミへ入る';
const cases=[
 ['moon','moonFestival','01-moon-festival'],
 ['waterfront','cinema','02-lantern-waterfront'],
 ['tea','teaRoomFront','03-teahouse'],
 ['dusk','duskVista','04-sunset-inlet'],
 ['dusk','duskLantern','05-floating-lantern'],
 ['depth','depthVista','06-submerged-arcade'],
 ['garden','gardenArrival','07-garden-entry'],
 ['garden','gardenGallery','08-garden-gallery'],
 ['garden','gardenCorner','13-canal-roofed-corridor'],
 ['tea','teaRoomAlcove','09-tea-alcove'],
 ['moon','moonHarbour','10-moon-jetties'],
 ['dusk','duskPier','11-sunset-pier'],
 ['depth','depthStone','12-submerged-stonework'],
];
const banned=/非公開|開発版|検証版|測試版|未公開|PRIVATE|TEST BUILD|development build/i;
async function open(p,zone,view){
 const u=new URL(path);u.search='?zone='+zone+(view?'&view='+view:'');await p.goto(u.href);
 await p.locator(`canvas[data-zone=${zone}][data-ready=true][data-graphics=high]`).waitFor({timeout:38000});
 assert.ok(!banned.test(await p.locator('main').innerText()),'draft label on '+zone);
 await p.getByRole('button',{name:launch}).click();
 return p.locator('canvas');
}
try{
 for(const [zone,view,picture] of cases){
   if(only&&only!==zone)continue;
   const canvas=await open(page,zone,view);
   await page.getByTestId('hide').click();
   const s=await page.addStyleTag({content:'.restore{visibility:hidden!important}'});
   await page.waitForTimeout(250);
   await canvas.screenshot({path:out+'/'+picture+'.png',timeout:45000});
   await s.evaluate(el=>el.remove());
   process.stdout.write(zone+' '+view+' rendered\n');
 }
 if(!only||only==='interactions'){
   const canvas=await open(page,'tea','');
   await page.getByLabel('言語').selectOption('zh-TW');
   await page.getByTestId('map').click();
   assert.ok(!banned.test(await page.locator('main').innerText()),'draft label in zh-TW');
   await page.getByRole('button',{name:'移動到這裡: 茶席旁'}).click();
   await page.locator('canvas[data-position="2.52,1.20"]').waitFor();
   await page.keyboard.down('w');await page.locator('canvas:not([data-position="2.52,1.20"])').waitFor({timeout:12000});await page.keyboard.up('w');
   assert.notEqual(await canvas.getAttribute('data-position'),'2.52,1.20');
   await page.getByTestId('home').click();await page.locator('canvas[data-position="0.00,4.05"]').waitFor();
   await page.getByLabel('語言').selectOption('en-US');
   await page.getByTestId('map').click();
   assert.ok(!banned.test(await page.locator('main').innerText()),'draft label in en-US');
   await page.getByRole('link',{name:'The submerged arcade'}).click();
   await page.locator('canvas[data-zone=depth][data-ready=true]').waitFor();
   await page.getByRole('button',{name:'Enter Tsukuyomi'}).click();
   await page.getByTestId('map').click();
   await page.getByRole('button',{name:'Visit viewpoint: Basin entrance'}).click();
   await page.locator('canvas[data-viewpoint="0.00,-4.63,8.00"]').waitFor();
   const mobile=await browser.newContext({viewport:{width:393,height:852},hasTouch:true,isMobile:true,deviceScaleFactor:1.25,reducedMotion:'reduce'});
   const b=await mobile.newPage();await open(b,'dusk','');
   await b.getByTestId('map').tap();
   await b.getByRole('button',{name:'ここへ移動: 桟橋の東側'}).tap();
   await b.locator('canvas[data-position="3.00,20.30"]').waitFor();
   await mobile.close();
   const closeup=await browser.newContext({viewport:{width:840,height:510},reducedMotion:'reduce'});
   const view=await closeup.newPage();await open(view,'dusk','duskLantern');
   await view.keyboard.down('w');
   await view.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.position?.split(',')[1])>18.8,null,{timeout:15000});
   await view.keyboard.up('w');await closeup.close();
   await page.getByTestId('settings').click();
   await page.getByLabel('Graphics').selectOption('low');
   await page.getByLabel('Reduce motion').check();
   await page.reload();
   await page.locator('canvas[data-zone=depth][data-ready=true][data-graphics=low]').waitFor();
   await page.getByRole('button',{name:'Enter Tsukuyomi'}).click();
   await page.getByTestId('settings').click();
   assert.equal(await page.getByLabel('Graphics').inputValue(),'low');
   assert.equal(await page.getByLabel('Reduce motion').isChecked(),true);
   await page.keyboard.press('Escape');
   await page.getByTestId('map').click();
   await page.getByRole('button',{name:'Start guided route'}).click();
   await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.position?.split(',')[1])<7.97);
   await page.getByTestId('map').click();
   await page.getByRole('button',{name:'Stop guided route'}).click();
   await page.getByTestId('home').click();
   await page.locator('canvas[data-position="0.00,8.00"]').waitFor();
 }
 assert.deepEqual(errors,[]);
 process.stdout.write('Exhibition successfully checked.\n');
}finally{await browser.close();}
