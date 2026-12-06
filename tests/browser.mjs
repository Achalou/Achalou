import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true});
try {
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error' && /Content Security Policy|Refused to execute/i.test(m.text())) errors.push(m.text())});
  await page.route('https://**/*',r=>r.abort());
  await page.goto('http://127.0.0.1:8765/',{waitUntil:'load'});
  for(const id of ['duoOpen','concertLibraryOpen','photoAlbumOpen','videoLibraryOpen']) assert.equal(await page.locator('#'+id).count(),1,id);
  for(const [open,modal,close] of [['photoAlbumOpen','photoAlbumModal','photoAlbumClose'],['videoLibraryOpen','videoLibraryModal','videoLibraryClose']]){
   await page.locator('#'+open).click();
   await page.locator('#'+modal).waitFor({state:'visible'});
   await page.locator('#'+close).click();
   await page.locator('#'+modal).waitFor({state:'hidden'});
  }
  await page.locator('#concertLibraryOpen').click();
  await page.locator('#concertLibraryModal').waitFor({state:'visible'});
  await page.locator('#concertLibraryClose').click();
  await page.locator('#concertLibraryModal').waitFor({state:'hidden'});
  await page.locator('#duoOpen').click();
  await page.locator('#duoDialog').waitFor({state:'visible'});
  for(const person of ['guillaume','simon']){
   await page.locator('[data-duo-person="'+person+'"]').click();
   await page.locator('#duoBio').waitFor({state:'visible'});
   assert.ok((await page.locator('#duoBioText').textContent()).length>20);
   await page.locator('#duoBack').click();
  }
  await page.keyboard.press('Escape');
  await page.locator('#duoDialog').waitFor({state:'hidden'});
  await page.locator('#contactMessageOpen').click();
  await page.locator('#visitorMessageBox').waitFor({state:'visible'});
  await page.locator('#contactProgrammer').click();
  await page.locator('#organizerForm').waitFor({state:'visible'});
  await page.locator('#visitorMessageBox').waitFor({state:'hidden'});
  await page.locator('#contactMessageOpen').click();
  await page.locator('#visitorMessageBox').waitFor({state:'visible'});
  await page.locator('#organizerForm').waitFor({state:'hidden'});
  await page.locator('#contactMessageOpen').click();
  await page.locator('#visitorMessageBox').waitFor({state:'hidden'});
  assert.deepEqual(errors,[]);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.reload({waitUntil:'load'});
  assert.equal(await page.locator('#duoOpen').count(),1);
  assert.equal(await page.evaluate(async()=>{const r=await fetch('photos/photos.json');return r.ok}),true);
  assert.equal(await page.evaluate(async()=>{const r=await fetch('musique/musique.json');return r.ok}),true);
  assert.equal(await page.evaluate(async()=>{const r=await fetch('videos/videos.json');return r.ok}),true);
  await page.context().setOffline(false);
  await page.close();
 }
} finally {await browser.close()}
console.log('Browser smoke tests passed');
