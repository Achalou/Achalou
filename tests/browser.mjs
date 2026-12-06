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
  // Simulated API responses: never submit to production.
  let responseOk=true, calls=0;
  await page.route('https://achalou-admin.achalou24.workers.dev/message-public',async route=>{
   calls++;
   await route.fulfill({status:responseOk?200:500,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify({ok:responseOk})});
  });
  await page.locator('#contactMessageOpen').click();
  for(const ok of [true,false]){
   responseOk=ok;
   await page.locator('#publicMessageForm').evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
   await page.locator('#publicMessageStatus.'+(ok?'ok':'err')).waitFor({state:'visible'});
   assert.equal(await page.locator('#publicMessageForm button[type="submit"]').isEnabled(),true);
  }
  assert.equal(calls,2);
  await page.locator('#contactMessageOpen').click();
  let organizerCalls=0;
  await page.route('https://achalou-admin.achalou24.workers.dev/organisateur-public',async route=>{
   organizerCalls++;
   await route.fulfill({status:responseOk?200:500,headers:{'access-control-allow-origin':'*'},contentType:'application/json',body:JSON.stringify({ok:responseOk})});
  });
  await page.locator('#contactProgrammer').click();
  const organizer=page.locator('#organizerForm');
  await organizer.evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  assert.match(await page.locator('#organizerStatus').textContent(),/téléphone/);
  assert.equal(organizerCalls,0);
  for(const ok of [true,false]){
   responseOk=ok;
   await organizer.locator('input[name="email"]').fill('test@example.invalid');
   await organizer.evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
   await page.locator('#organizerStatus.'+(ok?'ok':'err')).waitFor({state:'visible'});
   assert.equal(await organizer.locator('button[type="submit"]').isEnabled(),true);
  }
  assert.equal(organizerCalls,2);
  await page.locator('#contactProgrammer').click();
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
