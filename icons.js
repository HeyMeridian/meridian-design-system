/* ============================================================================
   MERIDIAN DESIGN SYSTEM · ICONS  (Phosphor)
   ----------------------------------------------------------------------------
   NEW UI: just write a Phosphor icon directly — no JS needed:
       <i class="ph ph-house"></i>          (browse names: https://phosphoricons.com)
   Sizes come from tokens: wrap in a context or add .sm/.lg/.xl, or set font-size.

   This script ALSO bridges the older prototype markup <i data-lucide="name">:
   it rewrites those into Phosphor glyphs, so the existing pages keep working.
   It exposes window.lucide.createIcons() for compatibility with code that
   inserts <i data-lucide> at runtime and then calls createIcons().
   ============================================================================ */
(function(){
  var MAP={
    "arrow-left":"arrow-left","arrow-right":"arrow-right","arrow-up":"arrow-up","arrow-down":"arrow-down",
    "chevron-left":"caret-left","chevron-right":"caret-right","chevron-down":"caret-down","chevron-up":"caret-up",
    "chevrons-right":"caret-double-right","chevrons-left":"caret-double-left","chevrons-up-down":"arrows-down-up",
    "x":"x","check":"check","check-circle-2":"check-circle","check-circle":"check-circle","alert-circle":"warning-circle",
    "info":"info","clock":"clock","calendar":"calendar-blank","map-pin":"map-pin","search":"magnifying-glass",
    "share":"share-network","sparkles":"sparkle","list":"list","loader":"spinner","minus":"minus","plus":"plus",
    "pencil":"pencil-simple","trash-2":"trash","trash":"trash","play":"play","pause":"pause","panel-left":"sidebar-simple",
    "users":"users","user":"user","user-check":"check-circle","user-x":"x-circle","bed":"bed",
    "video":"video-camera","video-off":"video-camera-slash","mic":"microphone","dumbbell":"barbell",
    "activity":"pulse","target":"target","zap":"lightning","trophy":"trophy","flame":"flame","heart":"heart",
    "timer":"timer","repeat":"repeat","trending-up":"trend-up","trending-down":"trend-down","star":"star",
    "settings":"gear","home":"house","bell":"bell","download":"download-simple","upload":"upload-simple",
    "filter":"funnel","more-horizontal":"dots-three","more-vertical":"dots-three-vertical","eye":"eye",
    "arrow-up-right":"arrow-up-right","external-link":"arrow-square-out","maximize":"corners-out","file":"file"
  };
  function phosphorize(){
    var list=document.querySelectorAll('i[data-lucide]');
    for(var i=0;i<list.length;i++){
      var el=list[i];
      var name=(el.getAttribute('data-lucide')||'').trim();
      if(!name||name.indexOf('$')>-1||name.indexOf("'")>-1){continue;}
      var ph=MAP[name]||name;
      el.className=el.className.replace(/\bph(-[A-Za-z0-9_-]+)?\b/g,'').replace(/\s+/g,' ').trim();
      el.classList.add('ph','ph-'+ph);
      el.innerHTML='';
    }
  }
  window.lucide={createIcons:phosphorize,icons:{}};
  if(document.readyState!=='loading'){phosphorize();}
  document.addEventListener('DOMContentLoaded',phosphorize);
})();
