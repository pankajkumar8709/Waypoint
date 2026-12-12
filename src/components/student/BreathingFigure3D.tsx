import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { BreathingFigure, BreathPhase } from './BreathingFigure';

interface BreathingFigure3DProps {
  phase: BreathPhase;
  className?: string;
}

const INHALE_S = 4;
const EXHALE_S = 6;
const SETTLE_S = 1.5;

const SKIN = 0xc98f6b;
const SKIN_DARK = 0xb87d5a;
const HAIR = 0x3a2a22;
const CLOTH = 0x234b3c;
const CLOTH_LIGHT = 0x2f5e4c;

function mat(color: number, roughness = 0.85): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
}

/** Soft contact shadow so the figure sits on the ground instead of floating. */
function makeShadow(): THREE.Mesh {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(24,46,37,0.38)');
    g.addColorStop(1, 'rgba(24,46,37,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2.2, 1.6),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.002;
  return m;
}

/** Point a unit-length-along-Y limb mesh from `from` towards `to` (keeps its own length). */
const UP = new THREE.Vector3(0, 1, 0);
function aim(limb: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, length: number): void {
  const dir = to.clone().sub(from).normalize();
  limb.position.copy(from).addScaledVector(dir, length / 2);
  limb.quaternion.setFromUnitVectors(UP, dir);
}

/**
 * A 3D seated figure that breathes with the guide. Built from solid shapes (no external model files).
 * Breath progress `p` eases towards 1 over 4 s on the inhale and back to 0 over 6 s on the exhale,
 * independent of React re-renders, so it stays smooth. Drag horizontally to turn the figure.
 * Decorative only: phase and countdown are announced as text elsewhere. Falls back to the 2D figure
 * if WebGL is unavailable.
 */
export const BreathingFigure3D: React.FC<BreathingFigure3DProps> = ({ phase, className }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<BreathPhase>(phase);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'pan-y';
    canvas.style.cursor = 'grab';
    mount.appendChild(canvas);

    const reduceMotion =
      typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.set(0, 1.3, 3.5);
    camera.lookAt(0, 0.68, 0);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe9dc, 1.25));
    const key = new THREE.DirectionalLight(0xffffff, 1.35);
    key.position.set(2.5, 3.5, 3);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xe9f0df, 0.5);
    fill.position.set(-3, 1.5, 2);
    scene.add(fill);

    const disposables: Array<THREE.BufferGeometry | THREE.Material | THREE.Texture> = [];
    const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(o: T): T => {
      disposables.push(o);
      return o;
    };

    const figure = new THREE.Group();
    scene.add(figure);

    const shadow = makeShadow();
    figure.add(shadow);
    disposables.push(shadow.geometry, shadow.material as THREE.Material);
    const shadowTex = (shadow.material as THREE.MeshBasicMaterial).map;
    if (shadowTex) disposables.push(shadowTex);

    const skin = track(mat(SKIN));
    const skinDark = track(mat(SKIN_DARK));
    const hair = track(mat(HAIR, 0.95));
    const cloth = track(mat(CLOTH));
    const clothLight = track(mat(CLOTH_LIGHT));
    const dark = track(mat(0x2a1d17, 0.7));

    // ---- Crossed legs -------------------------------------------------------------------------
    const lap = new THREE.Mesh(track(new THREE.SphereGeometry(1, 32, 20)), clothLight);
    lap.scale.set(0.78, 0.17, 0.52);
    lap.position.set(0, 0.17, 0.04);
    figure.add(lap);

    const shinGeo = track(new THREE.CapsuleGeometry(0.115, 0.62, 8, 16));
    const shinA = new THREE.Mesh(shinGeo, clothLight);
    shinA.rotation.set(0, 0, Math.PI / 2 - 0.12);
    shinA.position.set(-0.04, 0.2, 0.32);
    shinA.rotation.y = 0.2;
    figure.add(shinA);
    const shinB = new THREE.Mesh(shinGeo, clothLight);
    shinB.rotation.set(0, 0, Math.PI / 2 + 0.12);
    shinB.position.set(0.04, 0.25, 0.4);
    shinB.rotation.y = -0.2;
    figure.add(shinB);

    const kneeGeo = track(new THREE.SphereGeometry(0.16, 20, 14));
    const kneeL = new THREE.Mesh(kneeGeo, clothLight);
    kneeL.position.set(-0.56, 0.2, 0.16);
    figure.add(kneeL);
    const kneeR = new THREE.Mesh(kneeGeo, clothLight);
    kneeR.position.set(0.56, 0.2, 0.16);
    figure.add(kneeR);

    // ---- Torso (breathes) ---------------------------------------------------------------------
    const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.3, 0.34, 10, 24)), cloth);
    torso.position.set(0, 0.62, 0);
    figure.add(torso);

    // soft belly/chest highlight panel that sits on the front of the torso
    const chest = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 24, 16)), clothLight);
    chest.scale.set(1.15, 1.3, 0.4);
    chest.position.set(0, 0.68, 0.2);
    figure.add(chest);

    // ---- Shoulders and arms -------------------------------------------------------------------
    const shoulderGeo = track(new THREE.SphereGeometry(0.125, 20, 14));
    const shoulderL = new THREE.Mesh(shoulderGeo, cloth);
    const shoulderR = new THREE.Mesh(shoulderGeo, cloth);
    figure.add(shoulderL, shoulderR);

    const ARM_LEN = 0.62;
    const armGeo = track(new THREE.CapsuleGeometry(0.095, ARM_LEN - 0.19, 8, 16));
    const armL = new THREE.Mesh(armGeo, cloth);
    const armR = new THREE.Mesh(armGeo, cloth);
    figure.add(armL, armR);

    const handGeo = track(new THREE.SphereGeometry(0.095, 20, 14));
    const handL = new THREE.Mesh(handGeo, skin);
    const handR = new THREE.Mesh(handGeo, skin);
    handL.position.set(-0.56, 0.37, 0.24);
    handR.position.set(0.56, 0.37, 0.24);
    figure.add(handL, handR);

    // ---- Neck and head ------------------------------------------------------------------------
    const head = new THREE.Group();
    head.position.set(0, 0.96, 0);
    figure.add(head);

    const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.1, 0.16, 16)), skinDark);
    neck.position.set(0, 0.0, 0);
    head.add(neck);

    const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.235, 32, 24)), skin);
    skull.scale.set(0.95, 1.05, 1);
    skull.position.set(0, 0.2, 0);
    head.add(skull);

    const hairCap = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.248, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.46)),
      hair,
    );
    hairCap.scale.set(0.95, 1.05, 1.02);
    hairCap.position.set(0, 0.215, -0.02);
    hairCap.rotation.x = -0.4;
    head.add(hairCap);

    const earGeo = track(new THREE.SphereGeometry(0.045, 12, 10));
    const earL = new THREE.Mesh(earGeo, skinDark);
    const earR = new THREE.Mesh(earGeo, skinDark);
    earL.position.set(-0.225, 0.19, 0);
    earR.position.set(0.225, 0.19, 0);
    earL.scale.set(0.5, 1, 0.8);
    earR.scale.set(0.5, 1, 0.8);
    head.add(earL, earR);

    const nose = new THREE.Mesh(track(new THREE.SphereGeometry(0.03, 12, 10)), skinDark);
    nose.position.set(0, 0.17, 0.235);
    nose.scale.set(1, 1.2, 1);
    head.add(nose);

    const eyeGeo = track(new THREE.SphereGeometry(0.026, 12, 10));
    const eyeL = new THREE.Mesh(eyeGeo, dark);
    const eyeR = new THREE.Mesh(eyeGeo, dark);
    eyeL.position.set(-0.085, 0.215, 0.218);
    eyeR.position.set(0.085, 0.215, 0.218);
    head.add(eyeL, eyeR);

    const mouth = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 12, 10)), track(mat(0x7a4a33, 0.7)));
    mouth.scale.set(1.7, 0.35, 0.5);
    mouth.position.set(0, 0.095, 0.226);
    head.add(mouth);

    // ---- Animation ----------------------------------------------------------------------------
    let p = 0; // breath progress 0..1
    let width = 0;
    let height = 0;
    let running = true;
    let visible = true;
    let raf = 0;
    let last = performance.now();
    let t = 0;
    let dragAngle = 0;
    let dragging = false;
    let lastX = 0;

    const shoulderBase = new THREE.Vector3(0.38, 0.86, 0);
    const tmpA = new THREE.Vector3();
    const tmpB = new THREE.Vector3();

    const resize = () => {
      const w = mount.clientWidth || 1;
      const h = mount.clientHeight || 1;
      if (w === width && h === height) return;
      width = w;
      height = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(mount);
    resize();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!running || !visible) {
        last = now;
        return;
      }
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;

      const ph = phaseRef.current;
      const target = ph === 'inhale' ? 1 : 0;
      const rate = ph === 'inhale' ? 1 / INHALE_S : ph === 'exhale' ? 1 / EXHALE_S : 1 / SETTLE_S;
      if (reduceMotion) {
        p = target;
      } else if (p < target) {
        p = Math.min(target, p + dt * rate);
      } else if (p > target) {
        p = Math.max(target, p - dt * rate);
      }
      const e = p * p * (3 - 2 * p); // smoothstep

      // chest and belly expand (most towards the viewer), shoulders and head lift
      torso.scale.set(1.1 + 0.13 * e, 1 + 0.05 * e, 0.8 + 0.26 * e);
      chest.scale.set(1.15 + 0.2 * e, 1.3 + 0.12 * e, 0.4 + 0.3 * e);
      chest.position.z = 0.2 + 0.05 * e;

      const lift = 0.06 * e;
      shoulderL.position.set(-shoulderBase.x - 0.02 * e, shoulderBase.y + lift, 0);
      shoulderR.position.set(shoulderBase.x + 0.02 * e, shoulderBase.y + lift, 0);
      aim(armL, tmpA.copy(shoulderL.position), tmpB.copy(handL.position), ARM_LEN);
      aim(armR, tmpA.copy(shoulderR.position), tmpB.copy(handR.position), ARM_LEN);

      head.position.y = 0.96 + 0.04 * e;
      head.rotation.x = -0.05 * e;

      // eyes: closed while the guide runs
      const closed = ph !== 'idle';
      eyeL.scale.y = eyeR.scale.y = closed ? 0.18 : 1;
      eyeL.scale.x = eyeR.scale.x = closed ? 1.5 : 1;

      // gentle turn so the 3D form reads; user drag adds to it and eases back
      if (!dragging) dragAngle *= 1 - Math.min(1, dt * 0.6);
      const sway = reduceMotion ? 0 : Math.sin(t * 0.45) * 0.16;
      figure.rotation.y = -0.22 + sway + dragAngle;

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(frame);

    const onDown = (ev: PointerEvent) => {
      dragging = true;
      lastX = ev.clientX;
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture?.(ev.pointerId);
    };
    const onMove = (ev: PointerEvent) => {
      if (!dragging) return;
      dragAngle += (ev.clientX - lastX) * 0.012;
      dragAngle = Math.max(-1.6, Math.min(1.6, dragAngle));
      lastX = ev.clientX;
    };
    const onUp = (ev: PointerEvent) => {
      dragging = false;
      canvas.style.cursor = 'grab';
      canvas.releasePointerCapture?.(ev.pointerId);
    };
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            visible = entries.some((en) => en.isIntersecting);
          })
        : null;
    io?.observe(mount);
    const onVis = () => {
      running = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (canvas.parentElement === mount) mount.removeChild(canvas);
    };
  }, []);

  if (failed) return <BreathingFigure phase={phase} className={className} />;
  return <div ref={mountRef} className={className} aria-hidden="true" />;
};

export default BreathingFigure3D;

