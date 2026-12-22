const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const C=require('../extension/orders-left-core.js');
function harness(options={}){
  const url='https://www.ebay.com/sh/ord/?filter=status:ALL_ORDERS',store={},calls=[],tabs=new Map([[2,{id:2,url,status:'complete',windowId:17}]]);
  let listener,next=3;
  const snapshot={account:'seller',rows:[{id:'01-00001-00001',url:'https://www.ebay.com/sh/ord/details?orderid=01-00001-00001',date:'2026-10-15',note:'none',canceled:false,keywords:[]}],range:{start:1,end:1,total:1},first:true,terminal:true,hasNext:false};
  const writes=[];
  const chrome={runtime:{id:'gldn',onMessage:{addListener:fn=>listener=fn}},storage:{session:{
    get:async key=>({[key]:structuredClone(store[key])}),set:async value=>{writes.push(structuredClone(value));Object.assign(store,structuredClone(value));},remove:async keys=>{for(const key of Array.isArray(keys)?keys:[keys])delete store[key];}}},
    tabs:{get:async id=>{if(!tabs.has(id))throw Error('Tab closed');options.onGet?.(tabs.get(id),tabs,store);return tabs.get(id);},
      create:async options=>{while(tabs.has(next))next++;const tab={id:next++,status:'complete',...options};tabs.set(tab.id,tab);calls.push(['create',structuredClone(options)]);return tab;},
      update:async(id,value)=>{Object.assign(tabs.get(id),value);options.onUpdate?.(tabs.get(id),tabs,store);calls.push(['update',id,structuredClone(value)]);return tabs.get(id);},
      reload:async id=>{tabs.get(id).discarded=false;calls.push(['reload',id]);},
      remove:async id=>{tabs.delete(id);calls.push(['remove',id]);},onRemoved:{addListener:()=>{}}},
    scripting:{executeScript:async request=>{calls.push(['script',request]);const override=options.onScript?.(request,tabs,store,snapshot);return override!==undefined?override:request.files?[]:[{result:{ok:true,data:structuredClone(snapshot)}}];}}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../extension/orders-left-background.js'),'utf8'),{chrome,GLDN_ORDERS_LEFT:C,crypto,structuredClone,Date,Map,Number,Promise,clearTimeout,setTimeout:(fn,ms)=>setTimeout(fn,ms>=10000?200:0)});
  const sender={id:'gldn',frameId:0,tab:tabs.get(2)};
  const send=(op,identity=sender,extra={})=>new Promise(resolve=>listener({type:'ordersLeft',op,...extra},identity,resolve));
  const finish=async()=>{for(let n=0;n<100;n++){const result=await send('status');if(result.result&&!result.result.busy)return result.result;await new Promise(resolve=>setTimeout(resolve,3));}throw Error('Fixture did not finish');};
  return {store,calls,tabs,send,sender,snapshot,finish,writes};
}
test('the counter uses one inactive reader owned by the source tab and window, then closes it',async()=>{
  const h=harness();assert.equal((await h.send('start')).ok,true);const result=await h.finish();
  assert.equal(result.complete,true);assert.equal(result.summary.pending,1);
  const created=h.calls.find(call=>call[0]==='create')[1];assert.deepEqual(created,{url:'about:blank',active:false,windowId:17,openerTabId:2});
  assert.equal(h.calls.filter(call=>call[0]==='remove').length,1);assert.equal(h.tabs.size,1);
});
test('website, iframe and another extension cannot start or inspect a count',async()=>{
  const h=harness();
  for(const sender of [{id:'other',frameId:0,tab:h.sender.tab},{id:'gldn',frameId:1,tab:h.sender.tab},{id:'gldn',url:'https://www.ebay.com/sh/ord/'}]){
    assert.equal((await h.send('start',sender)).ok,false);assert.equal((await h.send('status',sender)).ok,false);
  }
  assert.equal(h.calls.length,0);
});
test('reader tabs cannot recursively launch their own counts',async()=>{
  const h=harness();h.store['gldnOrdersLeftWorker:2']={owner:1};
  assert.equal((await h.send('eligible')).ok,false);assert.equal((await h.send('start')).ok,false);assert.equal(h.calls.length,0);
});
test('caller-supplied URLs cannot redirect the order reader',async()=>{
  const h=harness();await h.send('start',h.sender,{url:'https://evil.test/'});await h.finish();
  assert.equal(h.calls.find(call=>call[0]==='update')[2].url,h.sender.tab.url);
});
test('a noted tracking order still verifies refund and note against the exact detail page',async()=>{
  const h=harness({onScript:request=>{
    if(request.args?.[0]!=='detail')return;
    const {id,openMenu}=request.args[1];assert.equal(openMenu,false);
    return [{result:{ok:true,data:{id,canceled:false,refunded:true,note:'present',noteText:'Stored detail'}}}];
  }});
  const row=h.snapshot.rows[0];
  Object.assign(row,{note:'present',keywords:['Add Tracking','Check']});
  await h.send('start');const result=await h.finish();
  assert.equal(result.complete,true);assert.equal(result.summary.keywords[0].count,0);
  assert.equal(result.summary.keywords[2].orders[0].noteText,'Stored detail');
  let current=(await h.send('visible')).result.summary;
  assert.equal(current.keywords[1].orders[0].noteText,'Stored detail');
  row.noteText='Revised';current=(await h.send('visible')).result.summary;
  assert.equal(current.keywords[2].orders[0].noteText,'Revised');
  row.note='none';current=(await h.send('visible')).result.summary;
  assert.equal(current.keywords[2].orders[0].noteText,'');assert.equal(current.pending,0);
});
test('refund and edit signals do not end the read before the saved note loads',async()=>{
  let reads=0;
  const h=harness({onScript:r=>{
    if(r.args?.[0]!=='detail')return;
    reads++;
    return [{result:{ok:true,data:{id:r.args[1].id,refunded:true,canceled:false,
      note:reads<=2?'unknown':'present',noteText:reads>4?'0 - 42.90 - TEST':''}}}];
  }});
  Object.assign(h.snapshot.rows[0],{note:'unknown',refunded:true,keywords:['Add Tracking']});
  await h.send('start');const result=await h.finish();
  assert.equal(result.summary.keywords[2].orders[0].noteText,'0 - 42.90 - TEST');
  assert.equal(result.summary.pending,0);assert.equal(result.summary.keywords[0].count,0);
  assert.equal(result.complete,true);
});
test('only unresolved notes get a bounded second pass; confirmed refunds never return to tracking',async()=>{
  let visits=0;
  const h=harness({onUpdate:(tab)=>{if(C.orderUrl(tab.url))visits++;},onScript:r=>{
    if(r.args?.[0]!=='detail')return;
    return [{result:{ok:true,data:{id:r.args[1].id,refunded:true,canceled:false,
      note:'present',noteText:visits===2?'Saved on retry':''}}}];
  }});
  Object.assign(h.snapshot.rows[0],{note:'present',refunded:true,keywords:['Add Tracking']});
  await h.send('start');const result=await h.finish();
  assert.equal(visits,2);assert.equal(result.summary.keywords[2].orders[0].noteText,'Saved on retry');
  assert.equal(result.summary.keywords[0].count,0);assert.equal(result.complete,true);
});
test('a mismatched order detail cannot supply a refund or a note',async()=>{
  const h=harness({onScript:r=>r.args?.[0]==='detail'?[{result:{ok:true,data:{id:'02-00001-00002',refunded:true,note:'present',noteText:'Wrong order'}}}]:undefined});
  h.snapshot.rows[0].keywords=['Add Tracking'];
  await h.send('start');const result=await h.finish();
  assert.equal(result.complete,false);assert.match(result.error,/different order/);
  assert.equal(result.summary.keywords[0].count,1);
  assert.equal(result.summary.keywords[0].orders[0].noteText,'');
});
test('visible saved notes and cancellations update the total without another full scan',async()=>{
  const h=harness();await h.send('start');await h.finish();
  h.snapshot.rows[0].note='present';let result=await h.send('visible');assert.equal(result.result.summary.pending,0);assert.equal(result.result.summary.noted,1);
  h.snapshot.rows[0].note='none';h.snapshot.rows[0].canceled=true;result=await h.send('visible');assert.equal(result.result.summary.pending,0);assert.equal(result.result.summary.canceled,1);
  assert.equal(h.calls.filter(call=>call[0]==='create').length,1);
});
test('changed accounts and filters cannot reuse a previous completed count',async()=>{
  const h=harness();await h.send('start');await h.finish();
  h.snapshot.account='other';assert.equal((await h.send('visible')).ok,false);
  const sender={...h.sender,tab:{...h.sender.tab,url:h.sender.tab.url+'&period=30_DAYS'}};
  assert.equal((await h.send('status',sender)).ok,false);
});
test('a background restart downgrades an unfinished stored read instead of reporting Complete',async()=>{
  const h=harness();h.store['gldnOrdersLeft:2']={owner:2,scope:C.scope(h.sender.tab.url),busy:true,complete:false,rows:{},pages:0};
  const result=await h.send('status');assert.equal(result.result.busy,false);assert.equal(result.result.complete,false);assert.match(result.result.error,/restarted/);
});
test('a disabled next control cannot complete before the native result range ends',async()=>{
  const h=harness();h.snapshot.range.total=2;await h.send('start');const result=await h.finish();
  assert.equal(result.complete,false);assert.match(result.error,/range was finished/);
});
test('usable order rows are read immediately even while Chrome still reports loading',async()=>{
  const h=harness({onUpdate:tab=>{tab.status='loading';}});await h.send('start');const result=await h.finish();
  assert.equal(result.complete,true);assert.equal(result.summary.pending,1);
  assert.ok(h.calls.filter(call=>call[0]==='script').every(([,request])=>request.injectImmediately===true));
});
test('tab selection and source/reader window moves do not replace the saved reader identity',async()=>{
  const h=harness({onUpdate:(tab,tabs)=>{delete tab.openerTabId;tab.windowId=29;tabs.get(2).windowId=31;}});
  await h.send('start');const result=await h.finish();assert.equal(result.complete,true);assert.equal(result.summary.pending,1);
});
test('a forged reader marker is rejected before any order data is read',async()=>{
  const h=harness({onGet:(tab,tabs,store)=>{if(tab.id!==2&&store['gldnOrdersLeftWorker:'+tab.id])store['gldnOrdersLeftWorker:'+tab.id].run='wrong-run';}});
  await h.send('start');const result=await h.finish();assert.equal(result.complete,false);assert.match(result.error,/saved order-reader identity/);
  assert.equal(h.calls.filter(call=>call[0]==='script'&&call[1].target.tabId!==2).length,0);
});
test('reader navigation to another order filter cannot masquerade as source data',async()=>{
  const h=harness({onUpdate:tab=>{tab.url+='&period=30_DAYS';}});await h.send('start');const result=await h.finish();
  assert.equal(result.complete,false);assert.match(result.error,/navigated away/);assert.equal(result.summary.checked,0);
});
test('a reader cannot cross normal/incognito profile boundaries',async()=>{
  const h=harness({onUpdate:tab=>{tab.incognito=true;}});await h.send('start');const result=await h.finish();
  assert.equal(result.complete,false);assert.match(result.error,/browser profiles/);
});
test('a discarded reader is reloaded without focusing it',async()=>{
  const h=harness({onUpdate:tab=>{tab.discarded=true;}});await h.send('start');const result=await h.finish();
  assert.equal(result.complete,true);assert.equal(h.calls.filter(call=>call[0]==='reload').length,1);
  assert.ok(h.calls.filter(call=>call[0]==='update').every(([,id,value])=>value.active!==true));
});
test('a frozen reader exposes Open reader attention and resumes without losing the run',async()=>{
  let probes=0;
  const h=harness({onGet:tab=>{if(tab.id!==2)tab.frozen=probes++===0;}});await h.send('start');const result=await h.finish();
  assert.equal(result.complete,true);assert.ok(h.writes.some(value=>value['gldnOrdersLeft:2']?.attention));
});
test('starting acknowledges the run before a delayed identity read and never scans source orders',async()=>{
  let release,identityCalls=0;
  const hold=new Promise(resolve=>{release=resolve;});
  const h=harness({onScript:(request,tabs,store,snapshot)=>{
    if(request.target.tabId===2&&request.args?.[0]==='identity'&&identityCalls++===0)return hold.then(()=>[{result:{ok:true,data:{account:snapshot.account}}}]);
  }});
  const first=await h.send('start');assert.equal(first.ok,true);assert.equal(first.result.busy,true);assert.equal(first.result.summary.checked,0);
  const again=await h.send('start');assert.equal(again.result.busy,true);assert.equal(identityCalls,1);
  assert.equal(h.calls.filter(call=>call[0]==='create').length,0);
  release();const result=await h.finish();assert.equal(result.complete,true);
  assert.ok(h.calls.filter(call=>call[0]==='script'&&call[1].target.tabId===2).every(([,request])=>request.args?.[0]==='identity'));
});
test('a timed-out helper response is awaited without piling up duplicate script reads',async()=>{
  let release,workerReads=0;
  const h=harness({onScript:(request,tabs,store,snapshot)=>{
    if(request.target.tabId!==2&&request.args?.[0]==='read'&&workerReads++===0)return new Promise(resolve=>{release=()=>resolve([{result:{ok:true,data:structuredClone(snapshot)}}]);});
  }});
  await h.send('start');
  for(let n=0;n<150&&!h.writes.some(value=>value['gldnOrdersLeft:2']?.attention);n++)await new Promise(resolve=>setTimeout(resolve,3));
  assert.ok(release);assert.ok(h.writes.some(value=>value['gldnOrdersLeft:2']?.attention));assert.equal(workerReads,1);
  assert.equal((await h.send('status')).result.busy,true);
  release();const result=await h.finish();assert.equal(result.complete,true);
  // Resolution can occur just before or during the retry; both require stable snapshots afterward.
  assert.ok(workerReads>=2&&workerReads<=3,'Only stable-snapshot confirmation reads are allowed after resolution');
});
test('an absent packaged reader is repaired once instead of injecting it on every snapshot',async()=>{
  let missing=true;
  const h=harness({onScript:request=>{
    if(request.target.tabId!==2&&request.args?.[0]==='read'&&missing){missing=false;return [{result:{ok:false,missing:true}}];}
  }});
  await h.send('start');const result=await h.finish();assert.equal(result.complete,true);
  assert.equal(h.calls.filter(call=>call[0]==='script'&&call[1].files).length,1);
});

test('five-page scans stop at page five, keep keyword matches on noted orders and never read page six',async()=>{
  let current=1,nextClicks=0;
  const h=harness({onScript:(request,tabs,store,snapshot)=>{
    if(request.target.tabId===2||request.files)return;
    if(request.args?.[0]==='next'){current++;nextClicks++;return [{result:{ok:true,data:{changed:true}}}];}
    if(request.args?.[0]==='read')return [{result:{ok:true,data:{...structuredClone(snapshot),rows:[{...snapshot.rows[0],id:'01-00001-'+String(current).padStart(5,'0'),url:'https://www.ebay.com/sh/ord/details?orderid=01-00001-'+String(current).padStart(5,'0'),refunded:false,noteText:current===2?'saved':'',note:current===2?'present':'none',keywords:current===5?['Add Tracking','Check']:['Check']}],range:{start:current,end:current,total:8},first:current===1,terminal:false,hasNext:true}}}];
  }});
  await h.send('start',h.sender,{pageLimit:100});const result=await h.finish();
  assert.equal(result.complete,true);assert.equal(result.limited,true);assert.equal(result.pages,5);assert.equal(result.pageLimit,5);assert.equal(nextClicks,4);
  assert.equal(result.summary.pending,4);assert.equal(result.summary.noted,1);
  assert.deepEqual(result.summary.keywords.map(value=>value.count),[1,5]);assert.match(result.message,/First 5 pages read/);
  h.snapshot.rows[0].id='01-00001-00006';await h.send('visible');assert.equal(h.calls.filter(call=>call[0]==='create').length,1);
});

test('a conflicting pager uses only the source filters in the existing Orders reader through page five',async()=>{
  const h=harness({onScript:(r,tabs,store,snapshot)=>{
    if(r.target.tabId===2||r.files)return;
    const action=r.args[0],tab=tabs.get(r.target.tabId);
    const offset=Number(new URL(tab.url).searchParams.get('offset'));
    if(action==='next')return [{result:{ok:true,data:{useOffset:true,url:'https://evil.test/'}}}];
    if(action==='read')return [{result:{ok:true,data:{...snapshot,range:{start:offset+1,end:offset+200,total:1501},
      rows:Array.from({length:200},(_,i)=>({...snapshot.rows[0],id:'01-00001-'+String(offset+i+1).padStart(5,'0')})),
      first:!offset,terminal:false,hasNext:true}}}];
  }});
  const original=h.sender.tab.url+='&period=90_DAYS&search=red%20blue&sort=-timePaid';
  await h.send('start');const result=await h.finish();
  assert.equal(result.complete,true,result.error);assert.equal(result.pages,5);assert.equal(result.summary.checked,1000);
  assert.equal(h.sender.tab.url,original);
  const changes=h.calls.filter(([op])=>op==='update');
  assert.deepEqual(changes.map(([,id,{url,active}])=>[id,C.scope(url),active]),Array(5).fill([3,C.scope(original),false]));
  assert.deepEqual(changes.map(([,id,{url}])=>Number(new URL(url).searchParams.get('offset'))),[0,200,400,600,800]);
});

test('a fallback never accepts a redirected filter or a different seller',async()=>{
  for(const changed of ['filter','seller','total']){
    const h=harness({onUpdate:tab=>{
      if(changed==='filter'&&tab.url.includes('offset='))tab.url+='&period=30_DAYS';
    },onScript:(r,tabs,store,snapshot)=>{
      if(r.target.tabId===2||r.files)return;
      if(r.args[0]==='next')return [{result:{ok:true,data:{useOffset:true}}}];
      const next=tabs.get(r.target.tabId).url.includes('offset=');
      return [{result:{ok:true,data:{...snapshot,terminal:next,hasNext:!next,
        account:next&&changed==='seller'?'another-seller':'seller',
        range:next?{start:2,end:2,total:changed==='total'?3:2}:{start:1,end:1,total:2}}}}];
    }});
    await h.send('start');const result=await h.finish();
    assert.equal(result.complete,false);assert.equal(result.pages,1);
    assert.match(result.error,/navigated away|account changed|total changed/);
  }
});

test('missing keyword evidence cannot falsely report a complete scan',async()=>{
  const h=harness();delete h.snapshot.rows[0].keywords;await h.send('start');const result=await h.finish();
  assert.equal(result.complete,false);assert.equal(result.summary.keywordUnknown,1);assert.match(result.error,/keyword\/status/);
});

test('a later starting page reveals lazy navigation before returning to the native first page',async()=>{
  let stage=0;
  const h=harness({onScript:(request,tabs,store,snapshot)=>{
    if(request.target.tabId===2||request.files)return;
    const action=request.args?.[0];
    if(action==='reveal-pagination'){stage=1;return [{result:{ok:true,data:{changed:true}}}];}
    if(action==='first'){stage=2;return [{result:{ok:true,data:{changed:true}}}];}
    if(action==='read')return [{result:{ok:true,data:{...structuredClone(snapshot),first:stage===2,canFirst:stage===1,canPrevious:false}}}];
  }});
  await h.send('start');const result=await h.finish();assert.equal(result.complete,true);assert.equal(stage,2);
  const actions=h.calls.filter(call=>call[0]==='script'&&call[1].target.tabId!==2).map(call=>call[1].args?.[0]);
  assert.ok(actions.indexOf('reveal-pagination')<actions.indexOf('first'));
});

function readerFixture({active=true,incognito=false}={}){
  const h=harness(),tab={id:3,url:h.sender.tab.url,status:'complete',windowId:17,incognito};h.tabs.set(3,tab);
  h.store['gldnOrdersLeft:2']={owner:2,scope:C.scope(tab.url),incognito:false,run:'known-run',index:active?3:null,detail:null,busy:false,complete:true,rows:{[h.snapshot.rows[0].id]:h.snapshot.rows[0]},pages:1,pageLimit:5,scanVersion:C.SCAN_VERSION};
  h.store['gldnOrdersLeftView:3']={owner:2,kind:'index',scope:C.scope(tab.url)};
  if(active)h.store['gldnOrdersLeftWorker:3']={owner:2,run:'known-run',kind:'index'};
  return {...h,readerSender:{id:'gldn',frameId:0,tab}};
}

function detailOnOrders(){
  const h=readerFixture(),state=h.store['gldnOrdersLeft:2'];
  delete h.store['gldnOrdersLeftView:3'];
  state.index=null;state.detail=3;state.complete=false;
  h.store['gldnOrdersLeftWorker:3'].kind='detail';
  h.readerSender.tab.active=true;
  return h;
}

test('returning from a detail helper to Orders starts clean, without mirroring the old count',async()=>{
  const h=detailOnOrders(),sender=h.readerSender;
  h.store['gldnOrdersLeft:3']={...h.store['gldnOrdersLeft:2'],owner:3,detail:null};
  assert.equal((await h.send('reader-return',sender)).ok,false);
  const result=await h.send('eligible',sender);
  assert.equal(result.ok,true,result.error);assert.equal(result.result.eligible,true);
  assert.equal(result.result.state,undefined);assert.equal((await h.send('status',sender)).result,null);
  assert.equal(h.store['gldnOrdersLeft:2'].detail,null);
  assert.equal(h.store['gldnOrdersLeftWorker:3'],undefined);
  assert.equal(h.calls.length,0);
});

test('a hidden detail redirect cannot start a scan or be closed as an order detail on recount',async()=>{
  const h=detailOnOrders(),sender=h.readerSender;sender.tab.active=false;
  const result=await h.send('eligible',sender);
  assert.equal(result.ok,true,result.error);assert.equal(result.result.detached,true);
  assert.equal((await h.send('start',sender)).ok,false);
  await h.send('start');await h.finish();
  assert.ok(h.tabs.has(3));assert.equal(h.calls.some(c=>c[0]==='remove'&&c[1]===3),false);
  assert.equal((await h.send('eligible',sender)).result.detached,true);
  sender.tab.active=true;
  assert.equal((await h.send('eligible',sender)).result.eligible,true);
  assert.equal(h.store['gldnOrdersLeftView:3'],undefined);
});

test('detail recovery refuses wrong run, wrong tab, conflicting view and incognito markers',async()=>{
  for(const change of [h=>{h.store['gldnOrdersLeftWorker:3'].run='other';},
    h=>{h.store['gldnOrdersLeft:2'].detail=4;},h=>{h.store['gldnOrdersLeftView:3']={owner:2,kind:'index'};},
    h=>{h.readerSender.tab.incognito=true;}]){
    const h=detailOnOrders();change(h);
    assert.equal((await h.send('eligible',h.readerSender)).ok,false);
    assert.equal((await h.send('start',h.readerSender)).ok,false);
    assert.ok(h.store['gldnOrdersLeftWorker:3']);assert.equal(h.calls.length,0);
  }
});

test('reader tabs mirror existing results and return to their verified source without starting scans',async()=>{
  const h=readerFixture();const context=await h.send('eligible',h.readerSender);
  assert.equal(context.ok,true);assert.equal(context.result.eligible,false);assert.equal(context.result.reader,true);assert.equal(context.result.state.summary.pending,1);
  assert.equal((await h.send('start',h.readerSender)).ok,false);
  assert.equal((await h.send('reader-return',h.readerSender)).ok,true);assert.equal(h.tabs.get(2).active,true);
  assert.equal(h.calls.filter(call=>call[0]==='create'||call[0]==='script').length,0);
});

test('completed active readers keep a results view after the working marker has been cleaned',async()=>{
  const h=readerFixture({active:false});const context=await h.send('eligible',h.readerSender);
  assert.equal(context.result.reader,true);assert.equal(context.result.state.complete,true);
  assert.equal((await h.send('start',h.readerSender)).ok,false);assert.equal(h.calls.length,0);
});

test('a closed source releases an orphaned reader instead of hiding its panel forever',async()=>{
  const h=readerFixture();h.tabs.delete(2);
  assert.equal((await h.send('eligible',h.readerSender)).result.detached,true);
  h.readerSender.tab.active=true;const context=await h.send('eligible',h.readerSender);
  assert.equal(context.result.eligible,true);assert.equal(context.result.reader,false);
  assert.equal(h.store['gldnOrdersLeftWorker:3'],undefined);assert.equal(h.store['gldnOrdersLeftView:3'],undefined);
});

test('reader mirrors reject forged ownership and incognito crossings even after filters change',async()=>{
  for(const change of [h=>{h.store['gldnOrdersLeftWorker:3'].run='wrong';},h=>{h.tabs.get(3).incognito=true;}]){
    const h=readerFixture();change(h);h.tabs.get(3).active=true;h.tabs.get(3).url+='&period=30_DAYS';
    assert.equal((await h.send('eligible',h.readerSender)).ok,false);assert.equal((await h.send('reader-return',h.readerSender)).ok,false);
    assert.equal(h.calls.filter(call=>call[0]==='update'||call[0]==='create').length,0);
  }
});

test('changed Orders filters retire stale mirrors without exposing results or creating hidden scans',async()=>{
  for(const active of [true,false])for(const change of ['owner','reader','expired']){
    const h=readerFixture({active}),tab=h.readerSender.tab;
    if(change==='expired')delete h.store['gldnOrdersLeft:2'];
    else h.tabs.get(change==='owner'?2:3).url='https://www.ebay.com/sh/ord/?filter=status:AWAITING_SHIPMENT';
    const hidden=await h.send('eligible',h.readerSender);
    assert.equal(hidden.result.detached,true);assert.equal(hidden.result.state,undefined);
    assert.equal((await h.send('reader-return',h.readerSender)).ok,false);
    assert.equal((await h.send('start',h.readerSender)).ok,false);
    tab.active=true;
    const fresh=await h.send('eligible',h.readerSender);
    assert.equal(fresh.result.eligible,true);assert.equal(fresh.result.reader,false);
    assert.equal(h.store['gldnOrdersLeftView:3'],undefined);assert.equal(h.store['gldnOrdersLeftWorker:3'],undefined);
    assert.equal((await h.send('status',h.readerSender)).result,null);assert.equal(h.calls.length,0);
  }
});

test('restarted reader views expose a partial result instead of a perpetually busy or missing panel',async()=>{
  const h=readerFixture();h.store['gldnOrdersLeft:2'].busy=true;
  const context=await h.send('eligible',h.readerSender);assert.equal(context.result.reader,true);assert.equal(context.result.state.busy,false);assert.equal(context.result.state.complete,false);
  assert.match(context.result.state.error,/restarted/);
});
