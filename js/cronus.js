/* CRONUS headquarters: a cutaway model. Scroll position moves the camera and the time of day. */
(async () => {
  const stage = document.getElementById('stage'), stops = [...document.querySelectorAll('[data-stop]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let T, gl;
  try {
    T = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js');
    gl = new T.WebGLRenderer({ antialias: true, alpha: true });
  } catch { document.documentElement.classList.add('flat'); return; }
  gl.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1.22; gl.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 120);

  /* ---------- kit of parts ---------- */
  const mats = {}, geos = {};
  const mat = (c, o) => { const k = c + JSON.stringify(o || ''); return mats[k] ||= new T.MeshLambertMaterial({ color: c, ...o }); };
  const geo = (k, f) => geos[k] ||= f();
  const put = (g, m, x, y, z, p = scene) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const rounded = (w, h, d, r) => geo(`r${w},${h},${d},${r}`, () => {
    const b = Math.min(r, w / 2.01, h / 2.01, d / 2.01), s = new T.Shape(), x = w / 2 - b, y = h / 2 - b, q = b * .9;
    s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y); s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
    const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 4 });
    g.translate(0, 0, -d / 2 + b); return g;
  });
  /* y is the underside of the part, so things stand on floors */
  const box = (w, h, d, c, x, y, z, p, r = 0, o) => put(r ? rounded(w, h, d, r) : geo(`b${w},${h},${d}`, () => new T.BoxGeometry(w, h, d)), mat(c, o), x, y + h / 2, z, p);
  const cyl = (a, b, h, c, x, y, z, p, n = 28, o) => put(geo(`c${a},${b},${h},${n}`, () => new T.CylinderGeometry(a, b, h, n)), mat(c, o), x, y + h / 2, z, p);
  const ball = (r, c, x, y, z, p, o) => put(geo(`s${r}`, () => new T.SphereGeometry(r, 24, 18)), mat(c, o), x, y, z, p);
  const group = (x, y, z, ry = 0, p = scene) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; };
  const picture = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const face = (w, h, t, x, y, z, p, glow = 0) => { const o = put(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map: t, transparent: true, ...(glow && { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: glow }) }), x, y, z, p); o.castShadow = false; return o; };
  const sans = '"Segoe UI Variable Display","Segoe UI","Open Sans",sans-serif';

  const screenTex = picture(320, 200, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#262626'; g.fillRect(0, 0, w, 20);
    g.fillStyle = '#222'; g.fillRect(14, 34, 90, 9); g.fillStyle = '#c8d3d5'; [0, 1, 2, 3].forEach(i => g.fillRect(14 + i * 42, 54, 32, 5));
    g.fillStyle = '#00838f'; [0, 1, 2, 3].forEach(i => g.fillRect(14 + i * 48, 76, 42, 48)); g.fillStyle = '#fff'; [0, 1, 2, 3].forEach(i => g.fillRect(20 + i * 48, 92, 16, 14));
    g.fillStyle = '#d7dfe1'; [0, 1, 2, 3].forEach(i => g.fillRect(14, 140 + i * 13, 186, 5)); g.fillStyle = '#eef3f4'; g.fillRect(216, 20, 104, 180); g.fillStyle = '#9fb4b8'; [0, 1, 2, 3, 4].forEach(i => g.fillRect(228, 44 + i * 20, i % 2 ? 60 : 78, 7));
  });

  /* ---------- Christmas kit ---------- */
  const snow = '#f6fafd', red = '#c8202f', pine = '#1f6b45', gold = '#f2c14e', bulbs = [], hues = ['#ff3b3b', '#ffd23f', '#35d06a', '#3fa9ff', '#ff8a2b'];
  const cone = (rad, ht, c, x, y, z, p, n = 24) => put(geo(`k${rad},${ht},${n}`, () => new T.ConeGeometry(rad, ht, n)), mat(c), x, y + ht / 2, z, p);
  const hat = (x, y, z, s, p) => { const g = group(x, y, z, 0, p); g.scale.setScalar(s); g.rotation.z = -.16; cyl(.2, .21, .08, '#ffffff', 0, 0, 0, g); cone(.185, .34, red, 0, .06, 0, g); ball(.06, '#ffffff', 0, .41, 0, g); };
  const gift = (x, y, z, s, c, tie, p, ry = 0) => { const g = group(x, y, z, ry, p); g.scale.setScalar(s); box(1, .8, 1, c, 0, 0, 0, g, .04); box(.18, .82, 1.02, tie, 0, 0, 0, g); box(1.02, .82, .18, tie, 0, 0, 0, g); [-1, 1].forEach(k => { const b = ball(.17, tie, k * .16, .9, 0, g); b.scale.set(1.2, .6, .7); b.rotation.z = k * .5; }); return g; };
  const wreath = (x, y, z, s, p) => { const g = group(x, y, z, 0, p); g.scale.setScalar(s); put(geo('wreath', () => new T.TorusGeometry(.26, .085, 10, 28)), mat(pine), 0, 0, 0, g); for (let i = 0; i < 9; i++) ball(.034, i % 3 ? red : gold, Math.cos(i * .7) * .26, Math.sin(i * .7) * .26, .085, g); [-1, 1].forEach(k => { const b = ball(.09, red, k * .09, -.26, .08, g); b.scale.set(1.2, .7, .5); b.rotation.z = -k * .4; }); };
  const fir = (x, y, z, s, dressed) => {
    const g = group(x, y, z); g.scale.setScalar(s); cyl(.09, .11, .3, '#7c5a3e', 0, 0, 0, g);
    [[.78, .85, .22], [.6, .75, .72], [.42, .66, 1.18]].forEach(([rad, ht, at], k) => { cone(rad, ht, pine, 0, at, 0, g, 18); if (dressed !== 'indoor') cyl(rad * .74, rad + .015, ht * .26, snow, 0, at + .012, 0, g, 18);
      if (dressed) for (let i = 0, n = 11 - k * 2; i < n; i++) { const a = i / n * 6.283 + k, q = .36 + i % 2 * .2, d = rad * (1 - q) + .03; bulbs.push([x + Math.cos(a) * d * s, y + (at + ht * q) * s, z + Math.sin(a) * d * s, .036 * Math.sqrt(s)]); } });
    if (dressed) { const st = put(geo('star', () => { const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, d = i % 2 ? .07 : .17; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } return new T.ExtrudeGeometry(h, { depth: .05, bevelEnabled: false }); }), mat(gold, { emissive: '#ffb52e', emissiveIntensity: .8 }), 0, 1.93, -.025, g); st.castShadow = false; }
    else cone(.13, .22, snow, 0, 1.65, 0, g, 18);
  };
  const garland = (x0, x1, y, z, sag = .12, n = 9) => { const pts = []; for (let i = 0; i <= n; i++) { const k = i / n, a = [x0 + (x1 - x0) * k, y - Math.sin(Math.PI * k) * sag, z]; pts.push(new T.Vector3(...a)); if (i < n) bulbs.push([a[0], a[1] - .035, z, .045]); } scene.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), garland.mat ||= new T.LineBasicMaterial({ color: '#1d4a35' }))); };

  /* ---------- furniture and people ---------- */
  let moving = [], staff = [], alive = []; const live = g => { g.userData.live = true; alive.push(g); return g; };
  const skin = ['#8d5a3b', '#f0c7a4', '#c68a5e', '#5e3a28', '#e3b08a'], hair = ['#1d1714', '#6b3f22', '#c79a55', '#2b2322', '#8a8580'];
  /* The cast. Each one faces +z; `as` picks the costume */
  const cast = {
    santa: { coat: red, legs: red, fur: '#ffffff', belt: 1, beard: '#ffffff', wide: 1.28, mitt: '#ffffff', boot: '#1c1d22', cap: red },
    claus: { coat: red, legs: '#ffffff', fur: '#ffffff', skirt: 1, bun: '#f1f3f5', apron: 1, glasses: 1, mitt: '#ffffff', boot: '#1c1d22', wide: 1.08 },
    elf: { coat: '#23935a', legs: red, collar: gold, belt: 1, ears: 1, mitt: red, boot: '#176b40', curl: 1, cap: '#23935a', band: red },
    elfred: { coat: red, legs: '#23935a', collar: gold, belt: 1, ears: 1, mitt: '#23935a', boot: '#23935a', curl: 1, cap: red, band: '#23935a' },
    nutcracker: { coat: '#c8202f', legs: '#f7f7f5', belt: 1, beard: '#f1f3f5', short: 1, mitt: '#ffffff', boot: '#1c1d22', shako: 1, gold: 1 },
    reindeer: { fur0: '#a06c43', belly: '#e3c39d', scarf: '#23935a', deer: 1, boot: '#4b2f1d' },
    bear: { fur0: '#f7f9fb', belly: '#ffffff', scarf: red, bear: 1, boot: '#e4eaef', wide: 1.15 },
    penguin: { fur0: '#27303d', belly: '#ffffff', scarf: red, bird: 1, boot: '#f59a23', wide: 1.12, cap: red },
    ginger: { fur0: '#b9713a', icing: 1, scarf: red, boot: '#b9713a' }
  };
  const person = (x, y, z, i, as, { ry = 0, sit = false, long = false, glasses = false, shades = false, wave = 0, look = 0, p = scene } = {}) => {
    const k = cast[as], g = group(x, y, z, ry, p), base = sit ? .42 : .46, tone = k.fur0 || skin[i], coat = k.fur0 || k.coat, leg = k.fur0 || k.legs; staff.push(live(g));
    const oval = (rad, c, x, y, z, sx, sy, sz, p) => { const o = ball(rad, c, x, y, z, p); o.scale.set(sx, sy, sz); return o; };
    [-1, 1].forEach(s => {
      if (sit) { const t = put(geo('thigh', () => new T.CapsuleGeometry(.085, .26, 6, 14)), mat(leg), s * .11, .46, .18, g); t.rotation.x = Math.PI / 2; }
      put(geo('shin', () => new T.CapsuleGeometry(.08, .3, 6, 14)), mat(leg), s * .11, .27, sit ? .36 : 0, g);
      const fz = sit ? .36 : 0; oval(.12, k.boot, s * .11, .08, fz + .05, .85, .68, 1.3, g); if (k.fur) cyl(.105, .105, .06, '#ffffff', s * .11, .16, fz, g); if (k.curl) ball(.035, gold, s * .11, .15, fz + .21, g);
    });
    const b = live(group(0, base, 0, 0, g)), wide = k.wide || 1;
    /* pear-shaped body */
    const torso = put(geo('torso', () => new T.LatheGeometry([[0, -.06], [.17, -.05], [.245, .04], [.255, .16], [.225, .32], [.17, .46], [.1, .54], [0, .56]].map(q => new T.Vector2(...q)), 32)), mat(coat), 0, 0, 0, b); torso.scale.set(wide, 1, wide);
    if (k.skirt) cyl(.2, .36, .34, coat, 0, -.2, 0, b); if (k.apron) { oval(.2, '#ffffff', 0, .12, .17, .95, 1.2, .6, b); }
    if (k.fur) { cyl(k.skirt ? .37 : .262 * wide, k.skirt ? .375 : .262 * wide, .065, '#ffffff', 0, k.skirt ? -.22 : -.02, 0, b); if (!k.apron) box(.07, .42, .04, '#ffffff', 0, .04, .235 * wide, b, .018).rotation.x = -.12; }
    if (k.belt) { cyl(.262 * wide, .264 * wide, .07, '#1c1d22', 0, .12, 0, b); box(.12, .1, .04, gold, 0, .105, .255 * wide, b, .015); }
    if (k.belly) oval(.21, k.belly, 0, .17, .095, .9, 1.15, .85, b);
    if (k.icing) [.12, .25, .38].forEach((q, n) => ball(.035, [red, '#23935a', red][n], 0, q, .25 - n * .03, b));
    if (k.gold) [-1, 1].forEach(s => { oval(.1, gold, s * .22, .47, 0, 1, .5, 1, b); [.24, .34].forEach(q => ball(.024, gold, s * .07, q, .235, b)); });
    if (k.collar) for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4, c = cone(.07, .15, k.collar, Math.sin(a) * .15, .38, Math.cos(a) * .15, b, 10); c.rotation.set(Math.PI - Math.cos(a) * .5, 0, Math.sin(a) * .5); }
    if (k.scarf) { const c = put(geo('scarf', () => new T.TorusGeometry(.15, .06, 12, 28)), mat(k.scarf), 0, .5, 0, b); c.rotation.x = Math.PI / 2; box(.11, .3, .05, k.scarf, .1, .2, .22, b, .025).rotation.x = -.14; box(.115, .05, .055, '#ffffff', .1, .22, .222, b, .02).rotation.x = -.14; }
    if (wave) { const q = live(group(wave * .22 * wide, .42, .02, 0, b)); put(geo('sleeve', () => new T.CapsuleGeometry(.075, .24, 6, 16)), mat(coat), 0, .17, 0, q); if (k.fur || k.icing) { const c = put(geo('cuff', () => new T.TorusGeometry(.07, .028, 8, 20)), mat('#ffffff'), 0, .3, 0, q); c.rotation.x = Math.PI / 2; } ball(.085, k.mitt || tone, 0, .37, 0, q); moving.push(t => { q.rotation.z = -wave * (.62 + Math.sin(t * 5 + x) * .3); }); }
    [-1, 1].forEach(s => { if (s === wave) return; const a = put(geo('sleeve', () => new T.CapsuleGeometry(.075, .24, 6, 16)), mat(coat), s * .25 * wide, .3, .12, b); a.rotation.set(-.95, 0, s * .12); if (k.fur || k.icing) { const c = put(geo('cuff', () => new T.TorusGeometry(.07, .028, 8, 20)), mat('#ffffff'), s * .27 * wide, .22, .235, b); c.rotation.x = .6; } ball(.085, k.mitt || tone, s * .27 * wide, .185, .29, b); });
    /* head: large, round, with a face */
    const h = live(group(0, .74, 0, 0, b)); oval(.25, tone, 0, 0, 0, 1, .96, .96, h);
    const eyes = live(group(0, .035, .222, 0, h)); [-1, 1].forEach(s => { if (k.bird || k.deer) oval(.055, '#ffffff', s * .085, 0, -.018, 1, 1.25, .5, eyes); oval(.034, '#15181c', s * .085, 0, .008, 1, 1.3, .6, eyes); ball(.011, '#ffffff', s * .085 + .012, .018, .03, eyes); });
    if (!k.deer && !k.bird) [-1, 1].forEach(s => oval(.045, k.icing ? '#e58c6a' : k.bear ? '#f6c3c6' : '#e98577', s * .145, -.05, .18, 1, .7, .45, h));
    if (!k.bird && !k.deer) { const m = put(geo('smile', () => new T.TorusGeometry(.055, .011, 8, 18, Math.PI)), mat(k.icing ? '#ffffff' : '#5b2420'), 0, k.bear ? -.115 : -.075, k.bear ? .262 : .226, h); m.rotation.set(.3, 0, Math.PI); }
    if (k.deer) { oval(.13, '#d9b48b', 0, -.075, .18, 1, .75, .85, h); ball(.062, '#ee2433', 0, -.03, .3, h); }
    else if (k.bear) { oval(.1, '#ffffff', 0, -.07, .19, 1, .75, .8, h); oval(.036, '#15181c', 0, -.035, .27, 1.2, .8, .8, h); }
    else if (k.bird) { oval(.19, '#ffffff', 0, -.03, .085, 1, .95, .9, h); const c = cone(.06, .14, '#f59a23', 0, -.105, .28, h, 14); c.rotation.x = Math.PI / 2; }
    else if (!k.icing) oval(.034, tone, 0, -.015, .245, 1, .9, 1, h);
    if (k.deer) [-1, 1].forEach(s => { const e = oval(.08, tone, s * .26, .1, -.02, 1.35, .6, .45, h); e.rotation.z = s * .35; const a = group(s * .1, .2, -.02, 0, h); a.rotation.z = -s * .35; put(geo('ant', () => new T.CapsuleGeometry(.022, .28, 4, 10)), mat('#6b4528'), 0, .15, 0, a); [[.12, 1], [.2, -1]].forEach(([q, d]) => { const m = put(geo('tine', () => new T.CapsuleGeometry(.018, .12, 4, 10)), mat('#6b4528'), d * .055, q + .03, 0, a); m.rotation.z = -d * .9; }); });
    if (k.bear) [-1, 1].forEach(s => { ball(.08, tone, s * .17, .2, -.02, h); oval(.045, '#f6c3c6', s * .17, .2, .045, 1, 1, .5, h); });
    if (k.icing) { for (let n = -4; n <= 4; n++) ball(.026, '#ffffff', Math.sin(n * .3) * .2, .15 + Math.cos(n * .3) * .04 + (n % 2 ? .025 : 0), .13, h); }
    if (k.ears) [-1, 1].forEach(s => { const e = cone(.06, .2, tone, 0, 0, 0, h, 14); e.position.set(s * .31, .03, 0); e.rotation.z = -s * 1.25; });
    if (!k.fur0 && !k.ears) [-1, 1].forEach(s => oval(.05, tone, s * .245, 0, 0, .6, 1, .8, h));
    if (k.beard) (k.short ? [[0, -.17, .19, .075], [-.07, -.14, .19, .06], [.07, -.14, .19, .06]] : [[0, -.2, .15, .13], [-.12, -.14, .14, .1], [.12, -.14, .14, .1], [-.2, -.05, .08, .075], [.2, -.05, .08, .075], [0, -.31, .15, .09]]).forEach(([a, c, d, q]) => ball(q, k.beard, a, c, d, h));
    if (k.beard) [-1, 1].forEach(s => { const m = oval(.055, k.beard, s * .055, -.055, .25, 1.35, .6, .6, h); m.rotation.z = -s * .3; });
    if (k.bun || !k.fur0) { const c = k.bun || k.beard || hair[i], o = put(geo('mop', () => new T.SphereGeometry(.265, 28, 16, 0, 7, 0, 1.75)), mat(c), 0, .02, -.02, h); o.rotation.x = -.5; if (k.bun) ball(.12, c, 0, .28, -.05, h); if (long) { oval(.15, c, -.16, -.16, -.1, .8, 1.5, .8, h); oval(.15, c, .16, -.16, -.1, .8, 1.5, .8, h); oval(.2, c, 0, -.14, -.14, 1, 1.2, .6, h); } }
    if (k.glasses || glasses) { [-1, 1].forEach(s => put(geo('lens', () => new T.TorusGeometry(.058, .01, 8, 24)), mat(gold), s * .085, .03, .25, h)); box(.05, .012, .012, gold, 0, .03, .25, h); }
    if (shades) { [-1, 1].forEach(s => oval(.075, '#14171c', s * .088, .035, .232, 1.1, .8, .5, h)); box(.1, .02, .02, '#14171c', 0, .045, .25, h); }
    if (k.cap) { const c = group(0, .13, -.03, 0, h); c.rotation.set(-.14, 0, -.1); const band = put(geo('brim', () => new T.TorusGeometry(.225, .05, 12, 32)), mat(k.band || '#ffffff'), 0, 0, 0, c); band.rotation.x = Math.PI / 2; /* a soft cap that flops over */
      [[0, .06, .215], [.02, .15, .175], [.06, .235, .13], [.13, .295, .092], [.205, .3, .062]].forEach(([a, d, q]) => ball(q, k.cap, a, d, 0, c)); ball(.062, k.band ? gold : '#ffffff', .275, .255, 0, c); }
    if (k.shako) { cyl(.2, .215, .34, '#1c1d22', 0, .13, -.02, h); cyl(.222, .222, .045, gold, 0, .13, -.02, h); cyl(.207, .207, .03, gold, 0, .44, -.02, h); ball(.05, gold, 0, .32, .19, h); oval(.06, red, 0, .53, .06, .8, 1.5, .8, h); }
    if (k.bun) { const q = ball(.05, red, .1, .24, .1, h), v = oval(.06, '#23935a', .16, .23, .09, 1.2, .5, .7, h); q.castShadow = v.castShadow = false; }
    moving.push(t => { b.rotation.y = Math.sin(t * .7 + i * 2 + x) * .08; b.position.y = base + Math.sin(t * 1.5 + x * 3) * .008; h.rotation.y = look + Math.sin(t * .55 + x * 2) * .22; h.rotation.z = Math.sin(t * .8 + x) * .05; eyes.scale.y = (t + x * 1.7 + 60) % 3.7 < .12 ? .12 : 1; });
    return g;
  };
  const screen = (x, y, z, ry, p) => { const g = group(x, y, z, ry, p); cyl(.13, .13, .02, '#d5dade', 0, 0, 0, g); box(.04, .16, .04, '#d5dade', 0, 0, 0, g); box(.82, .54, .05, '#23282d', 0, .14, 0, g, .02); face(.76, .47, screenTex, 0, .41, .031, g, .75); };
  const desk = (x, y, z, ry = 0, p, top = '#fbfbfa') => { const g = group(x, y, z, ry, p); box(1.7, .06, .75, top, 0, .7, 0, g, .025); [[-.75, -.28], [.75, -.28], [-.75, .28], [.75, .28]].forEach(([a, b]) => box(.05, .7, .05, '#9aa4ab', a, 0, b, g)); return g; };
  const plant = (x, y, z, s = 1, p) => { const g = group(x, y, z, x, p); g.scale.setScalar(s); cyl(.17, .13, .28, '#e9ecec', 0, 0, 0, g); [[0, .62, 0, .24], [.15, .48, .06, .18], [-.15, .5, .02, .19], [.02, .85, -.03, .17]].forEach(([a, b, c, r]) => ball(r, '#3f8f5b', a, b, c, g)); };
  const lounge = (x, y, z, c, ry = 0, s = 1) => { const g = group(x, y, z, ry); g.scale.setScalar(s); box(.78, .2, .68, c, 0, .28, .03, g, .09); const k = box(.74, .74, .18, c, 0, .4, -.27, g, .085); k.rotation.x = -.2; [-1, 1].forEach(i => { const a = box(.15, .32, .6, c, i * .37, .32, 0, g, .07); a.rotation.z = -i * .14; [-1, 1].forEach(j => { const l = cyl(.022, .016, .3, '#6b4a30', i * .27, 0, j * .22, g, 10); l.rotation.set(j * .16, 0, -i * .16); }); }); };
  const pendant = (x, y, z, c = '#2f3b46') => { cyl(.008, .008, .4, '#444', x, y - .4, z, scene, 6); cyl(.05, .2, .16, c, x, y - .54, z, scene); ball(.075, '#fff3d6', x, y - .55, z, scene, lampOn); };
  const lampOn = { emissive: '#ffcf87', emissiveIntensity: 1 };

  /* Agents look the way they do in the product: hexagonal badges */
  const agent = (letters, c, x, y, z) => {
    const g = live(group(x, y, z)), h = put(new T.CylinderGeometry(.33, .33, .1, 6), mat(c, { emissive: c, emissiveIntensity: .25 }), 0, 0, 0, g); h.rotation.set(Math.PI / 2, 0, 0);
    const r = put(new T.CylinderGeometry(.39, .39, .06, 6), mat('#fff'), 0, 0, -.03, g); r.rotation.x = Math.PI / 2;
    face(.44, .44, picture(128, 128, q => { q.fillStyle = '#fff'; q.font = `600 62px ${sans}`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(letters, 64, 68); }), 0, 0, .056, g, .8);
    hat(0, .31, 0, 1.05, g);
    moving.push(t => { g.position.y = y + Math.sin(t * 1.3 + x) * .05; g.rotation.y = Math.sin(t * .8 + x) * .22; });
  };
  const paper = (x, y, z, lift, phase, w = .3, h = .4) => { const o = live(group(x, y, z)); box(w, .012, h, '#ffffff', 0, 0, 0, o); [0, 1, 2].forEach(i => box(w * .7, .004, .02, '#8fa3ad', 0, .006, -h * .28 + i * .09, o)); moving.push(t => { const k = (t * .22 + phase) % 1; o.position.set(x + (1 - k) * lift[0], y + (1 - k) ** 2 * lift[1], z + (1 - k) * lift[2]); o.rotation.set((1 - k) * 1.1, (1 - k) * 2, 0); }); };

  /* ---------- building ---------- */
  const W = 4, HT = 2.5, D = 3.6, X = [-4.1, 0, 4.1], F1 = 0, F2 = 2.62, B = -2.42;
  const room = (x, y, wall, floor, w = W, h = HT) => { box(w, .06, D, floor, x, y, 0); box(w, h, .06, wall, x, y, -D / 2 + .03); };
  room(X[0], F2, '#0f6d78', '#b98a5e'); room(X[1], F2, '#bcd9f5', '#d8b48c'); room(X[2], F2, '#f4cdb5', '#c79a70');
  room(X[0], F1, '#f7f3ec', '#e2dcd2'); room(X[1], F1, '#cfd6de', '#a9b1b8'); room(X[2], F1, '#f3c655', '#b5b9bb'); room(0, B, '#22304f', '#3a4763', 12.2, 2.3);
  [-6.15, -2.05, 2.05, 6.15].forEach(x => box(.1, 5.2, D, '#fdfdfc', x, 0, 0));
  box(12.4, .12, D, '#fdfdfc', 0, F2 - .12, 0); box(12.6, .14, D + .1, '#fdfdfc', 0, F2 + HT, 0); box(12.4, .12, D, '#fdfdfc', 0, -.12, 0);
  /* sides light the interior walls; ground is cut through at the same plane as the building */
  box(5.6, 2.7, 7.2, '#bf9a75', -9, -2.82, -1.7); box(5.6, 2.7, 7.2, '#bf9a75', 9, -2.82, -1.7); box(12.4, 2.7, 3.5, '#bf9a75', 0, -2.82, -3.55); box(12.4, .3, D, '#bf9a75', 0, -2.74, 0);
  box(5.6, .12, 7.2, snow, -9, -.12, -1.7); box(5.6, .12, 7.2, '#aab2b8', 9, -.12, -1.7); box(12.4, .12, 3.5, snow, 0, -.12, -3.55);

  /* roof */
  const top = F2 + HT + .14;
  [-4.95, -.55].forEach(x => { const g = group(x, top, -.4); const s = box(1.25, .05, 1.7, '#1f3f78', 0, .32, 0, g, 0); s.rotation.x = .36; box(.05, .5, .05, '#8b959c', 0, 0, -.6, g); });
  const sign = face(4.4, 1.1, picture(880, 220, g => { g.fillStyle = '#fff'; g.font = `600 170px ${sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('cronus', 440, 105); }), 3.3, top + .68, .9, scene, .02); sign.material.color.set('#0b4f58'); [1.7, 4.9].forEach(x => box(.05, .5, .05, '#0b4f58', x, top, .86));

  /* Business Experts MEA: a board on the roof and a billboard by the road. Unlit material, so the brand colours stay exact, day and night */
  const logoTex = new T.Texture(); logoTex.colorSpace = T.SRGBColorSpace; logoTex.anisotropy = 8;
  const logo = new Image(); logo.onload = () => { logoTex.image = logo; logoTex.needsUpdate = true; wake(); }; 
  const board = (x, y, z, w, post, ry = 0) => { const h = w * .66, g = group(x, y, z, ry); [-.32, .32].forEach(k => box(.09, post + .1, .09, '#5d6a72', k * w, 0, -.08, g)); box(w + .2, h + .2, .1, '#ffffff', 0, post, 0, g); const f = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: logoTex, toneMapped: false })); f.position.set(0, post + h / 2 + .1, .056); f.userData.live = true; g.add(f); box(w + .3, .15, .26, snow, 0, post + h + .17, 0, g, .07); };
  board(-2.85, top, .7, 1.75, .12); board(10.1, 0, -2.5, 4, 2.4, -.1);

  /* Clocks: one small display, drawn once and hung in every room, always showing the time of the story */
  const clockCanvas = document.createElement('canvas'); clockCanvas.width = 288; clockCanvas.height = 112;
  const clockTex = new T.CanvasTexture(clockCanvas); clockTex.colorSpace = T.SRGBColorSpace; clockTex.anisotropy = 8;
  const clockMat = new T.MeshBasicMaterial({ map: clockTex, toneMapped: false }), segs = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
  let shown = -1;
  const setClock = mins => {
    if (mins === shown) return; shown = mins;
    const g = clockCanvas.getContext('2d'), t = 11, W = 40, H = 76, bar = { a: [0, 0, W, t], g: [0, H / 2 - t / 2, W, t], d: [0, H - t, W, t], f: [0, 0, t, H / 2], b: [W - t, 0, t, H / 2], e: [0, H / 2, t, H / 2], c: [W - t, H / 2, t, H / 2] };
    g.fillStyle = '#0c1214'; g.fillRect(0, 0, 288, 112);
    const s = String(Math.floor(mins / 60)).padStart(2, '0') + String(mins % 60).padStart(2, '0');
    [...s].forEach((n, i) => { const x = [24, 80, 168, 224][i]; for (const k in bar) { g.fillStyle = segs[n].includes(k) ? '#ffc94d' : '#1a2326'; const [a, b, c, d] = bar[k]; g.fillRect(x + a, 18 + b, c, d); } });
    g.fillStyle = '#ffc94d'; g.fillRect(138, 40, 11, 11); g.fillRect(138, 64, 11, 11); clockTex.needsUpdate = true;
  };
  const clock = (x, y, z = -1.68, s = 1) => { const g = group(x, y, z); g.scale.setScalar(s); box(1.06, .46, .08, '#20282b', 0, -.23, 0, g, .03); const f = new T.Mesh(geo('clock', () => new T.PlaneGeometry(.98, .381)), clockMat); f.position.z = .046; g.add(f); };
  clock(X[0] + 1.2, F2 + 1.9); clock(1.35, F2 + 1.95); clock(X[2] - 1.35, F2 + 1.95); clock(X[0] + .02, 1.87, -1.45, .9); clock(-1.2, 1.78, -1.62); clock(X[2] + .95, 2.2, -1.62, .9); clock(-1.05, B + 1.5, -1.6, 1.1);

  /* Outside there is no wall to hang one on, so somebody just knows */
  const thought = new T.Mesh(new T.PlaneGeometry(2.3, 1.72), new T.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false, map: picture(512, 384, g => {
    const puffs = [[120, 150, 78], [205, 100, 88], [310, 96, 90], [392, 150, 80], [320, 200, 84], [205, 204, 84]];
    const blob = (d, c) => { g.fillStyle = c; puffs.forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r + d, 0, 7); g.fill(); }); [[376, 306, 24], [424, 350, 13]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r + d, 0, 7); g.fill(); }); };
    blob(5, '#16191b'); blob(0, '#fff'); g.fillStyle = '#16191b'; g.font = `600 72px ${sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('It’s 1 pm!', 256, 152);
  }) })); thought.position.set(-10.15, 2.5, 1.5); thought.renderOrder = 5; scene.add(thought);

  /* sales office */
  { const y = F2 + .06, d = desk(-.75, y, .1, 0); screen(-.2, .76, -.1, 0, d); person(-1.05, y, .72, 1, 'elfred', { sit: true, ry: 2.2, look: -.75, long: true }); box(.5, .08, .46, '#46546b', -1.05, y + .34, .72, scene, .04); cyl(.03, .03, .34, '#46546b', -1.05, y, .72);
    const e = desk(1, y, -.75, 0); screen(0, .76, -.1, 0, e); person(1.3, y, .4, 3, 'reindeer', { ry: -.45 }); plant(-1.65, y, -1.2, 1.2); pendant(-.6, F2 + HT, .2);
    face(1.5, .8, picture(300, 160, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 160); ['#0078d4', '#2b9bd6', '#0f8a93', '#53b9a4'].forEach((c, i) => { g.fillStyle = c; g.fillRect(28 + i * 64, 130 - [44, 70, 60, 100][i], 40, [44, 70, 60, 100][i]); }); }), -.6, y + 1.5, -1.73);
    agent('SO', '#0b8a95', .35, y + 1.55, .35); paper(-1.25, y + .78, .12, [-1.4, 1.2, .8], 0); }

  /* accounts */
  { const y = F2 + .06, x = X[2], d = desk(x - .5, y, .1, 0); screen(.35, .76, -.1, 0, d); person(x - .3, y, .75, 4, 'elf', { sit: true, ry: -2.2, look: .75, glasses: true }); box(.5, .08, .46, '#46546b', x - .3, y + .34, .75, scene, .04); cyl(.03, .03, .34, '#46546b', x - .3, y, .75);
    [0, 1, 2].forEach(i => { box(.62, 1.5, .5, '#fbfbfa', x + .3 + i * .66, y, -1.45, scene, .02); [0, 1, 2, 3].forEach(j => box(.2, .03, .03, '#9aa4ab', x + .3 + i * .66, y + .22 + j * .36, -1.18)); });
    [0, 1, 2, 3, 4, 5].forEach(i => box(.32, .035, .42, i % 2 ? '#ffffff' : '#eef1f2', x - 1.1 + (i % 3) * .02, y + .76 + i * .035, .1)); fir(x + 1.45, y, .55, .7, 'indoor'); gift(x + 1.05, y, .95, .26, gold, red, scene, .3); wreath(x + .35, y + 1.95, -1.68, .9); pendant(x - .4, F2 + HT, .1, '#c7502f');
    agent('PA', '#0b8a95', x + .55, y + 1.5, .3); paper(x - 1.1, y + 1, .1, [-.3, 1.1, 1.2], .3); }

  /* director */
  { const y = F2 + .06, x = X[0], d = desk(x + .2, y, -.1, 0, scene, '#8a5a38'); screen(-.45, .76, -.05, .25, d); person(x + .55, y, -.8, 1, 'santa', { ry: -.1 }); lounge(x - 1.3, y, .6, '#d9733f', .9, .95); fir(x + 1.5, y, -1.05, .78, 'indoor'); gift(x + 1.1, y, -.65, .26, red, gold, scene, .4); gift(x + 1.62, y, -.4, .32, '#2b7cd3', '#ffffff', scene, -.3); wreath(x + .3, y + 1.75, -1.68, 1); pendant(x + .2, F2 + HT, .1, '#e3b04b');
    box(1.3, .8, .05, '#e3b04b', x - .9, y + 1.15, -1.72); face(1.16, .66, picture(232, 132, g => { g.fillStyle = '#f4ead9'; g.fillRect(0, 0, 232, 132); g.fillStyle = '#e57b4a'; g.beginPath(); g.arc(150, 62, 34, 0, 7); g.fill(); g.fillStyle = '#17616b'; g.beginPath(); g.moveTo(0, 132); g.quadraticCurveTo(70, 40, 232, 112); g.lineTo(232, 132); g.fill(); }), x - .9, y + 1.55, -1.68); }

  /* shop: the TOKYO guest chair in its four colours */
  { const y = .06, x = X[0]; [['#e8d9bd', -1.35], ['#6a4028', -.45], ['#c3c7cb', .45], ['#5c6b45', 1.35]].forEach(([c, dx], i) => { cyl(.52, .52, .1, '#ffffff', x + dx, y, i % 2 ? -.35 : .45); lounge(x + dx, y + .1, i % 2 ? -.35 : .45, c, .25 - i * .16); });
    box(3.4, .06, .4, '#c79a70', x, y + 1.5, -1.5); [-1.45, -1.15, -.85, .85, 1.15, 1.45].forEach((dx, i) => cyl(.09 + i % 2 * .04, .11, .26 + i % 3 * .1, ['#0f8a93', '#d9733f', '#f0c34e', '#2b7cd3', '#e8d9bd', '#c7502f'][i], x + dx, y + 1.56, -1.5)); person(x + .05, y, 1.1, 4, 'claus', { ry: .35 }); pendant(x - 1.35, HT, .3, '#0f6d78'); pendant(x + 1.2, HT, .3, '#0f6d78'); }

  /* workshop */
  { const y = .06; box(2.7, .12, .7, '#2f3b46', -.35, y + .62, .3, scene, .04); [-1.5, -.35, .8].forEach(x => box(.09, .62, .5, '#77828a', x, y, .3)); [0, 1, 2].forEach(i => { const s = live(group(0, y + .74, .3)); gift(0, 0, 0, .36, [red, pine, '#2b7cd3'][i], [gold, '#ffffff', gold][i], s); moving.push(t => { s.position.x = -1.55 + ((t * .16 + i / 3) % 1) * 2.4; }); });
    box(.8, 1.3, .8, '#0f8a93', 1.35, y, -.1, scene, .07); box(.5, .3, .04, '#d7f0f1', 1.35, y + .8, .31, scene, 0, { emissive: '#7fe3e0', emissiveIntensity: .5 }); const arm = live(group(1.35, y + 1.3, -.1)); cyl(.12, .16, .2, '#f0b429', 0, 0, 0, arm); const u = box(.12, .62, .12, '#f0b429', 0, .15, 0, arm, .04); u.rotation.z = .3; const f = box(.7, .1, .1, '#f0b429', -.42, .68, 0, arm, .04); f.rotation.z = .25; moving.push(t => { arm.rotation.y = Math.sin(t * .9) * .5 - .4; });
    person(-.9, y, -.6, 0, 'nutcracker', { ry: .1 }); box(2.4, .9, .05, '#8794a0', -.7, y + 1.2, -1.72); [3, 4, 5].forEach(i => box(.07, .4 + i % 3 * .1, .05, ['#c7502f', '#fbfbfa', '#f0b429'][i % 3], -1.7 + i * .38, y + 1.4, -1.67)); pendant(-.5, HT, .2, '#f0b429'); }

  /* warehouse and quality bench, coffee beans on the scale */
  { const y = .06, x = X[2]; [-1.55, 0, 1.55].forEach(dx => box(.06, 2, .06, '#1f5fa8', x + dx, y, -1.2)); [.1, .8, 1.5].forEach((h, j) => { box(3.2, .05, .7, '#d9733f', x, y + h, -1.35); [0, 1, 2, 3, 4].forEach(i => { if ((i + j) % 4 === 1) gift(x - 1.25 + i * .62, y + h + .05, -1.3, .44, [red, pine, '#2b7cd3', gold, red][i], ['#ffffff', gold, '#ffffff', red, gold][i]); else if ((i + j) % 4 !== 3) box(.46, .3 + (i + j) % 3 * .08, .46, ['#c99b66', '#b98a5e', '#d8b48c'][(i + j) % 3], x - 1.25 + i * .62, y + h + .05, -1.3, scene, .02); }); });
    const d = desk(x - .4, y, .55, 0); cyl(.3, .24, .06, '#dfe5e8', -.35, .76, 0, d); const beans = new T.InstancedMesh(new T.SphereGeometry(.035, 8, 6), mat('#4a2a18'), 130), M = new T.Matrix4(); for (let i = 0; i < 130; i++) { const a = i * 2.4, r = Math.sqrt(i / 130) * .24; M.makeScale(1, .7, 1.35); M.setPosition(-.35 + Math.cos(a) * r, .83 + (.24 - r) * .45, Math.sin(a) * r); beans.setMatrixAt(i, M); } d.add(beans); screen(.42, .76, 0, -.3, d);
    person(x - .75, y, -.15, 1, 'ginger', { ry: .1 }); [[1.1, .75], [1.5, .4], [1.32, 1.1]].forEach(([dx, z], i) => { const s = box(.44, .6, .36, ['#c9a877', '#d6b98c', '#bd9a68'][i], x + dx, y, z, scene, .13); s.rotation.y = i; }); pendant(x - .3, HT, .3, '#1f5fa8'); }

  /* server room */
  const leds = [];
  { const y = B + .06; [-5, -4.1, -3.2, -2.3].forEach((x, k) => { box(.74, 1.75, .8, '#11192c', x, y, -.9, scene, .04); [0, 1, 2, 3, 4, 5, 6].forEach(i => { box(.6, .15, .03, '#2b3a5c', x, y + .16 + i * .22, -.49); [0, 1].forEach(j => { const m = new T.MeshLambertMaterial({ color: '#0b3b40', emissive: (i + j) % 2 ? '#ff4a4a' : '#3dff8a', emissiveIntensity: 1 }), l = put(geo('led', () => new T.BoxGeometry(.06, .035, .02)), m, x - .2 + j * .12, y + .24 + i * .22, -.465); l.castShadow = false; leds.push([m, k * 3 + i * 1.7 + j]); }); }); });
    const d = desk(.3, y, .1, 0); screen(-.45, .76, -.05, .15, d); screen(.45, .76, -.05, -.15, d); person(-.95, y, .8, 2, 'penguin', { ry: .5 }); [2.3, 3.4, 4.5].forEach((x, i) => { cyl(.42, .42, .42, '#1fa39a', x, y, -.6, scene, 32); cyl(.42, .42, .42, '#2ec4b0', x, y + .5, -.6, scene, 32); if (i < 2) cyl(.42, .42, .42, '#7fe0cf', x, y + 1, -.6, scene, 32); }); pendant(.3, B + 2.3, .2, '#7fe0cf'); }

  /* outside: café table, trees, delivery truck */
  { const x = -8.3; cyl(.5, .5, .05, '#fff', x, .72, .7); cyl(.04, .04, .72, '#8b959c', x, 0, .7); cyl(.028, .028, 2.3, '#d8b48c', x, .4, .7, scene, 8); put(new T.ConeGeometry(1.25, .5, 8), mat(red), x, 2.55, .7); cone(.8, .32, snow, x, 2.52, .7, scene, 8); [-1, 1].forEach(s => { box(.44, .06, .44, '#fff', x + s * .85, .42, .7, scene, .025); cyl(.03, .1, .42, '#8b959c', x + s * .85, 0, .7); }); person(x - .85, .04, .7, 2, 'bear', { sit: true, ry: 1.05 }); person(x + .85, .04, .7, 3, 'elf', { sit: true, ry: -1.05, long: true });
    [-.2, .2].forEach(s => cyl(.06, .05, .11, '#fff', x + s, .77, .8)); cyl(.15, .15, .02, '#e9ecec', x, .77, .55); agent('EX', '#0b8a95', x + .05, 1.55, 1.2); paper(x + .1, .8, .95, [.2, 1, .5], .5, .16, .34);
    fir(-10.7, 0, -.7, 1.45); fir(-10.1, 0, -3.3, 1.9); fir(-7.35, 0, -2.6, 2.35, 'outdoor'); [[-6.75, -1.1, .42, red, gold], [-7.9, -.95, .5, '#2b7cd3', '#ffffff'], [-7.3, -.6, .34, gold, red]].forEach(([a, z, k, c, d], i) => gift(a, 0, z, k, c, d, scene, i));
    const t = group(9, 0, .2); box(2.6, 1.6, 1.45, '#ffffff', -.35, .42, 0, t, .06); box(.95, 1.15, 1.4, '#0f8a93', 1.5, .3, 0, t, .14); box(.5, .42, 1.42, '#23343f', 1.68, .92, 0, t, .05); [-1.1, 1.35].forEach(a => { const w = put(new T.CylinderGeometry(.3, .3, 1.5, 28), mat('#22282d'), a, .3, 0, t); w.rotation.x = Math.PI / 2; const c = put(new T.CylinderGeometry(.14, .14, 1.52, 20), mat('#cfd6da'), a, .3, 0, t); c.rotation.x = Math.PI / 2; }); face(1.9, .55, picture(380, 110, g => { g.fillStyle = '#0b4f58'; g.font = `600 84px ${sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('cronus', 190, 52); }), -.35, 1.25, .735, t);
    /* the truck is dressed as a reindeer */
    box(2.6, .12, 1.45, snow, -.35, 1.97, 0, t, .06); ball(.14, '#e3202f', 2.03, .78, 0, t, { emissive: '#ff1a1a', emissiveIntensity: .5 }); [-1, 1].forEach(k => { const a = group(1.45, 1.42, k * .4, 0, t); a.rotation.x = k * .3; box(.07, .62, .07, '#7c5a3e', 0, 0, 0, a, .03); [[.2, .7], [.38, -.7]].forEach(([yy, q]) => { const m = box(.06, .32, .06, '#7c5a3e', -Math.sin(q) * .14, yy, 0, a, .025); m.rotation.z = q; }); }); }

  /* ---------- Christmas outside ---------- */
  box(12.6, .13, D + .06, snow, 0, top - .02, 0, scene, .06);
  for (let i = 0; i < 44; i++) { const c = cone(.035, .12 + (i * 7 % 5) * .045, '#dff1fb', -6.1 + i * .284, 0, D / 2 + .07, scene, 8); c.rotation.x = Math.PI; c.position.y = top - .14 - c.geometry.parameters.height / 2; }
  [[-9.9, 1.35, .7], [-6.9, 1.5, .5], [7, -1, .8], [8.3, -3.6, 1.1], [11, 1.4, .6]].forEach(([x, z, k]) => { const b = ball(1, snow, x, -.02, z); b.scale.set(k, k * .22, k * .55); });
  [-6.1, -4.1, -2.05, 0, 2.05, 4.1].forEach(x => [F2 + HT + .1, F2 - .02, -.02].forEach(y => garland(x, x + 2.05, y, D / 2 + .1)));
  { const g = group(-6.75, 0, .75, .35); g.scale.setScalar(.85); ball(.4, snow, 0, .34, 0, g); ball(.29, snow, 0, .88, 0, g); ball(.21, snow, 0, 1.28, 0, g); cyl(.24, .24, .08, red, 0, 1.06, 0, g); box(.1, .34, .05, red, .12, .78, .26, g, .02); const n = cone(.04, .24, '#f08a24', 0, 1.16, .3, g, 10); n.rotation.x = Math.PI / 2; [-1, 1].forEach(k => { ball(.026, '#16191b', k * .08, 1.34, .19, g); const a = box(.035, .5, .035, '#7c5a3e', k * .44, .8, 0, g); a.rotation.z = -k * 1; }); [.8, .95].forEach(y => ball(.03, '#16191b', 0, y, .285, g)); cyl(.26, .26, .03, '#16191b', 0, 1.42, 0, g); cyl(.16, .17, .26, '#16191b', 0, 1.44, 0, g); }

  /* Santa's sleigh crosses the sky behind the roof */
  const sleigh = live(group(0, 7.1, -2.6)); sleigh.scale.setScalar(.62);
  { box(1.5, .5, .8, red, 0, .25, 0, sleigh, .16); box(.3, .75, .8, red, -.66, .4, 0, sleigh, .12); box(.18, .5, .78, red, .72, .45, 0, sleigh, .08); box(1.54, .07, .84, gold, 0, .7, 0, sleigh, .03);
    [-1, 1].forEach(k => { box(1.9, .06, .06, gold, .1, 0, k * .32, sleigh, .02); const c = box(.06, .4, .06, gold, 1.08, .02, k * .32, sleigh, .02); c.rotation.z = -.4; [-.45, .45].forEach(x => box(.05, .28, .05, gold, x, .02, k * .32, sleigh)); });
    const sack = ball(.42, '#8a5a38', -.38, 1.02, 0, sleigh); sack.scale.y = 1.15; gift(-.5, 1.38, .1, .28, pine, gold, sleigh, .4); gift(-.15, 1.3, -.15, .24, '#2b7cd3', '#ffffff', sleigh);
    const sb = group(.3, .75, 0, 0, sleigh); put(geo('body', () => new T.CapsuleGeometry(.2, .3, 6, 18)), mat(red), 0, .28, 0, sb).scale.set(1.25, 1, 1.25); cyl(.255, .255, .07, '#16191b', 0, .16, 0, sb); ball(.185, skin[1], 0, .8, 0, sb); ball(.16, '#ffffff', .09, .69, 0, sb); hat(0, .91, 0, 1, sb); [-1, 1].forEach(k => { const a = box(.42, .11, .11, red, .24, .4, k * .24, sb, .05); a.rotation.z = -.1; });
    [0, 1, 2].forEach(i => { const x = 2.2 + i * 1.25, d = live(group(x, .35, 0, 0, sleigh)), c = '#9a6a43'; box(.8, .36, .34, c, 0, .3, 0, d, .14); const n = box(.18, .5, .2, c, .38, .5, 0, d, .08); n.rotation.z = -.45; box(.36, .22, .22, c, .6, .9, 0, d, .09); ball(.06, '#ffffff', -.42, .55, 0, d); box(.1, .38, .36, red, .18, .29, 0, d, .03);
      ball(i === 2 ? .075 : .045, i === 2 ? '#ff2a2a' : '#2b1d14', .79, 1, 0, d, i === 2 ? { emissive: '#ff1a1a', emissiveIntensity: .9 } : undefined);
      [[.28, .9], [-.28, -.9]].forEach(([lx, q]) => [-1, 1].forEach(k => { const l = box(.075, .42, .075, c, lx + q * .14, .02, k * .1, d, .03); l.rotation.z = q * .75; }));
      [-1, 1].forEach(k => { const a = box(.035, .38, .035, '#5d4026', .5, 1.08, k * .11, d); a.rotation.set(k * .35, 0, .3); const e = box(.03, .2, .03, '#5d4026', .52, 1.24, k * .17, d); e.rotation.z = -.8; });
      moving.push(t => { d.position.y = .35 + Math.sin(t * 5 - i * 1.1) * .07; d.rotation.z = Math.sin(t * 5 - i * 1.1 + 1) * .07; }); });
    [-.2, .2].forEach(z => box(4.2, .025, .025, '#5d4026', 2.7, .95, z, sleigh));
    moving.push(t => { sleigh.position.x = -21 + (t * 1.7 + 17.5) % 42; sleigh.position.y = 7.05 + Math.sin(t * .9) * .16; sleigh.rotation.z = Math.cos(t * .9) * .05; }); }

  /* Snow falls outdoors only: over the roof it stops at the roof, so the rooms stay dry */
  const flakes = 1100, fall = new Float32Array(flakes * 3), seed = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const drift = Array.from({ length: flakes }, (_, i) => { const x = seed(i) * 36 - 18, z = seed(i + 5000) * 11 - 8, over = Math.abs(x) < 6.7 && z > -2.2; return [x, z, over ? 5.4 : 0, .5 + seed(i + 9000) * .6, seed(i + 13000) * 12]; });
  const flakeGeo = new T.BufferGeometry(); flakeGeo.setAttribute('position', new T.BufferAttribute(fall, 3));
  const flurry = new T.Points(flakeGeo, new T.PointsMaterial({ size: .17, transparent: true, depthWrite: false, toneMapped: false, map: picture(32, 32, g => { const q = g.createRadialGradient(16, 16, 2, 16, 16, 15); q.addColorStop(0, '#fff'); q.addColorStop(.6, '#fff'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); }) }));
  flurry.frustumCulled = false; scene.add(flurry);
  moving.push(t => { drift.forEach(([x, z, floor, v, o], i) => { const H = 11 - floor; fall[i * 3] = floor ? x : x + Math.sin(t * .6 + o) * .25; fall[i * 3 + 1] = floor + H - (t * v + o) % H; fall[i * 3 + 2] = z; }); flakeGeo.attributes.position.needsUpdate = true; });

  /* All fairy lights are one instanced mesh, twinkling by colour */
  const fairy = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), bulbs.length), hue = hues.map(c => new T.Color(c)), dim = new T.Color();
  { const m = new T.Matrix4(); bulbs.forEach(([x, y, z, k], i) => { m.makeScale(k, k * 1.25, k); m.setPosition(x, y, z); fairy.setMatrixAt(i, m); fairy.setColorAt(i, hue[i % 5]); }); fairy.frustumCulled = false; scene.add(fairy); }
  moving.push(t => { bulbs.forEach((_, i) => fairy.setColorAt(i, dim.copy(hue[i % 5]).multiplyScalar(.72 + .28 * Math.sin(t * 2.4 + i * 2.1)))); fairy.instanceColor.needsUpdate = true; });

  /* Fold every plain part into one mesh per moving thing, plus one for the building: hundreds of draws become a few dozen */
  const bake = root => {
    root.updateWorldMatrix(true, true);
    const inv = root.matrixWorld.clone().invert(), parts = [];
    const walk = o => o.children.forEach(c => { if (c.userData.live) return; if (c.isMesh && !c.isInstancedMesh && !c.children.length && !c.material.map && !c.material.emissive.getHex()) parts.push(c); else walk(c); });
    walk(root); if (!parts.length) return;
    const gs = parts.map(m => { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); return g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); });
    const total = gs.reduce((n, g) => n + g.attributes.position.count, 0), P = new Float32Array(total * 3), N = new Float32Array(total * 3), C = new Float32Array(total * 3); let at = 0;
    gs.forEach((g, i) => { const c = parts[i].material.color, n = g.attributes.position.count; P.set(g.attributes.position.array, at * 3); N.set(g.attributes.normal.array, at * 3); for (let k = at; k < at + n; k++) C.set([c.r, c.g, c.b], k * 3); at += n; g.dispose(); parts[i].removeFromParent(); });
    const G = new T.BufferGeometry(); [['position', P], ['normal', N], ['color', C]].forEach(([k, a]) => G.setAttribute(k, new T.BufferAttribute(a, 3)));
    const m = new T.Mesh(G, root.userData.toy ? bake.toy ||= new T.MeshPhongMaterial({ vertexColors: true, shininess: 38, specular: 0x3a3a3a }) : bake.mat ||= new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; root.add(m);
  };
  [...staff, sleigh].forEach(g => g.traverse(o => { o.userData.toy = true; }));
  [...alive, scene].forEach(bake); sleigh.traverse(o => { o.castShadow = false; });

  /* ---------- light through the day ---------- */
  const hemi = new T.HemisphereLight(0xffffff, 0xe6dfe4, 1), sun = new T.DirectionalLight(0xffffff, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 11, bottom: -9, near: 1, far: 60 }); scene.add(hemi, sun);
  /* one lamp for the server room, one that follows the room being shown */
  const [cellar, lamp] = [9, 7].map(d => { const l = new T.PointLight(0xffd7a0, 1, d, 1.5); scene.add(l); return l; }); cellar.position.set(-.6, B + 1.7, 1.2); cellar.color.set(0xcfe4ff); cellar.intensity = 9;
  /* sky top, sky bottom, sun colour, sun strength, sun x, sun y, ambient, lamps */
  const light = [
    ['#7fa9d3', '#cfdff0', '#ffe0c4', 2.1, -11, 8, 1.35, 1.5], ['#7ba9d6', '#d3e2f1', '#ffe8d0', 2.3, -9, 9, 1.45, 1], ['#76a9da', '#d2e3f2', '#fff3e2', 2.5, -5, 12, 1.5, .6], ['#72a7da', '#d0e2f2', '#fff8ee', 2.6, -2, 13, 1.55, .5],
    ['#72a7da', '#d0e2f2', '#fffaf2', 2.6, 1, 13, 1.55, .5], ['#6ea4d9', '#cee1f2', '#fffaf2', 2.7, 3, 12, 1.55, .4], ['#769fcd', '#e3dbe0', '#ffeccb', 2.5, 6, 10, 1.45, .8], ['#6f86b8', '#f0bfa0', '#ffc58a', 2.4, 10, 7, 1.2, 1.8], ['#0c1938', '#2c3f74', '#8fa9e8', .7, 9, 9, .5, .5]
  ];
  /* camera target x, y, then distance, height above target, sideways offset */
  const view = [[0, 3.1, 37, 3.4, -3], [0, 4, 13, 1, -1.6], [4.1, 1.15, 12, 1.1, 1.8], [0, 1.2, 12.5, 1, -1.8], [4.1, 3.95, 13, .9, 1.6], [-8.5, 1.3, 13, 1, -2], [-4.1, 1.2, 12.5, 1.1, 1.6], [-4.1, 3.95, 13, .8, -1.6], [0, 1, 27, 2, 4]];
  const colour = [new T.Color(), new T.Color()];
  const mix = (a, b, k) => a + (b - a) * k;
  let w = 0, h = 0, phone = false, now = 0, seen = true, raf = 0, last = 0, slow = 0, ratio = Math.min(devicePixelRatio, 1.5), lit = -1, still = false, px = 0, py = 0, mx = 0, my = 0;
  const where = () => { /* which stop is centred, as a fraction */
    const line = phone ? innerHeight * .72 : innerHeight * .5; let p = 0;
    stops.forEach((s, i) => { const r = s.getBoundingClientRect(), n = stops[i + 1]?.getBoundingClientRect(); if (r.top <= line) { const edge = n ? n.top : Infinity, soft = innerHeight * (phone ? .2 : .5); p = i + (n ? Math.max(0, Math.min(1, 1 - (edge - line) / soft)) : 0); } });
    return p;
  };
  const hours = [480, 490, 570, 660, 705, 780, 870, 980, 1140];
  /* the opening shot: whatever the window's shape, the model fills the space between the words and the time bar */
  const start = { d: 37, y: 3.1 }, words = document.querySelector('.open'), bar = stage.querySelector('.ruler');
  const fit = () => {
    if (phone) { start.d = 0; start.y = 3.1; return; }
    const top0 = words.getBoundingClientRect().top, low = Math.max(...[...words.children].map(e => e.getBoundingClientRect().bottom)) - top0 + 14, high = h - bar.offsetHeight - 14;
    const k = Math.max(8, Math.min((high - low) / 11.2, w / 25)); start.d = h / (2 * Math.tan(Math.PI * 13 / 180) * k); start.y = 2.4 + ((low + high) / 2 - h / 2) / k;
  };
  const pose = p => {
    const i = Math.min(view.length - 1, Math.floor(p)), j = Math.min(view.length - 1, i + 1), k0 = p - i, k = k0 * k0 * (3 - 2 * k0);
    view[0][1] = start.y; const v = view[i].map((a, n) => mix(a, view[j][n], k)), L = [light[i], light[j]], pull = Math.sin(Math.PI * k) * 3.5;
    const narrow = phone ? Math.max(1, 1.42 / cam.aspect) * (p < .5 ? .95 : .92) : Math.max(1, 1.6 / cam.aspect);
    const far = n => n || phone ? view[n][2] * narrow : start.d, dist = mix(far(i), far(j), k) + (i && j < 8 ? pull * narrow : 0);
    const near = Math.round(p), clockAt = Math.abs(p - near) < .04 ? hours[near] : Math.round(mix(hours[i], hours[j], p - i)); setClock(clockAt);
    const pop = Math.max(0, Math.min(1, 1.6 - Math.abs(p - 5) * 3)); thought.visible = pop > 0; thought.scale.setScalar(Math.max(.01, pop));
    cam.position.set(v[0] + v[4] + px * .7, v[1] + v[3] - py * .35, dist); cam.lookAt(v[0], v[1], 0);
    flurry.material.size = .15 * Math.max(1, dist / 17);
    const shift = phone ? 0 : Math.min(1, p) * .2; cam.setViewOffset(w, h, -shift * w, 0, w, h);
    colour[0].set(L[0][0]).lerp(new T.Color(L[1][0]), k); colour[1].set(L[0][1]).lerp(new T.Color(L[1][1]), k);
    stage.style.background = `linear-gradient(#${colour[0].getHexString()},#${colour[1].getHexString()} 78%)`;
    sun.color.set(L[0][2]).lerp(new T.Color(L[1][2]), k); sun.intensity = mix(L[0][3], L[1][3], k); sun.position.set(mix(L[0][4], L[1][4], k), mix(L[0][5], L[1][5], k), 16); hemi.intensity = mix(L[0][6], L[1][6], k);
    const on = mix(L[0][7], L[1][7], k); lamp.position.set(v[0], v[1] + .6, 1.1); lamp.intensity = on * 1.6;
    staff.forEach(g => { g.visible = p < 7.55; }); sign.material.emissiveIntensity = Math.max(0, p - 7) * .95;
    document.querySelectorAll('.ruler a').forEach((a, n) => a.toggleAttribute('aria-current', n + 1 === Math.round(p)));
  };
  const frame = ms => {
    raf = 0; const t = calm.matches ? 2 : ms / 1000, goal = where(), gap = ms - last, dt = Math.min(gap, 250) / 1000; last = ms;
    /* drop resolution a step at a time if the computer cannot keep up, then hold still between scrolls */
    slow = gap > 26 && gap < 700 ? slow + (gap > 90 ? 3 : 1) : Math.max(0, slow - 1);
    if (slow > 24) { slow = 0; if (ratio > .8) { ratio = Math.max(.75, ratio * .75); gl.setPixelRatio(ratio); } else if (gap > 90) still = true; }
    now = calm.matches ? Math.round(goal) : Math.abs(goal - now) < .001 ? goal : now + (goal - now) * (1 - Math.exp(-dt * 6)); px += (mx - px) * .05; py += (my - py) * .05;
    moving.forEach(f => f(t)); leds.forEach(([m, s]) => { m.emissiveIntensity = Math.sin(t * 2.2 + s * 1.9) > -.3 ? 1.5 : .1; });
    pose(now); if (Math.abs(now - lit) > .02) { lit = now; gl.shadowMap.needsUpdate = true; } gl.render(scene, cam); if (seen && !document.hidden && !calm.matches && (!still || now !== goal)) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const size = () => { w = stage.clientWidth; h = stage.clientHeight; if (!w || !h) return; phone = innerWidth < 860; gl.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); fit(); wake(); };
  now = where(); size(); logo.src = LOGO; stage.prepend(gl.domElement);
  const ro = new ResizeObserver(size); ro.observe(stage); document.fonts?.ready.then(size);
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); io.observe(stage);
  addEventListener('scroll', wake, { passive: true }); document.addEventListener('visibilitychange', wake);
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  /* ---------- finale: Christmas night in Dubai. Built only when the reader gets near it ---------- */
  const night = document.getElementById('dubai'); let start2 = () => {};
  const buildNight = () => {
    const saved = [moving, staff, alive]; moving = []; staff = []; alive = [];
    let g2; try { g2 = new T.WebGLRenderer({ antialias: true, alpha: true }); } catch { night.classList.add('plain'); [moving, staff, alive] = saved; return; }
    let res = Math.min(devicePixelRatio, 1.5); g2.setPixelRatio(res); g2.toneMapping = T.NeutralToneMapping; g2.toneMappingExposure = 1.15; g2.shadowMap.enabled = true; g2.shadowMap.type = T.PCFSoftShadowMap; g2.shadowMap.autoUpdate = false;
    const fin = new T.Scene(), eye = new T.PerspectiveCamera(32, 1, 1, 220), city = group(0, 0, 0, 0, fin), beach = group(0, 0, 0, 0, fin), rnd = i => { const v = Math.sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); };
    const lamps = [], panes = [], bulb = (x, y, z, k, c) => lamps.push([x, y, z, k, c]);
    const egg = (rad, c, x, y, z, a, b, d, p) => { const o = ball(rad, c, x, y, z, p); o.scale.set(a, b, d); return o; };
    const rod = (rad, len, c, x, y, z, p, rz = 0, rx = 0) => { const o = put(geo(`rod${rad},${len}`, () => new T.CapsuleGeometry(rad, len, 5, 12)), mat(c), x, y, z, p); o.rotation.set(rx, 0, rz); return o; };
    const starShape = geo('bigstar', () => { const h = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, d = i % 2 ? .3 : .72; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } return new T.ExtrudeGeometry(h, { depth: .16, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }); });

    /* ---- the shore and the towers behind ---- */
    box(150, .12, 13.4, '#2a2f55', 0, -.06, -12.1, city);
    for (let i = 0; i < 46; i++) {
      const x = -34 + i * 1.5 + rnd(i) * .7, z = -11.5 - rnd(i + 60) * 5, tall = 2 + rnd(i + 120) ** 1.6 * 5.6, wide = .8 + rnd(i + 180) * .7; if (Math.abs(x) < 2.1) continue;
      box(wide, tall, wide, ['#2f3d6e', '#3a4a80', '#28345f', '#44528a'][i % 4], x, 0, z, city, i % 3 ? 0 : .12); if (i % 4 === 1) rod(.03, .7, '#8fa0cc', x, tall + .35, z, city);
      if (i % 5 === 2) hat(x, tall - .02, z, wide * 2.3, city);
      const cols = Math.floor(wide / .2), rows = Math.floor(tall / .27); for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) if (rnd(i * 97 + a * 13 + b * 7) > .52) panes.push([x + (a - (cols - 1) / 2) * .19, .2 + b * .27, z + wide / 2 + .012, rnd(i + a * 3 + b)]);
    }
    /* Burj Khalifa, dressed as the tallest Christmas tree in the world */
    const BZ = -8.5; { const g = group(0, 0, BZ, .3, city), blue = ['#9fb7da', '#86a2cc'];
      for (let i = 0; i < 11; i++) { const rad = 1.15 * (1 - i / 11.6); [0, 1, 2].forEach(n => { const hgt = .92 + ((i + n) % 3) * .22, a = n * 2.094; cyl(rad * .42, rad * .46, hgt, blue[(i + n) % 2], Math.cos(a) * rad * .62, i * .88, Math.sin(a) * rad * .62, g, 16); }); cyl(rad * .5 + .05, rad * .55 + .05, .9, '#b9cbe6', 0, i * .88, 0, g, 18); }
      cyl(.05, .13, 1.5, '#d5e0f0', 0, 9.6, 0, g, 12); cyl(.015, .05, 1.1, '#eef3fa', 0, 11.1, 0, g, 8);
      for (let i = 0; i < 330; i++) { const k = i / 330, a = k * 6.283 * 11, d = 1.72 * (1 - k) ** .85 + .12; bulb(Math.cos(a) * d, .25 + k * 10.6, BZ + Math.sin(a) * d, i % 9 ? .062 : .13, i % 9 ? -1 - k : i % 5); } }
    const topStar = put(starShape, new T.MeshLambertMaterial({ color: gold, emissive: '#ffb52e', emissiveIntensity: 1.1 }), 0, 12.55, BZ, city); topStar.name = 'star';
    /* Burj Al Arab, a sail with a Santa hat, on its own island */
    { const g = group(-13.4, 0, -4.5, .25, city); cyl(2.3, 2.6, .25, '#c9ad83', .9, -.05, 0, g);
      const sail = (k, dep, c, z) => { const h = new T.Shape(); h.moveTo(0, 0); h.lineTo(0, 6.6 * k); h.quadraticCurveTo(3.7 * k, 4.4 * k, 2.7 * k, 0); h.lineTo(0, 0); return put(new T.ExtrudeGeometry(h, { depth: dep, bevelEnabled: false, curveSegments: 20 }), mat(c), 0, .15, z, g); };
      sail(1, .7, '#eef3fa', -.35); sail(.86, .1, '#4fa3c7', .34); for (let i = 1; i < 7; i++) box(2.15 - i * .16, .045, .05, '#f7fafc', 1.2 - i * .08, i * .78, .46, g); rod(.07, 7.6, '#f7fafc', -.06, 3.9, 0, g); cyl(.62, .5, .1, '#dfe7f1', 1.55, 5.55, .1, g); hat(0, 7.55, 0, 3.1, g);
      for (let i = 0; i < 26; i++) { const k = i / 25, u = 1 - k, qx = 2 * u * k * 3.7 + k * k * 2.7, qy = u * u * 6.6 + 2 * u * k * 4.4; bulb(-13.4 + Math.cos(.25) * qx + .1, qy + .15, -4.5 - Math.sin(.25) * qx + .42, .07, i % 5); } }
    /* Ain Dubai, its cabins turned into baubles */
    { const g = group(-7, 0, -7, .2, city); [-1, 1].forEach(k => { rod(.09, 3.9, '#dfe6f2', k * .95, 1.75, .35, g, k * .5); rod(.09, 3.9, '#dfe6f2', k * .95, 1.75, -.35, g, k * .5); });
      const wheel = live(group(0, 3.55, 0, 0, g)); wheel.name = 'wheel'; [2.7, 2.45].forEach((q, i) => put(new T.TorusGeometry(q, i ? .035 : .075, 10, 64), mat('#f2f5fa'), 0, 0, 0, wheel)); cyl(.26, .26, .8, '#dfe6f2', 0, -.4, 0, wheel).rotation.x = Math.PI / 2;
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; const q = box(.03, 2.6, .03, '#c4cfe2', Math.sin(a) * -1.3, Math.cos(a) * 1.3 - 1.3, 0, wheel); q.rotation.z = a; put(geo('cabin', () => new T.SphereGeometry(.2, 18, 14)), mat(hues[i % 5], { emissive: hues[i % 5], emissiveIntensity: .55 }), Math.sin(a) * 2.9, Math.cos(a) * 2.9, 0, wheel); } }
    /* Museum of the Future: already a wreath, it only needed the bow */
    { const g = group(7.3, 0, -7, -.25, city); egg(1.9, '#2f7a52', 0, 0, 0, 1.2, .38, .8, g); const t = put(new T.TorusGeometry(1.32, .52, 20, 56), mat('#dde5ef'), 0, 2.35, 0, g); t.scale.set(1.28, 1, .85); t.rotation.z = .25;
      [-1, 1].forEach(k => { const b = egg(.42, red, k * .42, .98, .62, 1.25, .75, .5, g); b.rotation.z = -k * .35; }); ball(.18, '#e23a48', 0, .98, .78, g);
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, q = 1.32 + Math.sin(i * 2.4) * .26; const lx = Math.cos(a) * q * 1.28, ly = Math.sin(a) * q; bulb(7.3 + lx * Math.cos(.25) - .44 * Math.sin(.25), 2.35 + ly + lx * .2, -7 + .47 + lx * Math.sin(.25), .065, i % 5); } }
    /* Dubai Frame with a wreath hung in it */
    { const g = group(13.2, 0, -6.5, -.3, city), c = '#d9a93f'; [-1.75, 1.75].forEach(x => box(.6, 5.6, .5, c, x, 0, 0, g, .04)); box(4.1, .62, .5, c, 0, 5.3, 0, g, .04); box(4.1, .35, .5, c, 0, 0, 0, g, .04); wreath(0, 3.35, 0, 3.6, g); rod(.02, .9, red, 0, 4.8, 0, g); for (let i = 0; i < 9; i++) [-1.75, 1.75].forEach(x => bulb(13.2 + x * Math.cos(.3) - .27 * Math.sin(.3), .5 + i * .6, -6.5 + x * Math.sin(.3) + .29, .06, i % 5)); }
    /* a twisted tower, striped like a candy cane */
    for (let i = 0; i < 16; i++) { const q = box(1, .4, 1, i % 2 ? '#ffffff' : red, 3.9, i * .4, -9.6, city); q.rotation.y = i * .1; }

    /* ---- dhow with a cargo of presents ---- */
    { const g = live(group(0, 0, -.6, 0, city)); g.name = 'dhow'; g.scale.setScalar(1.05); const h = new T.Shape(); h.moveTo(-1.5, .75); h.quadraticCurveTo(-1.2, -.12, -.6, -.12); h.lineTo(.8, -.12); h.quadraticCurveTo(1.6, .1, 2.2, 1.05); h.quadraticCurveTo(.8, .42, -1.5, .75); put(new T.ExtrudeGeometry(h, { depth: .6, bevelEnabled: true, bevelSize: .08, bevelThickness: .12, bevelSegments: 3 }), mat('#8a5a38'), 0, 0, -.3, g); rod(.045, 2.6, '#6b4528', .1, 1.8, 0, g); const w = new T.Shape(); w.moveTo(-.95, .85); w.quadraticCurveTo(.1, 1.7, .55, 3.3); w.quadraticCurveTo(1.35, 1.9, 1.5, 1.05); w.quadraticCurveTo(.2, 1.15, -.95, .85); put(new T.ExtrudeGeometry(w, { depth: .04, bevelEnabled: false, curveSegments: 14 }), mat('#fff6e6'), 0, 0, .1, g); [[-.95, .42, red, gold], [-.5, .36, '#2b7cd3', '#ffffff'], [.85, .4, pine, gold]].forEach(([x, k, c, d], i) => gift(x, .5, 0, k, c, d, g, i)); }

    /* ---- the beach ---- */
    { const sand = new T.PlaneGeometry(130, 70, 130, 70); sand.rotateX(-Math.PI / 2); const a = sand.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i) + 38.6; const up = Math.min(1, Math.max(0, (z - 4.2 - Math.sin(x * .35) * .5) / 1.6)); a.setY(i, -.35 + up * .42 + (z > 10 ? Math.sin(x * .3 + z * .2) * .12 : 0)); a.setZ(i, z); } sand.computeVertexNormals(); put(sand, mat('#e9c48f'), 0, 0, 0, beach); }
    const line = ['elfred', 'reindeer', 'penguin', 'claus', 'santa', 'ginger', 'bear', 'nutcracker', 'elf'];
    line.forEach((as, i) => { const k = i - 4, g = group(k * 1.68, .07, 8.9 - Math.abs(k) * .16, 0, beach); g.scale.setScalar(as === 'santa' ? 1.95 : 1.68); person(0, 0, 0, i === 8 ? 3 : i === 7 ? 0 : i === 0 ? 2 : 1, as, { ry: -k * .06, wave: k < 0 ? -1 : 1, long: !i, shades: as === 'santa' || as === 'penguin', p: g }); });
    const camel = (x, y, z, s, p, ry, first, gallop) => { const g = live(group(x, y, z, ry, p)), c = '#c9955c'; g.scale.setScalar(s); egg(.42, c, 0, .95, 0, 1.35, .85, .8, g); egg(.27, '#b9834b', -.02, 1.3, 0, 1, 1.05, .8, g); rod(.11, .42, c, .62, 1.18, 0, g, -.75); rod(.1, .3, c, .83, 1.5, 0, g, -.1); egg(.19, c, .95, 1.78, 0, 1.35, .85, .8, g); egg(.12, '#dcb27c', 1.16, 1.72, 0, 1, .8, .9, g);
      [-1, 1].forEach(k => { ball(.035, '#15181c', 1.02, 1.84, k * .13, g); egg(.05, c, .78, 1.93, k * .1, .6, 1.2, .5, g); [[-.36, 1], [.36, -1]].forEach(([a, q]) => { rod(.065, .55, c, a - (gallop ? q * .16 : 0), .42, k * .18, g, gallop ? -q * .55 : 0); egg(.09, '#8a5f35', a - (gallop ? q * .34 : 0), .07, k * .18, 1.2, .6, 1, g); }); }); rod(.025, .3, '#8a5f35', -.62, .9, 0, g, -.3);
      const f = put(geo('camelscarf', () => new T.TorusGeometry(.13, .05, 10, 22)), mat(red), .8, 1.36, 0, g); f.rotation.x = Math.PI / 2; egg(.36, red, 0, 1.12, 0, 1.05, .72, 1, g); egg(.3, gold, 0, 1.2, 0, .9, .8, 1.13, g); hat(.9, 1.92, 0, .75, g); if (first) put(geo('s0.07', () => new T.SphereGeometry(.07, 24, 18)), mat('#ff2a2a', { emissive: '#ff1a1a', emissiveIntensity: 1 }), 1.29, 1.76, 0, g); return g; };
    camel(-10, .05, 7.2, 1.55, beach, -.35, true); camel(-12, .05, 5.9, 1.25, beach, -.2);
    { const g = group(9, .05, 8, -.2, beach), c = '#d9ae74'; g.scale.setScalar(1.45); ball(.42, c, 0, .36, 0, g); ball(.31, c, 0, .93, 0, g); ball(.23, c, 0, 1.36, 0, g); cyl(.24, .24, .08, red, 0, 1.12, 0, g); const n = cone(.04, .24, '#f08a24', 0, 1.24, .32, g, 10); n.rotation.x = Math.PI / 2; [-1, 1].forEach(k => { egg(.07, '#14171c', k * .085, 1.41, .2, 1.1, .8, .5, g); rod(.02, .5, '#6b4528', k * .45, 1.05, 0, g, -k * .9); }); [.85, .99].forEach(y => ball(.03, '#16191b', 0, y, .3, g)); hat(0, 1.53, 0, 1.15, g); }
    [[7.7, 6.8, .55, red, gold], [10.3, 7.6, .7, '#2b7cd3', '#ffffff'], [10.9, 8.5, .5, pine, gold], [-8.3, 7.9, .6, pine, '#ffffff'], [-8.7, 8.8, .42, gold, red]].forEach(([x, z, k, c, d], i) => gift(x, .07, z, k, c, d, beach, i));
    const palm = (x, z, H, lean) => { const g = group(x, 0, z, 0, beach), at = k => lean * k * k; for (let i = 0; i < 12; i++) { const k = i / 12; const q = cyl(.15 - k * .05, .19 - k * .05, H / 12 + .05, i % 2 ? '#8f6a45' : '#7c5a3a', at(k), k * H, 0, g, 12); q.rotation.z = -lean * k * 2 / H; } for (let i = 0; i < 44; i++) { const k = i / 44, a = i * .75; bulb(x + at(k) + Math.cos(a) * .24, .15 + k * H, z + Math.sin(a) * .24, .062, i % 5); }
      for (let i = 0; i < 10; i++) { const a = i * .628, f = group(lean, H, 0, a, g); for (let j = 0; j < 5; j++) { const q = egg(.34, j % 2 ? '#2f8f57' : '#267a49', .28 + j * .42, .22 + j * .12 - j * j * .11, 0, 1, .14, .62 - j * .09, f); q.rotation.z = .25 - j * .27; } } [0, 1, 2, 3].forEach(i => ball(.16, [red, gold][i % 2], lean + Math.cos(i * 1.57) * .26, H - .15, Math.sin(i * 1.57) * .26, g)); };
    palm(-13, 7.4, 6, 1.1); palm(-14.6, 5.6, 4.6, -.6); palm(12.4, 7.2, 5.6, -1); palm(14.6, 5.9, 6.6, .5);

    /* ---- Santa again, but the reindeer stayed in the north ---- */
    const sled = sleigh.clone(); sled.children.filter(c => c.userData.live).forEach(c => c.removeFromParent()); sled.scale.setScalar(1.05); fin.add(sled);
    [0, 1, 2].forEach(i => { const c = camel(2.1 + i * 1.75, -.35, 0, .85, sled, 0, i === 2, true); moving.push(t => { c.position.y = -.35 + Math.sin(t * 5 - i * 1.1) * .1; c.rotation.z = Math.sin(t * 5 - i * 1.1 + 1) * .08; }); });

    beach.traverse(o => { o.userData.toy = true; }); [...alive, city, beach].forEach(bake);

    /* ---- unlit things, added after the parts are merged ---- */
    const glowTex = picture(64, 64, g => { const q = g.createRadialGradient(32, 32, 1, 32, 32, 31); q.addColorStop(0, '#fff'); q.addColorStop(.28, '#ffffffee'); q.addColorStop(.5, '#ffffff44'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const pts = (n, size, add = true) => { const G = new T.BufferGeometry(); ['position', 'color'].forEach(k => G.setAttribute(k, new T.BufferAttribute(new Float32Array(n * 3).fill(k === 'color' ? 1 : 0), 3))); const m = new T.Points(G, new T.PointsMaterial({ size, map: glowTex, transparent: true, depthWrite: false, vertexColors: true, toneMapped: false, ...(add && { blending: T.AdditiveBlending }) })); m.frustumCulled = false; fin.add(m); return m; };
    const twin = m => { const c = m.isPoints ? new T.Points(m.geometry, m.material) : new T.InstancedMesh(m.geometry, m.material, m.count); if (!m.isPoints) { c.instanceMatrix = m.instanceMatrix; c.instanceColor = m.instanceColor; } c.scale.y = -1; c.frustumCulled = false; fin.add(c); };
    fin.background = picture(4, 512, g => { const q = g.createLinearGradient(0, 0, 0, 512); [[0, '#050a26'], [.26, '#161b50'], [.45, '#4a3478'], [.58, '#a9557f'], [.67, '#f0a066'], [.72, '#3a2f63'], [1, '#141a45']].forEach(([a, c]) => q.addColorStop(a, c)); g.fillStyle = q; g.fillRect(0, 0, 4, 512); });
    const M4 = new T.Matrix4(), tint = new T.Color(), pal = hues.map(c => new T.Color(c)), warm = new T.Color('#ffd98a');
    const win = new T.InstancedMesh(new T.PlaneGeometry(.1, .14), new T.MeshBasicMaterial({ toneMapped: false }), panes.length); panes.forEach(([x, y, z, k], i) => { M4.makeTranslation(x, y, z); win.setMatrixAt(i, M4); win.setColorAt(i, tint.set(['#ffcf7a', '#ffe3ad', '#ffb45c', '#9fd0ff'][Math.floor(k * 4)]).multiplyScalar(.55 + k * .4)); }); win.frustumCulled = false; fin.add(win); twin(win);
    const strings = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshBasicMaterial({ toneMapped: false }), lamps.length); lamps.forEach(([x, y, z, k], i) => { M4.makeScale(k, k, k); M4.setPosition(x, y, z); strings.setMatrixAt(i, M4); strings.setColorAt(i, warm); }); strings.frustumCulled = false; fin.add(strings); twin(strings);
    /* the skyline mirrored under a sheet of dark water */
    const mirror = city.clone(); mirror.scale.y = -1; fin.add(mirror); const both = (n, f) => [city, mirror].forEach(q => f(q.getObjectByName(n)));
    const ripple = picture(512, 512, g => { g.fillStyle = '#0d1a45'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { g.fillStyle = i % 3 ? '#33508e' : '#7a6db0'; g.globalAlpha = .12 + rnd(i) * .3; g.fillRect(rnd(i + 300) * 512, rnd(i + 600) * 512, 20 + rnd(i + 900) * 90, 2); } }); ripple.wrapS = ripple.wrapT = T.RepeatWrapping; ripple.repeat.set(9, 2);
    const sea = new T.Mesh(new T.PlaneGeometry(150, 14), new T.MeshBasicMaterial({ map: ripple, transparent: true, opacity: .64, toneMapped: false })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -.02, 1.6); fin.add(sea);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: '#ffc44d', blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .75, toneMapped: false })); halo.position.set(0, 12.55, BZ - .2); fin.add(halo);
    const moon = new T.Sprite(new T.SpriteMaterial({ toneMapped: false, map: picture(256, 256, g => { g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(168, 104, 88, 0, 7); g.fill(); }) })); moon.scale.setScalar(5); moon.position.set(-36, 23, -50); fin.add(moon);
    const stars = pts(260, 1.5); { const a = stars.geometry.attributes; for (let i = 0; i < 260; i++) { a.position.setXYZ(i, rnd(i) * 130 - 65, 8 + rnd(i + 400) * 32, -56); const k = .3 + rnd(i + 800) * .7; a.color.setXYZ(i, k, k, k); } }
    const snowfall = pts(420, .55, false), flake = Array.from({ length: 420 }, (_, i) => [rnd(i) * 46 - 23, rnd(i + 500) * 24 - 10, .6 + rnd(i + 1500) * .7, rnd(i + 2500) * 20]);
    moving.push(t => { const a = snowfall.geometry.attributes.position; flake.forEach(([x, z, v, o], i) => a.setXYZ(i, x + Math.sin(t * .5 + o) * .4, 20 - (t * v + o) % 20, z)); a.needsUpdate = true; });
    moving.push(t => { lamps.forEach(([, , , , c], i) => { if (c < 0) { const k = -c - 1, wavey = Math.sin(k * 26 - t * 3.2); tint.set(wavey > .1 ? '#38e07e' : '#ffe08a').multiplyScalar(.65 + .35 * wavey * wavey); } else tint.copy(pal[c]).multiplyScalar(.74 + .26 * Math.sin(t * 2.4 + i * 2.1)); strings.setColorAt(i, tint); }); strings.instanceColor.needsUpdate = true; });
    moving.push(t => { both('wheel', q => { q.rotation.z = -t * .12; }); both('star', q => { q.rotation.y = t * .8; }); both('dhow', q => { q.position.x = -15 + (t * .55 + 11) % 34; q.rotation.z = Math.sin(t * 1.1) * .03; }); halo.scale.setScalar(4.6 + Math.sin(t * 2) * .5); ripple.offset.set(t * .006, t * .018);
      const k = (t * .055 + .22) % 1; sled.position.set(-32 + k * 64, 7.6 + Math.sin(k * Math.PI) * 2.6, 1.5); sled.rotation.z = Math.cos(k * Math.PI) * .22; });

    /* ---- drone show: the same drones write, then wrap the Burj ---- */
    const N = 1300, drones = pts(N, .82); twin(drones); let shapes = [], tallView = null;
    const write = (lines, font, cols, wide, y, dir) => { const c = document.createElement('canvas'), W = 1200, L = 190; c.width = W; c.height = L * lines.length; const g = c.getContext('2d', { willReadFrequently: true }); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = dir; g.fillStyle = '#fff'; let px = 150; g.font = `600 ${px}px ${font}`; const most = Math.max(...lines.map(l => g.measureText(l).width)); px = Math.min(165, px * (W - 30) / most); g.font = `600 ${px}px ${font}`; lines.forEach((l, i) => g.fillText(l, W / 2, L * (i + .5)));
      const d = g.getImageData(0, 0, W, c.height).data; let hit = []; for (let step = 14; step > 2; step -= .5) { hit = []; for (let b = 0; b < c.height; b += step) for (let a = 0; a < W; a += step) if (d[(Math.floor(b) * W + Math.floor(a)) * 4 + 3] > 120) hit.push([a, b]); if (hit.length >= N) break; }
      const used = Math.min(W, most * px / 150), k = wide / used, P = new Float32Array(N * 3), C = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const [a, b] = hit[Math.floor(i * hit.length / N)]; P.set([(a - W / 2) * k, y - (b - c.height / 2) * k, -5], i * 3); tint.set(cols[Math.min(cols.length - 1, Math.floor(b / L * cols.length / lines.length))]); C.set([tint.r, tint.g, tint.b], i * 3); } return { P, C }; };
    const compose = tall => { const P = new Float32Array(N * 3), C = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const k = 1 - Math.sqrt(1 - i / N * .985), tier = k * 5 % 1, d = 5.1 * (1 - k) * (1.12 - tier * .3) + .15, a = i * 2.39996; P.set([d, 1.2 + k * 11.2, a], i * 3); tint.set(i % 11 === 0 ? '#ff4545' : i % 13 === 0 ? '#ffd23f' : '#2fdc7c'); C.set([tint.r, tint.g, tint.b], i * 3); }
      return [tall ? write(['Merry', 'Christmas'], sans, ['#ffc862', '#ffc862'], 14.5, 18, 'ltr') : write(['Merry Christmas'], sans, ['#ffc862'], 23, 15.9, 'ltr'), { P, C, tree: 1 }]; };
    let born = null; const rest = i => [rnd(i) * 30 - 15, .1, 1 + rnd(i + 3000) * 2];
    const place = (sh, i, t) => sh.tree ? [Math.cos(sh.P[i * 3 + 2] + t * .35) * sh.P[i * 3], sh.P[i * 3 + 1], BZ + Math.sin(sh.P[i * 3 + 2] + t * .35) * sh.P[i * 3]] : [sh.P[i * 3], sh.P[i * 3 + 1] + Math.sin(t * 1.4 + sh.P[i * 3] * .5) * .07, sh.P[i * 3 + 2]];
    const fly = t => { const el = Math.max(0, t - born), len = 9, n = Math.floor(el / len), u = el - n * len, to = shapes[n % shapes.length], from = n ? shapes[(n - 1) % shapes.length] : null, p = drones.geometry.attributes.position, c = drones.geometry.attributes.color;
      for (let i = 0; i < N; i++) { let k = calm.matches ? 1 : Math.max(0, Math.min(1, (u - rnd(i + 7000) * .9) / 1.9)); k = k * k * (3 - 2 * k); const b = place(to, i, t), a = k < 1 ? (from ? place(from, i, t) : rest(i)) : b, arc = Math.sin(k * Math.PI); p.setXYZ(i, mix(a[0], b[0], k) + arc * (rnd(i + 50) - .5) * 5, mix(a[1], b[1], k) + arc * (rnd(i + 90) - .5) * 3, mix(a[2], b[2], k) + arc * 2); const s = .82 + .18 * Math.sin(t * 3 + i); for (let q = 0; q < 3; q++) c.array[i * 3 + q] = mix(from ? from.C[i * 3 + q] : .9, to.C[i * 3 + q], k) * s; } p.needsUpdate = c.needsUpdate = true; };

    /* ---- fireworks: on a timer, and wherever the reader clicks ---- */
    const S = 9, Q = 110, sparks = pts(S * Q, 1.5); twin(sparks); const shells = Array.from({ length: S }, () => ({ at: -99 })); let turn = 0, next = 0, clock2 = 0;
    const launch = (x, y, z = -10) => { shells[turn++ % S] = { at: clock2, x, y, z, a: pal[turn % 5], b: pal[(turn * 2 + 1) % 5], v: 3.8 + rnd(turn) * 2.2 }; };
    const boom = t => { if (t > next && !calm.matches) { const s = turn % 2 ? 1 : -1; launch(s * (5.5 + rnd(turn + 20) * 9), 9 + rnd(turn + 40) * 4.5, -13); next = t + 1.3 + rnd(turn + 60) * 1.6; } const p = sparks.geometry.attributes.position, c = sparks.geometry.attributes.color;
      shells.forEach((s, n) => { const age = t - s.at, up = .8; for (let i = 0; i < Q; i++) { const j = n * Q + i; if (age > 3.4 || age < 0) { c.setXYZ(j, 0, 0, 0); continue; } if (age < up) { const k = age / up, tail = i / Q * .09; p.setXYZ(j, s.x, Math.max(0, s.y * (1 - (1 - k + tail) ** 2)), s.z); const f = i < 26 ? .5 : 0; c.setXYZ(j, f, f * .75, f * .4); continue; } const e = age - up, yy = 1 - 2 * (i + .5) / Q, rr = Math.sqrt(1 - yy * yy), a = i * 2.39996, d = s.v * (1 - Math.exp(-2.4 * e)) * (i % 3 ? 1 : .6), f = Math.max(0, 1 - e / 2.6) ** 1.5 * (e > 1.2 ? .6 + .4 * Math.sin(e * 40 + i * 5) : 1), col = i % 3 ? s.a : s.b; p.setXYZ(j, s.x + Math.cos(a) * rr * d, s.y + yy * d - .42 * e * e, s.z + Math.sin(a) * rr * d); c.setXYZ(j, col.r * f, col.g * f, col.b * f); } }); p.needsUpdate = c.needsUpdate = true; };

    /* ---- light, camera ---- */
    fin.add(new T.HemisphereLight(0xb9c4ff, 0x6a4a5c, 1.25)); const key = new T.DirectionalLight(0xffe2bd, 2.1); key.position.set(-9, 15, 26); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = .03; key.shadow.radius = 4; Object.assign(key.shadow.camera, { left: -18, right: 18, top: 12, bottom: -10, near: 1, far: 60 }); fin.add(key);
    const sky = night.querySelector('.sky'), aim = new T.Vector3(); sky.prepend(g2.domElement); let W = 0, H = 0, far = 1, on = false, id = 0, before = 0, late = 0, sx = 0, sy = 0;
    const draw = ms => { id = 0; const gap = ms - before, t = calm.matches ? 12 : ms / 1000; before = ms; clock2 = t; late = gap > 30 && gap < 700 ? late + 1 : Math.max(0, late - 1); if (late > 24 && res > .8) { late = 0; res = Math.max(.75, res * .75); g2.setPixelRatio(res); }
      const box0 = sky.getBoundingClientRect(), come = calm.matches ? 1 : Math.max(0, Math.min(1, 1 - box0.top / innerHeight)), e = come * come * (3 - 2 * come); if (born === null && (come > .55 || calm.matches)) born = calm.matches ? t - 4 : t;
      start2(t); if (born !== null) fly(t); else { born = t; fly(t); born = null; } boom(t);
      sx += (mx - sx) * .04; sy += (my - sy) * .04; eye.position.set(sx * 1.6 + Math.sin(t * .12) * .8, 6.4 + 2.6 * far - (1 - e) * 5 - sy * .5, 38 * far - (1 - e) * 11); eye.lookAt(aim.set(0, 6.4 + (far - 1) * 1.6 + (1 - e) * 1.5, 0)); g2.render(fin, eye); if (on && !document.hidden && !calm.matches) id = requestAnimationFrame(draw); };
    const go = () => { if (!id) id = requestAnimationFrame(draw); };
    const fit2 = () => { W = sky.clientWidth; H = sky.clientHeight; if (!W || !H) return; g2.setSize(W, H); eye.aspect = W / H; eye.updateProjectionMatrix(); far = Math.max(1, Math.sqrt(1.5 / eye.aspect)); const tall = eye.aspect < 1.1; if (tall !== tallView) { tallView = tall; shapes = compose(tall); } g2.shadowMap.needsUpdate = true; go(); };
    new ResizeObserver(fit2).observe(sky); new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) go(); }).observe(sky); document.addEventListener('visibilitychange', () => on && go());
    const ray = new T.Vector3(); sky.addEventListener('click', e => { const q = sky.getBoundingClientRect(); ray.set((e.clientX - q.left) / W * 2 - 1, 1 - (e.clientY - q.top) / H * 2, .5).unproject(eye).sub(eye.position); const k = (-10 - eye.position.z) / ray.z; launch(eye.position.x + ray.x * k, Math.max(4, eye.position.y + ray.y * k)); });
    night.querySelector('button').addEventListener('click', () => { for (let i = 0; i < 6; i++) setTimeout(() => launch((rnd(turn + i) - .5) * 24, 8.5 + rnd(turn + i + 9) * 6), i * 170); });
    const acts = moving; [moving, staff, alive] = saved;
    start2 = t => acts.forEach(f => f(t)); fit2();
  };
  if (night) { const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); buildNight(); } }, { rootMargin: '900px' }); near.observe(night); }
})();
