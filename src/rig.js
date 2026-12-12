import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { rigs, textures } from './assets.js';
import { outline, surface } from './materials.js';

/**
 * A pose is a flat list of numbers, so any two poses can be blended.
 * Angles are in radians and describe the body itself (arm forward, elbow bend), not a specific skeleton.
 * That lets the new character and the original blocky ones share every move.
 */
const NAMES = [
  'hipX', 'hipY', 'hipZ', 'hipRx', 'hipRy', 'hipRz', 'spRx', 'spRy', 'spRz', 'hdRx', 'hdRy', 'hdRz',
  'laF', 'laO', 'laT', 'laE', 'lhX', 'lhY', 'lhZ', 'raF', 'raO', 'raT', 'raE', 'rhX', 'rhY', 'rhZ',
  'lfX', 'lfY', 'lfZ', 'lfP', 'lfR', 'rfX', 'rfY', 'rfZ', 'rfP', 'rfR',
  'grip', 'flipX', 'flipY', 'flipZ', 'squash',
];
export const I = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const POSE_SIZE = NAMES.length;

export function pose(values = {}) {
  const p = new Float32Array(POSE_SIZE);
  for (const k in values) p[I[k]] = values[k];
  return p;
}
export function mix(out, a, b, k) {
  for (let i = 0; i < POSE_SIZE; i++) out[i] = a[i] + (b[i] - a[i]) * k;
  return out;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const DOWN = V(0, -1, 0);
const _e = new THREE.Euler();
const _q1 = Q(), _q2 = Q(), _m = new THREE.Matrix4();
const _a = V(), _b = V(), _c = V(), _d = V(), _x = V(), _y = V(), _z = V();

const euler = (q, x, y, z, order = 'YXZ') => q.setFromEuler(_e.set(x, y, z, order));

/** Rotation whose "down" follows dir and whose "forward" stays as close as possible to pole. */
function aim(q, dir, pole) {
  _y.copy(dir).negate();
  _z.copy(pole).addScaledVector(_y, -pole.dot(_y)).normalize();
  _x.crossVectors(_y, _z);
  return q.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

const BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];

// How an axe model sits in a hanging fist: handle points forward, blade points down.
const AXE_IN_FIST = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, -1, 0), V(0, 0, 1), V(-1, 0, 0)));

export class Rig {
  constructor(source, { scale = 1, material, outlined = 0, gripScale = 1 } = {}) {
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.model = cloneSkinned(rigs[source]);
    this.root.add(this.body);
    this.body.add(this.model);
    this.material = material;
    this.gripScale = gripScale;
    this.bones = {};
    this.all = {};
    this.model.traverse((o) => {
      const n = o.name.replace(/^mixamorig:?/, '');
      if (o.isBone || BONES.includes(n)) { this.all[n] = o; if (BONES.includes(n)) this.bones[n] = o; }
      if (o.isSkinnedMesh) this.mesh = o;
    });
    this.mesh.material = material;
    this.mesh.frustumCulled = false;
    if (outlined) {
      const shell = new THREE.SkinnedMesh(this.mesh.geometry, outline(outlined / scale));
      shell.frustumCulled = false;
      shell.bind(this.mesh.skeleton, this.mesh.bindMatrix);
      this.mesh.parent.add(shell);
      this.shell = shell;
    }
    this.model.scale.setScalar(scale);
    this.measure();
    this.P = Object.fromEntries(BONES.map((b) => [b, Q()]));
    this.W = Object.fromEntries(BONES.map((b) => [b, Q()]));
    this.hipsPos = V();
    this.grip = new THREE.Group();
    this.bones.RightHand.add(this.grip);
    this.placeGrip();
  }

  measure() {
    const { model, bones } = this;
    this.root.updateMatrixWorld(true);
    const at = (b) => (this.all[b] || b).getWorldPosition(V());
    // Turn the model so that it faces +Z.
    const left = at('LeftUpLeg').sub(at('RightUpLeg')).setY(0).normalize();
    const fwd = V().crossVectors(left, V(0, 1, 0));
    model.rotation.y -= Math.atan2(fwd.x, fwd.z);
    this.root.updateMatrixWorld(true);

    const box = new THREE.Box3();
    const pos = this.mesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i += 3) box.expandByPoint(this.mesh.applyBoneTransform(i, _a.fromBufferAttribute(pos, i)).applyMatrix4(this.mesh.matrixWorld));
    const p = Object.fromEntries(Object.keys(this.all).map((b) => [b, at(b)]));
    const q = Object.fromEntries(Object.keys(this.all).map((b) => [b, this.all[b].getWorldQuaternion(Q())]));
    this.rest = { p, q };

    const len = (a, b) => p[a].distanceTo(p[b]);
    this.len = { thigh: (len('LeftUpLeg', 'LeftLeg') + len('RightUpLeg', 'RightLeg')) / 2, shin: (len('LeftLeg', 'LeftFoot') + len('RightLeg', 'RightFoot')) / 2, arm: len('RightArm', 'RightForeArm'), fore: len('RightForeArm', 'RightHand') };
    this.ankle = Math.max(0.02, (p.LeftFoot.y + p.RightFoot.y) / 2 - box.min.y);
    this.leg = this.len.thigh + this.len.shin;
    this.legOffset = { L: p.LeftUpLeg.clone().sub(p.Hips), R: p.RightUpLeg.clone().sub(p.Hips) };
    const w = (Math.abs(this.legOffset.L.x) + Math.abs(this.legOffset.R.x)) / 2;
    const h = (this.legOffset.L.y + this.legOffset.R.y) / 2;
    this.legOffset.L.set(w, h, 0); this.legOffset.R.set(-w, h, 0);
    this.standHeight = this.ankle + this.leg * 0.985 - h;
    this.top = box.max.y - p.Hips.y + this.standHeight;
    this.center = this.top * 0.5;

    // For every limb: the turn that takes its resting direction to "hanging straight down".
    const A = (this.align = Object.fromEntries(BONES.map((b) => [b, Q()])));
    const straighten = (bone, child) => A[bone].setFromUnitVectors(_a.copy(p[child]).sub(p[bone]).normalize(), DOWN);
    for (const s of ['Left', 'Right']) {
      straighten(`${s}UpLeg`, `${s}Leg`); straighten(`${s}Leg`, `${s}Foot`);
      const f = (p[`${s}ToeBase`] || p[`${s}Toe_End`]).clone().sub(p[`${s}Foot`]);
      A[`${s}Foot`].setFromAxisAngle(V(0, 1, 0), -Math.atan2(f.x, f.z));
      A[`${s}ToeBase`].copy(A[`${s}Foot`]);
      straighten(`${s}Arm`, `${s}ForeArm`); straighten(`${s}ForeArm`, `${s}Hand`);
      const thumb = p[`${s}HandThumb2`];
      if (thumb) {
        // With fingers we know the palm, so line the fist up exactly: thumb side forward.
        const knuckles = p[`${s}HandMiddle1`];
        const hand = p[`${s}Hand`];
        const side = _b.copy(p[`${s}HandIndex1`]).sub(p[`${s}HandPinky1`]);
        const turn = (from, to) => {
          const d = _c.copy(to).sub(from).normalize();
          return aim(Q(), d, side).invert();
        };
        A[`${s}Hand`].copy(turn(hand, knuckles));
        A[`${s}ForeArm`].copy(turn(p[`${s}ForeArm`], hand));
      } else {
        A[`${s}Hand`].copy(A[`${s}ForeArm`]);
      }
    }
  }

  /** Finds the hole in the closed fist, so the handle runs through it instead of through the fingers. */
  placeGrip() {
    const { p, q } = this.rest;
    const hand = this.bones.RightHand;
    const c = V();
    if (p.RightHandIndex1) {
      const ring = ['Index', 'Middle', 'Ring', 'Pinky'];
      for (const f of ring) { c.add(p[`RightHand${f}1`]).add(p[`RightHand${f}3`]).add(p[`RightHand${f}4`] || p[`RightHand${f}3`]); }
      c.divideScalar(12);
    } else {
      const g = this.mesh.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      const id = this.mesh.skeleton.bones.indexOf(hand);
      let n = 0;
      for (let i = 0; i < si.count; i++) for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === id && sw.getComponent(i, k) > 0.6) {
        c.add(this.mesh.applyBoneTransform(i, _a.fromBufferAttribute(g.attributes.position, i)).applyMatrix4(this.mesh.matrixWorld)); n++;
      }
      if (n) c.divideScalar(n); else c.copy(p.RightHand);
    }
    const inv = _q1.copy(q.RightHand).invert();
    const s = hand.getWorldScale(V()).x;
    this.grip.position.copy(c.sub(p.RightHand)).applyQuaternion(inv).divideScalar(s);
    // Fist hanging = align * rest, therefore the axe must be turned back by that amount.
    this.grip.quaternion.copy(_q2.copy(this.align.RightHand).multiply(q.RightHand).invert()).multiply(AXE_IN_FIST);
    this.grip.scale.setScalar(this.gripScale / s);
    this.leftGripLocal = V();
    if (p.LeftHandIndex1) {
      const l = V();
      for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) l.add(p[`LeftHand${f}1`]).add(p[`LeftHand${f}3`]).add(p[`LeftHand${f}4`] || p[`LeftHand${f}3`]);
      this.fistOffset = l.divideScalar(12).sub(p.LeftHand).applyQuaternion(this.align.LeftHand);
    } else this.fistOffset = V(0, -0.25, 0);
  }

  setWorld(bone, q) {
    // q is the wanted turn of the bone in body space.
    const w = this.W[bone].copy(q).multiply(_q2.copy(this.align[bone]).multiply(this.rest.q[bone]));
    const o = this.bones[bone];
    const parent = this.parentWorld(o);
    o.quaternion.copy(parent).invert().multiply(w);
  }

  parentWorld(o) {
    const n = o.parent.name.replace(/^mixamorig:?/, '');
    if (this.W[n] && this.bones[n]) return this.W[n];
    // Outside the driven bones the resting turn never changes.
    return this.rest.q[n] || this.modelTurn || (this.modelTurn = this.restTurnOf(o.parent));
  }

  restTurnOf(o) {
    const keep = this.root.quaternion.clone(), keepB = this.body.quaternion.clone();
    this.root.quaternion.identity(); this.body.quaternion.identity();
    this.root.updateMatrixWorld(true);
    const q = o.getWorldQuaternion(Q());
    const r = this.root.getWorldQuaternion(Q()).invert();
    this.root.quaternion.copy(keep); this.body.quaternion.copy(keepB);
    return r.multiply(q);
  }

  solveLeg(side, f, p) {
    const s = side === 'L' ? 'Left' : 'Right';
    const { thigh, shin } = this.len;
    const hip = _a.copy(this.legOffset[side]).applyQuaternion(this.P.Hips).add(this.hipsPos);
    const base = this.legOffset[side].x * 1.05;
    const pitch = p[I[`${f}P`]], yaw = p[I[`${f}R`]];
    const u = this.leg;
    const target = _b.set(base + p[I[`${f}X`]] * u, this.ankle + p[I[`${f}Y`]] * u, p[I[`${f}Z`]] * u);
    const d = _c.copy(target).sub(hip);
    const dist = THREE.MathUtils.clamp(d.length(), Math.abs(thigh - shin) + 0.02, (thigh + shin) * 0.998);
    d.normalize();
    const pole = _d.set(Math.sin(yaw) + (side === 'L' ? 0.12 : -0.12), 0.25, Math.cos(yaw));
    const bend = Math.acos(THREE.MathUtils.clamp((thigh * thigh + dist * dist - shin * shin) / (2 * thigh * dist), -1, 1));
    const knee = Math.acos(THREE.MathUtils.clamp((thigh * thigh + shin * shin - dist * dist) / (2 * thigh * shin), -1, 1));
    const q = aim(this.P[`${s}UpLeg`], d, pole);
    q.multiply(_q1.setFromAxisAngle(_x.set(1, 0, 0), -bend));
    this.setWorld(`${s}UpLeg`, q);
    const shinQ = this.P[`${s}Leg`].copy(q).multiply(_q1.setFromAxisAngle(_x.set(1, 0, 0), Math.PI - knee));
    this.setWorld(`${s}Leg`, shinQ);
    this.setWorld(`${s}Foot`, euler(this.P[`${s}Foot`], pitch, yaw, 0));
    if (this.bones[`${s}ToeBase`]) this.setWorld(`${s}ToeBase`, euler(this.P[`${s}ToeBase`], pitch * 0.45, yaw, 0));
  }

  arm(side, p) {
    const s = side === 'L' ? 'Left' : 'Right';
    const f = side === 'L' ? 'la' : 'ra', h = side === 'L' ? 'lh' : 'rh', o = side === 'L' ? 1 : -1;
    const up = this.P[`${s}Arm`].copy(this.P.Spine2);
    up.multiply(euler(_q1, -p[I[`${f}F`]], 0, 0)).multiply(euler(_q1, 0, 0, p[I[`${f}O`]] * o)).multiply(euler(_q1, 0, p[I[`${f}T`]] * o, 0));
    this.setWorld(`${s}Arm`, up);
    const fo = this.P[`${s}ForeArm`].copy(up).multiply(euler(_q1, -p[I[`${f}E`]], 0, 0));
    this.setWorld(`${s}ForeArm`, fo);
    const ha = this.P[`${s}Hand`].copy(fo).multiply(euler(_q1, p[I[`${h}X`]], p[I[`${h}Y`]] * o, p[I[`${h}Z`]] * o, 'XYZ'));
    this.setWorld(`${s}Hand`, ha);
  }

  /** Pulls the left fist onto the axe handle for two handed swings. */
  reachHandle(weight, point) {
    const { arm, fore } = this.len;
    this.root.updateMatrixWorld(true);
    const toBody = (v) => this.body.worldToLocal(v);
    const s = toBody(this.bones.LeftArm.getWorldPosition(V()));
    const t = toBody(point.clone());
    const handQ = this.P.RightHand;
    t.sub(this.fistOffset.clone().applyQuaternion(handQ));
    const d = t.sub(s);
    const max = (arm + fore) * 0.995;
    if (d.length() > max * 1.3) weight *= 0.4;
    const dist = THREE.MathUtils.clamp(d.length(), Math.abs(arm - fore) + 0.02, max);
    d.normalize();
    const bend = Math.acos(THREE.MathUtils.clamp((arm * arm + dist * dist - fore * fore) / (2 * arm * dist), -1, 1));
    const elbow = Math.acos(THREE.MathUtils.clamp((arm * arm + fore * fore - dist * dist) / (2 * arm * fore), -1, 1));
    // The elbow points down and outwards.
    const q = aim(Q(), d, _d.set(-0.4, 0.9, 0.35));
    q.multiply(_q1.setFromAxisAngle(_x.set(1, 0, 0), bend));
    this.P.LeftArm.slerp(q, weight); this.setWorld('LeftArm', this.P.LeftArm);
    const fq = q.clone().multiply(_q1.setFromAxisAngle(_x.set(1, 0, 0), -(Math.PI - elbow)));
    this.P.LeftForeArm.slerp(fq, weight); this.setWorld('LeftForeArm', this.P.LeftForeArm);
    this.P.LeftHand.slerp(handQ, weight); this.setWorld('LeftHand', this.P.LeftHand);
  }

  apply(p) {
    const { P, bones } = this;
    this.hipsPos.set(p[I.hipX] * this.leg, this.standHeight + p[I.hipY] * this.leg, p[I.hipZ] * this.leg);
    euler(P.Hips, p[I.hipRx], p[I.hipRy], p[I.hipRz]);
    // Position of the hips is stored in the space of their parent.
    const parent = bones.Hips.parent;
    const keepR = _q1.copy(this.root.quaternion), keepB = _q2.copy(this.body.quaternion);
    if (!this.hipsToParent) {
      this.root.quaternion.identity(); this.body.quaternion.identity(); this.body.scale.set(1, 1, 1);
      const keepP = this.root.position.clone(), keepS = this.root.scale.clone(), keepBP = this.body.position.clone();
      this.root.position.set(0, 0, 0); this.root.scale.set(1, 1, 1); this.body.position.set(0, 0, 0);
      const up = this.root.parent; if (up) up.remove(this.root);
      this.root.updateMatrixWorld(true);
      this.hipsToParent = parent.matrixWorld.clone().invert();
      if (up) up.add(this.root);
      this.root.position.copy(keepP); this.root.scale.copy(keepS); this.body.position.copy(keepBP);
      this.root.quaternion.copy(keepR); this.body.quaternion.copy(keepB);
    }
    bones.Hips.position.copy(this.hipsPos).applyMatrix4(this.hipsToParent);
    this.setWorld('Hips', P.Hips);
    const third = 1 / 3;
    let q = P.Hips;
    for (const b of ['Spine', 'Spine1', 'Spine2']) {
      P[b].copy(q).multiply(euler(_q1, p[I.spRx] * third, p[I.spRy] * third, p[I.spRz] * third));
      this.setWorld(b, P[b]); q = P[b];
    }
    for (const b of ['Neck', 'Head']) {
      P[b].copy(q).multiply(euler(_q1, p[I.hdRx] / 2, p[I.hdRy] / 2, p[I.hdRz] / 2));
      this.setWorld(b, P[b]); q = P[b];
    }
    for (const s of ['Left', 'Right']) { P[`${s}Shoulder`].copy(P.Spine2); this.setWorld(`${s}Shoulder`, P[`${s}Shoulder`]); }
    this.arm('L', p); this.arm('R', p);
    this.solveLeg('L', 'lf', p); this.solveLeg('R', 'rf', p);

    const sq = p[I.squash];
    this.body.scale.set(1 - sq * 0.5, 1 + sq, 1 - sq * 0.5);
    const c = this.center;
    euler(this.body.quaternion, p[I.flipX], p[I.flipY], p[I.flipZ]);
    this.body.position.set(0, c, 0).sub(_a.set(0, c, 0).multiply(this.body.scale).applyQuaternion(this.body.quaternion));
    if (Math.abs(p[I.flipX]) + Math.abs(p[I.flipZ]) < 0.001) this.body.position.y = 0;

    if (p[I.grip] > 0.01 && this.handlePoint) this.reachHandle(p[I.grip], this.handlePoint(_b));
  }
}

export const heroMaterial = (opts = {}) => surface({ map: textures.hero, ...opts });
