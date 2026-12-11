/* Wardrobe app tests. Run: npm test */
const {JSDOM,VirtualConsole}=require('jsdom');
const fs=require('fs');const html=fs.readFileSync(require('path').join(__dirname,'..','index.html'),'utf8');
const errs=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>{if(!/scrollTo|not implemented/i.test(e.message))errs.push(e.message)});vc.on('error',e=>errs.push(String(e)));
const seed=[
{id:'a1',base:'b5',n:'Black tee',slot:'top',c:'black',form:[1,2],fit:'slim',price:20,wears:['2026-11-01'],added:'2026-07-01'},
{id:'a2',base:'custom',n:'White oxford',slot:'top',c:'white',form:[2,3],fit:'slim',price:60,wears:[],added:'2026-07-01'},
{id:'a3',base:'b1',n:'Charcoal trousers',slot:'bottom',c:'charcoal',form:[2,3],fit:'slim',price:80,bk:'trouser',wears:[],added:'2026-07-01'},
{id:'a4',base:'b10',n:'Indigo jeans',slot:'bottom',c:'navy',form:[1,2],fit:'slim',price:70,bk:'jean',wears:['2026-08-01'],added:'2026-07-01'},
{id:'a5',base:'b8',n:'White sneakers',slot:'shoe',c:'white',form:[1,2],fit:'-',price:90,stype:'sneaker_retro',wears:[],added:'2026-07-01'},
{id:'a6',base:'b2',n:'Black boots',slot:'shoe',c:'black',form:[2,3],fit:'-',price:190,stype:'boot_dress',wears:[],added:'2026-07-01'}];
const dom=new JSDOM(html,{runScripts:'dangerously',virtualConsole:vc,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('wd1_closet',JSON.stringify(seed));w.scrollTo=()=>{};}});
const w=dom.window,d=w.document;let pass=0,fail=0;const ok=(c,m)=>{if(c)pass++;else{fail++;console.log('FAIL',m);}};
const click=s=>{const e=typeof s==='string'?d.querySelector(s):s;if(!e){fail++;console.log('MISSING',s);return;}e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
const ls=k=>JSON.parse(w.localStorage.getItem('wd1_'+k));
ok(/outfit/.test(d.querySelector('#closet h1').textContent),'headline');
const n0=+d.querySelector('#closet h1').textContent.match(/\d+/)[0];ok(n0>0,'outfits>0 '+n0);
ok(d.querySelectorAll('#closet .pc').length===6,'6 pieces');
ok(d.querySelector('#closet .of'),'pick card');
click('#closet [data-a=wear]');ok(ls('closet').reduce((a,p)=>a+p.wears.length,0)>=5,'wear logged');
click('#toast button');ok(ls('closet').reduce((a,p)=>a+p.wears.length,0)===2,'wear undone');
click('#closet [data-a=fav]');ok(ls('fav').length===1,'fav');
click('#closet [data-a=shuf]');
['outfits','shop','fit','more','closet'].forEach(t=>{click('#tb [data-v='+t+']');ok(d.querySelector('#'+t).classList.contains('on'),'tab '+t);});
click('#tb [data-v=outfits]');ok(d.querySelectorAll('#outfits .of').length===Math.min(n0,40),'outfit cards');
click('#outfits [data-a=of][data-v=fav]');ok(d.querySelectorAll('#outfits .of').length===1,'fav filter');
click('#outfits [data-a=season][data-v=cool]');ok(ls('season')==='cool','season');click('#outfits [data-a=season][data-v=all]');
click('#tb [data-v=shop]');ok(d.querySelectorAll('#shop .gain').length>0,'next buy list');
for(const s of ['wish','basics','sales','stores','next']){click('#shop [data-a=sub][data-v='+s+']');ok(d.querySelector('#shop .cd'),'shop '+s);}
click('#shop [data-a=wishbasic]');ok(ls('wish').length===1,'wish add');
click('#shop [data-a=sub][data-v=wish]');click('#shop [data-a=wbuy]');ok(ls('wish').length===0&&ls('closet').length===7,'wbuy');
click('#shop [data-a=sub][data-v=next]');const c1=ls('closet').length;click('#shop [data-a=bought]');ok(ls('closet').length===c1+1,'bought');ok(ls('sess').length===2,'sess log');
click('#tb [data-v=fit]');const mi=d.querySelector('[data-meas=chest]');mi.value='40';mi.dispatchEvent(new w.Event('input',{bubbles:true}));mi.dispatchEvent(new w.Event('change',{bubbles:true}));ok(ls('meas').chest===40,'meas');
d.getElementById('fc-chest').value='44';click('#fit [data-a=fitcheck]');ok(/sweet spot/.test(d.getElementById('fc-out').textContent),'fitcheck');
click('#fit [data-a=sub][data-v=brands]');ok(d.querySelectorAll('#fit .size').length>5,'brand sizes');
click('#fit [data-a=sub][data-v=colors]');click('#fit [data-a=cm][data-w=a][data-c=black]');click('#fit [data-a=cm][data-w=b][data-c=white]');ok(/They match/.test(d.querySelector('#fit .verdict').textContent),'matcher');
click('#tb [data-v=more]');click('#more [data-a=care]');ok(Object.keys(ls('care')).length===1,'care');
click('#more [data-a=sub][data-v=rules]');ok(d.querySelectorAll('#more .note').length>=12,'rules');
click('#more [data-a=sub][data-v=backup]');ok(/Storage/.test(d.querySelector('#more').textContent),'backup');
// add sheet
click('#tb [data-v=closet]');click('#fab');ok(d.getElementById('sheet').classList.contains('on'),'sheet open');
const nm=d.getElementById('af-n');nm.value='Olive overshirt';nm.dispatchEvent(new w.Event('input',{bubbles:true}));
click('#sheet [data-a=afset][data-v=layer]');ok(d.getElementById('af-n').value==='Olive overshirt','name kept');
click('#sheet .sws [data-c=olive]');ok(/Olive/.test(d.querySelector('#sheet .det').textContent),'colour set');
const c2=ls('closet').length;click('#sheet [data-a=afadd][data-dest=closet]');ok(ls('closet').length===c2+1&&!d.getElementById('sheet').classList.contains('on'),'added');
// shoe type
click('#fab');click('#sheet [data-a=afset][data-v=shoe]');const st=d.getElementById('af-st');st.value='sandal';st.dispatchEvent(new w.Event('input',{bubbles:true}));ok(/shorts/i.test(d.querySelector('#sheet').textContent),'shoe info');
click('#sheet [data-a=quick][data-id=b8]');ok(d.getElementById('af-n').value.length>0,'quick fill');click('#sheet [data-a=sheetclose]');
// edit + delete + undo
click('#closet .pc');ok(/Edit piece/.test(d.querySelector('#sheet').textContent),'edit');
const e=d.getElementById('af-n');e.value='Renamed';e.dispatchEvent(new w.Event('input',{bubbles:true}));click('#sheet [data-a=afsave]');ok(ls('closet')[0].n==='Renamed','rename');
click('#closet .pc');click('#sheet [data-a=del]');const c3=ls('closet').length;click('#toast button');ok(ls('closet').length===c3+1&&ls('closet')[0].n==='Renamed','delete undo');
click('#closet .pc');click('#sheet [data-a=pieceout]');ok(d.querySelector('#outfits').classList.contains('on')&&/with Renamed/.test(d.querySelector('#outfits').textContent),'piece outfits');
// check mode
click('#tb [data-v=shop]');click('#shop [data-a=addopen]');ok(/Should I buy it/.test(d.querySelector('#sheet').textContent),'check mode');click('#sheet [data-a=afadd][data-dest=wish]');ok(ls('wish').length===1,'check->wish');
// colour reader on synthetic pixels
const Z=140,px=new Uint8ClampedArray(Z*Z*4);for(let i=0;i<Z*Z;i++){const x=i%Z,y=i/Z|0,inn=x>30&&x<110&&y>30&&y<110;px[i*4]=inn?40:245;px[i*4+1]=inn?50:245;px[i*4+2]=inn?90:245;px[i*4+3]=255;}
const r=w.eval('readColor')(px,Z,35,35,105,105);ok(r&&r.color==='navy','reads navy '+(r&&r.color));
ok(w.eval('today')()===(()=>{const x=new Date();return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')})(),'local date');
// empty state
const d2=new JSDOM(html,{runScripts:'dangerously',virtualConsole:vc,url:'https://y.test/',beforeParse(w){w.scrollTo=()=>{};}});ok(/Start your closet/.test(d2.window.document.querySelector('#closet h1').textContent),'empty');
console.log(pass,'pass',fail,'fail');if(fail||errs.length)process.exitCode=1;if(errs.length)console.log('ERRS',errs.slice(0,5));
