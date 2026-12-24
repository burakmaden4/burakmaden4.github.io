/* Hillora Büyükada — sayfa çatısı */
(function () {
  'use strict';
  var HOLE = /\{\{([^}]+)\}\}/g, WHOLE = /^\s*\{\{([^}]+)\}\}\s*$/;
  function get(scope, path) {
    path = path.trim();
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(path)) return +path;
    var parts = path.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return undefined; v = v[parts[i]]; }
    return v;
  }
  function fill(str, scope) {
    return str.replace(HOLE, function (_, p) { var v = get(scope, p); return v == null ? '' : v; });
  }
  function value(str, scope) {
    var m = str.match(WHOLE);
    if (m) return { raw: get(scope, m[1]) };
    return { str: str.indexOf('{{') < 0 ? str : fill(str, scope) };
  }
  var seq = 0;
  function number(node) { node.__id = ++seq; for (var c = node.firstChild; c; c = c.nextSibling) number(c); }
  function mark(text, key) { var c = document.createComment(text); c.__k = key; return c; }

  function build(tn, scope, out, path) {
    var key = tn.__id + '|' + path, c;
    if (tn.nodeType === 3) {
      var t = document.createTextNode(tn.data.indexOf('{{') < 0 ? tn.data : fill(tn.data, scope));
      t.__k = key; out.appendChild(t); return;
    }
    if (tn.nodeType !== 1) return;
    var name = tn.localName;
    if (name === 'helmet') return;
    if (name === 'sc-if') {
      var v = value(tn.getAttribute('value') || '', scope);
      out.appendChild(mark('if', key + 'a'));
      if ('raw' in v ? v.raw : v.str) for (c = tn.firstChild; c; c = c.nextSibling) build(c, scope, out, path);
      out.appendChild(mark('/if', key + 'z'));
      return;
    }
    if (name === 'sc-for') {
      var lv = value(tn.getAttribute('list') || '', scope), list = (lv.raw || []), as = tn.getAttribute('as') || 'item';
      out.appendChild(mark('for', key + 'a'));
      for (var i = 0; i < list.length; i++) {
        var s = Object.create(scope); s[as] = list[i]; s.$index = i;
        for (c = tn.firstChild; c; c = c.nextSibling) build(c, s, out, path + '/' + i);
      }
      out.appendChild(mark('/for', key + 'z'));
      return;
    }
    var el = document.createElementNS(tn.namespaceURI, name);
    el.__k = key; el.__ev = null; el.__ref = null; el.__attrs = [];
    for (var a = 0; a < tn.attributes.length; a++) {
      var at = tn.attributes[a], n = at.name;
      if (n.indexOf('hint-') === 0) continue;
      var r = value(at.value, scope);
      if ('raw' in r) {
        var x = r.raw;
        if (n === 'ref') { el.__ref = x; continue; }
        if (n.indexOf('on') === 0) { if (typeof x === 'function') (el.__ev || (el.__ev = {}))[n.slice(2).toLowerCase()] = x; continue; }
        if (x === false || x == null) { if (n.indexOf('aria-') === 0) { el.setAttribute(n, 'false'); el.__attrs.push(n); } continue; }
        el.setAttribute(n, x === true ? (n.indexOf('aria-') === 0 ? 'true' : '') : String(x));
      } else el.setAttribute(n, r.str);
      el.__attrs.push(n);
    }
    for (c = tn.firstChild; c; c = c.nextSibling) build(c, scope, el, path);
    out.appendChild(el);
  }

  function bind(el) {
    if (!el.__ev) return;
    el.__on = el.__on || {};
    Object.keys(el.__ev).forEach(function (name) {
      if (el.__on[name]) return;
      el.__on[name] = true;
      el.addEventListener(name, function (e) { var h = el.__ev && el.__ev[name]; if (h) h(e); });
    });
  }
  function mount(node) {
    if (node.nodeType !== 1) return;
    if (node.localName === 'video') { node.muted = true; node.playsInline = true; }
    bind(node);
    if (typeof node.__ref === 'function') node.__ref(node);
    for (var c = node.firstChild; c; c = c.nextSibling) mount(c);
  }
  function sync(a, b) {
    if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
    a.__ev = b.__ev; bind(a);
    if (a.localName === 'canvas' || a.hasAttribute('data-adresler')) return;
    var i, n, old = a.__attrs || [];
    for (i = 0; i < b.attributes.length; i++) {
      n = b.attributes[i].name;
      if (a.getAttribute(n) !== b.attributes[i].value) a.setAttribute(n, b.attributes[i].value);
    }
    for (i = 0; i < old.length; i++) if (!b.hasAttribute(old[i])) a.removeAttribute(old[i]);
    a.__attrs = b.__attrs;
    morph(a, b);
  }
  function morph(a, b) {
    var ac = a.firstChild, bc = b.firstChild, bn, f, x;
    while (bc) {
      bn = bc.nextSibling;
      if (ac && ac.__k === bc.__k) { sync(ac, bc); ac = ac.nextSibling; }
      else {
        f = ac; while (f && f.__k !== bc.__k) f = f.nextSibling;
        if (f) { while (ac !== f) { x = ac.nextSibling; a.removeChild(ac); ac = x; } sync(ac, bc); ac = ac.nextSibling; }
        else { a.insertBefore(bc, ac); mount(bc); }
      }
      bc = bn;
    }
    while (ac) { x = ac.nextSibling; a.removeChild(ac); ac = x; }
  }

  function Logic(props) { this.props = props || {}; this.state = {}; }
  Logic.prototype.setState = function (s) {
    if (typeof s === 'function') s = s(this.state);
    this.state = Object.assign({}, this.state, s);
    if (this.__schedule) this.__schedule();
  };
  Logic.prototype.forceUpdate = function () { if (this.__schedule) this.__schedule(); };
  window.DCLogic = Logic;

  window.HilloraPage = function (tpl, Component, host) {
    number(tpl);
    var comp = new Component({}), queued = false, mounted = false;
    function render() {
      queued = false;
      var box = document.createElement('div'), vals = comp.renderVals();
      for (var c = tpl.firstChild; c; c = c.nextSibling) build(c, vals, box, '');
      morph(host, box);
      if (!mounted) { mounted = true; if (comp.componentDidMount) comp.componentDidMount(); }
      else if (comp.componentDidUpdate) comp.componentDidUpdate();
    }
    comp.__schedule = function () { if (!queued) { queued = true; Promise.resolve().then(render); } };
    render();
    return comp;
  };
})();

window.__A = {"00d0bb0d517370d01d10b89cbdc53294":"../hillora/assets/00d0bb0d517370d01d10b89cbdc53294.jpg","127a78da4c482494128be156185bf8ee":"../hillora/assets/127a78da4c482494128be156185bf8ee.jpg","16f4484bf4d638a0967a1cb1b8f0e5d2":"../hillora/assets/16f4484bf4d638a0967a1cb1b8f0e5d2.jpg","178baa1a360edf362c06c50448133a73":"../hillora/assets/178baa1a360edf362c06c50448133a73.jpg","17925fd9412da230aa30188e3ac0fb56":"../hillora/assets/17925fd9412da230aa30188e3ac0fb56.jpg","1d0800ba649c83c9abba8fb36d9944d6":"../hillora/assets/1d0800ba649c83c9abba8fb36d9944d6.mp4","2289a7750c3c4ac4f390759ea12e1e97":"../hillora/assets/2289a7750c3c4ac4f390759ea12e1e97.jpg","23f9c573b34927266ff7ab52d1a46bc8":"../hillora/assets/23f9c573b34927266ff7ab52d1a46bc8.jpg","2ee702618019190a63465640e8bd5e3f":"../hillora/assets/2ee702618019190a63465640e8bd5e3f.jpg","3ab327519b8a0bce40939f3b7140e893":"../hillora/assets/3ab327519b8a0bce40939f3b7140e893.mp4","461aba63e84c7763d463e34731099514":"../hillora/assets/461aba63e84c7763d463e34731099514.jpg","48792c8a112e3bff8c3059d45a070438":"../hillora/assets/48792c8a112e3bff8c3059d45a070438.jpg","4c2ce84e95fa2e65cab72aafbf944f21":"../hillora/assets/4c2ce84e95fa2e65cab72aafbf944f21.jpg","5118d4a214ffab4d8d666f45145cb432":"../hillora/assets/5118d4a214ffab4d8d666f45145cb432.jpg","5768593868cc312aff3728016b3b46cc":"../hillora/assets/5768593868cc312aff3728016b3b46cc.mp4","5afaf11833c6ae1decd145f855e078aa":"../hillora/assets/5afaf11833c6ae1decd145f855e078aa.jpg","5ccca4cda94f7438ce7fb2ad454eaf81":"../hillora/assets/5ccca4cda94f7438ce7fb2ad454eaf81.mp4","6cd4f8bfa1de72be31a1297862db1920":"../hillora/assets/6cd4f8bfa1de72be31a1297862db1920.mp4","8b6ccb8c357af6a1efa1a61fa7ba22eb":"../hillora/assets/8b6ccb8c357af6a1efa1a61fa7ba22eb.mp4","9086579d29f5898ed2dddd31cbd2c548":"../hillora/assets/9086579d29f5898ed2dddd31cbd2c548.mp4","ab34d2336c70875dc74a9102b2c06608":"../hillora/assets/ab34d2336c70875dc74a9102b2c06608.mp4","c29c24b82606ecd446bd8b99a0ed045c":"../hillora/assets/c29c24b82606ecd446bd8b99a0ed045c.mp4","c7e38357dce016d5c43c0c50d8b6e420":"../hillora/assets/c7e38357dce016d5c43c0c50d8b6e420.mp4","f8808a07bb9bc576e5d8bc7f08977fe7":"../hillora/assets/f8808a07bb9bc576e5d8bc7f08977fe7.mp4","5dd1ac823adee273f14266f8a5adae5c":"../hillora/assets/5dd1ac823adee273f14266f8a5adae5c.jpg","7d95e06ecbf6c14ffaa0cc5c1d88cf48":"../hillora/assets/7d95e06ecbf6c14ffaa0cc5c1d88cf48.jpg","8b114c804d280a8286dab6ce256b5973":"../hillora/assets/8b114c804d280a8286dab6ce256b5973.jpg","8e89e3c501ccf6677828e99ee694b420":"../hillora/assets/8e89e3c501ccf6677828e99ee694b420.jpg","8f3b598934d81a0146b2a9263173caee":"../hillora/assets/8f3b598934d81a0146b2a9263173caee.jpg","9123128e50eadb16f20788fd879079c1":"../hillora/assets/9123128e50eadb16f20788fd879079c1.jpg","978579b3633273f659dd3ace7827cce9":"../hillora/assets/978579b3633273f659dd3ace7827cce9.jpg","9b207c2642d232eb04125640a439249c":"../hillora/assets/9b207c2642d232eb04125640a439249c.jpg","a38a1e58aa57c4bab172241c0a82021c":"../hillora/assets/a38a1e58aa57c4bab172241c0a82021c.jpg","a6c8846be87423e819f6ec29672f5276":"../hillora/assets/a6c8846be87423e819f6ec29672f5276.png","aaf4081a0c8f1cf770797124b02cc60f":"../hillora/assets/aaf4081a0c8f1cf770797124b02cc60f.jpg","af4c81b6ee2c950f364331e92ded96a5":"../hillora/assets/af4c81b6ee2c950f364331e92ded96a5.jpg","afea967dfb212dffc12aea1da6a61b7c":"../hillora/assets/afea967dfb212dffc12aea1da6a61b7c.jpg","b399162779fb79738c4527b2cf3dfe08":"../hillora/assets/b399162779fb79738c4527b2cf3dfe08.jpg","b9d3dc9aadecc3247db0bb54b1cb666f":"../hillora/assets/b9d3dc9aadecc3247db0bb54b1cb666f.jpg","cbb65982e09e1e77aea9ddb31c1d5538":"../hillora/assets/cbb65982e09e1e77aea9ddb31c1d5538.jpg","cf1b92022e2c0021cd4096985bd6b2c5":"../hillora/assets/cf1b92022e2c0021cd4096985bd6b2c5.jpg","d06686296d3414edebac3f80fbb033e3":"../hillora/assets/d06686296d3414edebac3f80fbb033e3.png","dc4560731d6197ad8821c26b6e095095":"../hillora/assets/dc4560731d6197ad8821c26b6e095095.jpg","dd1a0072a504cff3a1fb5785edade7fa":"../hillora/assets/dd1a0072a504cff3a1fb5785edade7fa.jpg","ded49924f1af00ae822ea577865b0b9e":"../hillora/assets/ded49924f1af00ae822ea577865b0b9e.jpg","e0bd46bd08776fa96c74870294df0875":"../hillora/assets/e0bd46bd08776fa96c74870294df0875.jpg","e9c5a9b9cb7f39bc4b03dec07758d21c":"../hillora/assets/e9c5a9b9cb7f39bc4b03dec07758d21c.jpg","fac6fabee88eda676e050990191a7cb7":"../hillora/assets/fac6fabee88eda676e050990191a7cb7.jpg"};

window.LogicM = class extends DCLogic {
  constructor(p) { super(p); this.state = { tab: 'doga', zone: 'all', spot: 1, org: 'bostanci', way: 'yuruyus', pin: 'iskele', m: 0, v3: false, night3: window.HL ? HL.startDark() : false, dark: window.HL ? HL.startDark() : false, live: null, now: Date.now(), faq: 0, grp: 'bride' }; this.setRoot = (el) => { this.rootEl = el; }; this.setCv = (el) => { this.cv = el; };  }
  componentDidMount() {
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else { v.pause(); } }), { threshold: 0.2 });
    }
    this.scan();
    this.startTimer();
    this.try3d = 0; this.mount3d();
    if (window.HL) {
      const pull = () => { this.wAt = Date.now(); HL.weather().then((w) => { if (w) this.setState({ live: w }); }); };
      pull(); HL.applyNight(this.state.dark);
      this.clock = setInterval(() => { const d = HL.startDark(); const up = { now: Date.now() }; if (!this.manualDark && d !== this.state.dark) { up.dark = d; HL.applyNight(d); if (!this.manual3) up.night3 = d; } this.setState(up); if (Date.now() - this.wAt > 900000) pull(); }, 30000);
    }
  }
  mount3d() {
    if (this.api || !this.cv) return;
    if (!window.Hillora3D || !this.cv.clientWidth) { if (this.try3d++ < 60) this.t3d = setTimeout(() => this.mount3d(), 250); return; }
    try {
      this.api = window.Hillora3D.mount(this.cv, { onSelect: (no, zone) => { this.z3 = zone; this.s3 = no; this.setState({ spot: no, zone }); } });
      this.z3 = 'all'; this.s3 = null; this.setState({ v3: true });
    } catch (e) { this.api = null; }
  }
  sync3d() {
    const a = this.api; if (!a) return; const s = this.state;
    if (this.z3 !== s.zone) { this.z3 = s.zone; if (s.zone === 'all') a.reset(); else a.setFloor(s.zone); }
    if (this.n3 !== s.night3) { this.n3 = s.night3; a.setNight(s.night3); }
  }
  componentDidUpdate() { this.scan(); this.sync3d(); }
  componentWillUnmount() { if (this.io) this.io.disconnect(); clearInterval(this.timer); clearInterval(this.clock); clearTimeout(this.t3d); if (this.api) this.api.dispose(); }
  scan() {
    const root = this.rootEl || document;
    root.querySelectorAll('video').forEach((v) => {
      if (v.dataset.seen) return; v.dataset.seen = '1'; v.muted = true;
      if (v.dataset.start) { try { v.currentTime = parseFloat(v.dataset.start); } catch (e) {} }
      if (this.io) this.io.observe(v); else { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    });
  }
  startTimer() { clearInterval(this.timer); this.timer = setInterval(() => this.setState({ m: (this.state.m + 1) % 6 }), 7000); }
  renderVals() {
    const B = (id) => window.__A[id];
    const s = this.state;
    const nowD = new Date(s.now), HLx = window.HL, lv = s.live;
    const sunI = HLx ? HLx.sunLine(nowD) : null, nfK = HLx ? HLx.nextFerries('kabatas', 1, nowD)[0] : null, nfB = HLx ? HLx.nextFerries('bostanci', 1, nowD)[0] : null;
    const live = { tgl: s.dark ? '☀ Gündüzü gör' : '☾ Geceyi gör', toggle: () => { this.manualDark = true; const d = !this.state.dark; if (window.HL) HL.applyNight(d); this.setState({ dark: d, night3: d }); },
      time: HLx ? HLx.hhmm(HLx.parts(nowD).min) : '', mood: (HLx ? HLx.isNight(nowD) : s.dark) ? 'Adada akşam' : 'Adada gündüz',
      temp: lv ? lv.temp + '°' : '·', desc: lv ? lv.desc : 'Yükleniyor',
      sea: lv && lv.sea != null ? lv.sea + '°' : '·', seaSub: lv ? 'Rüzgâr ' + lv.wind + ' km/s' : 'Yükleniyor',
      sunL: sunI ? sunI.label : '', sunT: sunI ? sunI.time : '', sunN: sunI ? sunI.note : '',
      fK: nfK ? nfK.dep : '·', fKa: nfK ? (nfK.tomorrow ? 'Yarın · ' : '') + 'Büyükada ' + nfK.arr : '', fB: nfB ? nfB.dep : '·', fBa: nfB ? (nfB.tomorrow ? 'Yarın · ' : '') + 'Büyükada ' + nfB.arr : '' };
    const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const bk = { in: iso(new Date(s.now + 86400000)), out: iso(new Date(s.now + 2 * 86400000)), min: iso(new Date(s.now)) };
    const tabSt = (on) => (on ? { bb: '#0F381D', fg: '#0F381D', fw: 500 } : { bb: 'transparent', fg: '#55605A', fw: 400 });
    const IMG = { garden: B('7d95e06ecbf6c14ffaa0cc5c1d88cf48'), sea: B('aaf4081a0c8f1cf770797124b02cc60f'), corner: B('b9d3dc9aadecc3247db0bb54b1cb666f'), jac: B('ded49924f1af00ae822ea577865b0b9e'), attic: B('b399162779fb79738c4527b2cf3dfe08'), lounge: B('00d0bb0d517370d01d10b89cbdc53294'), terrace: B('8e89e3c501ccf6677828e99ee694b420'), aerial: B('8b114c804d280a8286dab6ce256b5973'), room1: B('cbb65982e09e1e77aea9ddb31c1d5538'), room2: B('978579b3633273f659dd3ace7827cce9'), vista: B('9b207c2642d232eb04125640a439249c'), lawn: B('afea967dfb212dffc12aea1da6a61b7c') };
    const ZONES = [
      { id: 'all', label: 'Tümü', hint: 'Bir bölüm ya da numara seçin', fx: 0.5, fy: 0.5, s: 1 },
      { id: 'cati', label: 'Çatı', hint: 'Çatı katı', fx: 0.58, fy: 0.2, s: 2.2 },
      { id: 'ust', label: 'Üst kat ve Vista', hint: 'Üst kat ve Vista restoran', fx: 0.7, fy: 0.33, s: 2 },
      { id: 'orta', label: 'Orta kat', hint: 'Orta kat ve bahçe katı', fx: 0.68, fy: 0.48, s: 2 },
      { id: 'bahce', label: 'Teras ve köşk', hint: 'Teras ve saz çatılı köşk', fx: 0.16, fy: 0.44, s: 1.9 },
      { id: 'havuz', label: 'Havuz ve çimenlik', hint: 'Havuz ve çimenlik', fx: 0.25, fy: 0.86, s: 1.9 }
    ];
    const SPOTS = [
      { no: 1, zone: 'cati', l: 0, t: 0, room: true, name: 'Jakuzili Çatı Süiti 1', where: 'Çatı katı', line: 'Kendi terası, kendi jakuzisi. Karşıda adalar.', view: 'Deniz ve İstanbul', img: IMG.jac },
      { no: 2, zone: 'cati', l: 0, t: 0, room: true, name: 'Jakuzili Çatı Süiti 2', where: 'Çatı katı', line: 'Hasır paravanın öbür yanında, aynı manzara.', view: 'Deniz ve İstanbul', img: IMG.attic },
      { no: 3, zone: 'ust', l: 0, t: 0, room: false, name: 'Vista Restoran', where: 'Üst kat', line: 'Üç cam bölme, denize karşı masalar. Kahvaltı da akşam yemeği de burada.', view: 'Deniz', img: IMG.vista },
      { no: 4, zone: 'ust', l: 0, t: 0, room: true, name: 'Üst Kat Deniz Odası', where: 'Üst kat', line: 'Pencereden Marmara ve karşı kıyı.', view: 'Deniz', img: IMG.room1 },
      { no: 5, zone: 'orta', l: 0, t: 0, room: true, name: 'Balkonlu Oda', where: 'Orta kat', line: 'Tentenin altında, balkonda sabah kahvesi.', view: 'Deniz ve bahçe', img: IMG.corner },
      { no: 6, zone: 'orta', l: 0, t: 0, room: true, name: 'Orta Kat Deniz Odası', where: 'Orta kat', line: 'Begonvillerin üstünden deniz.', view: 'Deniz', img: IMG.room2 },
      { no: 7, zone: 'orta', l: 0, t: 0, room: true, name: 'Bahçe Katı Odası', where: 'Bahçe katı', line: 'Begonvillerin hizasında, çimenliğe birkaç adım.', view: 'Bahçe', img: IMG.garden },
      { no: 8, zone: 'bahce', l: 0, t: 0, room: false, name: 'Teras ve köşk', where: 'Bahçe', line: 'Ortancaların arkasında masalar, salıncak ve saz çatılı köşk.', view: 'Deniz', img: IMG.terrace },
      { no: 9, zone: 'havuz', l: 0, t: 0, room: false, name: 'Havuz', where: 'Bahçe', line: 'Perdeli duvarın önünde şezlonglar, palmiye ve şemsiyeler.', view: 'Bahçe', img: IMG.aerial },
      { no: 10, zone: 'havuz', l: 0, t: 0, room: false, name: 'Çimenlik', where: 'Bahçe', line: 'Havuzun yanında, begonvillerin dibinde. Akşamları ateş başı.', view: 'Bahçe ve deniz', img: IMG.lawn }
    ];
    const W = 390, Hh = 292;
    const z = ZONES.find((q) => q.id === s.zone);
    const clamp = (v, lo) => Math.round(Math.min(0, Math.max(lo, v)));
    const view = { s: z.s, label: z.hint, tx: clamp(W * 0.5 - z.fx * W * z.s, W * (1 - z.s)), ty: clamp(Hh * 0.5 - z.fy * Hh * z.s, Hh * (1 - z.s)) };
    const inv = Math.round(100 / z.s) / 100;
    const hotspots = SPOTS.map((h) => { const on = s.spot === h.no; return Object.assign({}, h, { on, inv, pd: on ? 'block' : 'none', bg: on ? '#FCFBF8' : (h.room ? '#0F381D' : '#8A5A2B'), fg: on ? '#0F381D' : '#FCFBF8', pick: () => this.setState({ spot: h.no, zone: h.zone }) }); });
    const zoneBtns = ZONES.map((q) => Object.assign({ label: q.label, on: s.zone === q.id, pick: () => { const f = SPOTS.find((h) => h.zone === q.id); this.setState(f ? { zone: q.id, spot: f.no } : { zone: q.id }); } }, tabSt(s.zone === q.id)));
    const cur = SPOTS.find((h) => h.no === s.spot);
    const sel = Object.assign({}, cur, { area: !cur.room, num: (cur.no < 10 ? '0' : '') + cur.no, pos: cur.img === IMG.aerial ? '0% 100%' : '50% 50%' });
    sel.look = () => { if (window.HL) HL.openPano({ src: cur.pano || cur.img, title: cur.name, sub: cur.where + ' · ' + cur.view }); };
    const ROOMS_ALL = [
      ['Presidential King Suit', 'Deniz', 26, 3, 'King + tek kişilik XL çekyat', ['Jakuzi', 'Mobilyalı balkon']],
      ['Presidential Suit', 'Deniz', 30, 2, 'King + tek kişilik XL çekyat', ['Jakuzi', 'Mobilyalı balkon']],
      ['Luxury Oda', 'Deniz', 35, 2, 'Queen', ['Jakuzi', 'Dinlenme alanı']],
      ['Junior Suit', 'Deniz', 30, 3, 'Queen + queen çekyat', []],
      ['Family Stüdyo', 'Bahçe', 43, 4, 'King + tek kişilik XL çekyat', ['Mutfak', 'Oturma alanı']],
      ['Deluxe Oda', 'Deniz', 25, 2, 'Queen', []],
      ['Royal Oda', 'Deniz', 21, 2, 'Queen', ['Mobilyalı balkon']],
      ['Superior Çift Kişilik Oda', 'Deniz', 25, 2, 'Çift kişilik', []],
      ['Standart Çift Kişilik Oda', '', 16, 2, 'Queen', []]
    ];
    const roomsAll = ROOMS_ALL.map((r) => ({ name: r[0], view: r[1], m2: r[2], pax: r[3], bed: r[4], tags: r[5].map((t) => ({ t })), hasTags: r[5].length > 0, meta: r[2] + ' m² · ' + r[3] + ' kişi · ' + r[4] }));
    const lastK = window.HL ? HL.lastFerry('kabatas', new Date(s.now)) : null, lastB = window.HL ? HL.lastFerry('bostanci', new Date(s.now)) : null;
    const lastTxt = lastK && lastB ? ('Bugünkü tarifeye göre Kabataş’tan Büyükada’ya son vapur ' + lastK.dep + ', Büyükada’ya varışı ' + lastK.arr + '. Bostancı’dan son vapur ' + lastB.dep + ', varışı ' + lastB.arr + '. Saatler Şehir Hatları kış tarifesine göredir; özel motorların saatleri ayrıca sorulmalıdır.') : 'Sefer saatleri mevsime göre değişir.';
    const FAQ = [
      ['Adaya araçla gelebilir miyim?', 'Hayır, adada özel araç trafiğe kapalıdır. Aracınızı Bostancı ya da Kabataş iskelesi çevresindeki otoparklara bırakıp vapurla geçebilirsiniz. Hillora’da otopark yoktur.'],
      ['İskeleden otele nasıl ulaşırım, bagajlar ne olacak?', 'Hillora iskeleye 1,1 km. Yürüyerek yaklaşık 14 dakika, akülü taksiyle 5 dakika. Bagajınız varsa varış saatinizi önceden bildirin, karşılama ayarlanır.'],
      ['Giriş ve çıkış saatleri nedir?', 'Giriş 14:00’ten itibaren, çıkış 12:00’ye kadar.'],
      ['Çocuklar kalabilir mi?', 'Hillora 12 yaş ve üzeri misafirlere hizmet veren bir yetişkin tesisidir.'],
      ['Evcil hayvanımı getirebilir miyim?', 'Evcil hayvan kabul edilmemektedir.'],
      ['Ödemeyi nasıl yapıyorum?', 'Rezervasyonda toplam tutarın en az %50’si alınır. Kalanı Hillora’da, kredi kartı garantisiyle ya da mail order ile ödeyebilirsiniz.'],
      ['İptal koşulları nelerdir?', 'Girişten 60 gün öncesine kadar yapılan iptallerde ödemenin tamamı iade edilir. 59 ile 31 gün arasında %25, 30 ile 15 gün arasında %50 kesinti uygulanır. Son 14 günde yapılan iptallerde iade yapılmaz.'],
      ['Tesis engelli erişimine uygun mu?', 'Tesis, fiziksel engelli misafirlerin ihtiyaçlarını mimari açıdan karşılayamamaktadır. Ada ve Hillora yokuşlu, merdivenli bir arazide.'],
      ['Son vapur kaçta?', lastTxt]
    ];
    const faq = FAQ.map((f, i) => ({ q: f[0], a: f[1], open: s.faq === i, sign: s.faq === i ? '−' : '+', toggle: () => this.setState({ faq: s.faq === i ? -1 : i }) }));
    const GRP = [['bride', 'Bride party'], ['dogum', 'Doğum günü'], ['ekip', 'Ekip toplantısı'], ['atolye', 'Atölye ve yoga'], ['diger', 'Diğer']];
    const grpOpts = GRP.map((g) => ({ label: g[1], on: s.grp === g[0], bg: s.grp === g[0] ? '#0F381D' : 'transparent', fg: s.grp === g[0] ? '#FCFBF8' : '#0F381D', pick: () => this.setState({ grp: g[0] }) }));
    const reviews = [
      { q: 'Çalışanlar çok güler yüzlüydü, bize her konuda yardımcı oldular. Otelin sakinliği ve manzarasına bayıldık.', who: 'Hotels.com · doğrulanmış yorum · 10/10' },
      { q: 'The atmosphere, the stunning sea view, and the peaceful ambiance made our stay truly unforgettable.', who: 'Trip.com misafiri · Mayıs 2026' },
      { q: 'Ortam çok sakin, huzur verici. Oda tertemizdi.', who: 'Hotels.com · doğrulanmış yorum' },
      { q: 'A true masterclass in hospitality!', who: 'David · Expedia' }
    ];
    const ORIG = [
      { id: 'bostanci', grp: 'Anadolu yakası', name: 'Bostancı', x: 330, y: 178, big: '35', unit: 'dk', steps: [['vapur', 'Şehir Hatları vapuru', '~35 dk']] },
      { id: 'kartal', grp: 'Anadolu yakası', name: 'Kartal', x: 470, y: 238, big: '25', unit: 'dk', steps: [['vapur', 'Prenstur motoru', '~25 dk']] },
      { id: 'maltepe', grp: 'Anadolu yakası', name: 'Maltepe', x: 400, y: 210, big: '20', unit: 'dk', steps: [['vapur', 'Özel motor', '~20 dk']] },
      { id: 'kadikoy', grp: 'Anadolu yakası', name: 'Kadıköy', x: 226, y: 122, big: '90', unit: 'dk', steps: [['vapur', 'Vapur ya da motor, adalara uğrayarak', '~90 dk']] },
      { id: 'kabatas', grp: 'Avrupa yakası', name: 'Kabataş', x: 182, y: 80, big: '110', unit: 'dk', steps: [['vapur', 'Şehir Hatları vapuru', '~110 dk']] },
      { id: 'eminonu', grp: 'Avrupa yakası', name: 'Eminönü', x: 146, y: 100, big: '90', unit: 'dk', steps: [['vapur', 'Turyol motoru', '~90 dk']] },
      { id: 'saw', grp: 'Havalimanı', name: 'Sabiha Gökçen', x: 548, y: 150, big: '2', unit: 'aşama', steps: [['kara', 'Taksiyle Kartal iskelesine', '~30 dk'], ['vapur', 'Prenstur motoruyla Büyükada’ya', '~25 dk']] },
      { id: 'ist', grp: 'Havalimanı', name: 'İstanbul Havalimanı', x: 40, y: 34, big: '2', unit: 'aşama', steps: [['kara', 'Havaist ya da taksiyle Kabataş’a', '~75 dk'], ['vapur', 'Şehir Hatları vapuruyla Büyükada’ya', '~110 dk']] }
    ];
    const DEST = [372, 300];
    const sea = (o) => { const mx = (o.x + DEST[0]) / 2 - 10, my = Math.max(o.y, DEST[1]) - 20; return 'Q' + mx + ' ' + my + ' ' + DEST[0] + ' ' + DEST[1]; };
    const routeOf = (o) => {
      if (o.id === 'saw') { const k = ORIG[1]; return 'M' + o.x + ' ' + o.y + ' L' + k.x + ' ' + k.y + ' ' + sea(k); }
      if (o.id === 'ist') { const k = ORIG[4]; return 'M' + o.x + ' ' + o.y + ' L' + k.x + ' ' + k.y + ' ' + sea(k); }
      return 'M' + o.x + ' ' + o.y + ' ' + sea(o);
    };
    const curO = ORIG.find((o) => o.id === s.org);
    const GROUPS = ['Anadolu yakası', 'Avrupa yakası', 'Havalimanı'].map((g) => ({ name: g, items: ORIG.filter((o) => o.grp === g).map((o) => Object.assign({ name: o.name, on: o.id === s.org, pick: () => this.setState({ org: o.id }) }, tabSt(o.id === s.org))) }));
    const orgPins = ORIG.map((o) => ({ name: o.name, l: Math.round(o.x / 6 * 10) / 10, t: Math.round(o.y / 4.2 * 10) / 10, d: o.id === s.org ? 14 : 9, bg: o.id === s.org ? '#0F381D' : '#FFFFFF', label: o.id === s.org ? 'block' : 'none', pick: () => this.setState({ org: o.id }) }));
    const org = { name: curO.name, grp: curO.grp, big: curO.big, unit: curO.unit, d: routeOf(curO), steps: curO.steps.map((st, i) => ({ n: i + 1, kind: st[0], car: st[0] === 'kara', boat: st[0] === 'vapur', text: st[1], dur: st[2] })) };
    const WAYS = [['yuruyus', 'Yürüyerek', '14', 'Nizam sahil yolu düz ve gölgeli. En güzeli bu.'], ['minibus', 'Elektrikli minibüs', '6', 'Meydandan Nizam hattı. İstanbulkart ile binilir.'], ['taksi', 'Akülü taksi', '5', 'Meydandan çağrılır, bagajlı gelişte en pratiği.'], ['bisiklet', 'Bisiklet', '5', 'Çarşıdaki kiralama noktalarından saatlik ya da günlük.']];
    const ways = WAYS.map((w) => Object.assign({ label: w[1], on: s.way === w[0], pick: () => this.setState({ way: w[0] }) }, tabSt(s.way === w[0])));
    const cw = WAYS.find((w) => w[0] === s.way);
    const way = { label: cw[1], min: cw[2], text: cw[3] };
    const SHK = { kabatas: 'kabatas', kadikoy: 'kadikoy', eminonu: 'eminonu', bostanci: 'bostanci', ist: 'kabatas' };
    const fk = window.HL ? SHK[s.org] : null, wmin = parseInt(cw[2], 10);
    const nf = fk ? HL.nextFerries(fk, 3, new Date(s.now)) : [];
    const ferry0 = { has: nf.length > 0, from: fk ? HL.SH[fk].label : '', list: nf.map((f) => ({ dep: f.dep, arr: f.arr, door: HL.hhmm(f.arrMin + wmin), when: HL.waitTxt(f.wait, f.tomorrow) })),
      way: way.label.toLocaleLowerCase('tr') + ' ' + parseInt(way.min, 10) + ' dk',
      note: fk ? 'Şehir Hatları kış tarifesi, saat her dakika güncellenir. İskeleden Hillora’ya geçiş, aşağıda seçtiğiniz ulaşımla hesaplanır.' : 'Bu iskeleden özel motorlar kalkıyor; sefer saatlerini işletmeden teyit edin.' };
    const ferry = Object.assign(ferry0, { first: ferry0.list[0] || {}, rest: ferry0.list.slice(1), lead: ferry0.list[0] && ferry0.list[0].when === 'Yarın' ? 'Bugün sefer kalmadı · yarın ilk vapurla' : 'Sıradaki vapura binerseniz' });
    const MOM = [
      { t: '07:30', title: 'Orman yolu', line: 'Kapıdan çıkıp yokuşu tırmanınca çam ormanı başlıyor. Adada araba yok; yolda bisikletliler ve kuş sesi.', v: 'v_kosu_drone' },
      { t: '09:30', title: 'Terasta kahvaltı', line: 'Sofra denize karşı kuruluyor. Çay demlenirken karşı kıyıda İstanbul uyanıyor.', v: 'kahvalti' },
      { t: '11:00', title: 'Odada geç sabah', line: 'Bornoz, bir fincan kahve, yeşil yastıklar. Gün daha yeni başlıyor.', v: 'v_oda' },
      { t: '13:00', title: 'Havuz başı', line: 'Bornoz, şezlong, yarım kalmış bir kitap. Öğleden sonranın planı bu kadar.', v: 'v_havuz' },
      { t: '18:30', title: 'Gün batımında jakuzi', line: 'Terastaki jakuzide su ılık. Karşı kıyıda ışıklar birer birer yanıyor.', v: 'v_jakuzi_kopuk' },
      { t: '21:00', title: 'Vista’da akşam yemeği', line: 'Ada menüsünden birkaç tabak. Son vapur çoktan gitti, acele eden yok.', v: 'v_aksam_b' }
    ];
    const VID = { v_oda: ['9086579d29f5898ed2dddd31cbd2c548', '23f9c573b34927266ff7ab52d1a46bc8'], v_kosu_drone: ['1d0800ba649c83c9abba8fb36d9944d6', '48792c8a112e3bff8c3059d45a070438'], kahvalti: ['6cd4f8bfa1de72be31a1297862db1920', '9123128e50eadb16f20788fd879079c1'], v_havuz: ['f8808a07bb9bc576e5d8bc7f08977fe7', 'fac6fabee88eda676e050990191a7cb7'], v_jakuzi_kopuk: ['ab34d2336c70875dc74a9102b2c06608', 'a38a1e58aa57c4bab172241c0a82021c'], v_aksam_b: ['8b6ccb8c357af6a1efa1a61fa7ba22eb', '8f3b598934d81a0146b2a9263173caee'] };
    const moments = MOM.map((x, i) => Object.assign({}, x, { on: s.m === i, src: B(VID[x.v][0]), poster: B(VID[x.v][1]), fg: s.m === i ? '#0F381D' : '#8A928D', pick: () => { this.setState({ m: i }); this.startTimer(); } }));
    const mo = moments[s.m];
    const PINS = [
      { id: 'iskele', name: 'Büyükada Vapur İskelesi', meta: 'Yürüyerek 14 dk, minibüsle 6 dk', dist: '1,1 km', x: 61, y: 21 },
      { id: 'hillora', name: 'Hillora', meta: 'Nizam Mah. Türkoğlu Sk. No: 24', dist: 'Buradasınız', x: 39, y: 30 },
      { id: 'kosk', name: 'Köşkler Rotası', meta: 'Ahşap köşkler arasında yürüyüş', dist: '300 m', x: 49, y: 28 },
      { id: 'yetim', name: 'Rum Yetimhanesi', meta: 'Avrupa’nın en büyük ahşap yapısı', dist: '1,3 km', x: 51, y: 42 },
      { id: 'dil', name: 'Dilburnu Tabiat Parkı', meta: 'Çam ormanı, gün batımı', dist: '1,6 km', x: 20, y: 48 },
      { id: 'yoruk', name: 'Yörükali Plajı', meta: 'Koy, şezlong ve restoran', dist: '1,8 km', x: 31, y: 61 },
      { id: 'yorgi', name: 'Aya Yorgi Kilisesi', meta: 'Adanın zirvesi, manzara', dist: '4,2 km', x: 49, y: 71 }
    ];
    const pins = PINS.map((m) => { const on = s.pin === m.id; const h = m.id === 'hillora'; return Object.assign({}, m, { d: h ? 18 : (on ? 16 : 11), bg: h ? '#8A5A2B' : (on ? '#0F381D' : '#4C6B5C'), pick: () => this.setState({ pin: m.id }) }); });
    const P = {
      doga: [
        { name: 'Dilburnu Tabiat Parkı', meta: 'Çam ormanı içinde yürüyüş, gün batımı', dist: '1,6 km' },
        { name: 'Nakibey Plajı', meta: 'Nizam yakasında, sakin', dist: '1,2 km' },
        { name: 'Yörükali Plajı', meta: 'Koy, şezlong ve restoran', dist: '1,8 km' },
        { name: 'Emekli Atlar Çiftliği', meta: 'Adanın emekli atlarıyla tanışmak', dist: '[mesafe]' }
      ],
      tarih: [
        { name: 'Mizzi Köşkü', meta: 'D’Aronco imzalı kule, eski gözlemevi', dist: '200 m' },
        { name: 'Köşkler Rotası', meta: 'Nizam’ın ahşap köşkleri arasında', dist: '300 m' },
        { name: 'Adalar Müzesi', meta: 'Ada tarihi ve arşivi', dist: '1,0 km' },
        { name: 'Rum Yetimhanesi', meta: 'Avrupa’nın en büyük ahşap yapısı', dist: '1,3 km' },
        { name: 'Aya Yorgi Kilisesi', meta: 'Adanın zirvesi, dilek yolu', dist: '4,2 km' }
      ],
      etkinlik: [
        { name: 'Taş Mektep söyleşisi', meta: '[konu ve konuşmacı]', dist: '[tarih]' },
        { name: 'Gün doğumu yogası', meta: 'Hillora terası, konaklayan misafirlere', dist: '[tarih]' },
        { name: 'Gökyüzü gözlem gecesi', meta: '[yer]', dist: '[tarih]' },
        { name: 'Adalar caz akşamı', meta: '[mekan]', dist: '[tarih]' }
      ]
    };
    const labels = { doga: 'Doğa', tarih: 'Tarih', etkinlik: 'Etkinlik' };
    const tabs = Object.keys(labels).map((k) => Object.assign({ label: labels[k], on: s.tab === k, pick: () => this.setState({ tab: k }) }, tabSt(s.tab === k)));
    const PUR = [
      { n: '01', title: 'Hafta sonu kaçamağı', vid: true, img: '' },
      { n: '02', title: 'Yıldönümü ve balayı', img: B('afea967dfb212dffc12aea1da6a61b7c') },
      { n: '03', title: 'Adadan çalışmak', img: IMG.corner },
      { n: '04', title: 'Arkadaşlarla', img: B('5118d4a214ffab4d8d666f45145cb432') },
      { n: '05', title: 'Toplantı ve özel gün', img: B('17925fd9412da230aa30188e3ac0fb56') }
    ];
    return {
      live, ferry, bk, hero: { day: !s.dark, night: !!s.dark },
      setRoot: this.setRoot, setCv: this.setCv, roomsAll, faq, grpOpts, reviews, v3: { fb: s.v3 ? 'none' : 'block', label: s.night3 ? 'Gündüz' : 'Akşam', ink: s.night3 ? '#FCFBF8' : '#0F381D', night: () => { this.manual3 = true; this.setState({ night3: !s.night3 }); }, reset: () => this.setState({ zone: 'all' }), hint: s.zone === 'all' ? 'Sürükleyip çevirin, numaraya dokunun' : ZONES.find((q) => q.id === s.zone).hint }, view, hotspots, zoneBtns, sel, groups: GROUPS, orgPins, org, ways, way, moments, mo,
      pins, pin: PINS.find((m) => m.id === s.pin), tabs, places: P[s.tab],
      purposes: PUR.map((x) => Object.assign({ vid: false }, x, { still: !x.vid })),
      packages: [
        { n: '01', title: 'Hafta sonu kaçamağı', line: 'İki gece, ada kahvaltısı, geç çıkış. [içerik]', img: B('16f4484bf4d638a0967a1cb1b8f0e5d2') },
        { n: '02', title: 'Balayı ve yıldönümü', line: 'Jakuzili süit, odada karşılama. [içerik]', img: IMG.jac },
        { n: '03', title: 'Orman ve ada', line: 'Sabah orman yolu, bisikletle ada turu, akşam Vista\u2019da ada menüsü. [içerik]', img: B('48792c8a112e3bff8c3059d45a070438') }
      ],
      insta: [['127a78da4c482494128be156185bf8ee', 'Df4fc2Dlb_F', 17, '18 Kas', 'Büyükada\u2019da sabah acele etmez.'], ['dc4560731d6197ad8821c26b6e095095', 'DfheVTWCgKt', 25, '9 Kas', 'Gelen kutun yarın da orada olacak.'], ['178baa1a360edf362c06c50448133a73', 'DfPBD63iu1l', 25, '2 Kas', 'Güne Büyükada\u2019da başlamak gibisi yok.'], ['5afaf11833c6ae1decd145f855e078aa', 'De_n-bHFe4X', 32, '27 Eki', 'Fincanda kahve, jakuzide köpük, karşıda adalar.'], ['4c2ce84e95fa2e65cab72aafbf944f21', 'DelmM3kFM72', 26, '17 Eki', 'Giriş yapıldı. Dışarıda Büyükada.'], ['2ee702618019190a63465640e8bd5e3f', 'DeRvMWqCNwc', 18, '9 Eki', 'Tripadvisor Travelers\u2019 Choice 2026.']].map((x) => ({ src: B(x[0]), url: 'https://www.instagram.com/p/' + x[1] + '/', }))
    };
  }
}
;

window.LogicD = class extends DCLogic {
  constructor(p) { super(p); this.state = { tab: 'doga', zone: 'all', spot: 1, org: 'bostanci', way: 'yuruyus', pin: 'iskele', m: 0, v3: false, night3: window.HL ? HL.startDark() : false, dark: window.HL ? HL.startDark() : false, live: null, now: Date.now(), faq: 0, grp: 'bride' }; this.setRoot = (el) => { this.rootEl = el; }; this.setCv = (el) => { this.cv = el; };  }
  componentDidMount() {
    if (typeof IntersectionObserver !== 'undefined') {
      this.io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target; if (e.isIntersecting) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); } else { v.pause(); } }), { threshold: 0.2 });
    }
    this.scan();
    this.startTimer();
    this.try3d = 0; this.mount3d();
    if (window.HL) {
      const pull = () => { this.wAt = Date.now(); HL.weather().then((w) => { if (w) this.setState({ live: w }); }); };
      pull(); HL.applyNight(this.state.dark);
      this.clock = setInterval(() => { const d = HL.startDark(); const up = { now: Date.now() }; if (!this.manualDark && d !== this.state.dark) { up.dark = d; HL.applyNight(d); if (!this.manual3) up.night3 = d; } this.setState(up); if (Date.now() - this.wAt > 900000) pull(); }, 30000);
    }
  }
  mount3d() {
    if (this.api || !this.cv) return;
    if (!window.Hillora3D || !this.cv.clientWidth) { if (this.try3d++ < 60) this.t3d = setTimeout(() => this.mount3d(), 250); return; }
    try {
      this.api = window.Hillora3D.mount(this.cv, { onSelect: (no, zone) => { this.z3 = zone; this.s3 = no; this.setState({ spot: no, zone }); } });
      this.z3 = 'all'; this.s3 = null; this.setState({ v3: true });
    } catch (e) { this.api = null; }
  }
  sync3d() {
    const a = this.api; if (!a) return; const s = this.state;
    if (this.z3 !== s.zone) { this.z3 = s.zone; if (s.zone === 'all') a.reset(); else a.setFloor(s.zone); }
    if (this.n3 !== s.night3) { this.n3 = s.night3; a.setNight(s.night3); }
  }
  componentDidUpdate() { this.scan(); this.sync3d(); }
  componentWillUnmount() { if (this.io) this.io.disconnect(); clearInterval(this.timer); clearInterval(this.clock); clearTimeout(this.t3d); if (this.api) this.api.dispose(); }
  scan() {
    const root = this.rootEl || document;
    root.querySelectorAll('video').forEach((v) => {
      if (v.dataset.seen) return; v.dataset.seen = '1'; v.muted = true;
      if (v.dataset.start) { try { v.currentTime = parseFloat(v.dataset.start); } catch (e) {} }
      if (this.io) this.io.observe(v); else { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    });
  }
  startTimer() { clearInterval(this.timer); this.timer = setInterval(() => this.setState({ m: (this.state.m + 1) % 6 }), 7000); }
  renderVals() {
    const B = (id) => window.__A[id];
    const s = this.state;
    const nowD = new Date(s.now), HLx = window.HL, lv = s.live;
    const sunI = HLx ? HLx.sunLine(nowD) : null, nfK = HLx ? HLx.nextFerries('kabatas', 1, nowD)[0] : null, nfB = HLx ? HLx.nextFerries('bostanci', 1, nowD)[0] : null;
    const live = { tgl: s.dark ? '☀ Gündüzü gör' : '☾ Geceyi gör', toggle: () => { this.manualDark = true; const d = !this.state.dark; if (window.HL) HL.applyNight(d); this.setState({ dark: d, night3: d }); },
      time: HLx ? HLx.hhmm(HLx.parts(nowD).min) : '', mood: (HLx ? HLx.isNight(nowD) : s.dark) ? 'Adada akşam' : 'Adada gündüz',
      temp: lv ? lv.temp + '°' : '·', desc: lv ? lv.desc : 'Yükleniyor',
      sea: lv && lv.sea != null ? lv.sea + '°' : '·', seaSub: lv ? 'Rüzgâr ' + lv.wind + ' km/s' : 'Yükleniyor',
      sunL: sunI ? sunI.label : '', sunT: sunI ? sunI.time : '', sunN: sunI ? sunI.note : '',
      fK: nfK ? nfK.dep : '·', fKa: nfK ? (nfK.tomorrow ? 'Yarın · ' : '') + 'Büyükada ' + nfK.arr : '', fB: nfB ? nfB.dep : '·', fBa: nfB ? (nfB.tomorrow ? 'Yarın · ' : '') + 'Büyükada ' + nfB.arr : '' };
    const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const bk = { in: iso(new Date(s.now + 86400000)), out: iso(new Date(s.now + 2 * 86400000)), min: iso(new Date(s.now)) };
    const tabSt = (on) => (on ? { bb: '#0F381D', fg: '#0F381D', fw: 500 } : { bb: 'transparent', fg: '#55605A', fw: 400 });
    const IMG = { garden: B('7d95e06ecbf6c14ffaa0cc5c1d88cf48'), sea: B('aaf4081a0c8f1cf770797124b02cc60f'), corner: B('b9d3dc9aadecc3247db0bb54b1cb666f'), jac: B('ded49924f1af00ae822ea577865b0b9e'), attic: B('b399162779fb79738c4527b2cf3dfe08'), lounge: B('00d0bb0d517370d01d10b89cbdc53294'), terrace: B('8e89e3c501ccf6677828e99ee694b420'), aerial: B('8b114c804d280a8286dab6ce256b5973'), room1: B('cbb65982e09e1e77aea9ddb31c1d5538'), room2: B('978579b3633273f659dd3ace7827cce9'), vista: B('9b207c2642d232eb04125640a439249c'), lawn: B('afea967dfb212dffc12aea1da6a61b7c') };
    const ZONES = [
      { id: 'all', label: 'Tümü', hint: 'Bir bölüm ya da numara seçin', fx: 0.5, fy: 0.5, s: 1 },
      { id: 'cati', label: 'Çatı', hint: 'Çatı katı', fx: 0.58, fy: 0.2, s: 2.2 },
      { id: 'ust', label: 'Üst kat ve Vista', hint: 'Üst kat ve Vista restoran', fx: 0.7, fy: 0.33, s: 2 },
      { id: 'orta', label: 'Orta kat', hint: 'Orta kat ve bahçe katı', fx: 0.68, fy: 0.48, s: 2 },
      { id: 'bahce', label: 'Teras ve köşk', hint: 'Teras ve saz çatılı köşk', fx: 0.16, fy: 0.44, s: 1.9 },
      { id: 'havuz', label: 'Havuz ve çimenlik', hint: 'Havuz ve çimenlik', fx: 0.25, fy: 0.86, s: 1.9 }
    ];
    const SPOTS = [
      { no: 1, zone: 'cati', l: 0, t: 0, room: true, name: 'Jakuzili Çatı Süiti 1', where: 'Çatı katı', line: 'Kendi terası, kendi jakuzisi. Karşıda adalar.', view: 'Deniz ve İstanbul', img: IMG.jac },
      { no: 2, zone: 'cati', l: 0, t: 0, room: true, name: 'Jakuzili Çatı Süiti 2', where: 'Çatı katı', line: 'Hasır paravanın öbür yanında, aynı manzara.', view: 'Deniz ve İstanbul', img: IMG.attic },
      { no: 3, zone: 'ust', l: 0, t: 0, room: false, name: 'Vista Restoran', where: 'Üst kat', line: 'Üç cam bölme, denize karşı masalar. Kahvaltı da akşam yemeği de burada.', view: 'Deniz', img: IMG.vista },
      { no: 4, zone: 'ust', l: 0, t: 0, room: true, name: 'Üst Kat Deniz Odası', where: 'Üst kat', line: 'Pencereden Marmara ve karşı kıyı.', view: 'Deniz', img: IMG.room1 },
      { no: 5, zone: 'orta', l: 0, t: 0, room: true, name: 'Balkonlu Oda', where: 'Orta kat', line: 'Tentenin altında, balkonda sabah kahvesi.', view: 'Deniz ve bahçe', img: IMG.corner },
      { no: 6, zone: 'orta', l: 0, t: 0, room: true, name: 'Orta Kat Deniz Odası', where: 'Orta kat', line: 'Begonvillerin üstünden deniz.', view: 'Deniz', img: IMG.room2 },
      { no: 7, zone: 'orta', l: 0, t: 0, room: true, name: 'Bahçe Katı Odası', where: 'Bahçe katı', line: 'Begonvillerin hizasında, çimenliğe birkaç adım.', view: 'Bahçe', img: IMG.garden },
      { no: 8, zone: 'bahce', l: 0, t: 0, room: false, name: 'Teras ve köşk', where: 'Bahçe', line: 'Ortancaların arkasında masalar, salıncak ve saz çatılı köşk.', view: 'Deniz', img: IMG.terrace },
      { no: 9, zone: 'havuz', l: 0, t: 0, room: false, name: 'Havuz', where: 'Bahçe', line: 'Perdeli duvarın önünde şezlonglar, palmiye ve şemsiyeler.', view: 'Bahçe', img: IMG.aerial },
      { no: 10, zone: 'havuz', l: 0, t: 0, room: false, name: 'Çimenlik', where: 'Bahçe', line: 'Havuzun yanında, begonvillerin dibinde. Akşamları ateş başı.', view: 'Bahçe ve deniz', img: IMG.lawn }
    ];
    const W = 860, Hh = 645;
    const z = ZONES.find((q) => q.id === s.zone);
    const clamp = (v, lo) => Math.round(Math.min(0, Math.max(lo, v)));
    const view = { s: z.s, label: z.hint, tx: clamp(W * 0.5 - z.fx * W * z.s, W * (1 - z.s)), ty: clamp(Hh * 0.5 - z.fy * Hh * z.s, Hh * (1 - z.s)) };
    const inv = Math.round(100 / z.s) / 100;
    const hotspots = SPOTS.map((h) => { const on = s.spot === h.no; return Object.assign({}, h, { on, inv, pd: on ? 'block' : 'none', bg: on ? '#FCFBF8' : (h.room ? '#0F381D' : '#8A5A2B'), fg: on ? '#0F381D' : '#FCFBF8', pick: () => this.setState({ spot: h.no, zone: h.zone }) }); });
    const zoneBtns = ZONES.map((q) => Object.assign({ label: q.label, on: s.zone === q.id, pick: () => { const f = SPOTS.find((h) => h.zone === q.id); this.setState(f ? { zone: q.id, spot: f.no } : { zone: q.id }); } }, tabSt(s.zone === q.id)));
    const cur = SPOTS.find((h) => h.no === s.spot);
    const sel = Object.assign({}, cur, { area: !cur.room, num: (cur.no < 10 ? '0' : '') + cur.no, pos: cur.img === IMG.aerial ? '0% 100%' : '50% 50%' });
    sel.look = () => { if (window.HL) HL.openPano({ src: cur.pano || cur.img, title: cur.name, sub: cur.where + ' · ' + cur.view }); };
    const ROOMS_ALL = [
      ['Presidential King Suit', 'Deniz', 26, 3, 'King + tek kişilik XL çekyat', ['Jakuzi', 'Mobilyalı balkon']],
      ['Presidential Suit', 'Deniz', 30, 2, 'King + tek kişilik XL çekyat', ['Jakuzi', 'Mobilyalı balkon']],
      ['Luxury Oda', 'Deniz', 35, 2, 'Queen', ['Jakuzi', 'Dinlenme alanı']],
      ['Junior Suit', 'Deniz', 30, 3, 'Queen + queen çekyat', []],
      ['Family Stüdyo', 'Bahçe', 43, 4, 'King + tek kişilik XL çekyat', ['Mutfak', 'Oturma alanı']],
      ['Deluxe Oda', 'Deniz', 25, 2, 'Queen', []],
      ['Royal Oda', 'Deniz', 21, 2, 'Queen', ['Mobilyalı balkon']],
      ['Superior Çift Kişilik Oda', 'Deniz', 25, 2, 'Çift kişilik', []],
      ['Standart Çift Kişilik Oda', '', 16, 2, 'Queen', []]
    ];
    const roomsAll = ROOMS_ALL.map((r) => ({ name: r[0], view: r[1], m2: r[2], pax: r[3], bed: r[4], tags: r[5].map((t) => ({ t })), hasTags: r[5].length > 0, meta: r[2] + ' m² · ' + r[3] + ' kişi · ' + r[4] }));
    const lastK = window.HL ? HL.lastFerry('kabatas', new Date(s.now)) : null, lastB = window.HL ? HL.lastFerry('bostanci', new Date(s.now)) : null;
    const lastTxt = lastK && lastB ? ('Bugünkü tarifeye göre Kabataş’tan Büyükada’ya son vapur ' + lastK.dep + ', Büyükada’ya varışı ' + lastK.arr + '. Bostancı’dan son vapur ' + lastB.dep + ', varışı ' + lastB.arr + '. Saatler Şehir Hatları kış tarifesine göredir; özel motorların saatleri ayrıca sorulmalıdır.') : 'Sefer saatleri mevsime göre değişir.';
    const FAQ = [
      ['Adaya araçla gelebilir miyim?', 'Hayır, adada özel araç trafiğe kapalıdır. Aracınızı Bostancı ya da Kabataş iskelesi çevresindeki otoparklara bırakıp vapurla geçebilirsiniz. Hillora’da otopark yoktur.'],
      ['İskeleden otele nasıl ulaşırım, bagajlar ne olacak?', 'Hillora iskeleye 1,1 km. Yürüyerek yaklaşık 14 dakika, akülü taksiyle 5 dakika. Bagajınız varsa varış saatinizi önceden bildirin, karşılama ayarlanır.'],
      ['Giriş ve çıkış saatleri nedir?', 'Giriş 14:00’ten itibaren, çıkış 12:00’ye kadar.'],
      ['Çocuklar kalabilir mi?', 'Hillora 12 yaş ve üzeri misafirlere hizmet veren bir yetişkin tesisidir.'],
      ['Evcil hayvanımı getirebilir miyim?', 'Evcil hayvan kabul edilmemektedir.'],
      ['Ödemeyi nasıl yapıyorum?', 'Rezervasyonda toplam tutarın en az %50’si alınır. Kalanı Hillora’da, kredi kartı garantisiyle ya da mail order ile ödeyebilirsiniz.'],
      ['İptal koşulları nelerdir?', 'Girişten 60 gün öncesine kadar yapılan iptallerde ödemenin tamamı iade edilir. 59 ile 31 gün arasında %25, 30 ile 15 gün arasında %50 kesinti uygulanır. Son 14 günde yapılan iptallerde iade yapılmaz.'],
      ['Tesis engelli erişimine uygun mu?', 'Tesis, fiziksel engelli misafirlerin ihtiyaçlarını mimari açıdan karşılayamamaktadır. Ada ve Hillora yokuşlu, merdivenli bir arazide.'],
      ['Son vapur kaçta?', lastTxt]
    ];
    const faq = FAQ.map((f, i) => ({ q: f[0], a: f[1], open: s.faq === i, sign: s.faq === i ? '−' : '+', toggle: () => this.setState({ faq: s.faq === i ? -1 : i }) }));
    const GRP = [['bride', 'Bride party'], ['dogum', 'Doğum günü'], ['ekip', 'Ekip toplantısı'], ['atolye', 'Atölye ve yoga'], ['diger', 'Diğer']];
    const grpOpts = GRP.map((g) => ({ label: g[1], on: s.grp === g[0], bg: s.grp === g[0] ? '#0F381D' : 'transparent', fg: s.grp === g[0] ? '#FCFBF8' : '#0F381D', pick: () => this.setState({ grp: g[0] }) }));
    const reviews = [
      { q: 'Çalışanlar çok güler yüzlüydü, bize her konuda yardımcı oldular. Otelin sakinliği ve manzarasına bayıldık.', who: 'Hotels.com · doğrulanmış yorum · 10/10' },
      { q: 'The atmosphere, the stunning sea view, and the peaceful ambiance made our stay truly unforgettable.', who: 'Trip.com misafiri · Mayıs 2026' },
      { q: 'Ortam çok sakin, huzur verici. Oda tertemizdi.', who: 'Hotels.com · doğrulanmış yorum' },
      { q: 'A true masterclass in hospitality!', who: 'David · Expedia' }
    ];
    const ORIG = [
      { id: 'bostanci', grp: 'Anadolu yakası', name: 'Bostancı', x: 330, y: 178, big: '35', unit: 'dk', steps: [['vapur', 'Şehir Hatları vapuru', '~35 dk']] },
      { id: 'kartal', grp: 'Anadolu yakası', name: 'Kartal', x: 470, y: 238, big: '25', unit: 'dk', steps: [['vapur', 'Prenstur motoru', '~25 dk']] },
      { id: 'maltepe', grp: 'Anadolu yakası', name: 'Maltepe', x: 400, y: 210, big: '20', unit: 'dk', steps: [['vapur', 'Özel motor', '~20 dk']] },
      { id: 'kadikoy', grp: 'Anadolu yakası', name: 'Kadıköy', x: 226, y: 122, big: '90', unit: 'dk', steps: [['vapur', 'Vapur ya da motor, adalara uğrayarak', '~90 dk']] },
      { id: 'kabatas', grp: 'Avrupa yakası', name: 'Kabataş', x: 182, y: 80, big: '110', unit: 'dk', steps: [['vapur', 'Şehir Hatları vapuru', '~110 dk']] },
      { id: 'eminonu', grp: 'Avrupa yakası', name: 'Eminönü', x: 146, y: 100, big: '90', unit: 'dk', steps: [['vapur', 'Turyol motoru', '~90 dk']] },
      { id: 'saw', grp: 'Havalimanı', name: 'Sabiha Gökçen', x: 548, y: 150, big: '2', unit: 'aşama', steps: [['kara', 'Taksiyle Kartal iskelesine', '~30 dk'], ['vapur', 'Prenstur motoruyla Büyükada’ya', '~25 dk']] },
      { id: 'ist', grp: 'Havalimanı', name: 'İstanbul Havalimanı', x: 40, y: 34, big: '2', unit: 'aşama', steps: [['kara', 'Havaist ya da taksiyle Kabataş’a', '~75 dk'], ['vapur', 'Şehir Hatları vapuruyla Büyükada’ya', '~110 dk']] }
    ];
    const DEST = [372, 300];
    const sea = (o) => { const mx = (o.x + DEST[0]) / 2 - 10, my = Math.max(o.y, DEST[1]) - 20; return 'Q' + mx + ' ' + my + ' ' + DEST[0] + ' ' + DEST[1]; };
    const routeOf = (o) => {
      if (o.id === 'saw') { const k = ORIG[1]; return 'M' + o.x + ' ' + o.y + ' L' + k.x + ' ' + k.y + ' ' + sea(k); }
      if (o.id === 'ist') { const k = ORIG[4]; return 'M' + o.x + ' ' + o.y + ' L' + k.x + ' ' + k.y + ' ' + sea(k); }
      return 'M' + o.x + ' ' + o.y + ' ' + sea(o);
    };
    const curO = ORIG.find((o) => o.id === s.org);
    const GROUPS = ['Anadolu yakası', 'Avrupa yakası', 'Havalimanı'].map((g) => ({ name: g, items: ORIG.filter((o) => o.grp === g).map((o) => Object.assign({ name: o.name, on: o.id === s.org, pick: () => this.setState({ org: o.id }) }, tabSt(o.id === s.org))) }));
    const orgPins = ORIG.map((o) => ({ name: o.name, l: Math.round(o.x / 6 * 10) / 10, t: Math.round(o.y / 4.2 * 10) / 10, d: o.id === s.org ? 14 : 9, bg: o.id === s.org ? '#0F381D' : '#FFFFFF', label: o.id === s.org ? 'block' : 'none', pick: () => this.setState({ org: o.id }) }));
    const org = { name: curO.name, grp: curO.grp, big: curO.big, unit: curO.unit, d: routeOf(curO), steps: curO.steps.map((st, i) => ({ n: i + 1, kind: st[0], car: st[0] === 'kara', boat: st[0] === 'vapur', text: st[1], dur: st[2] })) };
    const WAYS = [['yuruyus', 'Yürüyerek', '14', 'Nizam sahil yolu düz ve gölgeli. En güzeli bu.'], ['minibus', 'Elektrikli minibüs', '6', 'Meydandan Nizam hattı. İstanbulkart ile binilir.'], ['taksi', 'Akülü taksi', '5', 'Meydandan çağrılır, bagajlı gelişte en pratiği.'], ['bisiklet', 'Bisiklet', '5', 'Çarşıdaki kiralama noktalarından saatlik ya da günlük.']];
    const ways = WAYS.map((w) => Object.assign({ label: w[1], on: s.way === w[0], pick: () => this.setState({ way: w[0] }) }, tabSt(s.way === w[0])));
    const cw = WAYS.find((w) => w[0] === s.way);
    const way = { label: cw[1], min: cw[2], text: cw[3] };
    const SHK = { kabatas: 'kabatas', kadikoy: 'kadikoy', eminonu: 'eminonu', bostanci: 'bostanci', ist: 'kabatas' };
    const fk = window.HL ? SHK[s.org] : null, wmin = parseInt(cw[2], 10);
    const nf = fk ? HL.nextFerries(fk, 3, new Date(s.now)) : [];
    const ferry0 = { has: nf.length > 0, from: fk ? HL.SH[fk].label : '', list: nf.map((f) => ({ dep: f.dep, arr: f.arr, door: HL.hhmm(f.arrMin + wmin), when: HL.waitTxt(f.wait, f.tomorrow) })),
      way: way.label.toLocaleLowerCase('tr') + ' ' + parseInt(way.min, 10) + ' dk',
      note: fk ? 'Şehir Hatları kış tarifesi, saat her dakika güncellenir. İskeleden Hillora’ya geçiş, aşağıda seçtiğiniz ulaşımla hesaplanır.' : 'Bu iskeleden özel motorlar kalkıyor; sefer saatlerini işletmeden teyit edin.' };
    const ferry = Object.assign(ferry0, { first: ferry0.list[0] || {}, rest: ferry0.list.slice(1), lead: ferry0.list[0] && ferry0.list[0].when === 'Yarın' ? 'Bugün sefer kalmadı · yarın ilk vapurla' : 'Sıradaki vapura binerseniz' });
    const MOM = [
      { t: '07:30', title: 'Orman yolu', line: 'Kapıdan çıkıp yokuşu tırmanınca çam ormanı başlıyor. Adada araba yok; yolda bisikletliler ve kuş sesi.', v: 'v_kosu_drone' },
      { t: '09:30', title: 'Terasta kahvaltı', line: 'Sofra denize karşı kuruluyor. Çay demlenirken karşı kıyıda İstanbul uyanıyor.', v: 'kahvalti' },
      { t: '11:00', title: 'Odada geç sabah', line: 'Bornoz, bir fincan kahve, yeşil yastıklar. Gün daha yeni başlıyor.', v: 'v_oda' },
      { t: '13:00', title: 'Havuz başı', line: 'Bornoz, şezlong, yarım kalmış bir kitap. Öğleden sonranın planı bu kadar.', v: 'v_havuz' },
      { t: '18:30', title: 'Gün batımında jakuzi', line: 'Terastaki jakuzide su ılık. Karşı kıyıda ışıklar birer birer yanıyor.', v: 'v_jakuzi_kopuk' },
      { t: '21:00', title: 'Vista’da akşam yemeği', line: 'Ada menüsünden birkaç tabak. Son vapur çoktan gitti, acele eden yok.', v: 'v_aksam_b' }
    ];
    const VID = { v_oda: ['9086579d29f5898ed2dddd31cbd2c548', '23f9c573b34927266ff7ab52d1a46bc8'], v_kosu_drone: ['1d0800ba649c83c9abba8fb36d9944d6', '48792c8a112e3bff8c3059d45a070438'], kahvalti: ['6cd4f8bfa1de72be31a1297862db1920', '9123128e50eadb16f20788fd879079c1'], v_havuz: ['f8808a07bb9bc576e5d8bc7f08977fe7', 'fac6fabee88eda676e050990191a7cb7'], v_jakuzi_kopuk: ['ab34d2336c70875dc74a9102b2c06608', 'a38a1e58aa57c4bab172241c0a82021c'], v_aksam_b: ['8b6ccb8c357af6a1efa1a61fa7ba22eb', '8f3b598934d81a0146b2a9263173caee'] };
    const moments = MOM.map((x, i) => Object.assign({}, x, { on: s.m === i, src: B(VID[x.v][0]), poster: B(VID[x.v][1]), fg: s.m === i ? '#0F381D' : '#8A928D', pick: () => { this.setState({ m: i }); this.startTimer(); } }));
    const mo = moments[s.m];
    const PINS = [
      { id: 'iskele', name: 'Büyükada Vapur İskelesi', meta: 'Yürüyerek 14 dk, minibüsle 6 dk', dist: '1,1 km', x: 61, y: 21 },
      { id: 'hillora', name: 'Hillora', meta: 'Nizam Mah. Türkoğlu Sk. No: 24', dist: 'Buradasınız', x: 39, y: 30 },
      { id: 'kosk', name: 'Köşkler Rotası', meta: 'Ahşap köşkler arasında yürüyüş', dist: '300 m', x: 49, y: 28 },
      { id: 'yetim', name: 'Rum Yetimhanesi', meta: 'Avrupa’nın en büyük ahşap yapısı', dist: '1,3 km', x: 51, y: 42 },
      { id: 'dil', name: 'Dilburnu Tabiat Parkı', meta: 'Çam ormanı, gün batımı', dist: '1,6 km', x: 20, y: 48 },
      { id: 'yoruk', name: 'Yörükali Plajı', meta: 'Koy, şezlong ve restoran', dist: '1,8 km', x: 31, y: 61 },
      { id: 'yorgi', name: 'Aya Yorgi Kilisesi', meta: 'Adanın zirvesi, manzara', dist: '4,2 km', x: 49, y: 71 }
    ];
    const pins = PINS.map((m) => { const on = s.pin === m.id; const h = m.id === 'hillora'; return Object.assign({}, m, { d: h ? 18 : (on ? 16 : 11), bg: h ? '#8A5A2B' : (on ? '#0F381D' : '#4C6B5C'), pick: () => this.setState({ pin: m.id }) }); });
    const P = {
      doga: [
        { name: 'Dilburnu Tabiat Parkı', meta: 'Çam ormanı içinde yürüyüş, gün batımı', dist: '1,6 km' },
        { name: 'Nakibey Plajı', meta: 'Nizam yakasında, sakin', dist: '1,2 km' },
        { name: 'Yörükali Plajı', meta: 'Koy, şezlong ve restoran', dist: '1,8 km' },
        { name: 'Emekli Atlar Çiftliği', meta: 'Adanın emekli atlarıyla tanışmak', dist: '[mesafe]' }
      ],
      tarih: [
        { name: 'Mizzi Köşkü', meta: 'D’Aronco imzalı kule, eski gözlemevi', dist: '200 m' },
        { name: 'Köşkler Rotası', meta: 'Nizam’ın ahşap köşkleri arasında', dist: '300 m' },
        { name: 'Adalar Müzesi', meta: 'Ada tarihi ve arşivi', dist: '1,0 km' },
        { name: 'Rum Yetimhanesi', meta: 'Avrupa’nın en büyük ahşap yapısı', dist: '1,3 km' },
        { name: 'Aya Yorgi Kilisesi', meta: 'Adanın zirvesi, dilek yolu', dist: '4,2 km' }
      ],
      etkinlik: [
        { name: 'Taş Mektep söyleşisi', meta: '[konu ve konuşmacı]', dist: '[tarih]' },
        { name: 'Gün doğumu yogası', meta: 'Hillora terası, konaklayan misafirlere', dist: '[tarih]' },
        { name: 'Gökyüzü gözlem gecesi', meta: '[yer]', dist: '[tarih]' },
        { name: 'Adalar caz akşamı', meta: '[mekan]', dist: '[tarih]' }
      ]
    };
    const labels = { doga: 'Doğa', tarih: 'Tarih', etkinlik: 'Etkinlik' };
    const tabs = Object.keys(labels).map((k) => Object.assign({ label: labels[k], on: s.tab === k, pick: () => this.setState({ tab: k }) }, tabSt(s.tab === k)));
    const PUR = [
      { n: '01', title: 'Hafta sonu kaçamağı', vid: true, img: '' },
      { n: '02', title: 'Yıldönümü ve balayı', img: B('afea967dfb212dffc12aea1da6a61b7c') },
      { n: '03', title: 'Adadan çalışmak', img: IMG.corner },
      { n: '04', title: 'Arkadaşlarla', img: B('5118d4a214ffab4d8d666f45145cb432') },
      { n: '05', title: 'Toplantı ve özel gün', img: B('17925fd9412da230aa30188e3ac0fb56') }
    ];
    return {
      live, ferry, bk, hero: { day: !s.dark, night: !!s.dark },
      setRoot: this.setRoot, setCv: this.setCv, roomsAll, faq, grpOpts, reviews, v3: { fb: s.v3 ? 'none' : 'block', label: s.night3 ? 'Gündüz' : 'Akşam', ink: s.night3 ? '#FCFBF8' : '#0F381D', night: () => { this.manual3 = true; this.setState({ night3: !s.night3 }); }, reset: () => this.setState({ zone: 'all' }), hint: s.zone === 'all' ? 'Sürükleyip çevirin, numaraya dokunun' : ZONES.find((q) => q.id === s.zone).hint }, view, hotspots, zoneBtns, sel, groups: GROUPS, orgPins, org, ways, way, moments, mo,
      pins, pin: PINS.find((m) => m.id === s.pin), tabs, places: P[s.tab],
      purposes: PUR.map((x) => Object.assign({ vid: false }, x, { still: !x.vid })),
      packages: [
        { n: '01', title: 'Hafta sonu kaçamağı', line: 'İki gece, ada kahvaltısı, geç çıkış. [içerik]', img: B('16f4484bf4d638a0967a1cb1b8f0e5d2') },
        { n: '02', title: 'Balayı ve yıldönümü', line: 'Jakuzili süit, odada karşılama. [içerik]', img: IMG.jac },
        { n: '03', title: 'Orman ve ada', line: 'Sabah orman yolu, bisikletle ada turu, akşam Vista\u2019da ada menüsü. [içerik]', img: B('48792c8a112e3bff8c3059d45a070438') }
      ],
      insta: [['127a78da4c482494128be156185bf8ee', 'Df4fc2Dlb_F', 17, '18 Kas', 'Büyükada\u2019da sabah acele etmez.'], ['dc4560731d6197ad8821c26b6e095095', 'DfheVTWCgKt', 25, '9 Kas', 'Gelen kutun yarın da orada olacak.'], ['178baa1a360edf362c06c50448133a73', 'DfPBD63iu1l', 25, '2 Kas', 'Güne Büyükada\u2019da başlamak gibisi yok.'], ['5afaf11833c6ae1decd145f855e078aa', 'De_n-bHFe4X', 32, '27 Eki', 'Fincanda kahve, jakuzide köpük, karşıda adalar.'], ['4c2ce84e95fa2e65cab72aafbf944f21', 'DelmM3kFM72', 26, '17 Eki', 'Giriş yapıldı. Dışarıda Büyükada.'], ['2ee702618019190a63465640e8bd5e3f', 'DeRvMWqCNwc', 18, '9 Eki', 'Tripadvisor Travelers\u2019 Choice 2026.']].map((x) => ({ src: B(x[0]), url: 'https://www.instagram.com/p/' + x[1] + '/', }))
    };
  }
}
;
(function () {
  var mobile = window.innerWidth < 820;
  var W = mobile ? 390 : 1440, id = mobile ? 'tpl-m' : 'tpl-d';
  var tpl = document.getElementById(id).content, app = document.getElementById('app');
  var st = tpl.querySelector('helmet style');
  if (st) { var s = document.createElement('style'); s.textContent = st.textContent; document.head.appendChild(s); }
  app.style.width = W + 'px';
  function fit() { app.style.zoom = document.documentElement.clientWidth / W; }
  fit();
  window.addEventListener('resize', function () {
    var m = window.innerWidth < 820;
    if (m !== mobile) location.reload(); else fit();
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#"]');
    if (a) e.preventDefault();
  });
  document.addEventListener('submit', function (e) { e.preventDefault(); });
  window.HilloraPage(tpl, mobile ? window.LogicM : window.LogicD, app);
})();
