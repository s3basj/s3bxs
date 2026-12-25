// Física de la torre (Rapier): bloques, sacar con el dedo, colocar arriba, caída y estado compacto.
import RAPIER from '@dimforge/rapier3d-compat';

export const H = 0.6, W = 1, L = 3, LEVELS = 18, N = 54, GRAV = -30;
const FOOT = 1.5;            // media anchura de la huella de la torre
const DROP = 0.5 * H;        // cuánto debe bajar un bloque para contar como caído
const DT = 1 / 120;
// "mano": resorte con fuerza limitada a lo que puede hacer una persona (unas 40 veces el peso de un bloque).
// Entre más lejos va la mano del bloque, más fuerza: un tirón rápido jala fuerte, uno lento es suave.
const PULL = { k: 1500, c: 35, max: 1200 };
export const TENSE = 600;                  // fuerza a la que la línea del dedo ya se ve roja
const GRIP = { k: 900, c: 60, max: 150 };  // los dedos sostienen el bloque derecho: aceleración angular deseada y torque máximo
const TREMOR = { per: 0.02, calm: 1, max: 0.3 };   // pulso: moverse rápido hace temblar la mano
const SHORT = 0.015;                       // algunos bloques del centro son un poco más bajos (flojos)
const TOL = 0.006;                         // variación de fábrica de la altura de los bloques
// madera: cuesta más empezar a moverla (estática) que mantenerla deslizando (dinámica).
// El bloque que llevas en la mano es el que desliza; el resto de la torre se agarra con la estática.
const MU_STATIC = 0.45, MU_SLIDE = 0.28;
const RELEASE_KEEP = 0.12; // qué parte de la velocidad conserva el bloque al soltarlo
const HAND_SPEED = 9;      // la mano va hacia donde apuntas, pero no más rápido que una mano de verdad
const LIFT_MAX = 26;                       // hasta dónde puede subir la mano

export const ready = RAPIER.init();

function rng(seed) {         // mulberry32: la misma torre en todos los dispositivos
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const S2 = Math.SQRT1_2;
const QX = { x: 0, y: 0, z: 0, w: 1 };          // eje largo en x
const QZ = { x: 0, y: S2, z: 0, w: S2 };        // eje largo en z

export function rotate(q, v) {   // q * v * q⁻¹
  const { x, y, z, w } = q;
  const ix = w * v.x + y * v.z - z * v.y, iy = w * v.y + z * v.x - x * v.z;
  const iz = w * v.z + x * v.y - y * v.x, iw = -x * v.x - y * v.y - z * v.z;
  return {
    x: ix * w + iw * -x + iy * -z - iz * -y,
    y: iy * w + iw * -y + iz * -x - ix * -z,
    z: iz * w + iw * -z + ix * -y - iy * -x,
  };
}
const conj = q => ({ x: -q.x, y: -q.y, z: -q.z, w: q.w });
const mul = (a, b) => ({
  w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
  y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
  z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
});
const cap = (v, m) => { const n = Math.hypot(v.x, v.y, v.z); return n > m ? { x: v.x * m / n, y: v.y * m / n, z: v.z * m / n } : v; };

export class Sim {
  constructor(seed) {
    const w = this.world = new RAPIER.World({ x: 0, y: GRAV, z: 0 });
    w.timestep = DT;
    w.numSolverIterations = 8;
    w.numAdditionalFrictionIterations = 4;
    w.integrationParameters.contact_natural_frequency = 60;
    w.createCollider(RAPIER.ColliderDesc.cuboid(30, 0.5, 30).setTranslation(0, -0.5, 0).setFriction(0.6));

    const r = rng(seed);
    this.blocks = [];
    let base = 0;
    for (let lv = 0; lv < LEVELS; lv++) {
      let top = 0;
      // como en una torre de verdad: en algunos pisos hay bloques un poco más bajos, que quedan flojos
      const pat = r(), side = r() < 0.5 ? 0 : 2;
      const short = j => lv < LEVELS - 1 && pat < 0.6 && j === 1;
      for (let j = 0; j < 3; j++) {
        const hy = (H - (short(j) ? SHORT : 0) + (r() - 0.5) * TOL) / 2;
        const hx = (L - 0.04 - r() * 0.03) / 2;
        const hz = (W - 0.03 - r() * 0.015) / 2;
        const off = (j - 1) * W, even = lv % 2 === 0;
        const rb = w.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(even ? 0 : off, base + hy, even ? off : 0)
          .setRotation(even ? QX : QZ)
          .setLinearDamping(0.05).setAngularDamping(0.1));
        const col = w.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz)
          .setDensity(1 / (8 * hx * hy * hz)).setFriction(MU_STATIC).setRestitution(0), rb);
        this.blocks.push({ rb, col, half: { x: hx, y: hy, z: hz }, tone: r(), rest: base + hy });
        top = Math.max(top, 2 * hy);
      }
      base += top + 0.002;
    }
    this.held = null;    // { i, local, target }
    this.acc = 0;
    for (let k = 0; k < 120; k++) w.step();   // asentar la torre
    this.calmDown();
  }

  pos(i) { return this.blocks[i].rb.translation(); }
  rot(i) { return this.blocks[i].rb.rotation(); }

  step(dt) {
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= DT) {
      this.acc -= DT;
      const h = this.held;
      if (h && h.target) {
        if (h.goal) {   // acercar la mano al objetivo con velocidad limitada
          const dx = h.goal.x - h.target.x, dy = h.goal.y - h.target.y, dz = h.goal.z - h.target.z;
          const d = Math.hypot(dx, dy, dz), mv = HAND_SPEED * DT;
          h.target = d <= mv ? { ...h.goal } : { x: h.target.x + dx * mv / d, y: h.target.y + dy * mv / d, z: h.target.z + dz * mv / d };
        }
        const rb = this.blocks[h.i].rb, p0 = rb.translation(), q = rb.rotation();
        const d = rotate(q, h.local), p = { x: p0.x + d.x, y: p0.y + d.y, z: p0.z + d.z };
        // pulso de la mano: entre más rápido se mueve, menos precisa (tiembla de lado y arriba/abajo)
        if (h.prev) {
          const sp = Math.hypot(h.target.x - h.prev.x, h.target.y - h.prev.y, h.target.z - h.prev.z) / DT;
          h.spd += (sp - h.spd) * 0.04;
        }
        h.prev = { ...h.target };
        for (const k of ['x', 'y', 'z']) h.n[k] += ((Math.random() * 2 - 1) - h.n[k]) * 0.06;
        const A = Math.min(TREMOR.max, TREMOR.per * Math.max(0, h.spd - TREMOR.calm));
        const tg = { x: h.target.x + A * h.n.x * 3, y: h.target.y + A * h.n.y * 1.5, z: h.target.z + A * h.n.z * 3 };
        const v = rb.linvel(), a = rb.angvel();
        const vp = { x: v.x + a.y * d.z - a.z * d.y, y: v.y + a.z * d.x - a.x * d.z, z: v.z + a.x * d.y - a.y * d.x };
        const f = {
          x: PULL.k * (tg.x - p.x) - PULL.c * vp.x,
          y: PULL.k * (tg.y - p.y) - PULL.c * vp.y,
          z: PULL.k * (tg.z - p.z) - PULL.c * vp.z,
        };
        h.force = Math.min(PULL.max, Math.hypot(f.x, f.y, f.z)) / TENSE; h.point = p;   // tensión para la línea del dedo
        rb.resetForces(true); rb.resetTorques(true);
        rb.addForceAtPoint(cap(f, PULL.max), p, true);
        // agarre: corrige la orientación con una aceleración angular amortiguada, según la inercia del bloque
        const qe = mul(q, conj(h.q0)), sg = qe.w < 0 ? -2 : 2;
        const al = rotate(conj(q), {
          x: -GRIP.k * sg * qe.x - GRIP.c * a.x,
          y: -GRIP.k * sg * qe.y - GRIP.c * a.y,
          z: -GRIP.k * sg * qe.z - GRIP.c * a.z,
        });
        const I = rb.principalInertia();
        rb.addTorque(cap(rotate(q, { x: al.x * I.x, y: al.y * I.y, z: al.z * I.z }), GRIP.max), true);
      }
      this.world.step();
    }
  }

  // ---- estado compacto (Int16 → base64, ~1 KB) ----
  encode() {
    const a = new Int16Array(N * 7);
    const c = v => Math.max(-32767, Math.min(32767, Math.round(v)));
    this.blocks.forEach(({ rb }, i) => {
      const p = rb.translation(), q = rb.rotation();
      a.set([c(p.x * 1000), c(p.y * 1000), c(p.z * 1000),
        c(q.x * 32767), c(q.y * 32767), c(q.z * 32767), c(q.w * 32767)], i * 7);
    });
    const u = new Uint8Array(a.buffer);
    let s = '';
    for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
    return btoa(s);
  }
  static decode(str) {
    if (typeof str !== 'string' || str.length > 1200) return null;
    let bin;
    try { bin = atob(str); } catch { return null; }
    if (bin.length !== N * 14) return null;
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    const a = new Int16Array(u.buffer), out = new Float32Array(N * 7);
    for (let i = 0; i < N; i++) {
      for (let k = 0; k < 3; k++) out[i * 7 + k] = a[i * 7 + k] / 1000;
      const x = a[i * 7 + 3], y = a[i * 7 + 4], z = a[i * 7 + 5], w = a[i * 7 + 6];
      const m = Math.hypot(x, y, z, w) || 1;
      out[i * 7 + 3] = x / m; out[i * 7 + 4] = y / m; out[i * 7 + 5] = z / m; out[i * 7 + 6] = w / m;
    }
    return out;
  }
  apply(arr) {   // poner la torre en el estado recibido, quieta
    this.release();
    this.blocks.forEach(({ rb }, i) => {
      rb.setEnabled(true);
      rb.setTranslation({ x: arr[i * 7], y: arr[i * 7 + 1], z: arr[i * 7 + 2] }, false);
      rb.setRotation({ x: arr[i * 7 + 3], y: arr[i * 7 + 4], z: arr[i * 7 + 5], w: arr[i * 7 + 6] }, false);
      rb.setLinvel({ x: 0, y: 0, z: 0 }, false); rb.setAngvel({ x: 0, y: 0, z: 0 }, false);
      rb.resetForces(false); rb.resetTorques(false);
      rb.sleep();
    });
    this.recordRest();
  }

  // ---- pisos y reglas ----
  onTower(i) { const p = this.pos(i); return Math.abs(p.x) < FOOT + 0.25 && Math.abs(p.z) < FOOT + 0.25; }
  levelOf(i) { return Math.round((this.pos(i).y - H / 2) / (H + 0.003)); }
  top(skip = -1) {
    let max = -1, count = 0;
    this.blocks.forEach((_, i) => {
      if (i === skip || !this.onTower(i)) return;
      const l = this.levelOf(i);
      if (l > max) { max = l; count = 1; } else if (l === max) count++;
    });
    return { max, count };
  }
  canGrab(i) {
    if (!this.onTower(i)) return false;
    const { max, count } = this.top();
    return this.levelOf(i) < max - (count < 3 ? 1 : 0);
  }

  // ---- sacar ----
  wakeAll() { this.blocks.forEach(({ rb }) => rb.wakeUp()); }
  grab(i, point) {
    this.release();
    this.wakeAll();
    const rb = this.blocks[i].rb, p = rb.translation();
    const local = rotate(conj(rb.rotation()), { x: point.x - p.x, y: point.y - p.y, z: point.z - p.z });
    this.held = { i, local, target: { ...point }, goal: { ...point }, spd: 0, n: { x: 0, y: 0, z: 0 }, q0: { ...rb.rotation() } };
    rb.setAngularDamping(3);
    this.blocks[i].col.setFriction(MU_SLIDE);
  }
  moveHand(p) {
    if (!this.held) return;
    const r = Math.hypot(p.x, p.z), k = r > 9 ? 9 / r : 1;
    this.held.goal = { x: p.x * k, y: Math.min(LIFT_MAX, Math.max(0.3, p.y)), z: p.z * k };
  }
  turnHeld() {   // girar 90° el bloque en la mano (modo normal)
    if (this.held) this.held.q0 = mul({ x: 0, y: S2, z: 0, w: S2 }, this.held.q0);
  }
  topSurface(skip = -1) {   // altura de la cara de arriba de la torre
    let y = 0;
    this.blocks.forEach(({ rb, half }, k) => {
      if (k === skip || !rb.isEnabled() || !this.onTower(k)) return;
      y = Math.max(y, rb.translation().y + half.y);
    });
    return y;
  }
  letGo() {   // modo normal: soltar el bloque donde está; placed() dice después si quedó arriba
    this.release();
    this.wakeAll();
  }
  placed(i) {   // ¿quedó arriba? vale completar el piso de más arriba o empezar uno nuevo
    return this.onTower(i) && this.pos(i).y > this.topSurface(i) - 0.5;
  }
  toHand(i) {   // el bloque se resbaló sin tumbar la torre: vuelve a la mano, encima de la torre
    const rb = this.blocks[i].rb, p = { x: 0, y: this.topSurface(i) + 1.5, z: 0 };
    rb.setTranslation(p, true); rb.setRotation(QX, true);
    rb.setLinvel({ x: 0, y: 0, z: 0 }, true); rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
    this.grab(i, p);
  }
  release() {
    if (!this.held) return;
    const rb = this.blocks[this.held.i].rb;
    rb.resetForces(true); rb.resetTorques(true); rb.setAngularDamping(0.1);
    // los dedos frenan el bloque antes de soltarlo: no sale disparado por inercia (antes, varios clics lo sacaban)
    const v = rb.linvel(), w = rb.angvel(), k = RELEASE_KEEP;
    rb.setLinvel({ x: v.x * k, y: v.y, z: v.z * k }, true);
    rb.setAngvel({ x: w.x * k, y: w.y * k, z: w.z * k }, true);
    this.blocks[this.held.i].col.setFriction(MU_STATIC);
    this.held = null;
  }
  isOut(i) {   // la caja del bloque ya no toca la huella de la torre
    const { rb, half } = this.blocks[i];
    const q = rb.rotation();
    let ex = 0, ez = 0;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const v = rotate(q, { x: sx * half.x, y: 0, z: sz * half.z });
      ex = Math.max(ex, Math.abs(v.x)); ez = Math.max(ez, Math.abs(v.z));
    }
    const p = rb.translation();
    return Math.abs(p.x) - ex > FOOT + 0.03 || Math.abs(p.z) - ez > FOOT + 0.03;
  }

  // ---- colocar arriba ----
  slots(i) {
    const { max, count } = this.top(i);
    const lv = count < 3 ? max : max + 1;
    let surf = 0, cx = 0, cz = 0, n = 0;
    this.blocks.forEach(({ rb, half }, k) => {
      if (k !== i && this.onTower(k) && this.levelOf(k) === lv - 1) {
        const p = rb.translation();
        surf = Math.max(surf, p.y + half.y); cx += p.x; cz += p.z; n++;
      }
    });
    if (n) { cx /= n; cz /= n; }      // el piso de abajo puede haberse corrido un poco
    const y = surf + this.blocks[i].half.y + 0.01;
    const along = lv % 2 === 0 ? 'x' : 'z';
    const out = [];
    for (let j = 0; j < 3; j++) {
      const off = (j - 1) * W;
      const busy = this.blocks.some(({ rb }, k) => {
        if (k === i || !this.onTower(k) || this.levelOf(k) !== lv) return false;
        const p = rb.translation();
        return Math.abs((along === 'x' ? p.z - cz : p.x - cx) - off) < 0.5;
      });
      if (!busy) out.push(along === 'x' ? { x: cx, y, z: cz + off, along, lv } : { x: cx + off, y, z: cz, along, lv });
    }
    return out;
  }
  lift(i) {   // el bloque sale de la simulación mientras el jugador lo lleva arriba
    this.release();
    const rb = this.blocks[i].rb;
    rb.setLinvel({ x: 0, y: 0, z: 0 }, false); rb.setAngvel({ x: 0, y: 0, z: 0 }, false);
    rb.setEnabled(false);
  }
  drop(i, slot) {
    const rb = this.blocks[i].rb;
    rb.setTranslation({ x: slot.x, y: slot.y, z: slot.z }, false);
    rb.setRotation(slot.along === 'x' ? QX : QZ, false);
    rb.setLinvel({ x: 0, y: 0, z: 0 }, false); rb.setAngvel({ x: 0, y: 0, z: 0 }, false);
    rb.setEnabled(true);
    this.wakeAll();
    this.blocks[i].rest = slot.y - 0.01;
  }
  orient(along) { return along === 'x' ? QX : QZ; }

  // ---- caída ----
  recordRest() { this.blocks.forEach(o => { o.rest = o.rb.translation().y; }); }
  calmDown() {
    this.blocks.forEach(({ rb }) => {
      rb.setLinvel({ x: 0, y: 0, z: 0 }, false); rb.setAngvel({ x: 0, y: 0, z: 0 }, false); rb.sleep();
    });
    this.recordRest();
  }
  fallen(skip = -1) {
    return this.blocks.some(({ rb, rest }, i) => i !== skip && rb.isEnabled() && rest - rb.translation().y > DROP);
  }
  fallenIn(arr, skip = -1) {   // lo mismo sobre un estado recibido; con más margen, para no acusar por un redondeo
    return this.blocks.some(({ rest }, i) => i !== skip && rest - arr[i * 7 + 1] > DROP * 1.5);
  }
  calm() {
    return this.blocks.every(({ rb }) => {
      if (rb.isSleeping() || !rb.isEnabled()) return true;
      const v = rb.linvel(), a = rb.angvel();
      return Math.hypot(v.x, v.y, v.z) < 0.04 && Math.hypot(a.x, a.y, a.z) < 0.06;
    });
  }
  awake() { return this.blocks.some(({ rb }) => rb.isEnabled() && !rb.isSleeping()); }
}
