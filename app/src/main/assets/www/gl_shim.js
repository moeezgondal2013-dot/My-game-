/*
 * Offline WebGL PBR-style 3D engine shim implementing the exact Three.js API
 * subset used by M-2 Motorway. Loaded seamlessly if the CDN Three.js script is
 * unreachable (e.g., offline APK / sandboxed emulator), so the 3D game always runs.
 */
(function (global) {
  if (global.THREE && global.THREE.WebGLRenderer) return;

  const DEG = Math.PI / 180;
  const Side = { FrontSide: 0, BackSide: 1, DoubleSide: 2 };
  const Wrap = { RepeatWrapping: 1000, ClampToEdgeWrapping: 1001, MirroredRepeatWrapping: 1002 };

  class Color {
    constructor(v) { this.r = 1; this.g = 1; this.b = 1; if (v !== undefined) this.set(v); }
    set(v) {
      if (v instanceof Color) { this.r = v.r; this.g = v.g; this.b = v.b; return this; }
      if (typeof v === 'number') {
        this.r = ((v >> 16) & 255) / 255;
        this.g = ((v >> 8) & 255) / 255;
        this.b = (v & 255) / 255;
        return this;
      }
      if (typeof v === 'string') {
        const s = v.replace('#', '');
        const n = parseInt(s.length === 3 ? s.split('').map(c => c + c).join('') : s, 16);
        if (!Number.isNaN(n)) this.set(n);
      }
      return this;
    }
    setHex(h) { return this.set(h); }
    copy(c) { this.r = c.r; this.g = c.g; this.b = c.b; return this; }
    clone() { return new Color().copy(this); }
    lerp(c, t) {
      this.r += (c.r - this.r) * t;
      this.g += (c.g - this.g) * t;
      this.b += (c.b - this.b) * t;
      return this;
    }
    multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; }
  }

  class Vector3 {
    constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; }
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; }
    clone() { return new Vector3(this.x, this.y, this.z); }
    add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
    sub(v) { this.x -= v.x; this.y -= v.y; this.z -= v.z; return this; }
    multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; }
    length() { return Math.hypot(this.x, this.y, this.z); }
    normalize() { const l = this.length() || 1; return this.multiplyScalar(1 / l); }
    cross(v) {
      const x = this.y * v.z - this.z * v.y;
      const y = this.z * v.x - this.x * v.z;
      const z = this.x * v.y - this.y * v.x;
      return this.set(x, y, z);
    }
    dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; }
    lerp(v, t) {
      this.x += (v.x - this.x) * t;
      this.y += (v.y - this.y) * t;
      this.z += (v.z - this.z) * t;
      return this;
    }
  }

  class Vector2 {
    constructor(x = 1, y = 1) { this.x = x; this.y = y; }
    set(x, y) { this.x = x; this.y = y; return this; }
  }

  // Minimal 4x4 column-major matrix math
  function m4Identity(out) {
    out.fill(0); out[0] = out[5] = out[10] = out[15] = 1; return out;
  }
  function m4Mul(out, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];
    for (let i = 0; i < 4; i++) {
      const b0 = b[i * 4], b1 = b[i * 4 + 1], b2 = b[i * 4 + 2], b3 = b[i * 4 + 3];
      out[i * 4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
      out[i * 4 + 1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
      out[i * 4 + 2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
      out[i * 4 + 3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    }
    return out;
  }
  function m4Compose(out, pos, rot, scl) {
    const cx = Math.cos(rot.x), sx = Math.sin(rot.x);
    const cy = Math.cos(rot.y), sy = Math.sin(rot.y);
    const cz = Math.cos(rot.z), sz = Math.sin(rot.z);
    // YXZ-compatible / XYZ Euler
    const ae = cx * cz, af = cx * sz, be = sx * cz, bf = sx * sz;
    let m00, m01, m02, m10, m11, m12, m20, m21, m22;
    if (rot.order === 'YXZ') {
      m00 = cy * cz + sy * sx * sz;
      m01 = cz * sy * sx - cy * sz;
      m02 = cx * sy;
      m10 = cx * sz;
      m11 = cx * cz;
      m12 = -sx;
      m20 = cy * sx * sz - cz * sy;
      m21 = cy * cz * sx + sy * sz;
      m22 = cy * cx;
    } else {
      m00 = cy * cz;
      m01 = -cy * sz;
      m02 = sy;
      m10 = af + be * sy;
      m11 = ae - bf * sy;
      m12 = -sx * cy;
      m20 = bf - ae * sy;
      m21 = be + af * sy;
      m22 = cx * cy;
    }
    out[0] = m00 * scl.x; out[1] = m10 * scl.x; out[2] = m20 * scl.x; out[3] = 0;
    out[4] = m01 * scl.y; out[5] = m11 * scl.y; out[6] = m21 * scl.y; out[7] = 0;
    out[8] = m02 * scl.z; out[9] = m12 * scl.z; out[10] = m22 * scl.z; out[11] = 0;
    out[12] = pos.x; out[13] = pos.y; out[14] = pos.z; out[15] = 1;
    return out;
  }
  function m4Perspective(out, fovDeg, aspect, near, far) {
    const f = 1 / Math.tan((fovDeg * DEG) / 2);
    out.fill(0);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) / (near - far);
    out[11] = -1;
    out[14] = (2 * far * near) / (near - far);
    return out;
  }
  function m4LookAt(out, eye, target, up) {
    let zx = eye.x - target.x, zy = eye.y - target.y, zz = eye.z - target.z;
    let zl = Math.hypot(zx, zy, zz) || 1; zx /= zl; zy /= zl; zz /= zl;
    let xx = up.y * zz - up.z * zy;
    let xy = up.z * zx - up.x * zz;
    let xz = up.x * zy - up.y * zx;
    let xl = Math.hypot(xx, xy, xz) || 1; xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;
    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye.x + xy * eye.y + xz * eye.z);
    out[13] = -(yx * eye.x + yy * eye.y + yz * eye.z);
    out[14] = -(zx * eye.x + zy * eye.y + zz * eye.z);
    out[15] = 1;
    return out;
  }

  class Euler {
    constructor(x = 0, y = 0, z = 0, order = 'XYZ') {
      this.x = x; this.y = y; this.z = z; this.order = order;
    }
    set(x, y, z, order) { this.x = x; this.y = y; this.z = z; if (order) this.order = order; return this; }
  }

  class Object3D {
    constructor() {
      this.position = new Vector3();
      this.rotation = new Euler();
      this.scale = new Vector3(1, 1, 1);
      this.children = [];
      this.parent = null;
      this.visible = true;
      this.castShadow = false;
      this.receiveShadow = false;
      this.userData = {};
      this._local = new Float32Array(16);
      this._world = new Float32Array(16);
      m4Identity(this._local);
      m4Identity(this._world);
    }
    add(...objs) {
      for (const o of objs) {
        if (!o || o === this) continue;
        if (o.parent) o.parent.remove(o);
        o.parent = this;
        this.children.push(o);
      }
      return this;
    }
    remove(o) {
      const i = this.children.indexOf(o);
      if (i >= 0) { this.children.splice(i, 1); o.parent = null; }
      return this;
    }
    updateWorldMatrix(parentMat) {
      m4Compose(this._local, this.position, this.rotation, this.scale);
      if (parentMat) m4Mul(this._world, parentMat, this._local);
      else this._world.set(this._local);
      for (const c of this.children) c.updateWorldMatrix(this._world);
    }
    traverse(fn) { fn(this); for (const c of this.children) c.traverse(fn); }
  }

  class Group extends Object3D {}
  class Scene extends Object3D {
    constructor() { super(); this.background = null; this.fog = null; }
  }

  class Fog {
    constructor(color, near = 10, far = 200) {
      this.isFog = true; this.color = new Color(color); this.near = near; this.far = far;
    }
  }
  class FogExp2 {
    constructor(color, density = 0.002) {
      this.isFogExp2 = true; this.color = new Color(color); this.density = density;
    }
  }

  class Light extends Object3D {
    constructor(color = 0xffffff, intensity = 1) {
      super(); this.color = new Color(color); this.intensity = intensity;
    }
  }
  class AmbientLight extends Light { constructor(c, i) { super(c, i); this.isAmbientLight = true; } }
  class HemisphereLight extends Light {
    constructor(sky, ground, i) { super(sky, i); this.groundColor = new Color(ground); this.isHemisphereLight = true; }
  }
  class DirectionalLight extends Light {
    constructor(c, i) {
      super(c, i); this.isDirectionalLight = true;
      this.shadow = { mapSize: new Vector2(1024, 1024), camera: { near: 1, far: 100, left: -30, right: 30, top: 30, bottom: -30 }, bias: 0 };
      this.target = new Object3D();
    }
  }
  class PointLight extends Light {
    constructor(c, i, distance = 0) {
      super(c, i); this.isPointLight = true; this.distance = distance;
    }
  }

  class PerspectiveCamera extends Object3D {
    constructor(fov = 60, aspect = 1.6, near = 0.1, far = 1000) {
      super();
      this.fov = fov; this.aspect = aspect; this.near = near; this.far = far;
      this.target = new Vector3(0, 0, -1);
      this.projectionMatrix = new Float32Array(16);
      this.viewMatrix = new Float32Array(16);
      this.updateProjectionMatrix();
    }
    updateProjectionMatrix() {
      m4Perspective(this.projectionMatrix, this.fov, this.aspect, this.near, this.far);
    }
    lookAt(x, y, z) {
      if (x && typeof x === 'object') this.target.copy(x);
      else this.target.set(x, y, z);
    }
  }

  class BufferAttribute {
    constructor(array, itemSize) {
      this.array = array; this.itemSize = itemSize; this.needsUpdate = true;
    }
  }

  class BufferGeometry {
    constructor() {
      this.attributes = {}; this.index = null; this._gpu = null; this._id = BufferGeometry._nextId++;
    }
    setAttribute(name, attr) { this.attributes[name] = attr; return this; }
    setIndex(arr) {
      this.index = arr instanceof BufferAttribute ? arr : new BufferAttribute(new Uint16Array(arr), 1);
      return this;
    }
    rotateX(a) {
      const p = this.attributes.position, n = this.attributes.normal;
      const c = Math.cos(a), s = Math.sin(a);
      if (p) for (let i = 0; i < p.array.length; i += 3) {
        const y = p.array[i + 1], z = p.array[i + 2];
        p.array[i + 1] = y * c - z * s; p.array[i + 2] = y * s + z * c;
      }
      if (n) for (let i = 0; i < n.array.length; i += 3) {
        const y = n.array[i + 1], z = n.array[i + 2];
        n.array[i + 1] = y * c - z * s; n.array[i + 2] = y * s + z * c;
      }
      return this;
    }
    rotateY(a) {
      const p = this.attributes.position, n = this.attributes.normal;
      const c = Math.cos(a), s = Math.sin(a);
      if (p) for (let i = 0; i < p.array.length; i += 3) {
        const x = p.array[i], z = p.array[i + 2];
        p.array[i] = x * c + z * s; p.array[i + 2] = -x * s + z * c;
      }
      if (n) for (let i = 0; i < n.array.length; i += 3) {
        const x = n.array[i], z = n.array[i + 2];
        n.array[i] = x * c + z * s; n.array[i + 2] = -x * s + z * c;
      }
      return this;
    }
    rotateZ(a) {
      const p = this.attributes.position, n = this.attributes.normal;
      const c = Math.cos(a), s = Math.sin(a);
      if (p) for (let i = 0; i < p.array.length; i += 3) {
        const x = p.array[i], y = p.array[i + 1];
        p.array[i] = x * c - y * s; p.array[i + 1] = x * s + y * c;
      }
      if (n) for (let i = 0; i < n.array.length; i += 3) {
        const x = n.array[i], y = n.array[i + 1];
        n.array[i] = x * c - y * s; n.array[i + 1] = x * s + y * c;
      }
      return this;
    }
    translate(tx, ty, tz) {
      const p = this.attributes.position;
      if (p) for (let i = 0; i < p.array.length; i += 3) {
        p.array[i] += tx; p.array[i + 1] += ty; p.array[i + 2] += tz;
      }
      return this;
    }
    computeVertexNormals() {
      const p = this.attributes.position.array;
      const idx = this.index ? this.index.array : null;
      const nrm = new Float32Array(p.length);
      const count = idx ? idx.length : p.length / 3;
      for (let i = 0; i < count; i += 3) {
        const a = (idx ? idx[i] : i) * 3;
        const b = (idx ? idx[i + 1] : i + 1) * 3;
        const c = (idx ? idx[i + 2] : i + 2) * 3;
        const abx = p[b] - p[a], aby = p[b + 1] - p[a + 1], abz = p[b + 2] - p[a + 2];
        const acx = p[c] - p[a], acy = p[c + 1] - p[a + 1], acz = p[c + 2] - p[a + 2];
        const nx = aby * acz - abz * acy;
        const ny = abz * acx - abx * acz;
        const nz = abx * acy - aby * acx;
        nrm[a] += nx; nrm[a + 1] += ny; nrm[a + 2] += nz;
        nrm[b] += nx; nrm[b + 1] += ny; nrm[b + 2] += nz;
        nrm[c] += nx; nrm[c + 1] += ny; nrm[c + 2] += nz;
      }
      for (let i = 0; i < nrm.length; i += 3) {
        const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
        nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l;
      }
      this.setAttribute('normal', new BufferAttribute(nrm, 3));
      return this;
    }
    dispose() {}
  }
  BufferGeometry._nextId = 1;

  function buildGeometry(pos, nrm, uv, idx) {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(new Uint16Array(idx));
    return g;
  }

  class BoxGeometry extends BufferGeometry {
    constructor(w = 1, h = 1, d = 1) {
      super();
      const hw = w / 2, hh = h / 2, hd = d / 2;
      const faces = [
        [[hw, -hh, hd], [hw, hh, hd], [-hw, hh, hd], [-hw, -hh, hd], [0, 0, 1]],
        [[-hw, -hh, -hd], [-hw, hh, -hd], [hw, hh, -hd], [hw, -hh, -hd], [0, 0, -1]],
        [[hw, -hh, -hd], [hw, hh, -hd], [hw, hh, hd], [hw, -hh, hd], [1, 0, 0]],
        [[-hw, -hh, hd], [-hw, hh, hd], [-hw, hh, -hd], [-hw, -hh, -hd], [-1, 0, 0]],
        [[-hw, hh, hd], [hw, hh, hd], [hw, hh, -hd], [-hw, hh, -hd], [0, 1, 0]],
        [[-hw, -hh, -hd], [hw, -hh, -hd], [hw, -hh, hd], [-hw, -hh, hd], [0, -1, 0]],
      ];
      const pos = [], nrm = [], uv = [], idx = [];
      let o = 0;
      for (const f of faces) {
        const n = f[4];
        const uvs = [[1, 0], [1, 1], [0, 1], [0, 0]];
        for (let i = 0; i < 4; i++) {
          pos.push(f[i][0], f[i][1], f[i][2]);
          nrm.push(n[0], n[1], n[2]);
          uv.push(uvs[i][0], uvs[i][1]);
        }
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
        o += 4;
      }
      this.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      this.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
      this.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      this.setIndex(new Uint16Array(idx));
    }
  }

  class PlaneGeometry extends BufferGeometry {
    constructor(w = 1, h = 1, ws = 1, hs = 1) {
      super();
      const pos = [], nrm = [], uv = [], idx = [];
      for (let iy = 0; iy <= hs; iy++) {
        const v = iy / hs;
        const y = (0.5 - v) * h;
        for (let ix = 0; ix <= ws; ix++) {
          const u = ix / ws;
          const x = (u - 0.5) * w;
          pos.push(x, y, 0);
          nrm.push(0, 0, 1);
          uv.push(u, 1 - v);
        }
      }
      for (let iy = 0; iy < hs; iy++) {
        for (let ix = 0; ix < ws; ix++) {
          const a = iy * (ws + 1) + ix;
          const b = a + 1;
          const c = a + (ws + 1);
          const d = c + 1;
          idx.push(a, c, b, b, c, d);
        }
      }
      this.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      this.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
      this.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      this.setIndex(new Uint16Array(idx));
    }
  }

  class CylinderGeometry extends BufferGeometry {
    constructor(rt = 1, rb = 1, h = 1, seg = 16, hs = 1, open = false) {
      super();
      const pos = [], nrm = [], uv = [], idx = [];
      const half = h / 2;
      const slope = (rb - rt) / h;
      for (let y = 0; y <= hs; y++) {
        const v = y / hs;
        const rad = v * (rb - rt) + rt;
        const py = half - v * h;
        for (let x = 0; x <= seg; x++) {
          const u = x / seg;
          const th = u * Math.PI * 2;
          const sn = Math.sin(th), cs = Math.cos(th);
          pos.push(rad * sn, py, rad * cs);
          const nl = Math.hypot(sn, slope, cs) || 1;
          nrm.push(sn / nl, slope / nl, cs / nl);
          uv.push(u, 1 - v);
        }
      }
      for (let y = 0; y < hs; y++) {
        for (let x = 0; x < seg; x++) {
          const a = y * (seg + 1) + x, b = a + seg + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      if (!open) {
        const addCap = (isTop) => {
          const r = isTop ? rt : rb;
          if (r <= 0.0001) return;
          const py = isTop ? half : -half;
          const ny = isTop ? 1 : -1;
          const center = pos.length / 3;
          pos.push(0, py, 0); nrm.push(0, ny, 0); uv.push(0.5, 0.5);
          for (let x = 0; x <= seg; x++) {
            const th = (x / seg) * Math.PI * 2;
            const sn = Math.sin(th), cs = Math.cos(th);
            pos.push(r * sn, py, r * cs); nrm.push(0, ny, 0); uv.push(sn * 0.5 + 0.5, cs * 0.5 + 0.5);
          }
          for (let x = 0; x < seg; x++) {
            if (isTop) idx.push(center, center + 1 + x, center + 2 + x);
            else idx.push(center, center + 2 + x, center + 1 + x);
          }
        };
        addCap(true); addCap(false);
      }
      this.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      this.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
      this.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      this.setIndex(new Uint16Array(idx));
    }
  }

  class ConeGeometry extends CylinderGeometry {
    constructor(r = 1, h = 1, seg = 12) { super(0, r, h, seg, 1, false); }
  }

  class SphereGeometry extends BufferGeometry {
    constructor(r = 1, ws = 16, hs = 12) {
      super();
      const pos = [], nrm = [], uv = [], idx = [];
      for (let iy = 0; iy <= hs; iy++) {
        const v = iy / hs;
        const phi = v * Math.PI;
        for (let ix = 0; ix <= ws; ix++) {
          const u = ix / ws;
          const th = u * Math.PI * 2;
          const nx = -Math.cos(th) * Math.sin(phi);
          const ny = Math.cos(phi);
          const nz = Math.sin(th) * Math.sin(phi);
          pos.push(r * nx, r * ny, r * nz);
          nrm.push(nx, ny, nz);
          uv.push(u, 1 - v);
        }
      }
      for (let iy = 0; iy < hs; iy++) {
        for (let ix = 0; ix < ws; ix++) {
          const a = iy * (ws + 1) + ix, b = a + ws + 1;
          idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
      this.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      this.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
      this.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      this.setIndex(new Uint16Array(idx));
    }
  }

  class TorusGeometry extends BufferGeometry {
    constructor(R = 1, t = 0.2, rs = 10, ts = 18) {
      super();
      const pos = [], nrm = [], uv = [], idx = [];
      for (let j = 0; j <= rs; j++) {
        for (let i = 0; i <= ts; i++) {
          const u = (i / ts) * Math.PI * 2;
          const v = (j / rs) * Math.PI * 2;
          const x = (R + t * Math.cos(v)) * Math.cos(u);
          const y = (R + t * Math.cos(v)) * Math.sin(u);
          const z = t * Math.sin(v);
          pos.push(x, y, z);
          const cx = R * Math.cos(u), cy = R * Math.sin(u);
          const nx = x - cx, ny = y - cy, nz = z;
          const nl = Math.hypot(nx, ny, nz) || 1;
          nrm.push(nx / nl, ny / nl, nz / nl);
          uv.push(i / ts, j / rs);
        }
      }
      for (let j = 1; j <= rs; j++) {
        for (let i = 1; i <= ts; i++) {
          const a = (ts + 1) * j + i - 1;
          const b = (ts + 1) * (j - 1) + i - 1;
          const c = (ts + 1) * (j - 1) + i;
          const d = (ts + 1) * j + i;
          idx.push(a, b, d, b, c, d);
        }
      }
      this.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
      this.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
      this.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
      this.setIndex(new Uint16Array(idx));
    }
  }

  class CanvasTexture {
    constructor(canvas) {
      this.image = canvas;
      this.wrapS = Wrap.ClampToEdgeWrapping;
      this.wrapT = Wrap.ClampToEdgeWrapping;
      this.repeat = new Vector2(1, 1);
      this.needsUpdate = true;
      this._glTex = null;
      this._id = CanvasTexture._nextId++;
    }
  }
  CanvasTexture._nextId = 1;

  class Material {
    constructor(p = {}) {
      this.color = new Color(p.color !== undefined ? p.color : 0xffffff);
      this.emissive = new Color(p.emissive !== undefined ? p.emissive : 0x000000);
      this.emissiveIntensity = p.emissiveIntensity !== undefined ? p.emissiveIntensity : 0;
      this.roughness = p.roughness !== undefined ? p.roughness : 0.7;
      this.metalness = p.metalness !== undefined ? p.metalness : 0.1;
      this.map = p.map || null;
      this.emissiveMap = p.emissiveMap || null;
      this.transparent = !!p.transparent;
      this.opacity = p.opacity !== undefined ? p.opacity : 1;
      this.side = p.side !== undefined ? p.side : Side.FrontSide;
      this.depthWrite = p.depthWrite !== undefined ? p.depthWrite : true;
      this.unlit = false;
    }
    clone() {
      const m = new this.constructor();
      Object.assign(m, this);
      m.color = this.color.clone();
      m.emissive = this.emissive.clone();
      return m;
    }
  }
  class MeshStandardMaterial extends Material {}
  class MeshLambertMaterial extends Material {}
  class MeshBasicMaterial extends Material { constructor(p) { super(p); this.unlit = true; } }
  class PointsMaterial extends Material {
    constructor(p = {}) { super(p); this.size = p.size || 0.2; this.unlit = true; }
  }

  class Mesh extends Object3D {
    constructor(geometry, material) {
      super(); this.geometry = geometry; this.material = material; this.isMesh = true;
    }
  }
  class Points extends Object3D {
    constructor(geometry, material) {
      super(); this.geometry = geometry; this.material = material; this.isPoints = true;
    }
  }

  const VS = `
    attribute vec3 aPos;
    attribute vec3 aNrm;
    attribute vec2 aUv;
    uniform mat4 uModel;
    uniform mat4 uVP;
    uniform vec2 uUvRepeat;
    varying vec3 vWorldPos;
    varying vec3 vWorldNrm;
    varying vec2 vUv;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vWorldNrm = normalize(mat3(uModel) * aNrm);
      vUv = aUv * uUvRepeat;
      gl_Position = uVP * wp;
    }
  `;

  const FS = `
    precision mediump float;
    varying vec3 vWorldPos;
    varying vec3 vWorldNrm;
    varying vec2 vUv;
    uniform vec3 uColor;
    uniform vec3 uEmissive;
    uniform float uEmissiveIntensity;
    uniform float uRoughness;
    uniform float uMetalness;
    uniform float uOpacity;
    uniform float uUnlit;
    uniform float uHasMap;
    uniform sampler2D uMap;
    uniform vec3 uCamPos;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform float uSunIntensity;
    uniform vec3 uAmbColor;
    uniform vec3 uGroundColor;
    uniform float uHemiIntensity;
    uniform float uFogType;
    uniform vec3 uFogColor;
    uniform float uFogNear;
    uniform float uFogFar;
    uniform float uFogDensity;
    uniform vec3 uPointPos[4];
    uniform vec3 uPointColor[4];
    uniform float uPointRange[4];

    void main() {
      vec4 base = vec4(uColor, uOpacity);
      if (uHasMap > 0.5) {
        vec4 tex = texture2D(uMap, vUv);
        base.rgb *= tex.rgb;
        base.a *= tex.a;
      }
      if (base.a < 0.04) discard;
      vec3 col = base.rgb;
      if (uUnlit < 0.5) {
        vec3 N = normalize(gl_FrontFacing ? vWorldNrm : -vWorldNrm);
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 L = normalize(uSunDir);
        float hemi = N.y * 0.5 + 0.5;
        vec3 ambient = mix(uGroundColor, uAmbColor, hemi) * uHemiIntensity;
        float ndl = max(dot(N, L), 0.0);
        vec3 diff = col * (ambient + uSunColor * uSunIntensity * ndl);
        vec3 H = normalize(L + V);
        float shin = mix(96.0, 6.0, clamp(uRoughness, 0.04, 1.0));
        float specPow = pow(max(dot(N, H), 0.0), shin);
        float specStrength = mix(0.18, 0.85, uMetalness) * (1.0 - uRoughness * 0.72);
        vec3 spec = mix(vec3(1.0), col, uMetalness) * uSunColor * uSunIntensity * specPow * specStrength;

        // Up to 4 dynamic point lights (headlights, fuel station canopies, streetlights)
        for (int i = 0; i < 4; i++) {
          if (uPointRange[i] > 0.1) {
            vec3 toL = uPointPos[i] - vWorldPos;
            float d = length(toL);
            if (d < uPointRange[i]) {
              float att = pow(1.0 - d / uPointRange[i], 1.6);
              vec3 pl = toL / max(d, 0.001);
              float pn = max(dot(N, pl), 0.0);
              diff += col * uPointColor[i] * pn * att * 0.9;
            }
          }
        }
        // Subtle sky rim reflection on wet/metallic surfaces
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0) * (1.0 - uRoughness) * 0.35;
        col = diff + spec + uAmbColor * fres + uEmissive * uEmissiveIntensity;
      } else {
        col += uEmissive * uEmissiveIntensity;
      }

      float dist = length(uCamPos - vWorldPos);
      if (uFogType > 1.5) {
        float ff = 1.0 - exp(-pow(uFogDensity * dist, 2.0));
        col = mix(col, uFogColor, clamp(ff, 0.0, 1.0));
      } else if (uFogType > 0.5) {
        float ff = clamp((dist - uFogNear) / max(uFogFar - uFogNear, 1.0), 0.0, 1.0);
        col = mix(col, uFogColor, ff);
      }
      gl_FragColor = vec4(col, base.a);
    }
  `;

  const PTS_VS = `
    attribute vec3 aPos;
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform float uSize;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      gl_Position = uVP * wp;
      gl_PointSize = clamp(uSize * 320.0 / max(gl_Position.w, 1.0), 1.5, 16.0);
    }
  `;
  const PTS_FS = `
    precision mediump float;
    uniform vec3 uColor;
    uniform float uOpacity;
    void main() {
      vec2 c = gl_PointCoord - 0.5;
      float r = length(c);
      if (r > 0.5) discard;
      gl_FragColor = vec4(uColor, uOpacity * (1.0 - r * 1.4));
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  }
  function createProgram(gl, vs, fs) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
    gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    return p;
  }

  class WebGLRenderer {
    constructor(opts = {}) {
      this.domElement = opts.canvas || document.createElement('canvas');
      const gl = this.domElement.getContext('webgl', {
        antialias: !!opts.antialias,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      }) || this.domElement.getContext('experimental-webgl');
      this.gl = gl;
      this.shadowMap = { enabled: false, type: 1 };
      this.toneMapping = 0;
      this.toneMappingExposure = 1.0;
      this.outputColorSpace = 'srgb';
      this._pixelRatio = 1;
      this._vp = new Float32Array(16);
      this._up = new Vector3(0, 1, 0);
      this._width = 800; this._height = 480;
      this._contextLost = false;
      this.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this._contextLost = true;
      }, false);
      this.domElement.addEventListener('webglcontextrestored', () => {
        this._contextLost = false;
      }, false);
      if (gl) {
        this._prog = createProgram(gl, VS, FS);
        this._ptsProg = createProgram(gl, PTS_VS, PTS_FS);
        this._u = {};
        const names = ['uModel', 'uVP', 'uUvRepeat', 'uColor', 'uEmissive', 'uEmissiveIntensity',
          'uRoughness', 'uMetalness', 'uOpacity', 'uUnlit', 'uHasMap', 'uMap', 'uCamPos',
          'uSunDir', 'uSunColor', 'uSunIntensity', 'uAmbColor', 'uGroundColor', 'uHemiIntensity',
          'uFogType', 'uFogColor', 'uFogNear', 'uFogFar', 'uFogDensity'];
        for (const n of names) this._u[n] = gl.getUniformLocation(this._prog, n);
        this._u.pointPos = []; this._u.pointColor = []; this._u.pointRange = [];
        for (let i = 0; i < 4; i++) {
          this._u.pointPos.push(gl.getUniformLocation(this._prog, `uPointPos[${i}]`));
          this._u.pointColor.push(gl.getUniformLocation(this._prog, `uPointColor[${i}]`));
          this._u.pointRange.push(gl.getUniformLocation(this._prog, `uPointRange[${i}]`));
        }
        this._aPos = gl.getAttribLocation(this._prog, 'aPos');
        this._aNrm = gl.getAttribLocation(this._prog, 'aNrm');
        this._aUv = gl.getAttribLocation(this._prog, 'aUv');
        this._pu = {
          uVP: gl.getUniformLocation(this._ptsProg, 'uVP'),
          uModel: gl.getUniformLocation(this._ptsProg, 'uModel'),
          uSize: gl.getUniformLocation(this._ptsProg, 'uSize'),
          uColor: gl.getUniformLocation(this._ptsProg, 'uColor'),
          uOpacity: gl.getUniformLocation(this._ptsProg, 'uOpacity'),
          aPos: gl.getAttribLocation(this._ptsProg, 'aPos'),
        };
        gl.enable(gl.DEPTH_TEST);
        gl.depthFunc(gl.LEQUAL);
      }
      this._isShim = true;
    }
    setPixelRatio(r) { this._pixelRatio = Math.min(r || 1, 1.5); }
    setSize(w, h, updateStyle = true) {
      this._width = w; this._height = h;
      this.domElement.width = Math.max(1, Math.floor(w * this._pixelRatio));
      this.domElement.height = Math.max(1, Math.floor(h * this._pixelRatio));
      if (updateStyle) {
        this.domElement.style.width = w + 'px';
        this.domElement.style.height = h + 'px';
      }
      if (this.gl) this.gl.viewport(0, 0, this.domElement.width, this.domElement.height);
    }
    _ensureGeo(geo) {
      const gl = this.gl;
      if (geo._gpu) return geo._gpu;
      const g = {
        pos: gl.createBuffer(),
        nrm: gl.createBuffer(),
        uv: gl.createBuffer(),
        idx: geo.index ? gl.createBuffer() : null,
        count: geo.index ? geo.index.array.length : (geo.attributes.position.array.length / 3),
      };
      gl.bindBuffer(gl.ARRAY_BUFFER, g.pos);
      gl.bufferData(gl.ARRAY_BUFFER, geo.attributes.position.array, gl.STATIC_DRAW);
      if (geo.attributes.normal) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.nrm);
        gl.bufferData(gl.ARRAY_BUFFER, geo.attributes.normal.array, gl.STATIC_DRAW);
      }
      if (geo.attributes.uv) {
        gl.bindBuffer(gl.ARRAY_BUFFER, g.uv);
        gl.bufferData(gl.ARRAY_BUFFER, geo.attributes.uv.array, gl.STATIC_DRAW);
      }
      if (geo.index) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.index.array, gl.STATIC_DRAW);
      }
      geo._gpu = g;
      return g;
    }
    _ensureTex(tex) {
      const gl = this.gl;
      if (tex._glTex && !tex.needsUpdate) return tex._glTex;
      const img = tex.image;
      const w = img ? img.width : 0;
      const h = img ? img.height : 0;
      if (tex._glTex && tex._dynamic && tex._w === w && tex._h === h) {
        gl.bindTexture(gl.TEXTURE_2D, tex._glTex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
        tex.needsUpdate = false;
        return tex._glTex;
      }
      if (!tex._glTex) tex._glTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex._glTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      const isPot = (v) => v > 0 && (v & (v - 1)) === 0;
      const pot = !tex._dynamic && isPot(w) && isPot(h);
      const ws = (pot && tex.wrapS === Wrap.RepeatWrapping) ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      const wt = (pot && tex.wrapT === Wrap.RepeatWrapping) ? gl.REPEAT : gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, ws);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wt);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, pot ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (pot) gl.generateMipmap(gl.TEXTURE_2D);
      tex._w = w; tex._h = h;
      tex.needsUpdate = false;
      return tex._glTex;
    }
    disposeObject(obj) {
      const gl = this.gl;
      if (!gl || !obj || this._contextLost) return;
      obj.traverse((node) => {
        if (node._buf) {
          gl.deleteBuffer(node._buf);
          node._buf = null;
        }
        const geo = node.geometry;
        if (geo && !geo._shared && geo._gpu) {
          const g = geo._gpu;
          if (g.pos) gl.deleteBuffer(g.pos);
          if (g.nrm) gl.deleteBuffer(g.nrm);
          if (g.uv) gl.deleteBuffer(g.uv);
          if (g.idx) gl.deleteBuffer(g.idx);
          geo._gpu = null;
        }
        const mat = node.material;
        if (mat && mat.map && !mat.map._shared && mat.map._glTex) {
          gl.deleteTexture(mat.map._glTex);
          mat.map._glTex = null;
        }
      });
    }
    render(scene, camera) {
      const gl = this.gl;
      if (!gl || this._contextLost) return;
      const bg = scene.background || new Color(0x87b8e8);
      gl.clearColor(bg.r, bg.g, bg.b, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      scene.updateWorldMatrix(null);
      m4LookAt(camera.viewMatrix, camera.position, camera.target, this._up);
      m4Mul(this._vp, camera.projectionMatrix, camera.viewMatrix);

      let sunDir = [0.4, 0.85, 0.35], sunColor = [1, 0.96, 0.88], sunInt = 1.1;
      let ambCol = [0.7, 0.8, 0.95], grdCol = [0.35, 0.32, 0.28], hemiInt = 0.7;
      const pointLights = [];
      const opaque = [], transp = [], ptsList = [];

      const collect = (node) => {
        if (!node.visible) return;
        if (node.isDirectionalLight) {
          const l = Math.hypot(node.position.x, node.position.y, node.position.z) || 1;
          sunDir = [node.position.x / l, node.position.y / l, node.position.z / l];
          sunColor = [node.color.r, node.color.g, node.color.b];
          sunInt = node.intensity;
        } else if (node.isHemisphereLight) {
          ambCol = [node.color.r, node.color.g, node.color.b];
          grdCol = [node.groundColor.r, node.groundColor.g, node.groundColor.b];
          hemiInt = node.intensity;
        } else if (node.isAmbientLight) {
          ambCol = [ambCol[0] + node.color.r * node.intensity * 0.4, ambCol[1] + node.color.g * node.intensity * 0.4, ambCol[2] + node.color.b * node.intensity * 0.4];
        } else if (node.isPointLight && node.intensity > 0.05 && pointLights.length < 4) {
          pointLights.push({
            pos: [node._world[12], node._world[13], node._world[14]],
            col: [node.color.r * node.intensity, node.color.g * node.intensity, node.color.b * node.intensity],
            range: node.distance || 35,
          });
        } else if (node.isMesh && node.geometry && node.material) {
          if (node.material.transparent || node.material.opacity < 0.99) transp.push(node);
          else opaque.push(node);
        } else if (node.isPoints && node.geometry && node.material) {
          ptsList.push(node);
        }
        for (const c of node.children) collect(c);
      };
      collect(scene);

      gl.useProgram(this._prog);
      gl.uniformMatrix4fv(this._u.uVP, false, this._vp);
      gl.uniform3f(this._u.uCamPos, camera.position.x, camera.position.y, camera.position.z);
      gl.uniform3f(this._u.uSunDir, sunDir[0], sunDir[1], sunDir[2]);
      gl.uniform3f(this._u.uSunColor, sunColor[0], sunColor[1], sunColor[2]);
      gl.uniform1f(this._u.uSunIntensity, sunInt);
      gl.uniform3f(this._u.uAmbColor, ambCol[0], ambCol[1], ambCol[2]);
      gl.uniform3f(this._u.uGroundColor, grdCol[0], grdCol[1], grdCol[2]);
      gl.uniform1f(this._u.uHemiIntensity, hemiInt);
      for (let i = 0; i < 4; i++) {
        if (i < pointLights.length) {
          gl.uniform3f(this._u.pointPos[i], pointLights[i].pos[0], pointLights[i].pos[1], pointLights[i].pos[2]);
          gl.uniform3f(this._u.pointColor[i], pointLights[i].col[0], pointLights[i].col[1], pointLights[i].col[2]);
          gl.uniform1f(this._u.pointRange[i], pointLights[i].range);
        } else {
          gl.uniform1f(this._u.pointRange[i], 0);
        }
      }
      if (scene.fog && scene.fog.isFogExp2) {
        gl.uniform1f(this._u.uFogType, 2);
        gl.uniform3f(this._u.uFogColor, scene.fog.color.r, scene.fog.color.g, scene.fog.color.b);
        gl.uniform1f(this._u.uFogDensity, scene.fog.density);
      } else if (scene.fog && scene.fog.isFog) {
        gl.uniform1f(this._u.uFogType, 1);
        gl.uniform3f(this._u.uFogColor, scene.fog.color.r, scene.fog.color.g, scene.fog.color.b);
        gl.uniform1f(this._u.uFogNear, scene.fog.near);
        gl.uniform1f(this._u.uFogFar, scene.fog.far);
      } else {
        gl.uniform1f(this._u.uFogType, 0);
      }

      const drawMesh = (m) => {
        const mat = m.material;
        const g = this._ensureGeo(m.geometry);
        gl.uniformMatrix4fv(this._u.uModel, false, m._world);
        gl.uniform3f(this._u.uColor, mat.color.r, mat.color.g, mat.color.b);
        gl.uniform3f(this._u.uEmissive, mat.emissive.r, mat.emissive.g, mat.emissive.b);
        gl.uniform1f(this._u.uEmissiveIntensity, mat.emissiveIntensity || 0);
        gl.uniform1f(this._u.uRoughness, mat.roughness);
        gl.uniform1f(this._u.uMetalness, mat.metalness);
        gl.uniform1f(this._u.uOpacity, mat.opacity);
        gl.uniform1f(this._u.uUnlit, mat.unlit ? 1 : 0);
        if (mat.map && mat.map.image) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, this._ensureTex(mat.map));
          gl.uniform1i(this._u.uMap, 0);
          gl.uniform1f(this._u.uHasMap, 1);
          gl.uniform2f(this._u.uUvRepeat, mat.map.repeat.x, mat.map.repeat.y);
        } else {
          gl.uniform1f(this._u.uHasMap, 0);
          gl.uniform2f(this._u.uUvRepeat, 1, 1);
        }
        if (mat.side === Side.DoubleSide) gl.disable(gl.CULL_FACE);
        else { gl.enable(gl.CULL_FACE); gl.cullFace(mat.side === Side.BackSide ? gl.FRONT : gl.BACK); }
        gl.depthMask(mat.depthWrite !== false);

        gl.bindBuffer(gl.ARRAY_BUFFER, g.pos);
        gl.enableVertexAttribArray(this._aPos);
        gl.vertexAttribPointer(this._aPos, 3, gl.FLOAT, false, 0, 0);
        if (m.geometry.attributes.normal) {
          gl.bindBuffer(gl.ARRAY_BUFFER, g.nrm);
          gl.enableVertexAttribArray(this._aNrm);
          gl.vertexAttribPointer(this._aNrm, 3, gl.FLOAT, false, 0, 0);
        }
        if (m.geometry.attributes.uv) {
          gl.bindBuffer(gl.ARRAY_BUFFER, g.uv);
          gl.enableVertexAttribArray(this._aUv);
          gl.vertexAttribPointer(this._aUv, 2, gl.FLOAT, false, 0, 0);
        }
        if (g.idx) {
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.idx);
          gl.drawElements(gl.TRIANGLES, g.count, gl.UNSIGNED_SHORT, 0);
        } else {
          gl.drawArrays(gl.TRIANGLES, 0, g.count);
        }
      };

      gl.disable(gl.BLEND);
      for (const m of opaque) drawMesh(m);

      if (transp.length) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        for (const m of transp) drawMesh(m);
        gl.depthMask(true);
      }

      if (ptsList.length) {
        gl.useProgram(this._ptsProg);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.uniformMatrix4fv(this._pu.uVP, false, this._vp);
        for (const p of ptsList) {
          const arr = p.geometry.attributes.position.array;
          if (!p._buf) p._buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, p._buf);
          gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
          gl.enableVertexAttribArray(this._pu.aPos);
          gl.vertexAttribPointer(this._pu.aPos, 3, gl.FLOAT, false, 0, 0);
          gl.uniformMatrix4fv(this._pu.uModel, false, p._world);
          gl.uniform1f(this._pu.uSize, p.material.size || 0.2);
          gl.uniform3f(this._pu.uColor, p.material.color.r, p.material.color.g, p.material.color.b);
          gl.uniform1f(this._pu.uOpacity, p.material.opacity);
          gl.drawArrays(gl.POINTS, 0, arr.length / 3);
        }
        gl.depthMask(true);
        gl.disable(gl.BLEND);
      }
    }
  }

  global.THREE = {
    Color, Vector2, Vector3, Euler, Object3D, Group, Scene,
    Fog, FogExp2, AmbientLight, HemisphereLight, DirectionalLight, PointLight,
    PerspectiveCamera, BufferAttribute, BufferGeometry,
    BoxGeometry, PlaneGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, TorusGeometry,
    CanvasTexture, MeshStandardMaterial, MeshLambertMaterial, MeshBasicMaterial, PointsMaterial,
    Mesh, Points, WebGLRenderer,
    DoubleSide: Side.DoubleSide, FrontSide: Side.FrontSide, BackSide: Side.BackSide,
    RepeatWrapping: Wrap.RepeatWrapping, ClampToEdgeWrapping: Wrap.ClampToEdgeWrapping,
    ACESFilmicToneMapping: 4, PCFSoftShadowMap: 2, SRGBColorSpace: 'srgb',
    _isShim: true,
  };
})(window);
