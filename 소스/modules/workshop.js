  /* ===== AI 도우미: 문제 풀이 · 연습문제 · PPT ===== */
  var runs={};
  function startRun(key,p){runs[key]=p;}
  function stopRun(key){if(runs[key]&&runs[key].abort)runs[key].abort();}

  /* 탭: 질문 · 문제 풀이 · 연습문제 · PPT */
  function aiMode(t){
    [].forEach.call($('aiTabs').children,function(x){x.setAttribute('aria-pressed',String(x.getAttribute('data-t')===t));});
    ['chat','solve','quiz','ppt'].forEach(function(k){$('p-'+k).hidden=(k!==t);});
  }
  window.__aiMode=aiMode;
  $('aiTabs').addEventListener('click',function(e){var b=e.target.closest('button');if(b)aiMode(b.getAttribute('data-t'));});
  $('aiSetBtn').onclick=function(){$('aiSet').hidden=!$('aiSet').hidden;};
  $('aiHelpBtn').onclick=function(){$('aiHelp').hidden=!$('aiHelp').hidden;};
  $('aiRefresh').onclick=function(){aiConnect();};
  $('aiModel').onchange=function(){AI.model=this.value;aiSave();};
  $('aiVision').onchange=function(){AI.vision=this.value;aiSave();};

  /* ---------------- 문제 풀이 ---------------- */
  var svImgs=[];
  $('svImgBtn').onclick=function(){$('svImg').click();};
  $('svImg').onchange=function(){svAddImages(this.files);this.value='';};
  $('svQ').addEventListener('paste',function(e){var fs=[].filter.call((e.clipboardData&&e.clipboardData.files)||[],function(f){return /^image\//.test(f.type);});if(fs.length){e.preventDefault();svAddImages(fs);}});
  function svAddImages(fs){[].forEach.call(fs,function(f){if(/^image\//.test(f.type)&&svImgs.length<4)svImgs.push(f);});$('svImgN').textContent=svImgs.length?'이미지 '+svImgs.length+'장 (눌러서 모두 지우기)':'';}
  $('svImgN').style.cursor='pointer';$('svImgN').onclick=function(){svImgs=[];svAddImages([]);};
  var svLast='';
  $('svRun').onclick=function(){
    var q=$('svQ').value.trim();if(!q&&!svImgs.length){$('svMeta').textContent='문제를 입력하거나 이미지를 첨부해 주세요';return;}
    if(needAi('svMeta'))return;
    var mode=$('svMode').value,course=$('aiC').value||null;
    var rag=$('ragOn').checked?ragBlock(q||'문제',course,ATT.all,3600):{text:'',sources:[]};
    var modeTxt={step:'문제를 이해한 뒤 단계별로 자세히 풀고, 마지막 줄에 "정답:"으로 결론을 쓴다.',short:'핵심만 간단히 풀고, 마지막 줄에 "정답:"으로 결론을 쓴다.',check:'답을 먼저 구하고, 다른 방법으로 한 번 검산한 뒤, 마지막 줄에 "정답:"으로 결론을 쓴다.'}[mode];
    var sys='너는 대학생의 문제 풀이를 돕는 조교다. '+POLICY+' '+modeTxt+' 코드나 수식은 코드블록으로 쓴다.';
    var user=(rag.text?'[강의자료]\n'+rag.text+'\n\n':'')+'[문제]\n'+(q||'(첨부한 이미지의 문제를 풀어 주세요)');
    svLast=sys+'\n\n'+user;
    var go=function(images){
      var model=images.length?(AI.vision||AI.model):AI.model,msg={role:'user',content:user};if(images.length)msg.images=images;
      setBusy('sv',true);$('svOut').textContent='생각하는 중…';$('svMeta').textContent=model+' 로 풀이 중';
      var p=aiChat({model:model,messages:[{role:'system',content:sys},msg],onToken:function(t,d,tps){$('svOut').innerHTML=fmtOut(t);$('svMeta').textContent=model+' · '+tps.toFixed(1)+' 토큰/초';}});
      startRun('sv',p);
      p.then(function(t){$('svOut').innerHTML=fmtOut(t||'(응답이 비었어요)')+(rag.sources.length?'<div class="mini" style="margin-top:8px">참고한 자료: '+esc(rag.sources.slice(0,6).join(' / '))+'</div>':'<div class="mini" style="margin-top:8px">참고한 강의자료가 없어서 일반 지식으로 풀었어요.</div>');$('svMeta').textContent=model;})
       .catch(function(e){$('svOut').textContent='⚠ '+e.message;}).then(function(){setBusy('sv',false);});
    };
    if(svImgs.length&&!AI.vision)$('svMeta').textContent='그림을 볼 수 있는 모델이 없어요. 글 모델이 이미지를 못 읽을 수 있어요 (설치 안내 참고)';
    Promise.all(svImgs.map(fileToB64)).then(go);
  };
  $('svStop').onclick=function(){stopRun('sv');};
  $('svCopy').onclick=function(){try{navigator.clipboard.writeText($('svOut').innerText);}catch(e){}};
  $('svClaude').onclick=function(){try{navigator.clipboard.writeText(svLast||$('svQ').value);}catch(e){}window.open('__CLAUDE_URL__','_blank');$('svMeta').textContent='문제와 자료를 복사했어요. Claude에 붙여넣어 주세요';};

  /* ---------------- PPT 제작 ---------------- */
  var deck=null;
  function ppRender(){
    if(!deck){$('ppPrev').innerHTML='';$('ppAct').hidden=true;return;}
    $('ppPrev').innerHTML='<div class="sl" style="margin-bottom:10px"><div class="n">표지</div><input class="ta" id="dkTitle" value="'+esc(deck.title)+'"><input class="ta" id="dkSub" value="'+esc(deck.subtitle||'')+'" placeholder="부제목"></div><div class="slides">'+deck.slides.map(function(s,i){
      return '<div class="sl" data-i="'+i+'"><div class="n">슬라이드 '+(i+1)+' <button class="btn sm red" type="button" data-rm="'+i+'" style="float:right;padding:1px 8px">삭제</button></div><input class="ta" data-f="title" value="'+esc(s.title)+'"><textarea class="ta" data-f="bullets" placeholder="한 줄에 하나씩">'+esc((s.bullets||[]).join('\n'))+'</textarea></div>';}).join('')+'</div>';
    $('ppAct').hidden=false;
  }
  $('ppPrev').addEventListener('input',function(e){
    var el=e.target;if(el.id==='dkTitle')deck.title=el.value;else if(el.id==='dkSub')deck.subtitle=el.value;
    else{var box=el.closest('.sl');if(!box||box.getAttribute('data-i')==null)return;var s=deck.slides[+box.getAttribute('data-i')],f=el.getAttribute('data-f');if(f==='title')s.title=el.value;else s.bullets=el.value.split('\n').map(function(x){return x.trim();}).filter(Boolean);}
  });
  $('ppPrev').addEventListener('click',function(e){var b=e.target.closest('[data-rm]');if(b&&deck){deck.slides.splice(+b.getAttribute('data-rm'),1);ppRender();}});
  $('ppAdd').onclick=function(){if(deck){deck.slides.push({title:'새 슬라이드',bullets:['내용을 입력하세요']});ppRender();}};
  $('ppRun').onclick=function(){
    var q=$('ppQ').value.trim();if(!q){$('ppMeta').textContent='발표 주제를 입력해 주세요';return;}
    if(needAi('ppMeta'))return;
    var n=Math.max(3,Math.min(15,parseInt($('ppN').value,10)||8)),course=$('aiC').value||null;
    var rag=$('ragOn').checked?ragBlock(q,course,ATT.all,4200):{text:'',sources:[]};
    var sys='너는 발표 자료를 구성하는 조교다. '+POLICY+' 반드시 JSON 하나만 출력한다. 형식: {"title":"발표 제목","subtitle":"부제목","slides":[{"title":"슬라이드 제목","bullets":["핵심 문장","핵심 문장"],"notes":"발표할 때 할 말"}]}. 슬라이드는 정확히 '+n+'개, 슬라이드마다 bullets는 '+($('ppTone').value==='short'?'3~4개의 짧은 문장':'4~6개의 문장')+'으로 쓴다. 자료에 없는 내용을 추가할 때는 bullets 문장 끝에 " (추론)" 또는 " (일반 지식)"을 붙인다.';
    var user=(rag.text?'[강의자료]\n'+rag.text+'\n\n':'')+'[발표 주제]\n'+q;
    setBusy('pp',true);$('ppMeta').textContent=AI.model+' 로 구성 중…';$('ppPrev').innerHTML='<div class="out">구성하는 중…</div>';
    var p=aiChat({messages:[{role:'system',content:sys},{role:'user',content:user}],json:true,options:{num_ctx:8192,temperature:0.4},onToken:function(t,d,tps){$('ppMeta').textContent=AI.model+' · '+tps.toFixed(1)+' 토큰/초 · '+t.length+'자';}});
    startRun('pp',p);
    p.then(function(t){
      var j=parseJsonLoose(t);
      if(!j||!Array.isArray(j.slides)||!j.slides.length)throw new Error('AI가 구성을 올바른 형식으로 만들지 못했어요. 다시 시도하거나 더 큰 모델을 써 보세요.');
      j.slides=j.slides.slice(0,n+2).map(function(s){return {title:String(s.title||'제목 없음').slice(0,80),bullets:(Array.isArray(s.bullets)?s.bullets:String(s.bullets||'').split('\n')).map(function(x){return String(x).trim();}).filter(Boolean).slice(0,8),notes:String(s.notes||'')};});
      if(rag.sources.length)j.slides.push({title:'참고 자료',bullets:rag.sources.slice(0,8),notes:'이 발표는 위 자료를 바탕으로 AI가 구성했어요.'});
      deck={title:String(j.title||q.slice(0,40)),subtitle:String(j.subtitle||''),slides:j.slides};ppRender();$('ppMeta').textContent='완료 · 내용을 고친 뒤 내려받으세요';
    }).catch(function(e){$('ppPrev').innerHTML='<div class="out">⚠ '+esc(e.message)+'</div>';}).then(function(){setBusy('pp',false);});
  };
  $('ppStop').onclick=function(){stopRun('pp');};
  $('ppDl').onclick=function(){
    if(!deck)return;$('ppMeta').textContent='파일 만드는 중…';
    loadScript('https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js').then(function(){
      var C=$('ppTheme').value,pres=new window.PptxGenJS();pres.layout='LAYOUT_WIDE';pres.title=deck.title;
      var s0=pres.addSlide();s0.background={color:C};
      s0.addText(deck.title,{x:0.8,y:2.2,w:11.7,h:1.6,fontSize:40,bold:true,color:'FFFFFF',fontFace:'Malgun Gothic',valign:'middle'});
      if(deck.subtitle)s0.addText(deck.subtitle,{x:0.8,y:3.9,w:11.7,h:0.8,fontSize:20,color:'FFFFFF',fontFace:'Malgun Gothic'});
      deck.slides.forEach(function(s,i){
        var sl=pres.addSlide();sl.background={color:'FFFFFF'};
        sl.addShape(pres.ShapeType.rect,{x:0,y:0,w:13.33,h:1.2,fill:{color:C}});
        sl.addText(s.title,{x:0.6,y:0.15,w:12.1,h:0.9,fontSize:28,bold:true,color:'FFFFFF',fontFace:'Malgun Gothic',valign:'middle'});
        var bl=(s.bullets||[]).map(function(b,k){return {text:b,options:{bullet:true,breakLine:k<s.bullets.length-1}};});
        if(bl.length)sl.addText(bl,{x:0.8,y:1.6,w:11.8,h:5.2,fontSize:bl.length>6?18:22,color:'1D2433',fontFace:'Malgun Gothic',valign:'top',paraSpaceAfter:10});
        sl.addText(String(i+1),{x:12.3,y:7.0,w:0.7,h:0.3,fontSize:11,color:'667085',align:'right'});
        if(s.notes)sl.addNotes(s.notes);
      });
      return pres.writeFile({fileName:(deck.title.replace(/[\\/:*?"<>|]/g,'').slice(0,40)||'발표자료')+'.pptx'});
    }).then(function(){$('ppMeta').textContent='✅ 내려받았어요';}).catch(function(e){$('ppMeta').textContent='⚠ '+e.message;});
  };

  /* ---------------- 연습문제 (채팅의 문제 만들기를 재사용) ---------------- */
  $('qzRun').onclick=function(){
    var h=window.__quiz.html($('aiC').value||null,+$('qzN').value||6);
    $('qzOut').innerHTML=(typeof h==='string')?h:(h&&h.html)||'<div class="empty">문제를 만들지 못했어요</div>';
  };
  $('qzWrong').onclick=function(){$('qzOut').innerHTML=window.__quiz.wrong();};
  $('qzOut').addEventListener('click',function(e){
    if(window.__quiz.click(e))return;
    var s=e.target.closest('[data-show]');if(s){var a=s.parentNode.querySelector('.ans');if(a)a.style.display='inline';s.hidden=true;return;}
    if(e.target.closest('[data-wrongclear]')){lsSet('도우미_오답',[]);$('qzOut').innerHTML='<div class="empty">오답 노트를 비웠어요.</div>';}
  });
  window.__aiDraw=function(){if(!AI._tried){AI._tried=1;aiConnect();}};
  window.__aiTest={aiChat:aiChat,AI:AI,parseJsonLoose:parseJsonLoose};
  window.__aiExplain=function(q,ctx,el,done){
    function go(){
      if(!AI.ready||!AI.model){el.innerHTML='내 PC AI가 연결되지 않았어요. <b>AI 도우미</b> 메뉴의 ⚙ 설정에서 연결 상태와 설치 안내를 확인해 주세요.';if(done)done();return;}
      var sys='너는 대학생에게 개념을 쉽게 풀어 설명하는 조교다. '+POLICY+' 아래 [자료]에 있는 내용만 바탕으로 설명하고, 자료에 없는 내용을 덧붙이면 "추론:"이라고 표시한다. 5문장 이내로 쓴다.';
      aiChat({messages:[{role:'system',content:sys},{role:'user',content:'[자료]\n'+ctx+'\n\n[질문]\n'+q}],onToken:function(t){el.innerHTML='🖥️ <b>내 PC AI 설명</b> <span class="mini">(AI가 위 자료를 바탕으로 쓴 글이라 틀릴 수 있어요)</span><div style="margin-top:6px">'+fmtOut(t)+'</div>';if(done)done();}}).catch(function(e){el.innerHTML='⚠ '+esc(e.message);});
    }
    if(!AI._tried){AI._tried=1;aiConnect().then(go);}else go();
  };
