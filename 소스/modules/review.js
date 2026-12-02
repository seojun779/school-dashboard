  /* ===== 기말 복습 계획: 자료가 있는 주차를 체크하고, 기말까지 하루 몇 주차씩 보면 되는지 알려 줘요 ===== */
  var RV_KEY='복습완료_v1';
  /*REVIEW_START*/
  /* 오늘 이후 가장 가까운 기말고사 날짜 (없으면 '') */
  function rvExamDate(schedule,todayIso){
    var ds=(schedule||[]).filter(function(e){return e&&e.type==='exam'&&/기말/.test(e.title||'')&&e.d>=todayIso;}).map(function(e){return e.d;}).sort();
    return ds[0]||'';
  }
  /* 과목별 복습할 주차 목록과 진행 상황. wk: 자료 하나가 몇 주차인지 알려 주는 함수 (1~90 밖은 주차 아님) */
  function rvPlan(courses,done,examIso,todayIso,wk){
    var days=Math.round((new Date(examIso+'T00:00')-new Date(todayIso+'T00:00'))/86400000),left=0,total=0;
    var rows=(courses||[]).map(function(c){
      var seen={};(c.mat||[]).forEach(function(m){var w=wk(m);if(w>=1&&w<=90)seen[w]=1;});
      var weeks=Object.keys(seen).map(Number).sort(function(a,b){return a-b;}).map(function(w){var key=c.id+'|'+w;return {w:w,key:key,on:!!(done&&done[key])};});
      weeks.forEach(function(x){total++;if(!x.on)left++;});
      return {id:c.id,name:c.folder||c.name,weeks:weeks,left:weeks.filter(function(x){return !x.on;}).length};
    }).filter(function(r){return r.weeks.length;});
    return {days:days,total:total,left:left,perDay:days>0?Math.ceil(left/days*10)/10:left,rows:rows};
  }
  /*REVIEW_END*/
  function rvDraw(){
    var card=$('rvCard');if(!card)return;
    var today=iso(new Date()),ex=has?rvExamDate(D.schedule,today):'';
    if(!ex||!D.courses){card.hidden=true;return;}
    var p=rvPlan(D.courses,ls(RV_KEY,{}),ex,today,wkNum);
    if(!p.total){card.hidden=true;return;}
    card.hidden=false;
    $('rvSub').textContent='기말 D-'+p.days+' · 남은 '+p.left+'주차'+(p.left&&p.days>0?' · 하루 약 '+p.perDay+'주차':'');
    $('rvBody').innerHTML=p.rows.map(function(r){
      return '<div style="margin:8px 0"><b>'+esc(r.name)+'</b> <span class="sub">'+(r.weeks.length-r.left)+' / '+r.weeks.length+'</span><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">'
        +r.weeks.map(function(x){return '<button type="button" class="btn sm '+(x.on?'':'ghost')+'" data-rv="'+esc(x.key)+'" aria-pressed="'+x.on+'">'+(x.on?'✔ ':'')+x.w+'주</button>';}).join('')+'</div></div>';
    }).join('');
  }
  $('rvBody').addEventListener('click',function(e){
    var b=e.target.closest('[data-rv]');if(!b)return;
    var m=ls(RV_KEY,{});if(!m||typeof m!=='object')m={};
    var k=b.getAttribute('data-rv');if(m[k])delete m[k];else m[k]=1;
    lsSet(RV_KEY,m);rvDraw();
  });
  window.__rvDraw=rvDraw;
