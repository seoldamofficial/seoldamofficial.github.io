/* ══════════════════════════════════════════════════════════════════
   R43 — 시안 전용 동작 (로컬 프로토타입)
   1) 시공 사례: 처음 6장(3열×2줄)만 보이고 '전체 시공 사례 보기'로 펼침
   2) 네이버 예약: data-booking-url 이 비어 있으면 '오픈 준비 중' 안내
   3) 간편 문의(상담 섹션 오른쪽 카드): 기존 모달과 같은 FormSubmit 흐름
   ★ 제출 테스트는 절대 하지 않는다 — 전송은 FormSubmit 로만 나간다.
   ══════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  function el(id){ return document.getElementById(id); }
  function all(sel, root){ return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function safe(fn){ try { fn(); } catch (err){ if (window.console && console.warn) console.warn('[r43]', err); } }

  /* ── 1. 시공 사례 접기/펼치기 ─────────────────────────────── */
  safe(function(){
    var grid = el('pj-grid'), bar = el('pj-filter'), more = el('pj-more');
    if (!grid) return;
    var cards = all('.pjg-card', grid);
    var LIMIT = 5;   /* r44: 피처드 1장(2×2) + 작은 컷 4장 = 5장 */
    var collapsed = true;

    function currentKey(){
      var on = bar ? bar.querySelector('button[aria-pressed="true"]') : null;
      return on ? (on.dataset.filter || 'all') : 'all';
    }
    function paint(){
      var key = currentKey();
      if (key === 'all' && collapsed){
        cards.forEach(function(c, i){ c.hidden = i >= LIMIT; });
      }
      if (more){
        var showMore = (key === 'all' && collapsed);
        more.hidden = !showMore;
        more.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      }
    }
    if (bar){
      bar.addEventListener('click', function(e){
        if (e.target && e.target.closest && e.target.closest('button')) paint();
      });
    }
    if (more){
      more.addEventListener('click', function(){
        collapsed = false;
        cards.forEach(function(c){ if (currentKey() === 'all') c.hidden = false; });
        paint();
      });
    }
    paint();
  });

  /* ── 2. 네이버 예약 — 주소가 생기면 data-booking-url 만 채우면 된다 ── */
  safe(function(){
    var link = el('naver-booking-link'), note = el('naver-booking-note');
    if (!link) return;
    var url = (link.getAttribute('data-booking-url') || '').trim();
    if (url){
      link.setAttribute('href', url);
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener');
      link.removeAttribute('data-booking-pending');
      if (note) note.hidden = true;
    } else {
      link.setAttribute('data-booking-pending', 'true');
      link.addEventListener('click', function(e){
        e.preventDefault();
        if (note){
          note.classList.remove('flash');
          void note.offsetWidth;
          note.classList.add('flash');
        }
      });
    }
  });

  /* ── 3. 간편 문의 (인라인 폼) — 기존 상담 모달과 같은 방식 ── */
  safe(function(){
    var form = el('quick-form'), btn = el('qf-send'), status = el('qf-status');
    var panel = el('qf-sent'), fallback = el('qf-fallback'), frame = el('qf-frame');
    if (!form || !btn) return;
    var idleText = btn.textContent;
    var timer = 0, started = 0, warned = false, settled = false;

    function cv(id){ var n = el(id); return n ? n.value.trim() : ''; }
    function say(msg, state){
      if (!status) return;
      status.hidden = !msg;
      status.textContent = msg || '';
      if (state) status.setAttribute('data-state', state); else status.removeAttribute('data-state');
    }
    function clearErrors(){
      all('.q-fld, .q-privacy', form).forEach(function(f){
        f.classList.remove('err');
        var old = f.querySelector('.q-err');
        if (old) old.parentNode.removeChild(old);
      });
    }
    function showOnly(node){
      Array.prototype.forEach.call(form.children, function(child){
        if (child === frame) return;
        child.style.display = (child === node) ? '' : 'none';
      });
      say('', '');
      if (node){ node.hidden = false; }
    }
    function smsBody(){
      return [
        '설담 간편 문의',
        '성함: ' + cv('qf-name'),
        '연락처: ' + cv('qf-tel'),
        '인테리어 현장 주소: ' + (cv('qf-addr') || '-'),
        '개인정보 수집·이용 동의: 동의'
      ].join('\n');
    }
    function toSuccess(){
      if (settled) return;
      settled = true;
      clearInterval(timer);
      btn.textContent = idleText;
      btn.removeAttribute('aria-busy');
      btn.disabled = false;
      showOnly(panel);
    }
    function toFallback(){
      if (settled) return;
      settled = true;
      clearInterval(timer);
      var sms = el('qf-sms');
      if (sms) sms.setAttribute('href', 'sms:+821049008923?&body=' + encodeURIComponent(smsBody()));
      showOnly(fallback);
    }
    function watch(){
      started = Date.now();
      timer = setInterval(function(){
        var href = '';
        if (frame){
          try { href = frame.contentWindow.location.href || ''; } catch (err){ href = ''; }
        }
        if (href.indexOf('sent.html') > -1){ toSuccess(); return; }
        var t = Date.now() - started;
        if (t > 15000 && warned === false){
          warned = 1;
          say('아직 보내는 중입니다. 서버가 느려 시간이 걸리고 있습니다.', 'busy');
        } else if (t > 60000 && warned === 1){
          warned = 2;
          say('조금 더 걸리고 있습니다. 급하시면 010-4900-8923으로 전화 주세요.', 'busy');
        }
        if (t > 150000) toFallback();
      }, 500);
    }

    form.addEventListener('submit', function(e){
      clearErrors();
      settled = false;
      warned = false;

      var missing = [];
      if (!cv('qf-name')) missing.push('qf-name');
      if (!cv('qf-tel')) missing.push('qf-tel');
      var agree = el('qf-agree');

      if (missing.length){
        e.preventDefault();
        missing.forEach(function(id){
          var n = el(id);
          var f = n && n.closest('.q-fld');
          if (!f) return;
          f.classList.add('err');
          var p = document.createElement('p');
          p.className = 'q-err';
          p.textContent = id === 'qf-tel' ? '연락처를 적어 주세요.' : '성함을 적어 주세요.';
          f.appendChild(p);
        });
        var first = el(missing[0]);
        if (first){ try { first.focus({ preventScroll: true }); } catch (err){ first.focus(); } }
        say(missing.length > 1 ? '성함과 연락처를 적어 주세요.' : (missing[0] === 'qf-tel' ? '연락처를 적어 주세요.' : '성함을 적어 주세요.'), 'error');
        return;
      }
      if (agree && !agree.checked){
        e.preventDefault();
        var pfld = agree.closest('.q-privacy');
        if (pfld){
          pfld.classList.add('err');
          var pe = document.createElement('p');
          pe.className = 'q-err';
          pe.textContent = '개인정보 수집·이용에 동의해 주세요.';
          pfld.appendChild(pe);
        }
        try { agree.focus({ preventScroll: true }); } catch (err){ agree.focus(); }
        say('개인정보 수집·이용에 동의해 주세요.', 'error');
        return;
      }
      if (navigator.onLine === false){
        e.preventDefault();
        say('인터넷 연결이 끊겨 있습니다. 연결을 확인하신 뒤 다시 보내 주시거나 010-4900-8923으로 전화 주세요.', 'error');
        return;
      }
      btn.disabled = true;
      btn.setAttribute('aria-busy', 'true');
      btn.textContent = '보내는 중…';
      say('문의를 보내고 있습니다. 끝나면 이 자리에서 접수 안내를 보여 드립니다.', 'busy');
      watch();
    });
  });
})();
