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

  /* ---------- furniture and people ---------- */
  const moving = [], staff = [], alive = [], live = g => { g.userData.live = true; alive.push(g); return g; };
  const skin = ['#8d5a3b', '#f0c7a4', '#c68a5e', '#5e3a28', '#e3b08a'], hair = ['#1d1714', '#6b3f22', '#c79a55', '#2b2322', '#8a8580'];
  const person = (x, y, z, i, shirt, { ry = 0, sit = false, long = false, p = scene } = {}) => {
    const g = group(x, y, z, ry, p), base = sit ? .42 : .5; staff.push(live(g));
    if (sit) { box(.3, .16, .42, '#33415c', 0, .4, .16, g, .07); box(.11, .42, .13, '#33415c', -.09, 0, .34, g, .05); box(.11, .42, .13, '#33415c', .09, 0, .34, g, .05); }
    else { box(.13, .54, .16, '#33415c', -.09, 0, 0, g, .05); box(.13, .54, .16, '#33415c', .09, 0, 0, g, .05); }
    const b = live(group(0, base, 0, 0, g));
    put(geo('body', () => new T.CapsuleGeometry(.2, .3, 6, 18)), mat(shirt), 0, .3, 0, b);
    [-1, 1].forEach(s => { const a = put(geo('arm', () => new T.CapsuleGeometry(.062, .32, 4, 12)), mat(shirt), s * .235, .3, .1, b); a.rotation.set(-.85, 0, s * .1); ball(.066, skin[i], s * .235, .17, .27, b); });
    ball(.185, skin[i], 0, .83, 0, b);
    const h = put(geo('hair', () => new T.SphereGeometry(.2, 24, 14, 0, 7, 0, 1.75)), mat(hair[i]), 0, .86, -.025, b); h.rotation.x = -.42;
    if (long) box(.34, .36, .15, hair[i], 0, .52, -.12, b, .07);
    moving.push(t => { b.rotation.y = Math.sin(t * .7 + i * 2 + x) * .09; b.position.y = base + Math.sin(t * 1.5 + x * 3) * .006; });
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
  box(5.6, .12, 7.2, '#8fbd72', -9, -.12, -1.7); box(5.6, .12, 7.2, '#aab2b8', 9, -.12, -1.7); box(12.4, .12, 3.5, '#8fbd72', 0, -.12, -3.55);

  /* roof */
  const top = F2 + HT + .14;
  [-4.95, -.55].forEach(x => { const g = group(x, top, -.4); const s = box(1.25, .05, 1.7, '#1f3f78', 0, .32, 0, g, 0); s.rotation.x = .36; box(.05, .5, .05, '#8b959c', 0, 0, -.6, g); });
  const sign = face(4.4, 1.1, picture(880, 220, g => { g.fillStyle = '#fff'; g.font = `600 170px ${sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('cronus', 440, 105); }), 3.3, top + .68, .9, scene, .02); sign.material.color.set('#0b4f58'); [1.7, 4.9].forEach(x => box(.05, .5, .05, '#0b4f58', x, top, .86));

  /* Business Experts MEA: a board on the roof and a billboard by the road. Unlit material, so the brand colours stay exact, day and night */
  const logoTex = new T.Texture(); logoTex.colorSpace = T.SRGBColorSpace; logoTex.anisotropy = 8;
  const logo = new Image(); logo.onload = () => { logoTex.image = logo; logoTex.needsUpdate = true; wake(); }; 
  const board = (x, y, z, w, post, ry = 0) => { const h = w * .66, g = group(x, y, z, ry); [-.32, .32].forEach(k => box(.09, post + .1, .09, '#5d6a72', k * w, 0, -.08, g)); box(w + .2, h + .2, .1, '#ffffff', 0, post, 0, g); const f = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: logoTex, toneMapped: false })); f.position.set(0, post + h / 2 + .1, .056); f.userData.live = true; g.add(f); };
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
  { const y = F2 + .06, d = desk(-.75, y, .1, 0); screen(-.2, .76, -.1, 0, d); person(-1.05, y, .72, 1, '#2b7cd3', { sit: true, ry: 2.75, long: true }); box(.5, .08, .46, '#46546b', -1.05, y + .34, .72, scene, .04); cyl(.03, .03, .34, '#46546b', -1.05, y, .72);
    const e = desk(1, y, -.75, 0); screen(0, .76, -.1, 0, e); person(1.35, y, .35, 3, '#f0b429', { ry: -.6 }); plant(-1.65, y, -1.2, 1.2); pendant(-.6, F2 + HT, .2);
    face(1.5, .8, picture(300, 160, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 300, 160); ['#0078d4', '#2b9bd6', '#0f8a93', '#53b9a4'].forEach((c, i) => { g.fillStyle = c; g.fillRect(28 + i * 64, 130 - [44, 70, 60, 100][i], 40, [44, 70, 60, 100][i]); }); }), -.6, y + 1.5, -1.73);
    agent('SO', '#0b8a95', .35, y + 1.55, .35); paper(-1.25, y + .78, .12, [-1.4, 1.2, .8], 0); }

  /* accounts */
  { const y = F2 + .06, x = X[2], d = desk(x - .5, y, .1, 0); screen(.35, .76, -.1, 0, d); person(x - .3, y, .75, 4, '#7a4fc0', { sit: true, ry: 3.3 }); box(.5, .08, .46, '#46546b', x - .3, y + .34, .75, scene, .04); cyl(.03, .03, .34, '#46546b', x - .3, y, .75);
    [0, 1, 2].forEach(i => { box(.62, 1.5, .5, '#fbfbfa', x + .3 + i * .66, y, -1.45, scene, .02); [0, 1, 2, 3].forEach(j => box(.2, .03, .03, '#9aa4ab', x + .3 + i * .66, y + .22 + j * .36, -1.18)); });
    [0, 1, 2, 3, 4, 5].forEach(i => box(.32, .035, .42, i % 2 ? '#ffffff' : '#eef1f2', x - 1.1 + (i % 3) * .02, y + .76 + i * .035, .1)); plant(x + 1.5, y, .7, 1.1); pendant(x - .4, F2 + HT, .1, '#c7502f');
    agent('PA', '#0b8a95', x + .55, y + 1.5, .3); paper(x - 1.1, y + 1, .1, [-.3, 1.1, 1.2], .3); }

  /* director */
  { const y = F2 + .06, x = X[0], d = desk(x + .2, y, -.1, 0, scene, '#8a5a38'); screen(-.45, .76, -.05, .25, d); person(x + .55, y, -.75, 0, '#e8edf0', { ry: -.15, long: true }); lounge(x - 1.3, y, .6, '#d9733f', .9, .95); plant(x + 1.55, y, -1.15, 1.35); pendant(x + .2, F2 + HT, .1, '#e3b04b');
    box(1.3, .8, .05, '#e3b04b', x - .9, y + 1.15, -1.72); face(1.16, .66, picture(232, 132, g => { g.fillStyle = '#f4ead9'; g.fillRect(0, 0, 232, 132); g.fillStyle = '#e57b4a'; g.beginPath(); g.arc(150, 62, 34, 0, 7); g.fill(); g.fillStyle = '#17616b'; g.beginPath(); g.moveTo(0, 132); g.quadraticCurveTo(70, 40, 232, 112); g.lineTo(232, 132); g.fill(); }), x - .9, y + 1.55, -1.68); }

  /* shop: the TOKYO guest chair in its four colours */
  { const y = .06, x = X[0]; [['#e8d9bd', -1.35], ['#6a4028', -.45], ['#c3c7cb', .45], ['#5c6b45', 1.35]].forEach(([c, dx], i) => { cyl(.52, .52, .1, '#ffffff', x + dx, y, i % 2 ? -.35 : .45); lounge(x + dx, y + .1, i % 2 ? -.35 : .45, c, .25 - i * .16); });
    box(3.4, .06, .4, '#c79a70', x, y + 1.5, -1.5); [-1.45, -1.15, -.85, .85, 1.15, 1.45].forEach((dx, i) => cyl(.09 + i % 2 * .04, .11, .26 + i % 3 * .1, ['#0f8a93', '#d9733f', '#f0c34e', '#2b7cd3', '#e8d9bd', '#c7502f'][i], x + dx, y + 1.56, -1.5)); person(x + .05, y, 1.15, 2, '#c7502f', { ry: 2.7 }); pendant(x - 1.35, HT, .3, '#0f6d78'); pendant(x + 1.2, HT, .3, '#0f6d78'); }

  /* workshop */
  { const y = .06; box(2.7, .12, .7, '#2f3b46', -.35, y + .62, .3, scene, .04); [-1.5, -.35, .8].forEach(x => box(.09, .62, .5, '#77828a', x, y, .3)); [0, 1, 2].forEach(i => { const s = live(group(0, y + .74, .3)); box(.34, .22, .34, ['#d9733f', '#e8d9bd', '#0f8a93'][i], 0, 0, 0, s, .04); moving.push(t => { s.position.x = -1.55 + ((t * .16 + i / 3) % 1) * 2.4; }); });
    box(.8, 1.3, .8, '#0f8a93', 1.35, y, -.1, scene, .07); box(.5, .3, .04, '#d7f0f1', 1.35, y + .8, .31, scene, 0, { emissive: '#7fe3e0', emissiveIntensity: .5 }); const arm = live(group(1.35, y + 1.3, -.1)); cyl(.12, .16, .2, '#f0b429', 0, 0, 0, arm); const u = box(.12, .62, .12, '#f0b429', 0, .15, 0, arm, .04); u.rotation.z = .3; const f = box(.7, .1, .1, '#f0b429', -.42, .68, 0, arm, .04); f.rotation.z = .25; moving.push(t => { arm.rotation.y = Math.sin(t * .9) * .5 - .4; });
    person(-.9, y, -.55, 3, '#f0b429', { ry: .1 }); box(2.4, .9, .05, '#8794a0', -.7, y + 1.2, -1.72); [3, 4, 5].forEach(i => box(.07, .4 + i % 3 * .1, .05, ['#c7502f', '#fbfbfa', '#f0b429'][i % 3], -1.7 + i * .38, y + 1.4, -1.67)); pendant(-.5, HT, .2, '#f0b429'); }

  /* warehouse and quality bench, coffee beans on the scale */
  { const y = .06, x = X[2]; [-1.55, 0, 1.55].forEach(dx => box(.06, 2, .06, '#1f5fa8', x + dx, y, -1.2)); [.1, .8, 1.5].forEach((h, j) => { box(3.2, .05, .7, '#d9733f', x, y + h, -1.35); [0, 1, 2, 3, 4].forEach(i => { if ((i + j) % 4 !== 3) box(.46, .3 + (i + j) % 3 * .08, .46, ['#c99b66', '#b98a5e', '#d8b48c'][(i + j) % 3], x - 1.25 + i * .62, y + h + .05, -1.3, scene, .02); }); });
    const d = desk(x - .4, y, .55, 0); cyl(.3, .24, .06, '#dfe5e8', -.35, .76, 0, d); const beans = new T.InstancedMesh(new T.SphereGeometry(.035, 8, 6), mat('#4a2a18'), 130), M = new T.Matrix4(); for (let i = 0; i < 130; i++) { const a = i * 2.4, r = Math.sqrt(i / 130) * .24; M.makeScale(1, .7, 1.35); M.setPosition(-.35 + Math.cos(a) * r, .83 + (.24 - r) * .45, Math.sin(a) * r); beans.setMatrixAt(i, M); } d.add(beans); screen(.42, .76, 0, -.3, d);
    person(x - .7, y, -.1, 1, '#0f8a93', { ry: .1 }); [[1.1, .75], [1.5, .4], [1.32, 1.1]].forEach(([dx, z], i) => { const s = box(.44, .6, .36, ['#c9a877', '#d6b98c', '#bd9a68'][i], x + dx, y, z, scene, .13); s.rotation.y = i; }); pendant(x - .3, HT, .3, '#1f5fa8'); }

  /* server room */
  const leds = [];
  { const y = B + .06; [-5, -4.1, -3.2, -2.3].forEach((x, k) => { box(.74, 1.75, .8, '#11192c', x, y, -.9, scene, .04); [0, 1, 2, 3, 4, 5, 6].forEach(i => { box(.6, .15, .03, '#2b3a5c', x, y + .16 + i * .22, -.49); [0, 1].forEach(j => { const m = new T.MeshLambertMaterial({ color: '#0b3b40', emissive: '#4ff0dc', emissiveIntensity: 1 }), l = put(geo('led', () => new T.BoxGeometry(.06, .035, .02)), m, x - .2 + j * .12, y + .24 + i * .22, -.465); l.castShadow = false; leds.push([m, k * 3 + i * 1.7 + j]); }); }); });
    const d = desk(.3, y, .1, 0); screen(-.45, .76, -.05, .15, d); screen(.45, .76, -.05, -.15, d); person(-.55, y, .75, 2, '#4f6bd8', { ry: 2.5 }); [2.3, 3.4, 4.5].forEach((x, i) => { cyl(.42, .42, .42, '#1fa39a', x, y, -.6, scene, 32); cyl(.42, .42, .42, '#2ec4b0', x, y + .5, -.6, scene, 32); if (i < 2) cyl(.42, .42, .42, '#7fe0cf', x, y + 1, -.6, scene, 32); }); pendant(.3, B + 2.3, .2, '#7fe0cf'); }

  /* outside: café table, trees, delivery truck */
  { const x = -8.3; cyl(.5, .5, .05, '#fff', x, .72, .7); cyl(.04, .04, .72, '#8b959c', x, 0, .7); cyl(.028, .028, 2.3, '#d8b48c', x, .4, .7, scene, 8); put(new T.ConeGeometry(1.25, .5, 8), mat('#d9733f'), x, 2.55, .7); [-1, 1].forEach(s => { box(.44, .06, .44, '#fff', x + s * .85, .42, .7, scene, .025); cyl(.03, .1, .42, '#8b959c', x + s * .85, 0, .7); }); person(x - .85, .04, .7, 2, '#2b7cd3', { sit: true, ry: 1.35 }); person(x + .85, .04, .7, 4, '#fbfbfa', { sit: true, ry: -1.35, long: true });
    [-.2, .2].forEach(s => cyl(.06, .05, .11, '#fff', x + s, .77, .8)); cyl(.15, .15, .02, '#e9ecec', x, .77, .55); agent('EX', '#0b8a95', x + .05, 1.55, 1.2); paper(x + .1, .8, .95, [.2, 1, .5], .5, .16, .34);
    [[-10.6, -.4, 1.25], [-10.1, -3, 1.6], [-7.3, -3.4, 1.35]].forEach(([a, z, s]) => { cyl(.09 * s, .12 * s, 1.1 * s, '#7c5a3e', a, 0, z); ball(.72 * s, '#4c9a63', a, 1.6 * s, z); ball(.5 * s, '#5fae72', a + .4 * s, 1.35 * s, z + .2); ball(.46 * s, '#418957', a - .42 * s, 1.4 * s, z); });
    const t = group(9, 0, .2); box(2.6, 1.6, 1.45, '#ffffff', -.35, .42, 0, t, .06); box(.95, 1.15, 1.4, '#0f8a93', 1.5, .3, 0, t, .14); box(.5, .42, 1.42, '#23343f', 1.68, .92, 0, t, .05); [-1.1, 1.35].forEach(a => { const w = put(new T.CylinderGeometry(.3, .3, 1.5, 28), mat('#22282d'), a, .3, 0, t); w.rotation.x = Math.PI / 2; const c = put(new T.CylinderGeometry(.14, .14, 1.52, 20), mat('#cfd6da'), a, .3, 0, t); c.rotation.x = Math.PI / 2; }); face(1.9, .55, picture(380, 110, g => { g.fillStyle = '#0b4f58'; g.font = `600 84px ${sans}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('cronus', 190, 52); }), -.35, 1.25, .735, t); }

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
    const m = new T.Mesh(G, bake.mat ||= new T.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; root.add(m);
  };
  [...alive, scene].forEach(bake);

  /* ---------- light through the day ---------- */
  const hemi = new T.HemisphereLight(0xffffff, 0xe6dfe4, 1), sun = new T.DirectionalLight(0xffffff, 2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 11, bottom: -9, near: 1, far: 60 }); scene.add(hemi, sun);
  /* one lamp for the server room, one that follows the room being shown */
  const [cellar, lamp] = [9, 7].map(d => { const l = new T.PointLight(0xffd7a0, 1, d, 1.5); scene.add(l); return l; }); cellar.position.set(-.6, B + 1.7, 1.2); cellar.color.set(0xcfe4ff); cellar.intensity = 9;
  /* sky top, sky bottom, sun colour, sun strength, sun x, sun y, ambient, lamps */
  const light = [
    ['#a9cdea', '#fde3d0', '#ffd9b8', 2.1, -11, 8, 1.35, 1.5], ['#9ccbf0', '#f3ecdf', '#ffe4c6', 2.3, -9, 9, 1.45, 1], ['#8cc6f2', '#eaf4fa', '#fff3e2', 2.5, -5, 12, 1.5, .6], ['#86c3f3', '#e8f4fc', '#fff8ee', 2.6, -2, 13, 1.55, .5],
    ['#86c3f3', '#e8f4fc', '#fffaf2', 2.6, 1, 13, 1.55, .5], ['#7fbff2', '#e6f3fc', '#fffaf2', 2.7, 3, 12, 1.55, .4], ['#8fc4ec', '#fbeedb', '#ffeccb', 2.5, 6, 10, 1.45, .8], ['#8fb0dc', '#ffd2a3', '#ffc58a', 2.4, 10, 7, 1.2, 1.8], ['#0c1938', '#2c3f74', '#8fa9e8', .7, 9, 9, .5, .5]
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
    const k = Math.max(8, Math.min((high - low) / 10.3, w / 25)); start.d = h / (2 * Math.tan(Math.PI * 13 / 180) * k); start.y = 1.95 + ((low + high) / 2 - h / 2) / k;
  };
  const pose = p => {
    const i = Math.min(view.length - 1, Math.floor(p)), j = Math.min(view.length - 1, i + 1), k0 = p - i, k = k0 * k0 * (3 - 2 * k0);
    view[0][1] = start.y; const v = view[i].map((a, n) => mix(a, view[j][n], k)), L = [light[i], light[j]], pull = Math.sin(Math.PI * k) * 3.5;
    const narrow = phone ? Math.max(1, 1.42 / cam.aspect) * (p < .5 ? .95 : .92) : Math.max(1, 1.6 / cam.aspect);
    const far = n => n || phone ? view[n][2] * narrow : start.d, dist = mix(far(i), far(j), k) + (i && j < 8 ? pull * narrow : 0);
    const near = Math.round(p), clockAt = Math.abs(p - near) < .04 ? hours[near] : Math.round(mix(hours[i], hours[j], p - i)); setClock(clockAt);
    const pop = Math.max(0, Math.min(1, 1.6 - Math.abs(p - 5) * 3)); thought.visible = pop > 0; thought.scale.setScalar(Math.max(.01, pop));
    cam.position.set(v[0] + v[4] + px * .7, v[1] + v[3] - py * .35, dist); cam.lookAt(v[0], v[1], 0);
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
})();
