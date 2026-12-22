(()=>{
  'use strict';
  const C=globalThis.GLDN_ORDERS_LEFT;
  let cache;
  function visible(el){
    if(!el)return false;
    if(cache?.visible.has(el))return cache.visible.get(el);
    const value=!el.closest('[hidden],[aria-hidden="true"],[id^="gldn-"]')&&el.getClientRects().length>0;
    cache?.visible.set(el,value);return value;
  }
  function text(el){
    if(!el)return '';
    if(cache?.text.has(el))return cache.text.get(el);
    const value=C.text(el.innerText||el.textContent);cache?.text.set(el,value);return value;
  }
  const all=(selector,root=document)=>[...root.querySelectorAll(selector)].filter(visible);
  const controls=root=>all('button,a,[role="button"],[role="menuitem"]',root);
  const signal=el=>C.text(el.getAttribute('aria-label')||el.getAttribute('title')||text(el));
  const disabled=el=>el.disabled||el.getAttribute('aria-disabled')==='true'||el.classList.contains('disabled')||!!el.closest('[aria-disabled="true"],.pagination__item--disabled');
  function keywords(row){
    const walker=document.createTreeWalker(row,NodeFilter.SHOW_TEXT),parts=[];
    while(walker.nextNode()){
      const parent=walker.currentNode.parentElement;
      if(parent&&visible(parent)&&!parent.closest('script,style,textarea,input,[contenteditable="true"]'))parts.push(walker.currentNode.textContent);
    }
    return C.keywordMatches(parts.join(' '));
  }
  function account(){
    const link=document.querySelector('#gh .gh-identity a[href*="/usr/"],#gh-ug a[href*="/usr/"],header a[href*="myworld.ebay.com/"]');
    if(link){try{return decodeURIComponent(new URL(link.href).pathname.split('/').filter(Boolean).pop()).toLowerCase();}catch{}}
    const el=document.querySelector('#gh-eb-u,[data-testid="account-username"],[data-test="account-username"]');
    return C.text(el?.getAttribute('data-username')||text(el)).toLowerCase();
  }
  function guard(){
    const body=text(document.body);
    if(/pardon our interruption|verify yourself|sign in to your account|security check|checking your browser/i.test(body))throw Error('eBay needs sign-in or verification in the reader tab.');
    if(all('[role="progressbar"],[aria-busy="true"],.progress-spinner,[aria-label="Loading"]').length)throw Error('The eBay orders are still loading.');
  }
  function cells(row){
    if(cache?.cells.has(row))return cache.cells.get(row);
    const table=row.closest('table,[role="grid"]');
    let headers=table&&cache?.headers.get(table);
    if(!headers){headers=table?[...table.querySelectorAll('thead th,[role="columnheader"]')].map(text):[];if(table)cache?.headers.set(table,headers);}
    const values=[...row.querySelectorAll(':scope > td,:scope > [role="gridcell"]')];
    const find=pattern=>values[headers.findIndex(value=>pattern.test(value))]||null;
    cache?.cells.set(row,find);return find;
  }
  const noteSelector='[data-testid="order-note"],[data-testid="seller-note"],.order-note,.orderNote,.private-note,.seller-note';
  const editor='textarea,input,[contenteditable="true"]';
  const emptyNote=/^(?:no notes?|--|-|add(?: (?:a|an|private|order))* note)$/i;
  function noteText(node){
    const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),parts=[];
    while(walker.nextNode()){
      const parent=walker.currentNode.parentElement;
      if(visible(parent)&&!parent.closest('button,[role="button"],[role="menuitem"],textarea,input,[contenteditable="true"],script,style,svg')&&
        !/^(?:edit|delete|add|view)(?: (?:a|an|private|order))* note$|^(?:edit|delete)$/i.test(text(parent.closest('a'))))parts.push(walker.currentNode.textContent);
    }
    return C.text(parts.join(' ')).replace(/^(?:my|private|order) note\b\s*:?\s*|^notes?\s*:\s*/i,'');
  }
  function note(row){
    const labels=controls(row).map(signal);
    const edit=labels.some(value=>/^(?:edit|view)(?: (?:a|the|your|private|order))* note(?: for (?:this )?order)?$|^(?:note added|has note)$/i.test(value));
    let cell=cells(row)(/^(?:private |order |my )?notes?$/i)||all(noteSelector,row)[0];
    if((!visible(cell)||!noteText(cell))&&/\bmy note\b/i.test(text(row))){
      // Only climb within this order and never copy the rest of the order card.
      const markers=all('span,div,dt,dd,p,b,strong,h2,h3,h4,h5,h6,td,th,label,section,[role="heading"]',row)
        .filter(el=>!el.closest('button,a,[role="button"],[contenteditable="true"]')&&
          (/^my note(?:\s*:|$)/i.test(C.text(el.firstChild?.nodeValue))||/^my note\s*:?$/i.test(text(el))));
      for(const marker of markers){
        const sibling=marker.nextElementSibling;
        if(marker.matches('dt,th')&&sibling?.matches('dd,td')&&visible(sibling)){cell=sibling;break;}
        let box=marker;
        for(let depth=0;box&&box!==row&&depth<6;depth++,box=box.parentElement){
          if(!/^my note\b/i.test(text(box))||text(box).length>340||box.querySelector('a[href*="/ord/details"],a[href*="/itm/"],table,dl'))break;
          if(noteText(box)){cell=box;break;}
        }
        if(visible(cell)&&noteText(cell))break;
      }
    }
    if(visible(cell)){
      if(all(editor,cell).length)return {note:'unknown'};
      const content=noteText(cell);
      if(content&&!emptyNote.test(content))return {note:'present',noteText:content};
      if(!edit&&emptyNote.test(content))return {note:'none'};
    }
    if(edit)return {note:'present'};
    if(labels.some(value=>/^add(?: (?:a|an|private|order))* note(?: (?:to|for) (?:this )?order)?$/i.test(value)))return {note:'none'};
    return {note:'unknown'};
  }
  function listNote(row,id){
    const saved=note(row);
    if(saved.noteText||!row.matches('tr,[role="row"]'))return saved;
    // Some layouts put My note in a continuation row. Never cross another order boundary.
    const next=row.nextElementSibling;
    if(!visible(next)||!next.matches('tr,[role="row"]')||!/^my note\b/i.test(text(next))||
      next.querySelector('a[href*="/ord/details"],a[href*="/itm/"],input[type="checkbox"]'))return saved;
    const owner=next.getAttribute('data-order-id')||next.getAttribute('data-order');
    if(owner&&owner!==id)return saved;
    const extra=note(next);
    return extra.noteText?extra:saved;
  }
  function status(row){
    const candidate=cells(row)(/^(?:order )?status$/i)||all('[data-testid="order-status"],.order-status,.orderStatus',row)[0];
    const cell=visible(candidate)?candidate:null;
    const headings=cell?[]:all('h1,h2,h3,h4,[role="heading"]',row).filter(el=>!el.closest(noteSelector+',a,button,[contenteditable="true"]'));
    const statuses=cell?[text(cell)]:headings.map(text);
    const actions=cells(row)(/^actions$/i);
    if(!cell&&visible(actions))statuses.push(C.text(actions.innerText.split('\n')[0]));
    const canceled=cell&&/\bcancel(?:l)?ed\b/i.test(text(cell))||statuses.some(value=>/^(?:order )?cancel(?:l)?ed(?:\s*[-:.!]|\s+(?:on|by|at)\b|\s*$)|^this order (?:was|has been) cancel(?:l)?ed\b/i.test(value));
    const partial=statuses.some(value=>/^(?:partially refunded|partial refund|refund pending|refund processing|pending refund)\b/i.test(value));
    const full=statuses.some(value=>/^(?:fully refunded|refunded in full|full refund (?:issued|completed)|refunded)(?:[.!]|\s+on .+)?$/i.test(value));
    const confirmed=row===document.body&&/issued a full refund/i.test(text(row))&&all('p,span,div',row).some(el=>el.childElementCount<=1&&!el.closest(noteSelector+',textarea,[contenteditable="true"]')&&/^you (?:have )?issued a full refund to the buyer[.!]?$/i.test(text(el))&&!/^my note\b/i.test(text(el.parentElement)));
    // Shipped and Delivered remain visible in eBay's timeline after a full refund.
    const explicit=statuses.some(value=>/^(?:awaiting shipment|ready to ship)$/i.test(value));
    const refunded=partial?false:full||confirmed?true:explicit?false:null;
    const known=refunded!==null||statuses.some(value=>/^(?:awaiting|shipped|delivered|paid|payment|completed|ready to ship|on hold|refund|return)/i.test(value));
    return {canceled:canceled?true:known?false:null,refunded};
  }
  function labeled(root,names){
    for(const el of all('dt,span,div,th,label',root)){
      if(el.children.length>1||!names.test(text(el)))continue;
      const next=el.nextElementSibling;if(next&&C.date(text(next)))return C.date(text(next));
      if(el.parentElement&&el.parentElement.children.length<=3){const value=text(el.parentElement).replace(text(el),'').trim();if(C.date(value))return C.date(value);}
    }
    return '';
  }
  function orderDate(row){
    const candidate=cells(row)(/^(?:date sold|sold|order date|date paid|paid on)$/i)||all('[data-testid="order-date"],.order-date,.date-sold',row)[0];
    const cell=visible(candidate)?candidate:null;
    const time=cell?.querySelector('time[datetime]');
    if(cell)return C.date(text(cell))||C.date(time?.getAttribute('datetime'));
    return labeled(row,/^(?:sold|date sold|order date)\s*:?$/i)||C.date(text(row).match(/\b(?:date sold|order date|sold)\s*:?\s*((?:[A-Za-z]{3,9}\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}\/\d{1,2}(?:\/\d{4})?|today|yesterday))/i)?.[1]);
  }
  function container(anchor,id,ancestry){
    let node=anchor.parentElement,best=null;
    for(let depth=0;node&&node!==document.body&&depth<12;depth++,node=node.parentElement){
      const ids=ancestry.get(node);
      if(ids?.size>1)break;
      if(ids?.has(id)&&node.matches('tr,[role="row"],article,li,[data-testid*="order"],.order-card,.orderCard,.order-row'))return node;
      if(ids?.has(id)&&(orderDate(node)||controls(node).some(el=>/^(?:add|edit|view)(?: (?:a|an|private|order))* note$/i.test(signal(el)))))best=node;
    }
    return best;
  }
  function navigation(range){
    const roots=all('nav[aria-label*="agination"],[role="navigation"][aria-label*="agination"],.pagination,[class*="pagination"]');
    const nodes=roots.length?[...new Set(roots.flatMap(root=>[...(root.matches('button,a,[role="button"],[role="menuitem"]')?[root]:[]),...controls(root)]))]:controls(document);
    const number=el=>Number(signal(el).match(/^(?:(?:go|navigate) to (?:the )?)?(?:page )?(\d+)(?:,? current page)?$/i)?.[1])||null;
    const current=all('[aria-current="page"],.pagination__item--current').map(number).find(Boolean);
    const page=current||(range?.start===1?1:range&&range.end>range.start?Math.ceil(range.start/(range.end-range.start+1)):null);
    const nativeOffset=offset=>nodes.find(el=>{
      if(!roots.length||el.tagName!=='A'||!C.ordersUrl(el.href))return false;
      const value=new URL(el.href).searchParams.get('offset');return value!==null&&/^\d+$/.test(value)&&Number(value)===offset;
    });
    const find=(direction,classes,rel)=>nodes.find(el=>el.matches(classes)||el.getAttribute('rel')===rel||new RegExp('^(?:(?:go|navigate) to (?:the )?)?'+direction+'(?: (?:search|results?))?(?: page)?(?:,? page \\d+)?$','i').test(signal(el))&&(roots.length||/\bpage\b/i.test(signal(el))));
    const next=find('next','.pagination__next','next')||(roots.length&&page?nodes.find(el=>number(el)===page+1):null)||(range&&range.end<range.total?nativeOffset(range.end):null);
    const previous=find('previous','.pagination__previous,.pagination__prev','prev')||(roots.length&&page&&page>1?nodes.find(el=>number(el)===page-1):null);
    const first=nodes.find(el=>/^first(?: page)?$/i.test(signal(el))||number(el)===1&&!!el.closest('nav,[class*="pagination"],[aria-label*="agination"]'))||(range&&range.start>1?nativeOffset(0):null);
    return {next,previous,first,page};
  }
  function snapshot(){
    if(!C.ordersUrl(location.href))throw Error('Open the eBay Orders page.');guard();
    const rows=new Map(),ancestry=new WeakMap(),rowValues=new WeakMap();let unknownIds=0;
    const links=[...document.querySelectorAll('a[href]')].map(anchor=>({anchor,parsed:C.orderUrl(anchor.href)})).filter(value=>value.parsed);
    // Index ancestors once instead of rescanning every surrounding subtree for each link.
    for(const {anchor,parsed} of links){
      let node=anchor.parentElement;
      for(let depth=0;node&&node!==document.body&&depth<12;depth++,node=node.parentElement){
        let ids=ancestry.get(node);if(!ids){ids=new Set();ancestry.set(node,ids);}if(ids.size<2)ids.add(parsed.id);
      }
    }
    for(const {anchor,parsed} of links){
      if(!visible(anchor))continue;
      const row=container(anchor,parsed.id,ancestry);if(!row){unknownIds++;continue;}
      let values=rowValues.get(row);if(!values){values={date:orderDate(row),...listNote(row,parsed.id),...status(row),keywords:keywords(row)};rowValues.set(row,values);}
      const prior=rows.get(parsed.id);
      const noteText=values.noteText||prior?.noteText;
      rows.set(parsed.id,{id:parsed.id,url:parsed.url,...values,
        ...(noteText?{note:'present',noteText}:{}),refunded:prior?.refunded===true?true:values.refunded,
        canceled:prior?.canceled===true?true:values.canceled??prior?.canceled??null,
        keywords:[...new Set([...(prior?.keywords||[]),...values.keywords])]});
    }
    const body=text(document.body),match=body.match(/\b(?:Results?|Orders?)\s*:?\s*([\d,]+)\s*[-\u2013]\s*([\d,]+)\s+(?:of|out of)\s+([\d,]+)/i);
    const range=match?{start:Number(match[1].replace(/,/g,'')),end:Number(match[2].replace(/,/g,'')),total:Number(match[3].replace(/,/g,''))}:null;
    const nav=navigation(range),empty=!rows.size&&/\b(?:no (?:matching )?orders? (?:found|to show|available)|there are no (?:matching )?orders?)\b/i.test(body);
    if(!rows.size&&!empty)throw Error('The order list is still loading or its layout is not recognized.');
    return {scope:C.scope(location.href),account:account(),rows:[...rows.values()],unknownIds,range,empty,page:nav.page,
      hasNext:!!nav.next&&!disabled(nav.next),terminal:empty||!!nav.next&&disabled(nav.next)||!!range&&range.end===range.total&&!nav.next,
      first:empty||range?.start===1||nav.page===1||!!nav.previous&&disabled(nav.previous),canFirst:!!nav.first&&!disabled(nav.first),canPrevious:!!nav.previous&&!disabled(nav.previous)};
  }
  function detail(id,openMenu,revealNote){
    const parsed=C.orderUrl(location.href);if(!parsed||parsed.id!==id)throw Error('The order detail reader changed to a different order.');guard();
    const saved=note(document.body),evidence=status(document.body);
    if(revealNote&&!saved.noteText&&!revealedNotes.has(document.body)){
      revealedNotes.add(document.body);
      window.scrollTo(0,document.scrollingElement?.scrollHeight||document.documentElement.scrollHeight);
    }
    if(saved.note==='unknown'&&openMenu){
      const more=controls(document).filter(el=>/^more actions$/i.test(signal(el)));
      if(more.length===1&&!disabled(more[0])&&more[0].getAttribute('aria-expanded')!=='true'&&!openedMenus.has(more[0])){
        openedMenus.add(more[0]);more[0].click();
      }
    }
    const body=text(document.body);let cancel=evidence.canceled;
    if(/\b(?:this order (?:was|has been) cancel(?:l)?ed|you cancel(?:l)?ed this order|order cancellation (?:is )?complete)\b/i.test(body))cancel=true;
    if(cancel===null&&/\b(?:shipped on|you successfully shipped your order|awaiting shipment|buyer paid)\b/i.test(body))cancel=false;
    return {id,url:parsed.url,account:account(),date:orderDate(document.body),...saved,canceled:cancel,refunded:evidence.refunded};
  }
  const openedMenus=new WeakSet(),revealedNotes=new WeakSet();
  globalThis.GLDN_ORDERS_LEFT_READER=(action,args={})=>{
    cache={text:new WeakMap(),visible:new WeakMap(),cells:new WeakMap(),headers:new WeakMap()};
    try{
      if(action==='identity'){
        if(!C.ordersUrl(location.href))throw Error('Open the eBay Orders page.');guard();
        return {scope:C.scope(location.href),account:account()};
      }
      if(action==='read')return snapshot();
      if(action==='detail')return detail(args.id,args.openMenu===true,args.revealNote===true);
      if(action==='reveal-pagination'){
        snapshot();window.scrollTo(0,document.scrollingElement?.scrollHeight||document.documentElement.scrollHeight);return {changed:true};
      }
      if(!['first','previous','next'].includes(action))throw Error('Unknown order-count reader action.');
      const page=snapshot(),control=navigation(page.range)[action];if(!control||disabled(control))throw Error('The requested native order page is unavailable.');
      if(args.scope&&args.scope!==page.scope)throw Error('The reader order filters changed.');
      if(args.range&&(!page.range||['start','end','total'].some(key=>page.range[key]!==args.range[key])))throw Error('The order range changed. Recount to refresh it.');
      if(control.tagName==='A'&&control.href&&C.scope(control.href)!==page.scope){
        if(!page.range)throw Error('The next order range could not be verified. Recount to refresh it.');
        return {useOffset:true};
      }
      control.click();return {changed:true};
    }finally{cache=null;}
  };
})();
