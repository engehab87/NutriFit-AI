(function(){
  var API='/nutriplan/api/subscription-billing.php';
  var st=null, type=null, skip=false, lastFetch=0, busy=false, sig='', lastHide=0;
  function d(s){ if(!s) return null; var x=new Date(String(s).replace(' ','T')); return isNaN(x.getTime())?null:x; }
  function day(s){ return s?String(s).slice(0,10):''; }
  function num(v){ return String(Math.round(Number(v)||0)); }
  function transfer(){
    var ins=document.querySelectorAll('input[type=file]');
    for(var i=0;i<ins.length;i++){
      var p=ins[i];
      for(var k=0;k<14&&p;k++){ if((p.innerText||'').indexOf('إنستاباي')>=0) return {input:ins[i],card:p}; p=p.parentElement; }
    }
    return null;
  }
  function due(){
    if(!st) return false;
    if(st.pendingInvoice) return false;
    if(st.paidActive){ var p=d(st.paidUntil); if(!p) return true; return p.getTime()-Date.now()<=3*864e5; }
    return true;
  }
  function host(){
    var h=document.getElementById('np-sub-host');
    if(!h){ h=document.createElement('div'); h.id='np-sub-host'; h.style.cssText='position:fixed;left:0;right:0;bottom:0;z-index:9998;display:flex;justify-content:center;padding:14px;pointer-events:none'; document.body.appendChild(h); }
    return h;
  }
  function card(html){
    var c=document.createElement('div');
    c.className='np-sub';
    c.style.cssText='pointer-events:auto;width:100%;max-width:660px;background:#ffffff;border:1px solid #cfe6d8;border-radius:16px;box-shadow:0 10px 34px rgba(20,60,40,.16);padding:16px 18px;direction:rtl;text-align:right;font-size:13px;line-height:1.9;color:#3f5d51';
    c.innerHTML=html;
    return c;
  }
  function hideCard(){
    var t=transfer(); if(!t) return;
    if(st && !(st.pendingInvoice==null && due())){ t.card.style.display='none'; }
  }
  function render(){
    var t=transfer();
    var h=host();
    if(!t || !st){ h.innerHTML=''; sig=''; return; }
    hideCard();
    var s=JSON.stringify([st.paidActive, st.paidUntil, st.pendingInvoice?st.pendingInvoice.id:null, st.amountDue, due(), type]);
    if(s===sig) return;
    sig=s;
    h.innerHTML='';
    var c;
    if(st.pendingInvoice){
      var pi=st.pendingInvoice;
      c=card('<b style="color:#1f4d3a">إيصالك بانتظار المراجعة</b><br>استلمنا إيصال '+num(pi.amount)+' جنيه'+(pi.clientCount?' عن '+pi.clientCount+' عميل':'')+'.<br><span style="color:#5b7268">تُفعّل الفترة '+day(pi.periodStart)+' إلى '+day(pi.periodEnd)+' بعد مراجعة الإيصال.</span>');
      h.appendChild(c); return;
    }
    if(!due()){
      c=card('<b style="color:#1f4d3a">اشتراكك مدفوع</b><br>الفترة الحالية مدفوعة حتى '+day(st.paidUntil)+'.<br><span style="color:#5b7268">يفتح التجديد قبل نهاية الفترة بثلاثة أيام.</span>');
      h.appendChild(c); return;
    }
    var head = st.paidActive ? 'تجديد الاشتراك' : 'تفعيل الاشتراك';
    var line = 'المطلوب '+num(st.amountDue)+' جنيه'+(st.clientCount?' عن '+st.clientCount+' عميل':'')+' للفترة '+day(st.nextPeriodStart)+' إلى '+day(st.nextPeriodEnd)+'.';
    c=card('<b style="color:#1f4d3a">'+head+'</b><br>'+line+'<br><span style="color:#5b7268">ارفع صورة إيصال التحويل من إنستاباي ثم أرسله للمراجعة.</span><br><input type="file" accept="image/*" style="margin-top:10px;width:100%"><button type="button" style="margin-top:10px;width:100%;border:0;border-radius:12px;background:#2f7d5d;color:#fff;font-size:15px;font-weight:600;padding:12px;cursor:pointer">إرسال الإيصال</button><div class="np-err" style="color:#b3261e;margin-top:8px"></div>');
    h.appendChild(c);
    var file=c.querySelector('input[type=file]'), btn=c.querySelector('button'), err=c.querySelector('.np-err');
    btn.onclick=function(){
      if(busy) return;
      var f=file.files&&file.files[0];
      if(!f){ err.textContent='ارفع صورة الإيصال أولًا.'; return; }
      busy=true; btn.disabled=true; btn.textContent='جارٍ الإرسال...';
      var rd=new FileReader();
      rd.onload=function(){
        fetch(API,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({paymentProofName:f.name,paymentProofUrl:String(rd.result||'')})})
          .then(function(r){ return r.json().then(function(j){ return {ok:r.ok,j:j}; }); })
          .then(function(res){
            busy=false;
            if(!res.ok||!res.j||res.j.success!==true){ err.textContent=(res.j&&res.j.error)||'تعذر إرسال الإيصال.'; btn.disabled=false; btn.textContent='إرسال الإيصال'; return; }
            st=res.j.billing||st; sig=''; lastFetch=Date.now(); render();
          })
          .catch(function(){ busy=false; btn.disabled=false; btn.textContent='إرسال الإيصال'; err.textContent='تعذر الإرسال، حاول مرة أخرى.'; });
      };
      rd.readAsDataURL(f);
    };
  }
  function gate(){
    var g=document.getElementById('np-gate');
    var lapsed = st && !st.active;
    if(!lapsed || transfer()){ if(g) g.parentNode.removeChild(g); return; }
    if(g) return;
    var title = st.paidActive ? 'انتهى اشتراكك' : 'انتهت فترتك التجريبية المجانية';
    g=document.createElement('div'); g.id='np-gate';
    g.style.cssText='position:fixed;inset:0;z-index:99999;background:#f6faf7;display:flex;align-items:center;justify-content:center;direction:rtl;padding:24px';
    g.innerHTML='<div style="max-width:520px;background:#fff;border:1px solid #d9e9df;border-radius:22px;padding:32px;text-align:center;font-family:inherit"><div style="font-size:20px;font-weight:800;color:#1f4d3a;margin-bottom:10px">'+title+'</div><div style="font-size:14px;color:#5b7268;line-height:2;margin-bottom:18px">'+(type==='coach'?'عملاؤك وبياناتهم محفوظين. جدّد اشتراكك عشان ترجع تشوفهم وتكمل شغلك.':'بياناتك وخطتك محفوظين. اشترك عشان ترجع تكمل خطتك ومتابعتك.')+'</div><button type="button" style="border:0;border-radius:12px;background:#2f7d5d;color:#fff;font-size:15px;font-weight:700;padding:13px 26px;cursor:pointer">جدّد الاشتراك</button></div>';
    document.body.appendChild(g);
    g.querySelector('button').onclick=function(){
      var all=document.querySelectorAll('button,a');
      for(var i=0;i<all.length;i++){ if((all[i].textContent||'').trim()==='الاشتراك'){ all[i].click(); break; } }
      setTimeout(refresh,800);
    };
  }
  function refresh(force){
    if(skip) return;
    if(!force && Date.now()-lastFetch<5000) return;
    lastFetch=Date.now();
    fetch(API,{credentials:'include',cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).then(function(j){
      if(j&&j.success&&j.billing){ st=j.billing; type=st.accountType; } else { st=null; sig=''; }
      render(); gate();
    }).catch(function(){});
  }
  function boot(){
    fetch('/nutriplan/api/me.php',{credentials:'include',cache:'no-store'}).then(function(r){ return r.json(); }).then(function(j){
      var u=j&&j.user;
      if(!u){ setTimeout(boot,4000); return; }
      type=u.accountType;
      if(u.role==='admin'||type==='doctor'){ skip=true; var g=document.getElementById('np-gate'); if(g) g.parentNode.removeChild(g); var h=document.getElementById('np-sub-host'); if(h) h.innerHTML=''; setTimeout(boot,10000); return; }
      skip=false;
      refresh(true);
    }).catch(function(){ setTimeout(boot,4000); });
  }
  document.addEventListener('np:billing-change', function(){ refresh(true); });
  setInterval(function(){ if(skip) return; refresh(false); render(); gate(); hideCard(); }, 1200);
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded',boot); } else { boot(); }
})();
