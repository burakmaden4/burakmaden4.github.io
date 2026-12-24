/* Hillora adres seçici: 3D Ege kabartması üzerinde tesis seçimi */
(function () {
  'use strict';
  var me = document.currentScript, V = 'v=1';
  var SRC = me.getAttribute('data-js'), BASE = me.getAttribute('data-assets'), ROOT = me.getAttribute('data-root');
  var A = [
    { id: 'buyukada', ad: 'Büyükada', yer: 'Adalar, İstanbul', t: 'Nizam yamacında, ormanla denizin arasında dokuz oda.', oda: '9', ortam: 'Orman ve deniz', durum: 'Misafir ağırlıyor', cta: 'Odaları görün', url: '#odalar', img: 'adres-buyukada.jpg', u: .67564, v: .18886, az: .12, el: .86, z: .74 },
    { id: 'urla', ad: 'Urla', yer: 'Urla, İzmir', t: 'Sanat Sokağı’nda, avlusu kendine ait beyaz bir ev.', oda: '10', ortam: 'Sokak ve iç avlu', durum: 'Yakında', cta: 'Urla’yı keşfedin', url: 'urla/', img: 'adres-urla.jpg', u: .25804, v: .61744, az: -.28, el: .7 },
    { id: 'selimiye', ad: 'Selimiye', yer: 'Marmaris, Muğla', t: 'Koyun hemen gerisinde, zeytinlerin arasında havuzlu bir bahçe.', oda: '12', ortam: 'Koy ve zeytinlik', durum: 'Yakında', cta: 'Selimiye’yi keşfedin', url: 'selimiye/', img: 'adres-selimiye.jpg', u: .49422, v: .88194, az: .3, el: .66 }
  ];
  var css = '\
.ha{--y:#0F381D;--m:#55605A;--b:#6B542E;--z:#FCFBF8;--c:rgba(15,56,29,.2);--k:#FFFFFF;position:relative;container-type:inline-size;background:var(--z);color:var(--y);font-family:Jost,sans-serif;font-weight:300;user-select:none;-webkit-user-select:none}\
html.gece .ha{--y:#ECE6D6;--m:#A9B3A6;--b:#C9B78F;--z:#0E1812;--c:rgba(236,230,214,.2);--k:#14211A}\
.ha *{box-sizing:border-box}.ha-s{position:relative;height:900px;overflow:hidden}\
.ha canvas,.ha-f{position:absolute;inset:0;width:100%;height:100%;display:block}.ha canvas{opacity:0;transition:opacity 1.4s ease;cursor:grab;touch-action:pan-y;outline:0}.ha.hazir canvas{opacity:1}.ha canvas:active{cursor:grabbing}\
.ha-f{object-fit:cover;opacity:0;transition:opacity 1.4s}.ha.duz .ha-f{opacity:.9}html.gece .ha-f{filter:invert(.88) hue-rotate(180deg)}\
.ha-v{position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,var(--z) 4%,transparent 46%),linear-gradient(0deg,var(--z),transparent 16%),linear-gradient(180deg,var(--z),transparent 16%)}\
.ha-l{font-size:11px;line-height:1.5;letter-spacing:.24em;text-transform:uppercase;font-weight:500;color:var(--b)}\
.ha-n{position:absolute;left:8.333cqw;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;pointer-events:none;width:47cqw}\
.ha-n [role=tablist]{display:flex;flex-direction:column;align-items:flex-start;margin:30px 0 40px -4px}\
.ha-a{pointer-events:auto;appearance:none;border:0;background:none;padding:0 24px 0 4px;margin:0;color:var(--y);cursor:pointer;font:300 clamp(64px,7.7cqw,112px)/1.06 "Cormorant Garamond",serif;letter-spacing:-.02em;opacity:.26;transition:opacity .6s,transform .9s cubic-bezier(.2,.7,.1,1);display:grid;text-align:left}\
.ha-a span{grid-area:1/1;transition:opacity .5s;white-space:nowrap}.ha-a i{grid-area:1/1;opacity:0;transition:opacity .5s;white-space:nowrap}\
.ha-a:hover{opacity:.62}.ha-a[aria-selected=true]{opacity:1;transform:translateX(26px)}.ha-a[aria-selected=true] span{opacity:0}.ha-a[aria-selected=true] i{opacity:1}\
.ha-a:focus-visible,.ha-p:focus-visible,.ha-c:focus-visible,.ha-o:focus-visible{outline:1px solid var(--b);outline-offset:6px}\
.ha-d{display:grid;grid-template-columns:repeat(3,auto);justify-content:start;border-top:1px solid var(--c);width:max-content}\
.ha-d div{padding:18px 34px 0 0}.ha-d div+div{padding-left:34px;position:relative}.ha-d div+div:before{content:"";position:absolute;left:0;top:20px;bottom:2px;width:1px;background:var(--c)}\
.ha-d b{display:block;margin-top:7px;font:400 24px/1.2 "Cormorant Garamond",serif;color:var(--y);white-space:nowrap}\
.ha-o{pointer-events:auto;position:absolute;left:8.333cqw;bottom:54px;appearance:none;background:none;border:0;padding:12px 0;cursor:pointer;display:flex;gap:14px;align-items:center;color:var(--y)}.ha-o:before{content:"";width:34px;height:1px;background:currentColor;transition:width .5s}.ha-o:hover:before{width:54px}.ha-o span{color:inherit}\
.ha-k{position:absolute;right:8.333cqw;top:50%;width:min(332px,24cqw);transform:translateY(-50%);pointer-events:auto}\
.ha-i{position:relative;aspect-ratio:4/5;overflow:hidden;background:var(--c)}.ha-i img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;clip-path:inset(100% 0 0 0);transform:scale(1.14);z-index:0}\
.ha-i img.on{z-index:2;clip-path:inset(0);transform:none;transition:clip-path 1.15s cubic-bezier(.7,0,.15,1),transform 1.9s cubic-bezier(.2,.7,.1,1)}.ha-i img.eski{z-index:1;clip-path:inset(0);transform:none}\
.ha-t{padding:24px 24px 0;min-height:128px;background:var(--k)}.ha-t p{margin:8px 0 0;font-size:16px;line-height:1.6;color:var(--m)}\
.ha-c{display:flex;justify-content:space-between;align-items:center;height:60px;padding:0 24px;margin-top:0;background:#0F381D;color:#FCFBF8!important;text-decoration:none;position:relative;overflow:hidden}.ha-c .ha-l{color:inherit;letter-spacing:.18em}.ha-c svg{transition:transform .5s cubic-bezier(.2,.7,.1,1)}.ha-c:hover svg{transform:translateX(7px)}.ha-c.pasif{background:var(--k);color:var(--b)!important;border-top:1px solid var(--c)}.ha-c.pasif svg{display:none}\
.ha-x>*{animation:haG .8s cubic-bezier(.2,.7,.1,1) both}.ha-x>*:nth-child(2){animation-delay:.07s}.ha-x>*:nth-child(3){animation-delay:.14s}@keyframes haG{from{opacity:0;transform:translateY(14px)}}\
.ha-p{position:absolute;left:0;top:0;appearance:none;border:0;background:none;padding:0;cursor:pointer;color:var(--y);width:44px;height:44px;margin:-22px 0 0 -22px;opacity:0;transition:opacity .6s}.ha.hazir .ha-p.var{opacity:1}.ha-p:before{content:"";position:absolute;left:50%;top:50%;width:9px;height:9px;margin:-4.5px;border-radius:50%;background:var(--y);box-shadow:0 0 0 3px var(--z);transition:transform .5s,background .5s}\
.ha-p:after{content:"";position:absolute;left:50%;bottom:50%;width:1px;height:34px;margin-bottom:6px;background:var(--y);opacity:.55;transition:height .7s cubic-bezier(.2,.7,.1,1)}.ha-p span{position:absolute;left:50%;bottom:calc(50% + 44px);transform:translateX(-50%);white-space:nowrap;font:400 24px/1 "Cormorant Garamond",serif;transition:bottom .7s cubic-bezier(.2,.7,.1,1),font-size .5s;text-shadow:0 0 14px var(--z),0 0 5px var(--z)}\
.ha-p.on:before{background:#9A7B45;transform:scale(1.25)}.ha-p.on:after{height:62px}.ha-p.on span{bottom:calc(50% + 74px);font-size:30px;font-style:italic}\
@container (max-width:819px){.ha-s{height:auto;overflow:visible}.ha-r{position:relative;height:430px;overflow:hidden}.ha-v{background:linear-gradient(0deg,var(--z),transparent 14%),linear-gradient(180deg,var(--z),transparent 14%)}\
.ha-n{position:static;width:auto;padding:0 24px;display:block}.ha-n [role=tablist]{flex-direction:row;justify-content:space-between;margin:18px 0 0;border-bottom:1px solid var(--c);position:relative}\
.ha-a{font-size:32px;line-height:1;padding:12px 0 16px;opacity:.42}.ha-a[aria-selected=true]{transform:none}.ha-u{position:absolute;left:0;bottom:-1px;height:1px;width:1px;transform-origin:0 0;background:var(--y);transition:transform .8s cubic-bezier(.6,0,.1,1)}\
.ha-k{position:relative;right:auto;top:auto;width:auto;transform:none;padding:0 24px;display:grid;grid-template-columns:132px minmax(0,1fr);column-gap:20px;margin-top:-34px}.ha-t{padding:44px 0 0;min-height:0;background:none}.ha-t p{font-size:15px;line-height:1.55}.ha-c{grid-column:1/-1;margin-top:20px}\
.ha-d{margin:20px 24px 0;width:auto;grid-template-columns:auto auto auto;justify-content:space-between}.ha-d div{padding:14px 12px 0 0}.ha-d div+div{padding-left:14px}.ha-d b{font-size:18px}.ha-d .ha-l{letter-spacing:.14em}.ha-o{left:auto;right:24px;bottom:auto;top:-14px;padding:14px 0}.ha-o:before{width:22px}.ha-p span{font-size:21px}.ha-p.on span{font-size:26px}}\
@media(prefers-reduced-motion:reduce){.ha *{transition-duration:.01s!important;animation:none!important}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var OK = '<svg width="22" height="10" viewBox="0 0 22 10" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M0 5h20M16 1l4 4-4 4"/></svg>';

  function kur(el) {
    var here = el.getAttribute('data-adresler') || '', onHome = !here, m = el.clientWidth < 820;
    var start = Math.max(0, A.findIndex(function (a) { return a.id === here; })), cur = -2, ege = null, bek = false;
    el.className = 'ha';
    var tabs = A.map(function (a, i) { return '<button class="ha-a" role="tab" id="ha-t' + i + '" aria-controls="ha-panel" data-i="' + i + '"><span>' + a.ad + '</span><i aria-hidden="true">' + a.ad + '</i></button>'; }).join('');
    var N = '<div class="ha-n"><div class="ha-l">' + (onHome ? 'Bir Hillora, üç adres' : 'Hillora adresleri') + '</div><div role="tablist" aria-label="Hillora adresleri"' + (m ? '' : ' aria-orientation="vertical"') + '>' + tabs + (m ? '<div class="ha-u"></div>' : '') + '</div>' + (m ? '' : '<div class="ha-d"></div>') + '</div>';
    var R = '<div class="ha-r"><img class="ha-f" alt="" src="' + BASE + 'ege-yedek.jpg"><canvas aria-hidden="true"></canvas><div class="ha-v"></div>' + A.map(function (a, i) { return '<button class="ha-p" tabindex="-1" aria-hidden="true" data-i="' + i + '"><span>' + a.ad + '</span></button>'; }).join('') + '</div>';
    var K = '<div class="ha-k" id="ha-panel" role="tabpanel"><div class="ha-i">' + A.map(function (a) { return '<img alt="Hillora ' + a.ad + '" src="' + BASE + a.img + '" draggable="false">'; }).join('') + '</div><div class="ha-t" aria-live="polite"></div><a class="ha-c"><span class="ha-l"></span>' + OK + '</a></div>';
    el.innerHTML = '<div class="ha-s">' + (m ? N + R + K + '<div class="ha-d"></div><button class="ha-o" aria-label="Üç adresi birden görün"><span class="ha-l">Tümü</span></button>' : R + N + K + '<button class="ha-o"><span class="ha-l">Üç adresi birden görün</span></button>') + '</div>';
    var q = function (s) { return el.querySelector(s); }, qa = function (s) { return [].slice.call(el.querySelectorAll(s)); };
    var cv = q('canvas'), T = qa('.ha-a'), P = qa('.ha-p'), I = qa('.ha-i img'), over = q('.ha-o');
    if (!m) q('.ha-r').style.cssText = 'position:absolute;inset:0';

    function sec(i, user) {
      if (ege) ege.go(i);
      over.style.visibility = i < 0 ? 'hidden' : 'visible';
      P.forEach(function (p, k) { p.classList.toggle('on', k === i); });
      if (i < 0 || i === cur) return;
      var a = A[i], old = cur; cur = i;
      T.forEach(function (t, k) { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      if (m) { var u = q('.ha-u'), t = T[i]; u.style.transform = 'translateX(' + t.offsetLeft + 'px) scaleX(' + t.offsetWidth + ')'; }
      I.forEach(function (g, k) { g.className = k === old ? 'eski' : ''; });
      I[i].className = ''; void I[i].offsetWidth; I[i].className = 'on';
      q('#ha-panel').setAttribute('aria-labelledby', 'ha-t' + i);
      q('.ha-t').innerHTML = '<div class="ha-x"><div class="ha-l">' + a.yer + '</div><p>' + a.t + '</p></div>';
      q('.ha-d').innerHTML = [['Oda', a.oda], ['Çevre', a.ortam], ['Durum', a.durum]].map(function (x) { return '<div><span class="ha-l">' + x[0] + '</span><b class="ha-x"><span style="display:block">' + x[1] + '</span></b></div>'; }).join('');
      var c = q('.ha-c'), self = a.id === here;
      c.className = 'ha-c' + (self ? ' pasif' : ''); c.querySelector('span').textContent = self ? 'Bu sayfadasınız' : a.cta;
      if (self) c.removeAttribute('href'); else c.setAttribute('href', onHome ? a.url : ROOT + (a.id === 'buyukada' ? '#odalar' : a.url));
    }
    el.__sec = sec;
    T.concat(P).forEach(function (b) { b.addEventListener('click', function () { sec(+b.getAttribute('data-i'), 1); }); });
    over.addEventListener('click', function () { sec(-1, 1); });
    q('[role=tablist]').addEventListener('keydown', function (e) {
      var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return;
      e.preventDefault(); var n = (cur + d + 3) % 3; sec(n, 1); T[n].focus();
    });
    sec(start); over.style.visibility = 'hidden';

    // sürükleyerek çevirme; telefonda yana kaydırınca sonraki adres
    var dn = null;
    cv.addEventListener('pointerdown', function (e) { dn = { x: e.clientX, y: e.clientY, x0: e.clientX, t: e.pointerType }; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener('pointermove', function (e) { if (!dn || !ege) return; var w = cv.getBoundingClientRect(); if (dn.t === 'mouse') ege.drag((e.clientX - dn.x) / w.width, (e.clientY - dn.y) / w.height); dn.x = e.clientX; dn.y = e.clientY; });
    var up = function (e) { if (dn && dn.t !== 'mouse' && e.type === 'pointerup') { var d = e.clientX - dn.x0; if (Math.abs(d) > 36) sec((cur + (d < 0 ? 1 : -1) + 3) % 3, 1); } dn = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    if (!m) el.addEventListener('pointermove', function (e) { if (ege) { var b = el.getBoundingClientRect(); ege.pointer((e.clientX - b.left) / b.width * 2 - 1, (e.clientY - b.top) / b.height * 2 - 1); } });

    function baslat() {
      if (bek) return; bek = true;
      var s = document.createElement('script'); s.src = SRC + '?' + V;
      s.onload = function () {
        window.HilloraEge({
          canvas: cv, places: A, base: BASE, small: m, still: still, night: document.documentElement.classList.contains('gece'),
          view: function (s) { return m ? { wide: 25.5, close: 6.2, ox: 0, oy: s < 0 ? .03 : .1 } : { wide: 22.5, close: 6.4, ox: .055, oy: s < 0 ? .015 : .07 }; },
          onFrame: function (pts) { var W = cv.clientWidth, H = cv.clientHeight; pts.forEach(function (p, i) { P[i].style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)'; var v = p.on && p.x > (m ? 20 : W * .36) && p.x < (m ? W - 20 : W * .7) && p.y > 60 && p.y < H - 20; P[i].classList.toggle('var', v); P[i].style.pointerEvents = v ? 'auto' : 'none'; }); }
        }).then(function (x) {
          ege = x; el.classList.add('hazir'); el.__ege = x;
          var acik = false;
          new IntersectionObserver(function (n) { var g = n[n.length - 1]; x.run(g.isIntersecting && !document.hidden); if (g.intersectionRatio > .35 && !acik) { acik = true; setTimeout(function () { sec(cur); }, still ? 0 : 700); } }, { threshold: [0, .36] }).observe(q('.ha-r'));
          window.addEventListener('resize', x.size); if (window.ResizeObserver) new ResizeObserver(x.size).observe(cv);
          new MutationObserver(function () { x.night(document.documentElement.classList.contains('gece')); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
        }).catch(function () { el.classList.add('duz'); over.style.display = 'none'; });
      };
      s.onerror = function () { el.classList.add('duz'); over.style.display = 'none'; };
      document.head.appendChild(s);
    }
    if (window.IntersectionObserver) { var io = new IntersectionObserver(function (n) { if (n.some(function (x) { return x.isIntersecting; })) { io.disconnect(); baslat(); } }, { rootMargin: '900px 0px' }); io.observe(el); } else baslat();
  }
  [].forEach.call(document.querySelectorAll('[data-adresler]'), kur);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-adres]'); if (!a) return;
    var el = document.querySelector('[data-adresler]'); if (!el) return;
    e.preventDefault(); el.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    var i = A.findIndex(function (x) { return x.id === a.getAttribute('data-adres'); });
    setTimeout(function () { el.__sec(i, 1); }, still ? 0 : 750);
  });
})();
