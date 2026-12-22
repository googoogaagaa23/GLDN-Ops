(()=>{
  'use strict';
  const C=globalThis.GLDN_ORDERS_LEFT,key=id=>'gldnOrdersLeft:'+id,marker=id=>'gldnOrdersLeftWorker:'+id,viewKey=id=>'gldnOrdersLeftView:'+id;
  const tasks=new Map(),reads=new Map();
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  function bounded(promise,message,ms=30000){
    let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms);})]).finally(()=>clearTimeout(timer));
  }
  async function execute(id,action,args){
    const invoke=()=>chrome.scripting.executeScript({target:{tabId:id},injectImmediately:true,func:(action,args)=>{
      if(typeof globalThis.GLDN_ORDERS_LEFT_READER!=='function')return {ok:false,missing:true};
      try{return {ok:true,data:globalThis.GLDN_ORDERS_LEFT_READER(action,args)};}catch(e){return {ok:false,error:e.message};}
    },args:[action,args]});
    let result=await invoke();
    if(result[0]?.result?.missing){
      await chrome.scripting.executeScript({target:{tabId:id},injectImmediately:true,files:['orders-left-core.js','orders-left-reader.js']});
      result=await invoke();
    }
    if(!result[0]?.result?.ok)throw Error(result[0]?.result?.error||'The order reader did not respond.');
    return result[0].result.data;
  }
  async function read(id,action='read',args={}){
    const signature=JSON.stringify([action,args]);let pending=reads.get(id);
    if(pending&&pending.signature!==signature)throw Error('The previous order read is still running. Wait for it to finish, then Recount.');
    if(!pending){
      pending={signature,promise:execute(id,action,args)};reads.set(id,pending);
      pending.promise.then(()=>{if(reads.get(id)===pending)reads.delete(id);},()=>{if(reads.get(id)===pending)reads.delete(id);});
    }
    return bounded(pending.promise,'The reader tab did not respond to the order read.');
  }
  async function senderTab(sender){
    if(sender.id!==chrome.runtime.id||(sender.frameId||0)!==0||!Number.isInteger(sender.tab?.id)||!C.ordersUrl(sender.tab.url))throw Error('The count must start from this eBay Orders tab.');
    const tab=await chrome.tabs.get(sender.tab.id);
    if(C.scope(tab.url)!==C.scope(sender.tab.url))throw Error('The eBay order filters changed.');
    return tab;
  }
  async function source(sender){
    const tab=await senderTab(sender);
    if((await chrome.storage.session.get(marker(tab.id)))[marker(tab.id)]||(await chrome.storage.session.get(viewKey(tab.id)))[viewKey(tab.id)])throw Error('A background reader cannot start another count.');
    return tab;
  }
  async function releaseReader(tab,allowDetach){
    if(!allowDetach)throw Error('This tab is no longer showing the original reader. Return to the original Orders tab instead.');
    if(!tab.active)return {detached:true};
    await chrome.storage.session.remove([marker(tab.id),viewKey(tab.id),key(tab.id)]);
    return null;
  }
  async function readerView(sender,allowDetach=false){
    const tab=await senderTab(sender),active=(await chrome.storage.session.get(marker(tab.id)))[marker(tab.id)],saved=(await chrome.storage.session.get(viewKey(tab.id)))[viewKey(tab.id)],proof=saved||active;
    if(!proof)return null;
    if(!Number.isInteger(proof.owner)||proof.owner===tab.id)throw Error('The saved order-reader identity is invalid.');
    if(saved?.kind==='released'&&!active)return releaseReader(tab,allowDetach);
    // An order-details helper can land back on the list (Back, Orders link, or eBay redirect).
    // It must never mirror another tab's orders, even when both have identical filters.
    const detail=!saved&&active?.kind==='detail'&&typeof active.run==='string'&&active.run.length>0;
    if(!detail&&proof.kind!=='index')throw Error('The saved order-reader identity is invalid.');
    let owner;
    try{owner=await chrome.tabs.get(proof.owner);}catch{
      return releaseReader(tab,allowDetach);
    }
    const state=tasks.get(owner.id)||(await chrome.storage.session.get(key(owner.id)))[key(owner.id)];
    if(Boolean(tab.incognito)!==Boolean(owner.incognito)||state&&Boolean(tab.incognito)!==Boolean(state.incognito))throw Error('The order reader changed browser profiles.');
    if(state&&state.owner!==owner.id||active&&(active.owner!==owner.id||active.kind!==proof.kind||state&&(active.run!==state.run||state[proof.kind]!==tab.id)))throw Error('The saved order-reader identity no longer matches this count.');
    if(detail||!state||C.scope(owner.url)!==state.scope||C.scope(tab.url)!==state.scope||saved&&saved.scope!==state.scope){
      // A retained reader can become a normal Orders tab after the operator changes filters.
      // Never launch another scan from a hidden worker or carry over the previous results.
      if(!allowDetach||!tab.active)return releaseReader(tab,allowDetach);
      if(active&&state){
        state[proof.kind]=null;
        if(state.busy){
          state.busy=false;state.complete=false;state.message='Partial read';
          state.error=detail?'The detail tab returned to Orders. Recount to finish.':'The reader filters changed. Recount to refresh these orders.';
        }
        await save(state);
      }
      return releaseReader(tab,allowDetach);
    }
    if(!saved)await chrome.storage.session.set({[viewKey(tab.id)]:{owner:owner.id,kind:'index',scope:state.scope}});
    if(state.busy&&!tasks.has(owner.id)){state.busy=false;state.complete=false;state.message='Partial read';state.error='The background reader restarted. Return to Orders and Recount to finish.';await save(state);}
    return {owner,state};
  }
  const save=state=>chrome.storage.session.set({[key(state.owner)]:structuredClone(state)});
  function view(state){
    if(!state)return null;
    const summary=C.summary(Object.values(state.rows));
    return {scope:state.scope,busy:state.busy,complete:state.complete,pages:state.pages,pageLimit:state.pageLimit,scanVersion:state.scanVersion,limited:state.limited===true,checkedAt:state.checkedAt||0,updatedAt:state.updatedAt,
      message:state.message,error:state.error||'',attention:state.attention===true,summary,hasReader:!!(state.detail||state.index)};
  }
  async function owned(state,id){
    if(![state.index,state.detail].includes(id))throw Error('This tab does not belong to the order count.');
    const tab=await chrome.tabs.get(id);
    const proof=(await chrome.storage.session.get(marker(id)))[marker(id)];
    const kind=id===state.index?'index':'detail';
    if(!proof||proof.owner!==state.owner||proof.run!==state.run||proof.kind!==kind)throw Error('The saved order-reader identity no longer matches this count.');
    if(Boolean(tab.incognito)!==Boolean(state.incognito))throw Error('The order reader changed browser profiles.');
    return tab;
  }
  async function cleanup(state){
    for(const id of [state.index,state.detail].filter(Number.isInteger)){
      try{
        const tab=await owned(state,id);
        const url=tab.pendingUrl||tab.url;
        if(id===state.detail&&C.ordersUrl(url)){
          // Keep a returned tab dormant until selected, even after its old scan is gone.
          await chrome.storage.session.set({[viewKey(id)]:{owner:state.owner,kind:'released'}});
        }else if(!tab.active&&(id===state.index?C.scope(url)===state.scope:C.orderUrl(url))){
          await chrome.tabs.remove(id);
        }
        await chrome.storage.session.remove(marker(id));
      }catch{}
    }
    state.index=null;state.detail=null;
  }
  async function check(state){
    if(!state.busy||tasks.get(state.owner)!==state)throw Error('The order count was stopped.');
    const owner=await chrome.tabs.get(state.owner);
    if(C.scope(owner.url)!==state.scope)throw Error('The eBay Orders tab or its filters changed.');
    if(Boolean(owner.incognito)!==Boolean(state.incognito))throw Error('The eBay Orders tab changed browser profiles.');
    state.windowId=owner.windowId;
  }
  async function worker(state,kind,url){
    await check(state);
    const old=state[kind];
    if(old){
      const tab=await owned(state,old);
      if(kind==='detail'&&!C.orderUrl(tab.pendingUrl||tab.url))throw Error('The detail reader navigated away. Recount to finish.');
      await chrome.tabs.update(old,{url,active:false});return old;
    }
    const tab=await chrome.tabs.create({url:'about:blank',active:false,windowId:state.windowId,openerTabId:state.owner});
    state[kind]=tab.id;
    await chrome.storage.session.set({[marker(tab.id)]:{owner:state.owner,run:state.run,kind}});await save(state);
    if(kind==='index')await chrome.storage.session.set({[viewKey(tab.id)]:{owner:state.owner,kind:'index',scope:state.scope}});
    await chrome.tabs.update(tab.id,{url,active:false});return tab.id;
  }
  async function settled(state,id,action,args={},predicate=()=>true,maxMs=90000){
    const until=Date.now()+maxMs;let previous='',reloaded=false,error=action==='detail'?'The order details have not exposed a saved-note status yet.':'The eBay order list has not exposed readable rows yet.';
    while(Date.now()<until){
      await check(state);
      try{
        const tab=id===state.owner&&action==='identity'?await chrome.tabs.get(id):await owned(state,id);
        if(id!==state.owner&&tab.discarded&&!reloaded){reloaded=true;await chrome.tabs.reload(id);previous='';}
        if(tab.frozen){state.attention=true;state.message='The browser paused the background reader. Open reader to let it continue.';error=state.message;state.updatedAt=Date.now();await save(state);await pause(1000);continue;}
        state.attention=false;
        const matches=url=>action==='detail'?C.orderUrl(url)?.id===args.id:C.scope(url)===state.scope;
        if(!matches(tab.url)){
          if(/signin\.|\/splashui\/|\/captcha\b/i.test(tab.url||''))throw Error('eBay needs sign-in or verification in the reader tab.');
          if(matches(tab.pendingUrl)||/^about:blank(?:#.*)?$/.test(tab.url||'')){await pause(450);continue;}
          throw Error('The order reader navigated away from the selected orders or order details.');
        }
        // A rendered native table is usable while unrelated page resources load.
        const page=await read(id,action,action==='detail'&&tab.active?{...args,revealNote:false}:args);
        if(action==='read'&&page.scope&&page.scope!==state.scope)throw Error('The reader order filters changed.');
        if(state.account&&page.account&&state.account!==page.account)throw Error('The signed-in eBay account changed.');
        if(predicate(page)){
          const signature=JSON.stringify(page);
          if(signature===previous)return page;
          previous=signature;
        }else{previous='';error=action==='detail'?'The order note status is still unavailable.':'The native order page has not advanced to the expected results.';}
      }catch(e){previous='';error=e.message;if(/different order|filters changed|account changed|verification|sign-in|saved order-reader|browser profiles|navigated away|No tab with|Tab closed/i.test(error))throw e;
        if(/did not respond|still running/.test(error)){state.attention=true;state.message='Waiting for the eBay reader. Open reader if the browser has paused it.';state.updatedAt=Date.now();await save(state);}
      }
      await pause(450);
    }
    throw Error(error+' Use Open reader to inspect eBay, then Recount to retry.');
  }
  async function readOrder(state,row,retry=false){
    if(row.canceled===true)return;
    const checkRefund=row.refunded==null&&row.keywords?.includes('Add Tracking');
    const needNote=row.note==='unknown'||!row.refunded&&(row.canceled!==false||row.note==='none'&&!row.date);
    if(!checkRefund&&!C.needsNoteText(row)&&!needNote)return;
    try{
      const parsed=C.orderUrl(row.url);if(!parsed||parsed.id!==row.id)throw Error('The order detail link could not be verified.');
      const detailId=await worker(state,'detail',parsed.url);
      let waiting=0;
      const args={id:row.id,openMenu:row.note==='unknown'};
      const detail=await settled(state,detailId,'detail',args,value=>{
        if(value.id!==row.id)throw Error('The order detail reader changed to a different order.');
        if(value.canceled===true)return true;
        if(checkRefund&&value.refunded!==true&&value.canceled!==false)return false;
        // Refund status and the Edit control can render several polls before My note.
        const shown=row.refunded||value.refunded||row.keywords?.length;
        const missing=shown&&!row.noteText&&!value.noteText&&
          (row.note==='present'||value.note==='present'||row.note==='unknown'&&value.note!=='none');
        if(missing){
          // Only the inactive helper may reveal a lazy note below the order items.
          if(++waiting===2)args.revealNote=true;
          return waiting>=(retry?10:6);
        }
        return value.refunded===true||value.note!=='unknown'||!needNote&&value.canceled===false;
      });
      state.rows[row.id]={...row,refunded:row.refunded===true||detail.refunded===true,
        canceled:detail.canceled??row.canceled,date:row.date||detail.date,
        note:detail.note==='present'||row.note==='present'?'present':detail.note==='none'?'none':row.note,
        noteText:detail.noteText||row.noteText,refundCheckFailed:false};
    }catch(e){
      if(!state.busy||/account changed|filters changed|sign-in|verification|different order|browser profiles|saved order-reader|navigated away/i.test(e.message))throw e;
      if(checkRefund)row.refundCheckFailed=true;
      state.readErrors=(state.readErrors||0)+1;
    }
    state.updatedAt=Date.now();await save(state);
  }
  async function turnPage(state,id,page,action){
    await check(state);
    await owned(state,id);
    const result=await read(id,action,{scope:state.scope,range:page.range});
    const forward=action==='next',before=JSON.stringify(page);
    if(result.useOffset){
      const url=C.offsetUrl(state.url,page.range,forward);
      if(!url||C.scope(url)!==state.scope)throw Error('Cannot verify the next order range under the original filters.');
      await check(state);
      const tab=await owned(state,id);
      if(state.index!==id||C.scope(tab.pendingUrl||tab.url)!==state.scope)throw Error('The reader order filters changed.');
      await chrome.tabs.update(id,{url,active:false});
    }
    return settled(state,id,'read',{},value=>{
      if(JSON.stringify(value)===before)return false;
      if(result.useOffset)return value.range?.start===(forward?page.range.end+1:1);
      return !forward||!value.range||value.range.start===state.through+1;
    });
  }
  async function pump(state){
    try{
      await check(state);
      const identity=await settled(state,state.owner,'identity');
      if(identity.scope&&identity.scope!==state.scope)throw Error('The eBay order filters changed.');
      state.account=identity.account;await save(state);await check(state);
      const id=await worker(state,'index',state.url);
      let page=await settled(state,id,'read');
      let firstFooterRevealed=false;
      for(let attempts=0;!page.first;attempts++){
        if(attempts>=100)throw Error('The first order page could not be reached.');
        const action=page.canFirst?'first':page.canPrevious?'previous':'';
        if(!action&&!firstFooterRevealed){
          firstFooterRevealed=true;await read(id,'reveal-pagination');
          page=await settled(state,id,'read',{},value=>value.first||value.canFirst||value.canPrevious,10000);continue;
        }
        if(!action)throw Error('Go to page one in eBay, then recount to include earlier pages.');
        page=await turnPage(state,id,page,action);
      }
      while(true){
        await check(state);
        C.append(state,page);state.message='Reading order notes';state.updatedAt=Date.now();await save(state);
        for(const [i,entry] of page.rows.entries()){
          state.message=`Checking notes on page ${state.pages}: ${i+1} of ${page.rows.length}`;
          await readOrder(state,state.rows[entry.id]);
        }
        if(!page.terminal&&!page.hasNext&&state.pages<state.pageLimit){
          state.message='Loading native page navigation';state.updatedAt=Date.now();await save(state);
          const samePage=JSON.stringify([page.range,page.rows.map(row=>row.id)]);
          await read(id,'reveal-pagination');
          page=await settled(state,id,'read',{},value=>JSON.stringify([value.range,value.rows.map(row=>row.id)])===samePage&&(value.hasNext||value.terminal),10000);
        }
        if(page.terminal||state.pages>=state.pageLimit){
          if(page.terminal&&page.range&&page.range.end!==page.range.total)throw Error('eBay ended pagination before its reported order range was finished.');
          const pending=Object.values(state.rows).filter(C.needsNoteText);
          for(const [i,row] of pending.entries()){
            await check(state);
            state.message=`Rechecking notes: ${i+1} of ${pending.length}`;await save(state);
            await readOrder(state,row,true);
          }
          const summary=C.summary(Object.values(state.rows));state.complete=summary.unknown===0&&summary.keywordUnknown===0;state.limited=!page.terminal;
          state.error=summary.unknown||summary.keywordUnknown?`${summary.unknown} orders need note/date verification; ${summary.keywordUnknown} need keyword/status verification.`:'';
          state.message=state.complete?(state.limited?'First 5 pages read':'All pages read (within 5-page scan)'):'Partial read';break;
        }
        if(!page.hasNext)throw Error('The last order page could not be verified. This count is partial.');
        if(state.pages>=500||Object.keys(state.rows).length>=25000)throw Error('The read limit was reached; the count remains partial. Narrow the eBay period and recount.');
        page=await turnPage(state,id,page,'next');
      }
    }catch(e){state.complete=false;state.error=e.message;state.message=state.busy?'Partial read':'Stopped';}
    finally{
      state.busy=false;state.attention=false;state.updatedAt=Date.now();state.checkedAt=Date.now();
      if(tasks.get(state.owner)===state){
        if(state.complete)await cleanup(state);
        await save(state);tasks.delete(state.owner);
      }
    }
  }
  async function start(tab){
    const old=tasks.get(tab.id)||(await chrome.storage.session.get(key(tab.id)))[key(tab.id)];
    if(old?.busy&&tasks.has(tab.id)&&old.scope===C.scope(tab.url)&&old.scanVersion===C.SCAN_VERSION&&old.pageLimit===C.PAGE_LIMIT)return view(old);
    if(old){old.busy=false;await cleanup(old);}
    const state={owner:tab.id,windowId:tab.windowId,incognito:Boolean(tab.incognito),scope:C.scope(tab.url),url:tab.url,account:'',run:crypto.randomUUID(),
      busy:true,complete:false,message:'Reading first 5 order pages and keywords',scanVersion:C.SCAN_VERSION,pageLimit:C.PAGE_LIMIT,limited:false,rows:{},pages:0,total:null,through:0,signatures:[],updatedAt:Date.now()};
    tasks.set(tab.id,state);await save(state);pump(state).catch(()=>{});return view(state);
  }
  chrome.runtime.onMessage.addListener((message,sender,respond)=>{
    if(message?.type!=='ordersLeft')return false;
    (async()=>{
      if(message.op==='eligible'){
        if(sender.id!==chrome.runtime.id||(sender.frameId||0)!==0||!C.ordersUrl(sender.tab?.url))return {eligible:false};
        const reader=await readerView(sender,true);
        if(reader?.detached)return {eligible:false,reader:true,detached:true};
        return reader?{eligible:false,reader:true,state:view(reader.state)}:{eligible:true,reader:false};
      }
      if(message.op==='reader-return'){
        const reader=await readerView(sender);if(!reader)throw Error('The original Orders tab is no longer available.');
        await chrome.tabs.update(reader.owner.id,{active:true});
        if(chrome.windows?.update)await chrome.windows.update(reader.owner.windowId,{focused:true});
        return view(reader.state);
      }
      const tab=await source(sender);
      if(message.op==='start')return start(tab);
      const state=tasks.get(tab.id)||(await chrome.storage.session.get(key(tab.id)))[key(tab.id)];
      if(!state||state.scope!==C.scope(tab.url))return null;
      if(state.busy&&!tasks.has(tab.id)){state.busy=false;state.complete=false;state.message='Partial read';state.error='The background reader restarted. Recount to finish.';await save(state);}
      if(message.op==='status')return view(state);
      if(message.op==='stop'){state.busy=false;state.complete=false;state.message='Stopped';state.error='The count is partial.';await save(state);return view(state);}
      if(message.op==='show'){
        for(const id of [state.detail,state.index].filter(Number.isInteger)){try{await owned(state,id);await chrome.tabs.update(id,{active:true});break;}catch{}}
        return view(state);
      }
      if(message.op==='visible'&&!state.busy){
        const page=await read(tab.id);
        if(state.account&&page.account&&state.account!==page.account)throw Error('The signed-in eBay account changed.');
        if(page.range&&state.total!==null&&page.range.total!==state.total)return start(tab);
        for(const row of page.rows){
          const old=state.rows[row.id];if(!old){if(state.limited)continue;return start(tab);}
          state.rows[row.id]={...old,note:row.note==='unknown'?old.note:row.note,
            noteText:row.note==='none'?'':row.noteText||old.noteText,refunded:row.refunded===true||old.refunded===true,
            canceled:row.canceled??old.canceled,date:row.date||old.date,keywords:row.keywords??old.keywords};
        }
        state.updatedAt=Date.now();await save(state);return view(state);
      }
      throw Error('Unknown order-count action.');
    })().then(result=>respond({ok:true,result})).catch(e=>respond({ok:false,error:e.message}));return true;
  });
  chrome.tabs.onRemoved.addListener(id=>{
    reads.delete(id);
    const state=tasks.get(id);if(state){state.busy=false;tasks.delete(id);cleanup(state).catch(()=>{});}
    chrome.storage.session.remove([key(id),marker(id),viewKey(id)]).catch(()=>{});
  });
})();
