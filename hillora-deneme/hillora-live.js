/* Hillora Büyükada · canlı veri ve oda görünümü
   - Büyükada saati, gün doğumu ve batımı (yerel hesap, servis gerekmez)
   - Hava ve deniz durumu (Open-Meteo)
   - Şehir Hatları kış tarifesinden sıradaki vapurlar
   - Oda ve alan görünümü (WebGL, 360 derece fotoğrafı da destekler) */
(function () {
  'use strict';
  var LAT = 40.8637, LON = 29.1197, TZ = 'Europe/Istanbul';

  /* ---------- Büyükada saati ---------- */
  function parts(d) {
    var f = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' });
    var o = {};
    f.formatToParts(d).forEach(function (p) { o[p.type] = p.value; });
    return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour, mi: +o.minute, wd: o.weekday, min: (+o.hour) * 60 + (+o.minute) };
  }
  function hhmm(min) {
    min = ((Math.round(min) % 1440) + 1440) % 1440;
    var h = Math.floor(min / 60), m = min % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  /* ---------- Gün doğumu ve batımı (NOAA yaklaşımı) ---------- */
  var RAD = Math.PI / 180;
  function sunTimes(y, mo, d) {
    var N1 = Math.floor(275 * mo / 9), N2 = Math.floor((mo + 9) / 12), N3 = (1 + Math.floor((y - 4 * Math.floor(y / 4) + 2) / 3));
    var N = N1 - (N2 * N3) + d - 30;
    function calc(rise) {
      var lngHour = LON / 15, t = N + ((rise ? 6 : 18) - lngHour) / 24;
      var M = (0.9856 * t) - 3.289;
      var L = M + (1.916 * Math.sin(M * RAD)) + (0.020 * Math.sin(2 * M * RAD)) + 282.634; L = (L + 360) % 360;
      var RA = Math.atan(0.91764 * Math.tan(L * RAD)) / RAD; RA = (RA + 360) % 360;
      RA = (RA + (Math.floor(L / 90) * 90 - Math.floor(RA / 90) * 90)) / 15;
      var sinDec = 0.39782 * Math.sin(L * RAD), cosDec = Math.cos(Math.asin(sinDec));
      var cosH = (Math.cos(90.833 * RAD) - (sinDec * Math.sin(LAT * RAD))) / (cosDec * Math.cos(LAT * RAD));
      var H = rise ? 360 - Math.acos(cosH) / RAD : Math.acos(cosH) / RAD; H = H / 15;
      var T = H + RA - (0.06571 * t) - 6.622;
      var UT = ((T - lngHour) % 24 + 24) % 24;
      return UT * 60 + 180; /* İstanbul UTC+3 */
    }
    return { rise: calc(true), set: calc(false) };
  }

  /* ---------- Şehir Hatları kış tarifesi: Büyükada'ya varan seferler ----------
     Kaynak: sehirhatlari.istanbul, Kabataş - Adalar ve Bostancı - Adalar Ring hatları.
     [kalkış, Büyükada varış]. wk: hafta içi ve cumartesi, sun: pazar ve tatil. */
  var SH = {
    kabatas: { label: 'Kabataş', wk: [['06:45','08:30'],['08:00','09:45'],['09:00','10:45'],['10:05','11:50'],['11:05','12:50'],['12:00','13:45'],['14:00','15:45'],['16:30','18:15'],['17:35','19:20'],['18:25','19:35'],['18:50','20:45'],['19:20','20:35'],['19:40','21:25'],['21:40','23:30'],['23:30','01:15']],
      sun: [['07:30','09:15'],['08:30','10:15'],['09:05','10:50'],['10:05','11:50'],['11:05','12:50'],['12:05','13:50'],['14:00','15:45'],['16:30','18:15'],['17:35','19:20'],['18:25','19:35'],['18:50','20:45'],['19:20','20:35'],['19:40','21:25'],['21:40','23:30'],['23:30','01:15']] },
    kadikoy: { label: 'Kadıköy', wk: [['07:10','08:30'],['08:25','09:45'],['09:25','10:45'],['10:30','11:50'],['11:30','12:50'],['12:25','13:45'],['14:25','15:45'],['16:55','18:15'],['18:00','19:20'],['19:25','20:45'],['20:05','21:25'],['22:05','23:30'],['23:55','01:15']],
      sun: [['07:55','09:15'],['08:55','10:15'],['09:30','10:50'],['10:30','11:50'],['11:30','12:50'],['12:30','13:50'],['14:25','15:45'],['16:55','18:15'],['18:00','19:20'],['19:25','20:45'],['20:05','21:25'],['22:05','23:30'],['23:55','01:15']] },
    eminonu: { label: 'Eminönü', wk: [['19:05','20:45']], sun: [['19:05','20:45']] },
    bostanci: { label: 'Bostancı', wk: [['00:00','00:35'],['02:00','03:10'],['04:45','05:55'],['07:45','08:20'],['09:25','10:00'],['11:00','11:35'],['15:10','16:20'],['18:35','19:10'],['21:45','22:55']],
      sun: [['00:00','00:35'],['02:00','03:10'],['04:45','05:55'],['07:45','08:20'],['10:05','10:40'],['11:00','11:35'],['15:10','16:20'],['18:35','19:10'],['21:45','22:55']] }
  };
  /* Sabit tarihli resmî tatiller (pazar tarifesi). Dini bayramlar her yıl eklenmeli. */
  var HOLI = ['01-01', '04-23', '05-01', '05-19', '07-15', '08-30', '10-29'];
  function toMin(s) { var a = s.split(':'); return (+a[0]) * 60 + (+a[1]); }
  function dayType(p) {
    var key = (p.mo < 10 ? '0' : '') + p.mo + '-' + (p.d < 10 ? '0' : '') + p.d;
    return (p.wd === 'Sun' || HOLI.indexOf(key) >= 0) ? 'sun' : 'wk';
  }
  function nextFerries(origin, n, now) {
    var line = SH[origin]; if (!line) return [];
    now = now || new Date();
    var p = parts(now), out = [];
    var tomorrow = parts(new Date(now.getTime() + 86400000));
    [[p, 0], [tomorrow, 1]].forEach(function (pair) {
      var list = line[dayType(pair[0])];
      list.forEach(function (r) {
        var dep = toMin(r[0]), arr = toMin(r[1]);
        if (arr < dep) arr += 1440;
        if (pair[1] === 0 && dep < p.min) return;
        if (out.length < n) out.push({ dep: r[0], arr: r[1], depMin: dep, arrMin: arr, tomorrow: pair[1] === 1, wait: pair[1] === 0 ? dep - p.min : dep + 1440 - p.min });
      });
    });
    return out;
  }
  function lastFerry(origin, now) {
    var line = SH[origin]; if (!line) return null;
    var p = parts(now || new Date()), list = line[dayType(p)];
    /* Gece yarısından sonraki seferler önceki günün son seferidir */
    var best = null;
    list.forEach(function (r) { var m = toMin(r[0]); var k = m < 60 ? m + 1440 : m; if (!best || k > best.k) best = { k: k, dep: r[0], arr: r[1] }; });
    return best;
  }

  /* ---------- Hava ve deniz (Open-Meteo) ---------- */
  var WMO = { 0: 'Açık', 1: 'Az bulutlu', 2: 'Parçalı bulutlu', 3: 'Kapalı', 45: 'Sisli', 48: 'Sisli', 51: 'Çiseliyor', 53: 'Çiseliyor', 55: 'Çiseliyor', 56: 'Donan çisenti', 57: 'Donan çisenti', 61: 'Hafif yağmurlu', 63: 'Yağmurlu', 65: 'Kuvvetli yağmur', 66: 'Donan yağmur', 67: 'Donan yağmur', 71: 'Hafif kar', 73: 'Karlı', 75: 'Yoğun kar', 77: 'Kar taneleri', 80: 'Sağanak', 81: 'Sağanak', 82: 'Kuvvetli sağanak', 85: 'Kar sağanağı', 86: 'Kar sağanağı', 95: 'Gök gürültülü', 96: 'Dolu riski', 99: 'Dolu riski' };
  var cache = null, pending = null;
  function getJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function weather() {
    if (cache && Date.now() - cache.at < 15 * 60000) return Promise.resolve(cache);
    if (pending) return pending;
    var w = getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON + '&current=temperature_2m,weather_code,wind_speed_10m&timezone=Europe%2FIstanbul');
    var m = getJSON('https://marine-api.open-meteo.com/v1/marine?latitude=40.85&longitude=29.05&current=sea_surface_temperature,wave_height&timezone=Europe%2FIstanbul').catch(function () { return null; });
    pending = Promise.all([w, m]).then(function (res) {
      var c = res[0].current || {}, mc = res[1] && res[1].current || {};
      cache = { at: Date.now(), temp: Math.round(c.temperature_2m), desc: WMO[c.weather_code] || '', wind: Math.round(c.wind_speed_10m),
        sea: mc.sea_surface_temperature != null ? Math.round(mc.sea_surface_temperature) : null, wave: mc.wave_height != null ? Math.round(mc.wave_height * 10) / 10 : null };
      pending = null; return cache;
    }).catch(function () { pending = null; return null; });
    return pending;
  }

  /* ---------- Gece mi? ---------- */
  function mode() {
    try { var q = new URLSearchParams(location.search).get('mod'); if (q === 'gece') return true; if (q === 'gunduz') return false; } catch (e) {}
    return null;
  }
  function isNight(now) {
    var forced = mode(); if (forced !== null) return forced;
    var p = parts(now || new Date()), s = sunTimes(p.y, p.mo, p.d);
    return p.min >= s.set - 20 || p.min < s.rise;
  }
  /* Site her saatte açık tonda açılır; gece görünümü düğmeyle ya da ?mod=gece ile */
  function startDark() { return mode() === true; }
  function sunLine(now) {
    var p = parts(now || new Date()), s = sunTimes(p.y, p.mo, p.d);
    if (p.min < s.rise) return { label: 'Gün doğumu', time: hhmm(s.rise), note: 'Dilburnu yönünden' };
    if (p.min < s.set) return { label: 'Gün batımı', time: hhmm(s.set), note: 'Terastan izlenir' };
    var t = sunTimes(p.y, p.mo, p.d + 1);
    return { label: 'Yarın gün doğumu', time: hhmm(t.rise), note: 'Hava karardı' };
  }

  /* ---------- Oda ve alan görünümü (WebGL) ---------- */
  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
  var FS = 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform float yaw,pitch,fx,fy,hf,vf;' +
    'void main(){vec3 d=normalize(vec3(v.x*fx,v.y*fy,1.));' +
    'float cp=cos(pitch),sp=sin(pitch);d=vec3(d.x,d.y*cp+d.z*sp,-d.y*sp+d.z*cp);' +
    'float cy=cos(yaw),sy=sin(yaw);d=vec3(d.x*cy+d.z*sy,d.y,-d.x*sy+d.z*cy);' +
    'float lon=atan(d.x,d.z),lat=asin(clamp(d.y,-1.,1.));' +
    'vec2 uv=vec2(lon/hf+.5,.5-lat/vf);' +
    'float e=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);' +
    'gl_FragColor=mix(vec4(.06,.13,.09,1.),texture2D(t,clamp(uv,0.,1.)),e);}';
  var ov = null;
  function closePano() {
    if (!ov) return;
    cancelAnimationFrame(ov.raf);
    window.removeEventListener('keydown', ov.key);
    window.removeEventListener('deviceorientation', ov.orient);
    document.body.style.overflow = ov.prevOverflow;
    ov.el.remove(); ov = null;
  }
  function openPano(o) {
    closePano();
    var el = document.createElement('div');
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.title || 'Görünüm');
    el.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#0F1A13;color:#FCFBF8;font-family:Jost,Arial,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none';
    el.innerHTML = '<canvas style="position:absolute;inset:0;width:100%;height:100%;display:block;cursor:grab"></canvas>' +
      '<div style="position:absolute;left:0;right:0;top:0;padding:22px 24px 40px;display:flex;justify-content:space-between;align-items:flex-start;background:linear-gradient(180deg,rgba(8,26,16,.75),rgba(8,26,16,0))">' +
      '<div><div style="font-size:11px;letter-spacing:.24em;text-transform:uppercase;opacity:.8"></div><div style="font-family:\'Cormorant Garamond\',Georgia,serif;font-size:34px;line-height:1.1;margin-top:6px"></div></div>' +
      '<button aria-label="Kapat" style="flex:none;width:48px;height:48px;border:1px solid rgba(252,251,248,.6);border-radius:50%;background:transparent;color:#FCFBF8;font-size:22px;cursor:pointer">&#215;</button></div>' +
      '<div style="position:absolute;left:0;right:0;bottom:0;padding:40px 24px 26px;display:flex;justify-content:space-between;align-items:center;gap:16px;background:linear-gradient(0deg,rgba(8,26,16,.75),rgba(8,26,16,0))">' +
      '<div style="font-size:11px;letter-spacing:.22em;text-transform:uppercase;opacity:.85">Sürükleyerek etrafa bakın</div>' +
      '<button style="display:none;height:40px;padding:0 16px;border:1px solid rgba(252,251,248,.6);background:transparent;color:#FCFBF8;font-size:11px;letter-spacing:.2em;text-transform:uppercase;cursor:pointer">Telefonu çevirerek bak</button></div>';
    var hdr = el.children[1].children[0];
    hdr.children[0].textContent = o.sub || '';
    hdr.children[1].textContent = o.title || '';
    var close = el.children[1].children[1], gyroBtn = el.children[2].children[1];
    var cv = el.children[0];
    document.body.appendChild(el);
    var prevOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    ov = { el: el, raf: 0, prevOverflow: prevOverflow, key: null, orient: null };
    close.addEventListener('click', closePano);
    ov.key = function (e) { if (e.key === 'Escape') closePano(); if (e.key === 'ArrowLeft') st.tyaw -= 0.08; if (e.key === 'ArrowRight') st.tyaw += 0.08; };
    window.addEventListener('keydown', ov.key);
    close.focus();

    var gl = cv.getContext('webgl', { antialias: true }) || cv.getContext('experimental-webgl');
    var img = new Image();
    var st = { yaw: 0, pitch: 0, tyaw: 0, tpitch: 0, hf: 1.75, vf: 1.17, fov: 1.05, drift: true, gyro: null };
    if (!gl) {
      img.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
      img.src = o.src; cv.replaceWith(img); return;
    }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); gl.useProgram(pr);
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ['yaw', 'pitch', 'fx', 'fy', 'hf', 'vf'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
    var tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    var ready = false;
    img.onload = function () {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      var ar = img.naturalWidth / img.naturalHeight;
      if (o.full360 || Math.abs(ar - 2) < 0.02) { st.hf = Math.PI * 2; st.vf = Math.PI; st.full = true; }
      else { st.hf = Math.min(2.2, Math.max(1.0, 1.75 * ar / 1.5)); st.vf = st.hf / ar; st.full = false; }
      ready = true;
    };
    img.src = o.src;

    function limits(w, h) {
      var fx = Math.tan(st.fov / 2) * (w / Math.max(w, h)) * (w >= h ? 1 : 1.35);
      var fy = fx * h / w;
      if (!st.full) {
        /* Kenarlar görünmesin: görüş açısı fotoğraftan büyükse küçült */
        var maxFx = Math.tan(st.hf / 2) * 0.92, maxFy = Math.tan(st.vf / 2) * 0.92;
        var k = Math.min(1, maxFx / fx, maxFy / fy); fx *= k; fy *= k;
      }
      var ax = Math.atan(fx), ay = Math.atan(fy);
      var ly = st.full ? Infinity : Math.max(0, st.hf / 2 - ax), lp = st.full ? Math.PI / 2 - ay : Math.max(0, st.vf / 2 - ay);
      return { fx: fx, fy: fy, ly: ly, lp: lp };
    }
    var t0 = performance.now();
    function frame(now) {
      var dpr = Math.min(2, window.devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      gl.viewport(0, 0, cv.width, cv.height);
      if (ready) {
        var L = limits(w, h);
        if (st.drift && !st.gyro) st.tyaw = Math.sin((now - t0) / 4200) * Math.min(L.ly, 0.5) * 0.85;
        if (isFinite(L.ly)) st.tyaw = Math.max(-L.ly, Math.min(L.ly, st.tyaw));
        st.tpitch = Math.max(-L.lp, Math.min(L.lp, st.tpitch));
        st.yaw += (st.tyaw - st.yaw) * 0.12; st.pitch += (st.tpitch - st.pitch) * 0.12;
        gl.uniform1f(U.yaw, st.yaw); gl.uniform1f(U.pitch, st.pitch); gl.uniform1f(U.fx, L.fx); gl.uniform1f(U.fy, L.fy);
        gl.uniform1f(U.hf, st.hf); gl.uniform1f(U.vf, st.vf);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (ov) ov.raf = requestAnimationFrame(frame);
    }
    ov.raf = requestAnimationFrame(frame);

    var drag = null;
    cv.addEventListener('pointerdown', function (e) { st.drift = false; drag = { x: e.clientX, y: e.clientY, yaw: st.tyaw, pitch: st.tpitch }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
    cv.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var k = st.fov / Math.max(cv.clientWidth, cv.clientHeight) * 1.4;
      st.tyaw = drag.yaw - (e.clientX - drag.x) * k; st.tpitch = drag.pitch + (e.clientY - drag.y) * k;
    });
    function up() { drag = null; cv.style.cursor = 'grab'; }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', function (e) { e.preventDefault(); st.drift = false; st.fov = Math.max(0.6, Math.min(1.3, st.fov + e.deltaY * 0.001)); }, { passive: false });

    /* Telefon jiroskobu: iOS izin ister, butonla açılır */
    if (window.DeviceOrientationEvent && ('ontouchstart' in window)) {
      gyroBtn.style.display = 'block';
      gyroBtn.addEventListener('click', function () {
        function start() {
          var base = null;
          ov.orient = function (e) {
            if (e.alpha == null) return;
            if (!base) base = { a: e.alpha, b: e.beta };
            st.drift = false; st.gyro = true;
            var da = (e.alpha - base.a); if (da > 180) da -= 360; if (da < -180) da += 360;
            st.tyaw = -da * RAD * 1.2; st.tpitch = (e.beta - base.b) * RAD * 0.8;
          };
          window.addEventListener('deviceorientation', ov.orient);
          gyroBtn.style.display = 'none';
        }
        if (typeof DeviceOrientationEvent.requestPermission === 'function') {
          DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') start(); }).catch(function () {});
        } else start();
      });
    }
  }


  var NIGHT_CSS = [
    'html.gece body{background:#0B140F}',
    'html.gece [style*="background: #FCFBF8"],html.gece [style*="background:#FCFBF8"]{background:#0E1913!important}',
    'html.gece [style*="background: #F6F4EF"],html.gece [style*="background: #F0EDE5"]{background:#13201A!important}',
    'html.gece [style*="background: #E4ECEA"]{background:#0F2026!important}',
    'html.gece [style*="background: #C9D3BE"]{background:#1C2E23!important}',
    'html.gece [style*="color: #0F381D"],html.gece [style*="color:#0F381D"]{color:#ECE6D6!important}',
    'html.gece [style*="color: #1A2620"]{color:#E2DCCB!important}',
    'html.gece [style*="color: #55605A"],html.gece [style*="color:#6F7A74"]{color:#A9B1AA!important}',
    'html.gece [style*="color: #6B542E"]{color:#CDB98F!important}',
    'html.gece [style*="color: #33505A"],html.gece [style*="color: #4E6965"]{color:#A9BDBF!important}',
    'html.gece [style*="rgba(15,56,29,0.18)"]{border-color:rgba(252,251,248,0.14)!important}',
    'html.gece [stroke="#0F381D"]{stroke:#ECE6D6}',
    'html.gece [fill="#F1EEE6"]{fill:#1A2A21}html.gece [fill="#E4ECEA"]{fill:#0F2026}html.gece [fill="#C9D3BE"]{fill:#22362A}html.gece [fill="#AFC1A4"]{fill:#2D4535}html.gece [fill="#7E9894"]{fill:#5B7470}',
    'html.gece video[src*="ab34d2336c"],html.gece video[src*="8b6ccb8c35"],html.gece video[src*="f8808a07bb"]{filter:brightness(.62) saturate(.85) sepia(.12) contrast(1.06)}',
    'html.gece .lk{color:#ECE6D6!important}',
    'html.gece [style*="background: #FFFFFF"]{background:#0B1710!important}html.gece input[type=date]{color-scheme:dark!important}',
    'html.gece img{filter:brightness(.9)}',
    'body,section,div,span,p,a,li,button,input{transition:background-color .6s ease,color .6s ease,border-color .6s ease}',
    '.hl-tg{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px;margin-left:12px;border:1px solid rgba(15,56,29,.4);background:transparent;color:#0F381D;font:500 10px/1 Jost,sans-serif;letter-spacing:.18em;text-transform:uppercase;cursor:pointer;border-radius:15px;white-space:nowrap}',
    '.hl-tg:hover{background:rgba(15,56,29,.07)}',
    'html.gece .hl-tg{color:#ECE6D6;border-color:rgba(252,251,248,.45)}'
  ].join('');
  function applyNight(on) {
    var st = document.getElementById('hl-night-css');
    if (!st) { st = document.createElement('style'); st.id = 'hl-night-css'; st.textContent = NIGHT_CSS; document.head.appendChild(st); }
    document.documentElement.classList.toggle('gece', !!on);
  }
  function waitTxt(w, tomorrow) {
    if (tomorrow) return 'Yarın';
    if (w < 60) return w + ' dk sonra';
    var h = Math.floor(w / 60), m = w % 60;
    return h + ' sa' + (m ? ' ' + m + ' dk' : '') + ' sonra';
  }
  window.HL = { applyNight: applyNight, waitTxt: waitTxt, parts: parts, hhmm: hhmm, sunTimes: sunTimes, sunLine: sunLine, isNight: isNight, startDark: startDark, nextFerries: nextFerries, lastFerry: lastFerry, weather: weather, openPano: openPano, closePano: closePano, SH: SH };
})();
