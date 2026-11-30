// 에비스바시 다이빙 연출 모듈.
// 등장 → 난간 준비 → 말풍선("行くよ！") → 점프 → 포물선 다이빙 → 입수 스플래시 → 수면 유영 → 계단 퇴장 → 재등장.
// 규칙: 말풍선은 DOM 라벨(캔버스 글자 금지), 문자는 '行くよ！' 원문 그대로·한국어 병기 없음.
// 내장 글리프 질감/입수 연출만 단순 연출로 처리.
import * as THREE from './assets/vendor/three/build/three.module.js';
import { createExplorerAvatar } from './namba-explorer.mjs';

// ── 상태 라벨 (결정적) ─────────────────────────────────────────────────────
export const DIVE_STATES = Object.freeze({
  APPEAR: 'appear',
  PREPARE: 'prepare',
  BUBBLE: 'bubble',
  JUMP: 'jump',
  DIVE: 'dive',
  SPLASH: 'splash',
  SWIM: 'swim',
  EXIT: 'exit',
  REAPPEAR: 'reappear',
});

// 말풍선 원문. 한국어 병기 없음. (codec 513 정책 준수: 화면 가상/추정 문구 금지)
export const BUBBLE_TEXT = '行くよ！';

// 루프 간격 해시(결정적): 40~90초 범위. 동일 시드 → 동일 주기.
function loopInterval(seed) {
  const h = ((seed * 2654435761) >>> 0) / 4294967296;
  return 40 + h * 50;
}

// ── 상태 전이 (결정적) ────────────────────────────────────────────────────
// 동일 시드·동일 elapsed 절대시간이면 동일 상태. (노드 테스트 루프에서는 동일 시간)
function computeNextState(current, t, interval) {
  if (t > interval * .02 && current === DIVE_STATES.APPEAR) return DIVE_STATES.PREPARE;
  if (t > interval * .08 && current === DIVE_STATES.PREPARE) return DIVE_STATES.BUBBLE;
  if (t > interval * .20 && current === DIVE_STATES.BUBBLE) return DIVE_STATES.JUMP;
  if (t > interval * .30 && current === DIVE_STATES.JUMP) return DIVE_STATES.DIVE;
  if (t > interval * .62 && current === DIVE_STATES.DIVE) return DIVE_STATES.SPLASH;
  if (t > interval * .78 && current === DIVE_STATES.SPLASH) return DIVE_STATES.SWIM;
  if (t > interval * .92 && current === DIVE_STATES.SWIM) return DIVE_STATES.EXIT;
  if (t > interval * .97 && current === DIVE_STATES.EXIT) return DIVE_STATES.REAPPEAR;
  if (t >= interval && current === DIVE_STATES.REAPPEAR) return DIVE_STATES.APPEAR;
  return current;
}

// ── 상태 머신 (결정적: 동일 입력 → 동일 상태 전이) ─────────────────────────
export function createDiverStateMachine(opts = {}) {
  const { seed = 0, interval: fixedInterval } = opts;
  const interval = fixedInterval ?? loopInterval(seed);
  let state = DIVE_STATES.APPEAR;
  let elapsed = 0;
  let lastTime = performance.now();

  function step(time) {
    if (!Number.isFinite(time)) throw Error('유한한 시간이 필요해');
    const dt = Math.max(0, Math.min(.05, (time - lastTime) / 1000));
    lastTime = time;
    elapsed += dt;
    const t = elapsed % interval;
    state = computeNextState(state, t, interval);
    return state;
  }

  return {
    state,
    getInterval() { return interval; },
    step,
    reset() { elapsed = 0; state = DIVE_STATES.APPEAR; },
  };
}

// ── 음성 버블 (DOM 라벨) ──────────────────────────────────────────────────
export function createSpeechBubble(container, text = BUBBLE_TEXT, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc) throw new Error('createSpeechBubble requires a document context');
  const el = doc.createElement('div');
  el.className = 'ebisu-diver-bubble';
  el.textContent = text;
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('data-bubble-text', text);
  container.appendChild(el);
  return el;
}

// ── 스플래시 파티클 (단순 연출) ──────────────────────────────────────────
export class SplashEmitter {
  constructor(scene, maxCount = 48) {
    this.scene = scene;
    this.maxCount = maxCount;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(maxCount * 3);
    const velocities = new Float32Array(maxCount * 3);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('velocity', new THREE.Float32BufferAttribute(velocities, 3));
    const mat = new THREE.PointsMaterial({
      color: '#cfe6ff', size: 0.12, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.count = 0;
    scene.add(this.points);
    this.active = true;
  }
  emit(x, y, z, count = 6) {
    if (!this.active) return;
    for (let i = 0; i < count && this.count < this.maxCount; i++) {
      const idx = this.count++;
      const theta = Math.random() * Math.PI * 2;
      const r = Math.random() * .8 + .2;
      this.points.geometry.attributes.position.array[idx * 3] = x + Math.cos(theta) * r;
      this.points.geometry.attributes.position.array[idx * 3 + 1] = y + Math.random() * 1.2;
      this.points.geometry.attributes.position.array[idx * 3 + 2] = z + Math.sin(theta) * r;
      const v = this.points.geometry.attributes.velocity.array;
      v[idx * 3] = Math.cos(theta) * (Math.random() * .6 - .3);
      v[idx * 3 + 1] = Math.random() * -.9 - .2;
      v[idx * 3 + 2] = Math.sin(theta) * (Math.random() * .6 - .3);
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
  update(time, dt) {
    if (!this.active) return;
    const p = this.points.geometry.attributes.position.array;
    const v = this.points.geometry.attributes.velocity.array;
    let alive = 0;
    for (let i = 0; i < this.count; i++) {
      v[i * 3] += (Math.random() - .5) * .01;
      v[i * 3 + 1] += (Math.random() - .5) * .01;
      v[i * 3 + 2] += (Math.random() - .5) * .01;
      p[i * 3] += v[i * 3] * dt * 30;
      p[i * 3 + 1] += v[i * 3 + 1] * dt * 30;
      p[i * 3 + 2] += v[i * 3 + 2] * dt * 30;
      if (p[i * 3 + 1] > -2 && alive < this.maxCount) {
        p[alive * 3] = p[i * 3];
        p[alive * 3 + 1] = p[i * 3 + 1];
        p[alive * 3 + 2] = p[i * 3 + 2];
        alive++;
      }
    }
    this.count = alive;
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.velocity.needsUpdate = true;
  }
  dispose() {
    this.scene.remove(this.points);
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}

// ── 림플 링 (확장 원) ────────────────────────────────────────────────────
export class RimRing {
  constructor(scene) {
    this.scene = scene;
    const mat = new THREE.MeshBasicMaterial({ color: '#9fd8ff', transparent: true, opacity: .5, side: THREE.DoubleSide, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0, 1, 48), mat);
    this.ring.renderOrder = 3;
    this.ring.rotation.x = -Math.PI / 2;
    scene.add(this.ring);
    this.active = true;
    this.radius = 0;
  }
  grow(targetRadius, duration = .5) {
    if (!this.active) return;
    this.targetRadius = targetRadius;
    this.duration = duration;
    this.startRadius = this.radius;
    this.startTime = performance.now();
  }
  update(time) {
    if (!this.active || !this.ring) return;
    if (this.targetRadius === undefined) { this.ring.visible = false; return; }
    const t = Math.min(1, (time - this.startTime) / (this.duration * 1000));
    this.radius = this.startRadius + (this.targetRadius - this.startRadius) * t;
    this.ring.visible = true;
    this.ring.scale.setScalar(Math.max(.001, this.radius));
    this.ring.material.opacity = (1 - t * .8) * .5;
    if (t >= 1) { this.active = false; this.ring.visible = false; }
  }
  dispose() {
    this.scene.remove(this.ring);
    this.ring.geometry.dispose();
    this.ring.material.dispose();
  }
}

// ── 에이전트의 결정적 이동 (포물선 다이빙) ───────────────────────────────
export function diveTrajectory(t, fromX, fromZ, toX, toZ, height) {
  // t: 0~1. 포물선 낙하 + 전진.
  const progress = t;
  const x = fromX + (toX - fromX) * progress;
  const z = fromZ + (toZ - fromZ) * progress;
  const fall = height * (1 - Math.pow(1 - progress, 1.6)); // 4~5m 낙하
  return { x, z, y: height - fall };
}

// ── 구경꾼 (난간 옆 보도 고정, 캐릭터 자산 재사용, 핸드백/폰, 촬영 모드) ───
// 규칙: 캐릭터 메시 겹침(반투명 합성처럼 보임) 금지. 별도 렌더 패스로 화면 구성.
function createSpectatorGroup(role, gender, detail, footY, phoneFacing, filming,createAvatar) {
  const group = new THREE.Group();
  let avatar = null;
  // authored 캐릭터 로드는 메인 게임 초기화 시 수행됨. 현재는 폴백 지오메트리로 렌더링.
   avatar = createAvatar?createAvatar({role:'spectator',gender,variant:['tourist','shopkeeper','resident'].indexOf(role)}):createFallbackSpectator(role, gender, detail);
  avatar.position.set(0, 0, 0);
  avatar.rotation.y = 0;
  avatar.userData.fictional = true;
  // 폰: 화면은 강 쪽(음의 Z) 향함. 촬영 모드는 가로로 길게.
  const phoneW = filming ? 0.32 : 0.22;
  const phoneH = filming ? 0.14 : 0.24;
  const phone = new THREE.Mesh(new THREE.BoxGeometry(phoneW, phoneH, 0.02), new THREE.MeshStandardMaterial({ color: '#2a3540', roughness: .5, metalness: .4 }));
   if(createAvatar){group.position.y=footY;phone.scale.setScalar(.48);phone.position.set(0,-.015,.058);avatar.traverse(o=>{if(o.isMesh)o.castShadow=false;});}
   else phone.position.set(0, -0.28, -phoneFacing);
  phone.name = 'phone';
   (createAvatar?avatar.userData.joints.rightElbow:avatar).add(phone);
  // 화면(밝기) - 야간엔 살짝 밝게.
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(phoneW - 0.03, phoneH - 0.03), new THREE.MeshBasicMaterial({ color: '#111', transparent: true, opacity: .7, side: THREE.DoubleSide }));
  screen.position.set(0, 0, 0.012);
  screen.name = 'phone-screen';
  phone.add(screen);
  group.add(avatar);
  group.userData = { avatar, phone, screen, filming };
  return group;
}

// 폴백: 단순 두부형 메시 (반투명 합성 방지: 단일 메시로 평평한 실루엣).
function createFallbackSpectator(role, gender, detail) {
  const avatar = new THREE.Group();
  avatar.name = 'spectator-fallback';
  const geo = new THREE.SphereGeometry(0.16, 12, 10);
  const mat = new THREE.MeshStandardMaterial({ color: '#d1a78b', roughness: .65 });
  const head = new THREE.Mesh(geo, mat);
  head.position.y = 0.24;
  avatar.add(head);
  const bodyGeo = new THREE.BoxGeometry(0.16, 0.42, 0.1);
  const body = new THREE.Mesh(bodyGeo, mat);
  body.position.y = -0.06;
  avatar.add(body);
  return avatar;
}

export function createSpectators(data, heightAt, opts = {}) {
  const { count = 6, filmingCount = 2, colorHash = 0, railingX = 12.0, railingZ = 2.0 } = opts;
  const root = new THREE.Group();root.name = 'ebisu-spectators';
  const roles = ['tourist', 'shopkeeper', 'resident'];
  const positions = [];
  // 난간 끝(x=railingX) 기준 보도 위치: 좌우 교대로 배치.
  for (let i = 0; i < count; i++) {
    const side = i % 3 === 0 ? -1 : (i % 3 === 1 ? 1 : 0.5);
    const dist = 2.6 + ((i * 7) % 5) * (opts.createAvatar?.83:.35);
    positions.push({ x: railingX + side * dist, z: railingZ, id: `spectator-${i}` });
  }
  // 관측: 동일 색상/역할 반복 방지 위해 순차 회전.
  for (let i = 0; i < count; i++) {
    const j = (i + colorHash) % positions.length;
    const pos = positions[j];
    const role = roles[(i + colorHash) % roles.length];
    const gender = i % 2 === 0 ? 'male' : 'female';
    const detail = i < filmingCount ? 'crowd' : 'player';
     const fg = createSpectatorGroup(role, gender, detail, heightAt(pos.x, pos.z) ?? 0.075, 2.6, i < filmingCount,opts.createAvatar);
    fg.position.set(pos.x, fg.position.y, pos.z);
     fg.rotation.y = opts.createAvatar?Math.PI:0;
    root.add(fg);
  }
  root.userData = { agents: [], count, filmingCount, colorHash, placementEstimated: true, notice: '구경꾼은 게임용으로 배치한 가상 인물입니다.' };
  return root;
}

// ── 메인 다이빙 연출 팩토리 ─────────────────────────────────────────────
export function createDiverScene(data, heightAt, opts = {}) {
  const {
    railingX = 12.0,  // 난간 끝 고정점 (에비스바시 난간 동쪽 끝)
    railingZ = 2.0,
    splashX = railingX + 8,
    splashZ = railingZ - 6,
  } = opts;
  const dirX0 = splashX - railingX, dirZ0 = splashZ - railingZ, dirL0 = Math.hypot(dirX0, dirZ0) || 1;
  const interval = loopInterval(opts.seed ?? 0);
  const root = new THREE.Group();root.name = 'ebisu-diver-scene';
  const waterY = opts.waterY ?? -0.4;
  const splashParticles = new SplashEmitter(root);
  const rimRing = new RimRing(root);
  if(opts.spectatorCount!==0)root.add(createSpectators(data,heightAt,{...opts,railingX,railingZ}));
   const diver = (opts.createAvatar??createExplorerAvatar)({role:'diver',coat:opts.createAvatar?undefined:'#e2683f',height:opts.createAvatar?1.125:1.62});
  diver.name = 'ebisu-diver-person';
  diver.position.set(railingX, heightAt(railingX, railingZ), railingZ);
  diver.rotation.y = Math.atan2(dirX0, dirZ0);
  root.add(diver);
  root.userData = { state: DIVE_STATES.APPEAR, active: true, interval, elapsed: 0, seed: opts.seed ?? 0, splashParticles, rimRing, diver, waterY, active: true };
  root.userData.update = (time, night) => {
    if (!root.userData.active) return;
    const { state, elapsed, interval } = root.userData;
    const dt = Math.max(0, Math.min(.05, time - (root.userData.lastTime ?? time)));
    root.userData.lastTime = time;
    root.userData.elapsed += dt;
    const t = root.userData.elapsed % interval;
    let nextState = state;
    if (state === DIVE_STATES.APPEAR && t > interval * .02) nextState = DIVE_STATES.PREPARE;
    else if (state === DIVE_STATES.PREPARE && t > interval * .08) nextState = DIVE_STATES.BUBBLE;
    else if (state === DIVE_STATES.BUBBLE && t > interval * .20) nextState = DIVE_STATES.JUMP;
    else if (state === DIVE_STATES.JUMP && t > interval * .30) nextState = DIVE_STATES.DIVE;
    else if (state === DIVE_STATES.DIVE && t > interval * .62) nextState = DIVE_STATES.SPLASH;
    else if (state === DIVE_STATES.SPLASH && t > interval * .78) nextState = DIVE_STATES.SWIM;
    else if (state === DIVE_STATES.SWIM && t > interval * .92) nextState = DIVE_STATES.EXIT;
    else if (state === DIVE_STATES.EXIT && t > interval * .97) nextState = DIVE_STATES.REAPPEAR;
    else if (state === DIVE_STATES.REAPPEAR && t > interval) nextState = DIVE_STATES.APPEAR;
    root.userData.state = nextState;
    if (nextState === DIVE_STATES.REAPPEAR) root.userData.elapsed = 0;
    const s = root.userData.state;
    let x = railingX, z = railingZ, y = heightAt ? heightAt(x, z) : 0;
    if (s === DIVE_STATES.JUMP) { x = railingX + dirX0 / dirL0 * 1.5; z = railingZ + dirZ0 / dirL0 * 1.5; y += 1.2; }
    else if (s === DIVE_STATES.DIVE) {
      const frac = (t - interval * .30) / (interval * .32);
      const frac2 = Math.min(1, frac);
      const traj = diveTrajectory(frac2, railingX, railingZ, splashX, splashZ, 5.2);
      x = traj.x; z = traj.z; y = traj.y;
      splashParticles.emit(x, y, z, 4);
      diver.rotation.x = frac2 * 1.35;
    } else if (s === DIVE_STATES.SPLASH) {
      diver.rotation.x = 0;
      if (splashParticles.count === 0) splashParticles.emit(x, y, z, 20);
      rimRing.grow(4);
    } else if (s === DIVE_STATES.SWIM) {
      const frac = (t - interval * .78) / (interval * .14);
      const frac2 = Math.min(1, frac);
      const traj = diveTrajectory(frac2, x, z, x + dirX0 / dirL0 * 6, z + dirZ0 / dirL0 * 6, 0.1);
      x = traj.x; z = traj.z; y = traj.y;
    } else if (s === DIVE_STATES.EXIT) {
      const frac = (t - interval * .92) / (interval * .05);
      const frac2 = Math.min(1, frac);
      const stageX = 6; // 계단 구역 (도상 기준)
      const traj = diveTrajectory(frac2, x, z, stageX, z - 5, 0.1);
      x = traj.x; z = traj.z; y = traj.y;
      if (frac2 >= 1) { root.userData.elapsed = 0; root.userData.state = DIVE_STATES.APPEAR; }
    } else if (s === DIVE_STATES.REAPPEAR) {
      x = railingX; z = railingZ; y = 0;
    }
    // 스플래시 림필 업데이트는 매 프레임.
    rimRing.update(time);
    splashParticles.update(time, dt);
    if (s === DIVE_STATES.SPLASH || s === DIVE_STATES.SWIM) y = waterY + .05;
    diver.position.set(x, Math.max(y, waterY + .03), z);
    diver.rotation.x = s === DIVE_STATES.JUMP ? -.5 : s === DIVE_STATES.DIVE ? -1.15 : s === DIVE_STATES.SPLASH ? -.15 : 0;
    diver.visible = s !== DIVE_STATES.REAPPEAR || t < 3;
  };
  root.userData.destroy = () => {
    root.userData.active = false;
    splashParticles.dispose();
    rimRing.dispose();
  };
  return root;
}
