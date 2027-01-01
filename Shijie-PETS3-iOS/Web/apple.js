'use strict';
(() => {
  const bridge=window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.study;
  if(!bridge) return;
  const seed=window.shijieSeed || {};
  delete window.shijieSeed;
  // A new install has no progress file. Return a valid empty JSON object.
  let state=seed.state||'{}';
  const papers=new Set(seed.cached||[]);
  const post=(cmd,...args)=>bridge.postMessage({cmd,args});
  const call=cmd=>(...args)=>post(cmd,...args);
  window.Pets={
    load:()=>state,
    save:value=>{if(!seed.readFailed){state=value;post('save',value)}},
    speak:call('speak'),silence:call('silence'),record:call('record'),
    endRecord:call('endRecord'),replay:call('replay'),stopPlay:call('stopPlay'),
    clearAudio:call('clearAudio'),background:()=>{}
  };
  window.Study={
    review:(job,body)=>post('review',job,JSON.parse(body)),cancelReview:call('cancelReview'),
    source:call('source'),showPage:call('showPage'),cancelPage:call('cancelPage'),
    cached:code=>papers.has(code),remember:code=>papers.add(code),
    removePaper:code=>{papers.delete(code);post('removePaper',code)}
  };
})();
