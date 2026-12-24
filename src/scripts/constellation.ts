// Stars that assemble into things.
//
// One WebGL layer sits behind the page, on top of the drifting star field.
// Mark an empty element with data-stars and its shape is built out of particles
// while that element is on screen, then let go again as it scrolls away:
//
//   data-stars="card"    a payment card
//   data-stars="check"   a tick
//   data-stars="logo"    the PPD mark
//   data-stars="mark:/images/x.webp"   any flat picture (a white or pale
//                        background is ignored)
//   data-stars="text:Summit Payments"  words, in the display font
//
// Change the attribute and the particles rearrange. `pulse(el)` sends a ripple
// through whatever that element is showing.
//
// Reduced motion: shapes are drawn assembled and still. No WebGL: the same
// drawing is placed in the element as a flat picture.

type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void | Promise<void>;
interface Shape {
  pos: Float32Array; // x, y, z, size per particle, CSS px from the centre
  col: Uint8Array;
}

const LOGO =
  'M11.1 1.4 15.9 5.7l4.8-4.3M15.9 5.7v.95a1.2 1.2 0 0 1-1.2 1.2H1.3M10.6 7.85v7.25M1.3 15.1h29.4M21.5 15.1V9.05a1.2 1.2 0 0 1 1.2-1.2h8M15.9 15.1v2.1M11.1 22.6l4.8-5.4 4.8 5.4';
const DISPLAY = '"Bricolage Grotesque Variable", "Bricolage Grotesque", system-ui, sans-serif';
const CARD_RATIO = 1.586;

// ── drawings ────────────────────────────────────────────────
const drawLogo = (c: CanvasRenderingContext2D, x: number, y: number, w: number, line: number) => {
  c.save();
  c.translate(x, y);
  c.scale(w / 32, w / 32);
  c.lineWidth = line;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.roundRect(1.2, 1.2, 29.6, 21.6, 6);
  c.stroke();
  c.stroke(new Path2D(LOGO));
  c.restore();
};

const paints: Record<string, Paint> = {
  card(c, W, H) {
    const w = Math.min(W, H * CARD_RATIO);
    const h = w / CARD_RATIO;
    const u = w / 640;
    c.translate((W - w) / 2, (H - h) / 2);
    // body: thin, brighter along one diagonal so it reads as a sheet of metal
    const body = c.createLinearGradient(0, h, w, 0);
    body.addColorStop(0, 'rgba(34,211,255,0.16)');
    body.addColorStop(0.35, 'rgba(33,92,255,0.05)');
    body.addColorStop(0.7, 'rgba(75,116,255,0.13)');
    body.addColorStop(1, 'rgba(170,200,255,0.2)');
    c.fillStyle = body;
    c.beginPath();
    c.roundRect(2 * u, 2 * u, w - 4 * u, h - 4 * u, 30 * u);
    c.fill();
    c.strokeStyle = '#b9d2ff';
    c.lineWidth = 3.4 * u;
    c.stroke();
    // the chip is the PPD mark
    c.strokeStyle = '#3fdcff';
    drawLogo(c, 46 * u, 128 * u, 112 * u, 1.9);
    // contactless waves
    c.lineCap = 'round';
    c.lineWidth = 6 * u;
    c.strokeStyle = '#8fe6ff';
    [16, 32, 48].forEach((r) => {
      c.beginPath();
      c.arc(188 * u, 170 * u, r * u, -0.72, 0.72);
      c.stroke();
    });
    c.fillStyle = '#ffffff';
    c.textBaseline = 'alphabetic';
    c.font = `700 ${40 * u}px ${DISPLAY}`;
    c.fillText('PPD Technology', 46 * u, 74 * u);
    // number
    for (let g = 0; g < 3; g += 1) {
      for (let d = 0; d < 4; d += 1) {
        c.beginPath();
        c.arc((58 + g * 128 + d * 24) * u, 288 * u, 7.5 * u, 0, 6.2832);
        c.fill();
      }
    }
    c.font = `700 ${42 * u}px ${DISPLAY}`;
    c.fillText('4242', 436 * u, 303 * u);
    c.fillStyle = '#a9c4ff';
    c.font = `650 ${32 * u}px ${DISPLAY}`;
    c.fillText('Your business', 47 * u, 360 * u);
  },
  check(c, W, H) {
    const s = Math.min(W, H) * 0.96;
    c.translate(W / 2, H / 2);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = 'rgba(46,211,160,0.75)';
    c.lineWidth = s * 0.03;
    c.beginPath();
    c.arc(0, 0, s * 0.46, 0, 6.2832);
    c.stroke();
    c.strokeStyle = '#8dffd8';
    c.lineWidth = s * 0.105;
    c.beginPath();
    c.moveTo(-s * 0.2, s * 0.02);
    c.lineTo(-s * 0.055, s * 0.165);
    c.lineTo(s * 0.215, -s * 0.15);
    c.stroke();
  },
  logo(c, W, H) {
    const w = Math.min(W, (H * 32) / 24);
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#d8f6ff');
    g.addColorStop(0.5, '#3fdcff');
    g.addColorStop(1, '#4b74ff');
    c.strokeStyle = g;
    drawLogo(c, (W - w) / 2, (H - (w * 24) / 32) / 2, w, 1.7);
  },
};

const paintText = (text: string): Paint => (c, W, H) => {
  const words = text.trim().split(/\s+/);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const font = (px: number) => `750 ${px}px ${DISPLAY}`;
  c.font = font(100);
  (c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '-4px';
  // the break that gives the biggest letters
  let best = { px: 0, lines: [text] };
  for (let cut = 0; cut < words.length; cut += 1) {
    const lines = cut === 0 ? [words.join(' ')] : [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
    const wide = Math.max(...lines.map((l) => c.measureText(l).width));
    const px = Math.min(((W * 0.97) / wide) * 100, (H * 0.94) / (lines.length * 1.02));
    if (px > best.px) best = { px, lines };
  }
  c.font = font(best.px);
  (c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${-0.04 * best.px}px`;
  const g = c.createLinearGradient(W * 0.08, 0, W * 0.92, 0);
  g.addColorStop(0, '#7fe6ff');
  g.addColorStop(0.42, '#ffffff');
  g.addColorStop(1, '#7c98ff');
  c.fillStyle = g;
  c.strokeStyle = g;
  c.lineJoin = 'round';
  c.lineWidth = Math.max(2.4, best.px * 0.022);
  best.lines.forEach((line, i) => {
    const y = H / 2 + (i - (best.lines.length - 1) / 2) * best.px * 0.98 + best.px * 0.03;
    // a bright outer edge only: the font's letters are built from overlapping
    // pieces, and stroking alone would show the seams inside them
    c.strokeText(line, W / 2, y);
    c.globalCompositeOperation = 'destination-out';
    c.fillText(line, W / 2, y);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 0.66;
    c.fillText(line, W / 2, y);
    c.globalAlpha = 1;
  });
};

const paintPicture = (src: string): Paint => async (c, W, H) => {
  const img = new Image();
  img.src = src;
  await img.decode();
  const k = Math.min(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * k;
  const h = img.naturalHeight * k;
  c.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  // drop a pale flat background, keep the colour
  const data = c.getImageData(0, 0, c.canvas.width, c.canvas.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const hi = Math.max(d[i], d[i + 1], d[i + 2]);
    const lo = Math.min(d[i], d[i + 1], d[i + 2]);
    if (lo > 150 && hi - lo < 70) d[i + 3] = 0;
    else d[i + 3] = (d[i + 3] * Math.min(1, 0.25 + hi / 255)) | 0;
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.putImageData(data, 0, 0);
};

const paintFor = (form: string): Paint => {
  if (form.startsWith('text:')) return paintText(form.slice(5) || 'Your Agency');
  if (form.startsWith('mark:')) return paintPicture(form.slice(5));
  return paints[form] || paints.logo;
};

const draw = async (form: string, w: number, h: number, scale = 1) => {
  const cv = document.createElement('canvas');
  cv.width = Math.max(2, Math.round(w * scale));
  cv.height = Math.max(2, Math.round(h * scale));
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.scale(scale, scale);
  await paintFor(form)(c, w, h);
  return cv;
};

// ── shaders ─────────────────────────────────────────────────
const VERT = `
attribute vec4 aSeed; attribute vec4 aFrom; attribute vec4 aTo; attribute vec4 aFromC; attribute vec4 aToC;
uniform vec2 uRes; uniform float uDpr, uTime, uScroll, uGather, uSwap, uPulse, uSheen, uSpan; uniform vec2 uCenter; uniform mat3 uRot; uniform vec3 uPointer;
varying vec4 vColor;
float ease(float t){ return t*t*t*(t*(t*6.-15.)+10.); }
void main(){
  float n = aSeed.y;
  // where it drifts when it belongs to nothing
  float field = uRes.y + 240.;
  float deep = .08 + aSeed.z*.34;
  vec2 star = vec2(aSeed.x*uRes.x, mod(aSeed.w*field - uScroll*deep - uTime*deep*40., field) - 120.);
  float g = ease(clamp(uGather*1.55 - n*.55, 0., 1.));
  float s = ease(clamp(uSwap*1.6 - aSeed.w*.6, 0., 1.));
  float air = sin(3.14159*g), hop = sin(3.14159*s);
  vec4 p = mix(aFrom, aTo, s);
  vec3 q = p.xyz;
  float a = aSeed.z*6.2832;
  q += hop*vec3(cos(a)*46., sin(a)*46., 60. + 190.*aSeed.x);
  q.xy += .45*vec2(sin(uTime*1.1 + a), cos(uTime*.9 + a*1.7));
  // ripple
  float wave = 0.;
  if (uPulse >= 0.) { float r = length(q.xy) - uPulse*760.; wave = exp(-r*r/5200.)*exp(-uPulse*1.7); q.z += wave*95.; }
  vec3 wpos = uRot*q;
  wpos.z += air*420.*(aSeed.x - .25);
  float per = 1150./(1150. - min(wpos.z, 900.));
  vec2 shape = uCenter + wpos.xy*per;
  vec2 way = shape - star;
  vec2 pos = mix(star, shape, g) + vec2(-way.y, way.x)*air*.16*(n - .5)*2.;
  // the pointer parts them
  vec2 off = pos - uPointer.xy; float near = exp(-dot(off, off)/5200.)*uPointer.z*g;
  pos += normalize(off + .001)*near*24.;
  // light moving across
  float band = (q.x*.86 - q.y*.5)/uSpan - uSheen;
  float light = .92 + .6*exp(-band*band*26.) + wave*1.6 + near*.5;
  vec4 c = mix(aFromC, aToC, s);
  vColor = vec4(c.rgb*light, g*c.a*(1. - .25*hop) + air*.28*step(.45, n));
  gl_Position = vec4(pos.x/uRes.x*2. - 1., 1. - pos.y/uRes.y*2., 0., 1.);
  gl_PointSize = max(2., p.w*2.1*per*(1. + wave*.7)*(.75 + .5*n)*uDpr);
}`;
const FRAG = `
precision mediump float; varying vec4 vColor;
void main(){ float d = length(gl_PointCoord - .5)*2.; float a = (smoothstep(.52, .2, d) + .16*exp(-d*d*4.)*(1. - d))*vColor.a; gl_FragColor = vec4(vColor.rgb*a, a*.82); }`;

interface Host {
  el: HTMLElement;
  form: string;
  w: number;
  h: number;
  shape: Shape | null;
  pulseAt: number;
}

let api: { pulse: (el: HTMLElement) => void } = { pulse: () => {} };
export const pulse = (el: HTMLElement) => api.pulse(el);

export function initConstellation() {
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-stars]'));
  if (!els.length || document.querySelector('canvas.stars')) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const cv = document.createElement('canvas');
  cv.className = 'stars';
  cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });

  // the same drawing as a flat picture, for browsers without WebGL
  const flat = () => {
    cv.remove();
    document.documentElement.classList.add('stars-flat');
    const place = async (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      if (r.width < 4) return;
      const form = el.dataset.stars || 'logo';
      await document.fonts?.ready;
      const pic = await draw(form, r.width, r.height, Math.min(2, window.devicePixelRatio || 1));
      if (el.dataset.stars === form) el.querySelector('canvas')?.remove(), el.append(pic);
    };
    els.forEach((el) => {
      place(el);
      new MutationObserver(() => place(el)).observe(el, { attributes: true, attributeFilter: ['data-stars'] });
    });
  };
  if (!gl) return flat();

  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return flat();
  gl.useProgram(prog);
  document.body.prepend(cv);
  // sit above the drifting star canvas if there is one
  document.querySelector('canvas.space')?.after(cv);

  const small = window.innerWidth < 800;
  const steady = 'starsSteady' in document.documentElement.dataset; // keep every particle, for screenshots
  const N = small ? 11000 : 32000;
  let count = N;
  const rank = new Uint32Array(N).map((_, i) => i);
  for (let i = N - 1; i > 0; i -= 1) {
    const j = (Math.random() * (i + 1)) | 0;
    [rank[i], rank[j]] = [rank[j], rank[i]];
  }
  const seed = new Float32Array(N * 4);
  for (let i = 0; i < N; i += 1) {
    seed[i * 4] = Math.min(1, Math.max(0, rank[i] / N + (Math.random() - 0.5) * 0.5));
    seed[i * 4 + 1] = Math.random();
    seed[i * 4 + 2] = Math.random();
    seed[i * 4 + 3] = Math.random();
  }
  const attr = (name: string, size: number, type: number, norm: boolean) => {
    const loc = gl.getAttribLocation(prog, name);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, type, norm, 0, 0);
    return (data: Float32Array | Uint8Array) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    };
  };
  attr('aSeed', 4, gl.FLOAT, false)(seed);
  const setFrom = attr('aFrom', 4, gl.FLOAT, false);
  const setTo = attr('aTo', 4, gl.FLOAT, false);
  const setFromC = attr('aFromC', 4, gl.UNSIGNED_BYTE, true);
  const setToC = attr('aToC', 4, gl.UNSIGNED_BYTE, true);
  const U = (n: string) => gl.getUniformLocation(prog, n);
  const u = { res: U('uRes'), dpr: U('uDpr'), time: U('uTime'), scroll: U('uScroll'), gather: U('uGather'), swap: U('uSwap'), pulse: U('uPulse'), sheen: U('uSheen'), span: U('uSpan'), center: U('uCenter'), rot: U('uRot'), pointer: U('uPointer') };
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let W = 0;
  let H = 0;
  let dpr = 1;
  const size = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    gl.viewport(0, 0, cv.width, cv.height);
  };
  size();

  // turn a drawing into N points, more of them where the drawing is stronger
  const sample = async (form: string, w: number, h: number): Promise<Shape> => {
    await document.fonts?.ready;
    const pic = await draw(form, w, h);
    const pw = pic.width;
    const { data } = pic.getContext('2d')!.getImageData(0, 0, pw, pic.height);
    const sum = new Float32Array(data.length / 4);
    let total = 0;
    for (let i = 0; i < sum.length; i += 1) {
      const a = data[i * 4 + 3] / 255;
      total += a < 0.02 ? 0 : a * (0.3 + 0.9 * a);
      sum[i] = total;
    }
    const pts: number[][] = [];
    let k = 0;
    for (let i = 0; i < N; i += 1) {
      const t = ((i + Math.random()) / N) * total;
      while (k < sum.length - 1 && sum[k] < t) k += 1;
      pts.push([(k % pw) + Math.random() - w / 2, ((k / pw) | 0) + Math.random() - h / 2, k]);
    }
    // neighbours in the sky stay neighbours in the shape
    pts.sort((p, q) => p[0] - q[0]);
    const pos = new Float32Array(N * 4);
    const col = new Uint8Array(N * 4);
    const each = Math.sqrt((total / N) * 1.5); // px that one particle has to cover
    const dot = Math.min(3.4, Math.max(1.25, each * (form.startsWith('text:') ? 1.42 : 1.12)));
    const depth = form === 'card' ? 3 : form.startsWith('text:') ? 9 : 16; // px of thickness
    for (let i = 0; i < N; i += 1) {
      const [x, y, at] = pts[rank[i]];
      const strong = data[at * 4 + 3] / 255;
      pos[i * 4] = x;
      pos[i * 4 + 1] = y;
      pos[i * 4 + 2] = (Math.random() - 0.5) * depth + (strong > 0.4 ? 4 : 0);
      pos[i * 4 + 3] = strong > 0.4 ? dot : dot * 0.72;
      // lift dark pixels so every colour glows
      const r = data[at * 4];
      const g = data[at * 4 + 1];
      const b = data[at * 4 + 2];
      const lift = Math.min(3, Math.max(1, 215 / Math.max(r, g, b, 1)));
      col[i * 4] = Math.min(255, r * lift);
      col[i * 4 + 1] = Math.min(255, g * lift);
      col[i * 4 + 2] = Math.min(255, b * lift);
      col[i * 4 + 3] = strong > 0.4 ? 245 : 135;
    }
    return { pos, col };
  };

  const hosts: Host[] = els.map((el) => ({ el, form: '', w: 0, h: 0, shape: null, pulseAt: -1e9 }));
  let now: Host | null = null; // whose shape the particles are in
  let from: Shape | null = null;
  let to: Shape | null = null;
  let gather = 0;
  let swap = 1;
  let tilt = 0;
  let touch = 0; // how much the pointer may disturb the shape
  let awake = document.documentElement.classList.contains('is-ready') || reduced;

  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const take = (shape: Shape, morph: boolean) => {
    if (morph && from && to) {
      // start from wherever each particle is right now
      const pos = new Float32Array(N * 4);
      const col = new Uint8Array(N * 4);
      for (let i = 0; i < N; i += 1) {
        const s = ease(Math.min(1, Math.max(0, swap * 1.6 - seed[i * 4 + 3] * 0.6)));
        for (let k = i * 4; k < i * 4 + 4; k += 1) {
          pos[k] = from.pos[k] + (to.pos[k] - from.pos[k]) * s;
          col[k] = from.col[k] + (to.col[k] - from.col[k]) * s;
        }
      }
      from = { pos, col };
      swap = reduced ? 1 : 0;
    } else {
      from = shape;
      swap = 1;
    }
    to = shape;
    setFrom(from.pos);
    setFromC(from.col);
    setTo(to.pos);
    setToC(to.col);
  };

  // rebuild a host's shape when its form or its size changes
  const refresh = async (host: Host) => {
    const w = host.el.offsetWidth;
    const h = host.el.offsetHeight;
    const form = host.el.dataset.stars || 'logo';
    if (w < 20 || h < 20 || (form === host.form && Math.abs(w - host.w) < 2 && Math.abs(h - host.h) < 2)) return;
    host.form = form;
    host.w = w;
    host.h = h;
    try {
      const shape = await sample(form, w, h);
      if (host.form !== form) return; // changed again meanwhile
      host.shape = shape;
      if (now === host) take(shape, true);
      wake();
    } catch {
      /* a picture that will not load just leaves the sky empty */
    }
  };
  hosts.forEach((host) => {
    refresh(host);
    new MutationObserver(() => refresh(host)).observe(host.el, { attributes: true, attributeFilter: ['data-stars'] });
  });

  const wanted = (host: Host) => {
    const r = host.el.getBoundingClientRect();
    if (!host.shape || r.width < 20) return 0;
    const lead = parseFloat(host.el.dataset.starsLeave || '0.3') * (small ? 0.6 : 1);
    const enter = (H * 0.96 - r.top) / (H * 0.42);
    const leave = (r.top + r.height * 0.5 + H * 0.06) / (H * lead);
    return Math.max(0, Math.min(1, enter, leave));
  };

  const pointer = { x: -999, y: -999, tx: 0, ty: 0, on: 0, want: 0 };
  if (window.matchMedia('(hover: hover)').matches && !reduced) {
    window.addEventListener(
      'pointermove',
      (e) => {
        pointer.x = e.clientX;
        pointer.y = e.clientY;
        pointer.want = 1;
      },
      { passive: true },
    );
    document.documentElement.addEventListener('pointerleave', () => (pointer.want = 0));
  }

  const rotation = (x: number, y: number, z: number) => {
    const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
    return new Float32Array([c * e, b * d * e + a * f, -a * d * e + b * f, -c * f, -b * d * f + a * e, a * d * f + b * e, d, -b * c, a * c]);
  };

  let raf = 0;
  let last = 0;
  let clock = 0;
  let blank = true;
  let slow = 0;
  let seen = 0;
  const frame = (t: number) => {
    raf = 0;
    const gap = last ? t - last : 16;
    const dt = Math.min(steady ? 0.4 : 0.05, gap / 1000);
    last = t;
    clock += reduced ? 0 : dt;

    let best: Host | null = null;
    let goal = 0;
    hosts.forEach((host) => {
      const v = wanted(host);
      if (v > goal) [best, goal] = [host, v];
    });
    if (!awake) goal = 0;
    // let go of one shape before gathering the next
    if (best && best !== now) {
      if (gather < 0.03) {
        now = best;
        take((best as Host).shape!, false);
      } else goal = 0;
    }
    if (reduced) gather = goal > 0.2 ? 1 : 0;
    else gather += Math.max(-dt * 1.9, Math.min(dt * 0.85, goal - gather));
    swap = Math.min(1, swap + dt / 1.15);

    if (gather <= 0.001 || !now) {
      if (!blank) gl.clear(gl.COLOR_BUFFER_BIT);
      blank = true;
      if (goal > 0 || (best && best !== now)) raf = requestAnimationFrame(frame);
      else last = 0;
      return;
    }
    blank = false;

    const r = now.el.getBoundingClientRect();
    pointer.on += (pointer.want - pointer.on) * 0.08;
    const lean = (v: number) => Math.max(-1, Math.min(1, v));
    pointer.tx += (lean((pointer.x - (r.left + r.width / 2)) / (W * 0.5)) * pointer.on - pointer.tx) * 0.06;
    pointer.ty += (lean((pointer.y - (r.top + r.height / 2)) / (H * 0.5)) * pointer.on - pointer.ty) * 0.06;
    // the card leans; ease in and out of that so a change of shape never jumps
    const leanTo = now.form === 'card' ? 1 : 0;
    tilt = gather < 0.05 || reduced ? leanTo : tilt + (leanTo - tilt) * Math.min(1, dt * 3.2);
    const isText = now.form.startsWith('text:');
    const sway = reduced ? 0 : 1;
    const swing = isText ? 0.1 : 0.34;
    const rot = rotation(
      0.3 * tilt - pointer.ty * swing + sway * Math.sin(clock * 0.55) * swing * 0.2,
      -0.42 * tilt + pointer.tx * swing * 1.3 + sway * Math.sin(clock * 0.42) * swing * 0.45,
      -0.13 * tilt,
    );
    const beat = (t - now.pulseAt) / 1000;

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.res, W, H);
    gl.uniform1f(u.dpr, dpr);
    gl.uniform1f(u.time, clock);
    gl.uniform1f(u.scroll, window.scrollY);
    gl.uniform1f(u.gather, gather);
    gl.uniform1f(u.swap, swap);
    gl.uniform1f(u.pulse, !reduced && beat < 2.4 ? beat : -1);
    gl.uniform1f(u.span, now.w);
    gl.uniform1f(u.sheen, reduced ? -0.1 : ((clock * 0.22) % 1.9) - 0.95 + pointer.tx * 0.2);
    gl.uniform2f(u.center, r.left + r.width / 2, r.top + r.height / 2);
    gl.uniformMatrix3fv(u.rot, false, rot);
    // leave a tick alone: the pointer is usually right on top of it
    touch += ((now.form === 'check' || swap < 0.85 ? 0 : 1) - touch) * Math.min(1, dt * (swap < 0.85 ? 9 : 2.4));
    gl.uniform3f(u.pointer, pointer.x, pointer.y, pointer.on * touch);
    gl.drawArrays(gl.POINTS, 0, count);

    // struggling machine: fewer particles
    if (!reduced && !steady && document.visibilityState === 'visible' && seen < 90) {
      seen += 1;
      if (gap > 34) slow += 1;
      if (seen === 90) {
        if (slow > 45 && count > N * 0.4) [count, seen] = [Math.round(count * 0.6), 0];
        slow = 0;
      }
    }
    if (!reduced) raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  };

  // wait for the entrance to finish, then gather
  if (!awake) {
    const look = new MutationObserver(() => {
      if (!document.documentElement.classList.contains('is-ready')) return;
      awake = true;
      look.disconnect();
      wake();
    });
    look.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }
  window.addEventListener('scroll', wake, { passive: true });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    wake();
  });
  let timer = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      size();
      hosts.forEach(refresh);
      wake();
    }, 150);
  });
  cv.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(raf);
    flat();
  });
  api = {
    pulse(el) {
      const host = hosts.find((h) => h.el === el);
      if (host) host.pulseAt = performance.now();
      wake();
    },
  };
  wake();
}
