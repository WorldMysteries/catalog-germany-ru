/* Чтение Цвейга: темы, шрифт, прогресс, закладки, оглавление. Чистый JS, без зависимостей. */
(function(){
  var root=document.documentElement;
  var savedTheme=localStorage.getItem('zweig-theme')||'paper';
  if(['paper','dark','sepia'].indexOf(savedTheme)<0) savedTheme='paper';
  root.setAttribute('data-theme',savedTheme);
  var savedFs=parseInt(localStorage.getItem('zweig-font')||'18',10);
  if(savedFs<16||savedFs>23) savedFs=18;
  root.style.setProperty('--fs',savedFs+'px');

  function $(s,el){return (el||document).querySelector(s)}
  function $$(s,el){return Array.prototype.slice.call((el||document).querySelectorAll(s))}

  var progress=$('.progress'), toTop=$('.to-top');
  function onScroll(){
    var h=document.documentElement;
    var max=h.scrollHeight-h.clientHeight;
    var p=max>0?(h.scrollTop/max)*100:0;
    if(progress) progress.style.width=p+'%';
    if(toTop) toTop.classList.toggle('show',h.scrollTop>600);
    var chip=$('#read-pct'); if(chip) chip.textContent=Math.round(p)+'% прочитано';
  }
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();

  // Темы: кнопка переключает бумага -> ночь -> сепия
  var themeBtn=$('#theme-btn');
  function paintTheme(){
    var t=root.getAttribute('data-theme');
    if(themeBtn) themeBtn.textContent = t==='paper'?'Бумага':(t==='dark'?'Ночь':'Сепия');
    $$('[data-theme-set]').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-theme-set')===t)});
  }
  paintTheme();
  if(themeBtn) themeBtn.addEventListener('click',function(){
    var order=['paper','dark','sepia'];
    var next=order[(order.indexOf(root.getAttribute('data-theme'))+1)%order.length];
    root.setAttribute('data-theme',next); localStorage.setItem('zweig-theme',next); paintTheme();
  });
  $$('[data-theme-set]').forEach(function(b){b.addEventListener('click',function(){
    root.setAttribute('data-theme',b.getAttribute('data-theme-set'));
    localStorage.setItem('zweig-theme',b.getAttribute('data-theme-set')); paintTheme();
  })});

  // Размер шрифта
  function setFs(v){ savedFs=Math.min(23,Math.max(16,v)); root.style.setProperty('--fs',savedFs+'px'); localStorage.setItem('zweig-font',String(savedFs)); var lab=$('#fs-label'); if(lab) lab.textContent=savedFs+' px'; }
  var fsLabel=$('#fs-label'); if(fsLabel) fsLabel.textContent=savedFs+' px';
  var aMinus=$('#fs-minus'), aPlus=$('#fs-plus');
  if(aMinus) aMinus.addEventListener('click',function(){setFs(savedFs-1)});
  if(aPlus) aPlus.addEventListener('click',function(){setFs(savedFs+1)});

  // Закладка: страница + позиция прокрутки
  var bookmarkBtn=$('#bookmark-btn');
  function paintBookmark(){
    try{
      var bm=JSON.parse(localStorage.getItem('zweig-bookmark')||'null');
      var isHere=bm && bm.slug===document.body.getAttribute('data-slug');
      if(bookmarkBtn){ bookmarkBtn.classList.toggle('on',!!isHere); bookmarkBtn.setAttribute('aria-pressed',isHere?'true':'false'); }
      return bm;
    }catch(e){ return null; }
  }
  var bm=paintBookmark();
  if(bookmarkBtn) bookmarkBtn.addEventListener('click',function(){
    try{
      var curBm=JSON.parse(localStorage.getItem('zweig-bookmark')||'null');
      if(curBm && curBm.slug===document.body.getAttribute('data-slug')){
        localStorage.removeItem('zweig-bookmark');
      }else{
        localStorage.setItem('zweig-bookmark',JSON.stringify({slug:document.body.getAttribute('data-slug'),title:document.title,scroll:window.scrollY,at:Date.now()}));
      }
    }catch(e){}
    paintBookmark();
  });
  // Если есть закладка на этой странице — предложить вернуться к месту
  if(bm && bm.slug===document.body.getAttribute('data-slug') && bm.scroll>200){
    var restore=document.createElement('button');
    restore.className='to-top show'; restore.style.cssText='left:18px;right:auto;width:auto;border-radius:999px;padding:0 16px;height:46px;font-size:14px;font-family:var(--font-ui);font-weight:700';
    restore.textContent='↺ Вернуться к закладке';
    restore.addEventListener('click',function(){ window.scrollTo({top:bm.scroll,behavior:'smooth'}); restore.remove(); });
    document.body.appendChild(restore);
    setTimeout(function(){ if(restore.parentNode) restore.remove(); },9000);
  }

  // Оглавление-шторка
  var wrap=$('#drawer-wrap');
  function openDrawer(o){ if(wrap) wrap.classList.toggle('open',o); }
  var burger=$('#burger'); if(burger) burger.addEventListener('click',function(){openDrawer(true)});
  var closeBtn=$('#drawer-close'); if(closeBtn) closeBtn.addEventListener('click',function(){openDrawer(false)});
  var bg=$('.drawer-bg'); if(bg) bg.addEventListener('click',function(){openDrawer(false)});
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape') openDrawer(false);
    if(e.target && (e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')) return;
    if(e.key==='ArrowRight'){ var n=$('#next-link'); if(n) n.click(); }
    if(e.key==='ArrowLeft'){ var p=$('#prev-link'); if(p) p.click(); }
  });
  if(toTop) toTop.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});

  // Завершение страницы: помечаем прогресс чтения по главам
  var slug=document.body.getAttribute('data-slug');
  if(slug){
    try{
      var done=JSON.parse(localStorage.getItem('zweig-done')||'{}');
      var onLeave=function(){ done[slug]=true; localStorage.setItem('zweig-done',JSON.stringify(done)); };
      window.addEventListener('beforeunload',onLeave);
      // отмечаем прочитанной, если дошли до конца
      window.addEventListener('scroll',function(){
        if(document.documentElement.scrollTop> (document.documentElement.scrollHeight-document.documentElement.clientHeight)*0.92) onLeave();
      },{passive:true});
    }catch(e){}
  }
})();
