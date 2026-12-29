/* ══════════════════════════════════════════════════════════════════
   R44 — 설담의 결 (로컬 시안 전용 · r43.js 뒤에 붙는다)
   1) 시공 사례: 분류가 '전체'일 때만 매거진 모자이크(data-view="mosaic")
      — 분류를 고르면 4열 정사각 그리드(data-view="grid")
      ※ 접기/펼치기(처음 5장)는 r43.js 가 그대로 맡는다 (LIMIT=5).
   2) 공간의 변화: 현장 탭 전환 + 시공 전/후 크로스페이드
   3) 자주 묻는 질문: <details name> 미지원 브라우저에서도 하나만 열리게 보정
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  function el(id){ return document.getElementById(id); }
  function all(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function safe(fn){ try { fn(); } catch (err){ if (window.console && console.warn) console.warn('[r44]', err); } }

  /* ── 1. 시공 사례 — 전체/분류에 따른 레이아웃 ─────────────── */
  safe(function(){
    var grid = el('pj-grid'), bar = el('pj-filter');
    if (!grid) return;
    function sync(){
      var on = bar ? bar.querySelector('button[aria-pressed="true"]') : null;
      var key = on ? (on.dataset.filter || 'all') : 'all';
      grid.dataset.view = (key === 'all') ? 'mosaic' : 'grid';
    }
    if (bar) bar.addEventListener('click', function(e){
      if (e.target && e.target.closest && e.target.closest('button')) sync();
    });
    sync();
  });

  /* ── 2. 공간의 변화 — 현장 탭 + 시공 전/후 전환 ───────────── */
  safe(function(){
    var deck = el('rv-deck');
    if (!deck) return;
    var cases = all('.rv-case', deck);
    var sws = all('.rv-sw');
    var tabs = all('.rv-tab');

    function setBA(ba){
      deck.setAttribute('data-ba', ba);
      sws.forEach(function(b){
        var on = b.dataset.ba === ba;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    function setCase(i){
      cases.forEach(function(c, k){
        var on = k === i;
        c.classList.toggle('is-active', on);
        if (on){ c.removeAttribute('hidden'); } else { c.setAttribute('hidden', ''); }
      });
      tabs.forEach(function(t){
        var on = +t.dataset.case === i;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }
    sws.forEach(function(b){
      b.addEventListener('click', function(){ setBA(b.dataset.ba); });
    });
    tabs.forEach(function(t){
      t.addEventListener('click', function(){
        setCase(+t.dataset.case);
        setBA('after');
      });
    });
    /* 처음에는 첫 현장 · 시공 후 */
    setCase(0);
    setBA('after');
  });

  /* ── 3. FAQ 아코디언 — 한 번에 하나만 열리게 ──────────────── */
  safe(function(){
    var rows = all('#faq-list .faq-row');
    if (!rows.length) return;
    rows.forEach(function(d){
      d.addEventListener('toggle', function(){
        if (!d.open) return;
        rows.forEach(function(o){ if (o !== d && o.open) o.open = false; });
      });
    });
  });
})();
