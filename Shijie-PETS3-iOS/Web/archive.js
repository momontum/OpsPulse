'use strict';
let archiveCode='',pageJob=0,archivePages=0,archiveZoom=1;
const periods=['201909','201903','201809','201803','201709','201703','201609','201603','201509','201503','201409','201403','201309','201303','201209','201203','201109','201103','201009'];
const pastName=id=>id.slice(0,4)+' 年 '+Number(id.slice(4))+' 月';
const services=window.Study;
function closeArchive(){
 pageJob++;if(services&&services.cancelPage)services.cancelPage();
 archiveCode='';archivePages=0;archiveZoom=1
}
function paperSource(mode){
 let id=archiveCode;
 if(!periods.includes(id))return;
 if(services)return services.source(id,mode);
 const p=mode==='audio'?'files/P'+id+'.wma':'papers/P'+id+'.html';
 window.open('https://eol.nju.edu.cn/pets/'+p,'_blank','noopener,noreferrer')
}
function archiveList(){
 data.past=data.past||{};
 let groups='';
 for(let y=2019;y>=2010;y--){
   let ids=periods.filter(p=>+p.slice(0,4)===y);
   groups+=sub(y+' 年')+'<div class="white rows">'+ids.map(id=>{
     const s=data.past[id],completed=s?Object.keys(s.answers).filter(k=>+k<s.length&&s.answers[k]).length:0;
     let cached=services&&services.cached(id);
     return button('xa-open:'+id,'<span class="docIcon">'+icon('book')+'</span><div class="grow"><h3>'+pastName(id)+' · 三级</h3><small>'+(cached?'已缓存':'PDF')+(id>='201203'?' · 附听力':' · 无录音')+(completed?' · 已答 '+completed+' 题':'')+'</small></div>'+icon('right',16),'row')
   }).join('')+'</div>';
 }
 workPage('archive',head('历年真题')+'<div class="panel callout"><h2>2010–2019 · 19 套</h2><p>来源为南京大学网站公开题库，16 套附听力。点开某套后可联网加载试卷。部分年份题型与新版不同，按原卷练习。</p></div>'+groups)
}
const pastState=()=>data.past[archiveCode];
function archiveSheet(load=true){
 let s=pastState(),hearing=archiveCode>='201203';
 workPage('archiveSheet',head(pastName(archiveCode)+' · 真题')+
 '<div class="readerGrid"><section class="paperPane"><div class="between"><b>南京大学公开题库</b>'+next('xa-source','原站与答案')+'</div>'+
 '<div id="paperBox" class="white pdf"><div id="pageImage"></div><div class="between pdfBar">'+button('xa-prev',icon('left',17),'round','上一页')+button('xa-jump','第 '+(s.page+1)+' 页','link')+button('xa-next',icon('right',17),'round','下一页')+button('xa-zoom','放大','link')+'</div></div>'+
 '<div class="between">'+(hearing?small('xa-audio','sound','原站听力'):'<small>本套暂无听力录音</small>')+button('xa-remove','清理 PDF 缓存','link')+'</div>'+
 (hearing?'<p class="note">听力为 WMA 格式，使用浏览器下载后需支持该格式的播放器。</p>':'')+
 '</section><section class="cardPane">'+sub('本机答题卡',next('xa-length',s.length+' 题 · 调整'))+
 '<div id="pastCard" class="white"></div>'+
 '<div class="between">'+button('xa-key','录入答案核对','link')+button('xa-write','写作文与批改','link')+'</div>'+
 '<p class="note">不同年份的题量与选项有差异，请按 PDF 题号填写。可从原卷答案页录入答案核对。记录只存本机。</p>'+
 '<label>复习笔记<textarea id="pastNotes" maxlength="2500" placeholder="记录错题题号、原因和下次复习重点">'+enc(s.notes)+'</textarea></label></section></div>');
 $('pastNotes').oninput=e=>{s.notes=e.target.value;save()};
 paintPast();
 if(load||services&&services.cached(archiveCode))loadPage(s.page);else pageFallback('点此重新加载试卷。')
}
function pageFallback(text){
 if(!$('pageImage'))return;
 $('pageImage').innerHTML='<div class="pdfMessage">'+icon('book',28)+'<p>'+enc(text)+'</p>'+small('xa-retry','shuffle','重新加载')+' '+button('xa-source','打开原站','link')+'</div>'
}
function loadPage(n){
 if(!archiveCode||!$('pageImage'))return;
 let at=Math.max(0,archivePages?Math.min(archivePages-1,n):n);
 if(!services||!services.showPage)return pageFallback('预览模式请在原站查看 PDF，应用内支持翻页阅读。');
 $('pageImage').innerHTML='<div class="pdfMessage"><p>正在读取第 '+(at+1)+' 页…</p><small>首次打开从原站加载，需要网络。</small></div>';
 services.showPage(++pageJob,archiveCode,at)
}
window.receivePaper=function(job,at,pages,image){
 if(job!==pageJob||desk!=='archiveSheet'||!archiveCode)return;
 if(!pages||!image)return pageFallback('试卷暂时无法打开，请检查网络，或从原站查看。');
 archivePages=pages;pastState().page=at;save();if(services&&services.remember)services.remember(archiveCode);
 let img=new Image();img.alt='真题第 '+(at+1)+' 页';img.style.width=(100*archiveZoom)+'%';img.src='data:image/jpeg;base64,'+image;
 $('pageImage').innerHTML='';$('pageImage').appendChild(img);$('pageImage').scrollTop=0;$('pageImage').scrollLeft=0;
 document.querySelector('[data-act="xa-jump"]').textContent=(at+1)+' / '+pages+' 页';
};
function paintPast(){
 const s=pastState(),n=s.at;
 const nums=Array.from({length:s.length},(_,i)=>i);
 let answered=nums.filter(i=>s.answers[i]).length;
 let graded=nums.filter(i=>s.key[i]),right=graded.filter(i=>s.key[i]===s.answers[i]).length;
 $('pastCard').innerHTML='<div class="between"><b>第 '+(n+1)+' 题</b><small>'+(graded.length?'已核对 '+graded.length+' 题 · 答对 '+right+' 题':'已答 '+answered+' / '+s.length)+'</small>'+button('xa-flag',icon('flag',18,s.flags[n]),'round '+(s.flags[n]?'marked':''),'标记本题')+'</div>'+
 '<div class="pastPick">'+letters.slice(0,s.extended?15:4).split('').map(c=>button('xa-select:'+c,c,s.answers[n]===c?'filled':'')).join('')+button('xa-more',s.extended?'收起':'更多')+'</div>'+
 '<div class="between">'+button('xa-step:-1','上一题','link','',n===0)+button('xa-erase','清空本题','link')+button('xa-step:1','下一题','link','',n===s.length-1)+'</div>'+
 (s.key[n]?'<p>本题参考答案　'+enc(s.key[n])+'</p>':'')+
 '<div class="answerGrid">'+nums.map(i=>button('xa-stepTo:'+i,(i+1)+'<small>'+(s.answers[i]||'–')+'</small>',(s.key[i]?s.answers[i]===s.key[i]?'ok ':'bad ':s.answers[i]?'filled ':'')+(s.flags[i]?'flagged ':'')+(n===i?'cursor':''))).join('')+'</div>'
}
function archiveAction(a,id){
 if(a==='xarchive'){stopSpeech();return archiveList()}
 if(a==='xa-open'&&periods.includes(id)){
  archiveCode=id;
  if(!data.past[id])data.past[id]={page:0,length:id>='201509'?55:70,at:0,flags:{},key:{},answers:{},notes:'',writing:''};
  save();return archiveSheet(true)
 }
 const s=pastState();if(!s)return;
 const go=i=>{s.at=Math.max(0,Math.min(i,s.length-1));if(letters.indexOf(s.answers[s.at])>=4)s.extended=true};
 switch(a){
  case 'xa-source':return paperSource('paper');
  case 'xa-audio':return paperSource('audio');
  case 'xa-retry':return loadPage(s.page);
  case 'xa-prev':return loadPage(s.page-1);
  case 'xa-next':return loadPage(s.page+1);
  case 'xa-jump':if(archivePages)return sheet('跳转页面','<input type="number" id="jump" class="blankInput" value="'+(s.page+1)+'" min="1" max="'+archivePages+'">'+button('xa-jumpTo','跳转','primary full'));else return toast('请等待试卷加载');
  case 'xa-jumpTo':{let n=Number($('jump').value);if(!Number.isInteger(n)||n<1||n>archivePages)return toast('请输入有效页码');overlay.innerHTML='';return loadPage(n-1)}
  case 'xa-zoom':{
   archiveZoom=archiveZoom===1?1.7:archiveZoom<2?2.6:1;const img=$('pageImage').querySelector('img');
   if(img)img.style.width=(archiveZoom*100)+'%';
   document.querySelector('[data-act="xa-zoom"]').textContent=archiveZoom>2?'还原':'放大';return
  }
  case 'xa-remove':return sheet('清理本卷缓存？','<p>答题记录和笔记会保留，下次阅读需要重新下载。</p>'+button('xa-clear','清理缓存','primary full'));
  case 'xa-clear':++pageJob;overlay.innerHTML='';if(services)services.removePaper(archiveCode);archivePages=0;return pageFallback('已清理本卷缓存。');
  case 'xa-flag':s.flags[s.at]=!s.flags[s.at];break;
  case 'xa-step':go(s.at+Number(id));break;
  case 'xa-stepTo':go(+id);break;
  case 'xa-more':s.extended=!s.extended;break;
  case 'xa-select':s.answers[s.at]=id;go(s.at+1);break;
  case 'xa-erase':delete s.answers[s.at];break;
  case 'xa-length':return sheet('题量设置','<p>请输入原卷客观题数量（1 至 100）。缩短题量只隐藏后面的记录。</p><input type="number" class="blankInput" id="paperSize" value="'+s.length+'">'+button('xa-applySize','保存','primary full'));
  case 'xa-applySize':{
   let n=Number($('paperSize').value);
   if(!Number.isInteger(n)||n<1||n>100)return toast('请输入 1 至 100 之间的整数');
   s.length=n;go(s.at);overlay.innerHTML='';document.querySelector('[data-act="xa-length"]').innerHTML=n+' 题 · 调整'+icon('right',16);break
  }
  case 'xa-key':return sheet('对照原卷答案','<p>从第 1 题开始输入 A–O 选项字母，可含空格。未知用短横线占位。最多 '+s.length+' 题。保存将替换已录入的答案，留空保存可清除。</p><textarea id="keyEntry" maxlength="400">'+Array.from({length:s.length},(_,i)=>s.key[i]||'-').join('').replace(/-+$/,'')+'</textarea>'+button('xa-check','保存并核对','primary full'));
  case 'xa-check':{
   let k=$('keyEntry').value.toUpperCase().replace(/[\s,，]/g,'');
   if(!/^[A-O-]*$/.test(k)||k.length>s.length)return toast('请核对字母或题数');
   s.key={};k.split('').forEach((c,i)=>{if(c!=='-')s.key[i]=c});overlay.innerHTML='';break
  }
  case 'xa-write':++pageJob;if(services)services.cancelPage();return openEditor(pastName(archiveCode)+' · 写作',s,'writing',null)
 }
 save();paintPast()
}
