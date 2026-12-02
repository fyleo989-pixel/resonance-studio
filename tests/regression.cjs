'use strict';
const fs=require('node:fs');
const vm=require('node:vm');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');

const source=file=>fs.readFileSync(file,'utf8');
const tick=()=>new Promise(setImmediate);
function element() {
  return {value:'',textContent:'',hidden:false,disabled:false,style:{},classList:{toggle(){}},
    append(){},replaceChildren(){},click(){},select(){}};
}
async function appHarness({flow='return',restore=null,stopOnSend=false}={}) {
  const nodes={},requests=[],listeners={},saved={};
  if(restore)saved['resonance-pages-v1']=JSON.stringify(restore);
  let hold;
  const context={
    console,crypto:{randomUUID:()=>crypto.randomUUID()},
    document:{body:element(),getElementById:id=>nodes[id]??=element(),
      createElement:element,createTextNode:t=>t,querySelector:element},
    localStorage:{getItem:k=>saved[k]??null,setItem:(k,v)=>saved[k]=v},
    location:{origin:'https://fyleo989-pixel.github.io'},
    setTimeout:(fn,ms)=>ms<2000?setImmediate(fn):setTimeout(fn,ms),
    clearTimeout:id=>{clearTimeout(id);clearImmediate(id)},
    window:{addEventListener:(n,fn)=>listeners[n]=fn},
    confirm:()=>true,
  };
  context.window.postMessage=message=>{
    requests.push(message);
    const respond=result=>listeners.message({source:context.window,origin:context.location.origin,
      data:{channel:'resonance:response',id:message.id,result}});
    let result;
    if(message.action==='hello')result={version:'0.3.8'};
    if(message.action==='open')result={tabId:1};
    if(message.action==='probe')result={ready:true,busy:false};
    if(message.action==='send') {
      result={state:'sent'};
      if(stopOnSend) {context.document.getElementById('stop').onclick();hold=()=>respond(result);return;}
    }
    if(message.action==='poll')result={state:'complete',text:'ANSWER '+message.ai};
    respond(result);
  };
  vm.createContext(context);
  vm.runInContext(source('docs/app.js'),context);
  await tick();
  if(!restore) {
    vm.runInContext("room().flow='"+flow+"';$('question').value='TEST';$('start').onclick()",context);
  }
  const finish=async()=>{
    for(let i=0;i<300&&vm.runInContext('working',context);i++)await tick();
  };
  await finish();
  return {nodes,requests,context,saved,finish,release:()=>hold?.()};
}
async function appTests() {
  const relay=await appHarness();
  assert.deepEqual(relay.requests.filter(r=>r.action==='send').map(r=>r.ai),['ChatGPT','Claude','Gemini','ChatGPT']);
  const sent=relay.requests.filter(r=>r.action==='send');
  assert.ok(sent[1].prompt.includes('ANSWER ChatGPT'));
  assert.ok(sent[3].prompt.includes('ANSWER Gemini'));
  assert.equal(JSON.parse(relay.saved['resonance-pages-v1']).rooms[0].messages.length,5);
  const independent=await appHarness({flow:'independent'});
  const independentSends=independent.requests.filter(r=>r.action==='send');
  assert.equal(independentSends.length,3);
  assert.ok(independentSends.every(r=>!r.prompt.includes('ANSWER ')));
  const paused=await appHarness({stopOnSend:true});
  paused.release();
  await tick();
  const checkpoint=JSON.parse(paused.saved['resonance-pages-v1']);
  assert.equal(checkpoint.run.current.stage,'sending');
  const resumed=await appHarness({restore:checkpoint});
  vm.runInContext("$('resume').onclick()",resumed.context);
  await resumed.finish();
  const remaining=resumed.requests.filter(r=>r.action==='send');
  assert.deepEqual(remaining.map(r=>r.ai),['Claude','Gemini','ChatGPT']);
}
function connectorHarness(host) {
  let handler;
  const fixture={users:[],answers:[],busy:false,clicks:0,editorSelector:'#prompt-textarea',shadow:false,ambiguous:false,replaceOnInput:false,editOnInput:false,hideSend:false,acceptClick:true,enterSubmits:true};
  const page={hostname:host,origin:'https://'+host,pathname:host==='chatgpt.com'?'/':host==='claude.ai'?'/new':'/app'};
  let input={getClientRects:()=>[1],innerText:'',isConnected:true,focus(){},
    dispatchEvent(event){
      if(event?.type==='keydown' && event.key==='Enter' && fixture.enterSubmits)accept();

      if(fixture.editOnInput)input.innerText='USER EDIT';
      if(fixture.replaceOnInput) {
        const previous=input;
        input={...previous,isConnected:true};
        previous.isConnected=false;
      }
    }
  };
  function accept() {
    fixture.users.push({
      innerText:'〔共鳴回合 '+fixture.job+'〕',
      getClientRects:()=>[1],compareDocumentPosition:()=>4
    });
  }
  const button={getClientRects:()=>[1],disabled:false,getAttribute:()=>null,click:()=>{
    fixture.clicks++;
    if(fixture.acceptClick)accept();
  }};
  const document={
    body:{},execCommand:(command,unused,text)=>{input.innerText=text;input.dispatchEvent({type:'input'});return true;},querySelectorAll(selector){
      if(selector==='*' && fixture.shadow)return [{shadowRoot:{
        querySelectorAll:inner=>inner===fixture.editorSelector?[input]:[]
      }}];
      if((selector===fixture.editorSelector && !fixture.shadow)||selector.includes('ProseMirror')||selector.includes('rich-textarea'))return fixture.ambiguous?[input,{...input}]:[input];
      if(selector.includes('send-button')||selector.includes('Send message'))return fixture.hideSend?[]:[button];
      if(selector.includes('stop')||selector.includes('Stop')||selector.includes('停止'))return fixture.busy?[input]:[];
      if(selector.includes('user')||selector==='user-query')return fixture.users;
      if(selector.includes('assistant')||selector.includes('response'))return fixture.answers;
      return [];
    }
  };
  const textareaPrototype={};
  Object.defineProperty(textareaPrototype,'value',{set(value){this.value=value;}});
  const context={KeyboardEvent:class {constructor(type,options){this.type=type;Object.assign(this,options);}},InputEvent:class {constructor(type,options){this.type=type;Object.assign(this,options);}},
    HTMLTextAreaElement:{prototype:textareaPrototype},__resonanceConnectorV3:true,setTimeout:fn=>setImmediate(fn),document,location:page,Node:{DOCUMENT_POSITION_FOLLOWING:4},chrome:{runtime:{
    id:'extension',onMessage:{addListener:fn=>handler=fn}
  }},console};
  vm.createContext(context);
  vm.runInContext(source('extension/page-driver.js').replace('export ',''),context);
  // Match executeScript's function serialization into a fresh isolated context.
  const call=m=>{
    fixture.job=m.job;
    const isolated={...context,request:m};
    vm.createContext(isolated);
    return vm.runInContext('('+context.runPageAction.toString()+')(request)',isolated);
  };
  function user(text) {return {innerText:text,getClientRects:()=>[1],compareDocumentPosition:()=>4};}
  function answer(text,copy=true) {return {innerText:text,getClientRects:()=>[1],
    contains:()=>false,querySelectorAll:()=>copy?[{}]:[],compareDocumentPosition:()=>4,parentElement:null};}
  return {call,fixture,page,user,answer,context,button,get input(){return input;}};
}
async function connectorTests() {
  const enter=connectorHarness('chatgpt.com');
  enter.fixture.hideSend=true;
  assert.equal((await enter.call({action:'send',job:'enter',prompt:'TEST'})).state,'sent');
  assert.equal(enter.fixture.clicks,0);
  const form=connectorHarness('chatgpt.com');
  form.fixture.hideSend=true;
  form.input.form={
    querySelector:()=>null,
    requestSubmit:()=>form.fixture.users.push(form.user('〔共鳴回合 form〕'))
  };
  assert.equal((await form.call({action:'send',job:'form',prompt:'TEST'})).state,'sent');
  const disabled=connectorHarness('chatgpt.com');
  disabled.button.disabled=true;
  assert.match((await disabled.call({action:'send',job:'disabled',prompt:'TEST'})).error,/SEND_DISABLED/);
  assert.equal(disabled.fixture.users.length,0);
  const unconfirmed=connectorHarness('chatgpt.com');
  unconfirmed.fixture.acceptClick=false;
  assert.match((await unconfirmed.call({action:'send',job:'unconfirmed',prompt:'TEST'})).error,/SUBMIT_UNCONFIRMED/);
  assert.equal(unconfirmed.fixture.clicks,1);

  const replaced=connectorHarness('chatgpt.com');
  replaced.fixture.replaceOnInput=true;
  assert.equal((await replaced.call({action:'send',job:'replaced',prompt:'TEST'})).state,'sent');
  assert.equal(replaced.fixture.clicks,1);
  const edited=connectorHarness('chatgpt.com');
  edited.fixture.editOnInput=true;
  assert.match((await edited.call({action:'send',job:'edited',prompt:'TEST'})).error,/INPUT_TEXT_CHANGED/);
  assert.equal(edited.fixture.clicks,0);
  const native=connectorHarness('chatgpt.com');
  native.input.tagName='TEXTAREA';
  native.input.value='';
  native.input.innerText='stale default text';
  native.fixture.replaceOnInput=true;
  assert.equal((await native.call({action:'send',job:'native',prompt:'TEST'})).state,'sent');
  assert.equal(native.fixture.clicks,1);

  for(const shadow of [false,true]) {
    const fallback=connectorHarness('chatgpt.com');
    fallback.fixture.editorSelector='[role="textbox"][contenteditable="true"]';
    fallback.fixture.shadow=shadow;
    assert.equal((await fallback.call({action:'probe'})).ready,true);
    assert.equal((await fallback.call({action:'send',job:'fallback',prompt:'TEST'})).state,'sent');
  }
  const shared=connectorHarness('chatgpt.com');
  shared.fixture.users=[shared.user('〔共鳴回合 shared〕')];
  shared.page.pathname='/c/shared';
  const answer=shared.answer('COMPLETE',false);
  const earlierCopy={},currentCopy={};
  let controls=[earlierCopy,currentCopy];
  answer.compareDocumentPosition=control=>control===earlierCopy?2:4;
  answer.parentElement={
    contains:()=>true,querySelectorAll:()=>controls,parentElement:null
  };
  shared.fixture.answers=[answer];
  assert.equal((await shared.call({action:'poll',job:'shared'})).state,'candidate');
  controls=[earlierCopy];
  const waiting=await shared.call({action:'poll',job:'shared'});
  assert.equal(waiting.reason,'completion-not-found');
  assert.equal((await shared.call({action:'recover',job:'shared'})).matched,true);
  assert.equal((await shared.call({action:'recover',job:'different'})).matched,false);
  const ambiguous=connectorHarness('chatgpt.com');
  ambiguous.fixture.ambiguous=true;
  const probe=await ambiguous.call({action:'probe'});
  assert.equal(probe.ready,false);
  assert.equal(probe.ambiguous,true);
  for(const [host,path] of [['chatgpt.com','/c/created'],['claude.ai','/chat/created'],['gemini.google.com','/app/created']]) {
    const h=connectorHarness(host);
    const request={action:'send',job:'send-test',prompt:'〔共鳴回合 send-test〕 test'};
    assert.equal((await h.call(request)).state,'sent');
    assert.equal(h.fixture.clicks,1);

    h.fixture.users=[h.user('〔共鳴回合 marker〕 question')];
    h.page.pathname=path;
    h.fixture.answers=[h.answer('full answer')];
    let res=await h.call({action:'poll',job:'marker',bound:''});
    assert.equal(res.state,'candidate');
    assert.equal(res.path,path);
    h.fixture.busy=true;
    assert.equal((await h.call({action:'poll',job:'marker',bound:path})).state,'generating');
    h.fixture.busy=false;
    h.fixture.answers=[h.answer('partial',false)];
    assert.equal((await h.call({action:'poll',job:'marker',bound:path})).state,'waiting');
    h.fixture.users.push(h.user('another question'));
    assert.match((await h.call({action:'poll',job:'marker',bound:path})).error,/另一則訊息/);
    h.page.pathname=path+'-other';
    assert.match((await h.call({action:'poll',job:'marker',bound:path})).error,/切換/);
  }
}
async function workerTests() {
  const session={},tabs={},sent=[];
  let missingResults=false;
  let recoveryMatches=true;
  const targets=[];
  let handler,clock=10000;
  const sender={frameId:0,url:'https://fyleo989-pixel.github.io/resonance-studio/',tab:{id:42}};
  const chrome={
    action:{onClicked:{addListener(){}}},
    runtime:{getManifest:()=>({version:'0.3.8'}),onMessage:{addListener:fn=>handler=fn}},
    windows:{update:async()=>{}},
    scripting:{executeScript:async options=>{
      if(missingResults)return [];
      targets.push(options.target);
      if(options.files) return [{frameId:0}];
      const m=options.args[0];
      sent.push(m);
      let result={ready:true,origin:'https://chatgpt.com'};
      if(m.action==='recover')result={matched:recoveryMatches,path:'/c/new',origin:'https://chatgpt.com'};
      if(m.action==='prepare')result={path:'',origin:'https://chatgpt.com'};
      if(m.action==='send')result={state:'sent',origin:'https://chatgpt.com'};
      if(m.action==='poll')result={state:'candidate',path:'/c/new',text:'complete answer',origin:'https://chatgpt.com'};
      if(options.target.allFrames)return [
        {frameId:0,result:{origin:'https://chatgpt.com',ready:false}},
        {frameId:7,result}
      ];
      return [{frameId:options.target.frameIds[0],result}];
    }},
    storage:{session:{get:async key=>({[key]:structuredClone(session[key])}),
      set:async obj=>{for(const [key,v]of Object.entries(obj))session[key]=structuredClone(v);}}},
    tabs:{
      create:async obj=>{const tab={id:100+Object.keys(tabs).length,...obj};tabs[tab.id]=tab;return tab;},
      get:async id=>({...tabs[id],url:undefined,openerTabId:0}),
      update:async()=>{},
      sendMessage:async()=>{throw Error('No page message receiver exists');}

    }
  };
  const context={runPageAction:()=>{},chrome,URL,console,Date:class extends Date{static now(){return clock;}}};
  vm.createContext(context);vm.runInContext(source('extension/worker.js').replace("import {runPageAction} from './page-driver.js';","'use strict';"),context);
  const call=(m,s=sender)=>new Promise(resolve=>handler(m,s,resolve));
  const params={ai:'ChatGPT',workspace:'workspace'};
  await call({action:'open',...params});
  assert.equal((await call({action:'probe',...params})).result.ready,true);
  await call({action:'send',...params,job:'job',prompt:'〔共鳴回合 job〕 Test'});
  await call({action:'send',...params,job:'job',prompt:'〔共鳴回合 job〕 Test'});
  assert.equal(sent.filter(m=>m.action==='send').length,1);
  assert.ok(targets.some(t=>t.frameIds?.[0]===7));
  await call({action:'poll',...params,job:'job'});
  clock+=6000;
  assert.equal((await call({action:'poll',...params,job:'job'})).result.state,'complete');
  assert.match((await call({action:'hello'},{...sender,url:'https://evil.example/'})).error,/配對/);
  assert.match((await call({action:'poll',...params,job:'job'},{...sender,tab:{id:43}})).error,/分頁/);
  // A new service worker can retrieve a completed job from session storage.
  vm.runInContext(source('extension/worker.js').replace("import {runPageAction} from './page-driver.js';","'use strict';").replace("'use strict';","(()=>{")+ '\n})();',vm.createContext({...context}));
  assert.equal((await call({action:'poll',...params,job:'job'})).result.text,'complete answer');
  const sendsBeforeRecovery=sent.filter(m=>m.action==='send').length;
  for(const key of Object.keys(session))delete session[key];
  await call({action:'poll',...params,job:'job',recoveryTabId:100});
  clock+=6000;
  const recovered=await call({action:'poll',...params,job:'job',recoveryTabId:100});
  assert.equal(recovered.result.text,'complete answer');
  assert.equal(sent.filter(m=>m.action==='send').length,sendsBeforeRecovery);
  for(const key of Object.keys(session))delete session[key];
  recoveryMatches=false;
  assert.match((await call({action:'poll',...params,job:'other',recoveryTabId:100})).error,/找不到這個回合/);
  assert.equal(session['tab:42:workspace:ChatGPT'],undefined);
  await call({action:'open',...params});
  missingResults=true;
  assert.match((await call({action:'probe',...params})).error,/SCRIPT_RESULT_MISSING/);
  const diagnostic=(await call({action:'diagnostics'})).result.entries;
  assert.ok(diagnostic.some(entry=>entry.error?.includes('SCRIPT_RESULT_MISSING')));
  assert.ok(!JSON.stringify(diagnostic).includes('〔共鳴回合'));

}
(async()=>{
  await appTests();
  await connectorTests();
  await workerTests();
  console.log('Passed relay, independent answers, pause/reload recovery, provider navigation, completion detection, deduplication, worker restart and origin checks.');
})().catch(e=>{console.error(e);process.exitCode=1;});

