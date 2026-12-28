'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const CAMERA_PRESETS = {
  overview: { pos: [0, 4.4, 7.6], target: [0, 0.9, 0] },
  hologram: { pos: [0, 2.3, 4.1], target: [0, 1.3, 0] },
  pillars: { pos: [5.4, 3.2, 5.2], target: [0, 0.8, 0] },
};

export default function DecisionScene3D({
  title = 'Sheffield Brew 3D Command Stage',
  stageLabel = 'Stage 1',
  score = 0,
  progressPct = 0,
  level1Pct = 0,
  level2Pct = 0,
  level3Pct = 0,
  isAlert = false,
  celebrateKey = 0,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({
    score,
    progressPct,
    level1Pct,
    level2Pct,
    level3Pct,
    isAlert,
    celebrateKey,
    burstPower: 0,
  });

  const [camPreset, setCamPreset] = useState('overview');
  const [autoRotate, setAutoRotate] = useState(true);
  const [collapsed, setCollapsed] = useState(false);

  const controlsRef = useRef(null);
  const cameraTargetRef = useRef(null);

  useEffect(() => {
    const prevKey = stateRef.current.celebrateKey;
    stateRef.current = {
      ...stateRef.current,
      score,
      progressPct,
      level1Pct,
      level2Pct,
      level3Pct,
      isAlert,
      celebrateKey,
      burstPower: celebrateKey !== prevKey ? 1.0 : stateRef.current.burstPower,
    };
  }, [score, progressPct, level1Pct, level2Pct, level3Pct, isAlert, celebrateKey]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const preset = CAMERA_PRESETS[camPreset];
    if (preset) {
      cameraTargetRef.current = {
        pos: new THREE.Vector3(...preset.pos),
        target: new THREE.Vector3(...preset.target),
        lerping: true,
      };
    }
  }, [camPreset]);

  useEffect(() => {
    if (collapsed) return undefined;
    const container = mountRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 720;
    const height = container.clientHeight || 270;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090d1f');
    scene.fog = new THREE.FogExp2('#090d1f', 0.045);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 4.4, 7.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.15;
    controls.minDistance = 3.2;
    controls.maxDistance = 13;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.target.set(0, 0.9, 0);
    controlsRef.current = controls;

    // Lights
    const ambient = new THREE.AmbientLight('#a5b4fc', 0.85);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#ffffff', 1.6);
    keyLight.position.set(5, 9, 6);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight('#7c3aed', 3.2, 20);
    rimLight.position.set(-4, 4, -3);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight('#10b981', 3.0, 20);
    accentLight.position.set(4, 3, 4);
    scene.add(accentLight);

    // Boardroom Grid Floor & Glowing Pedestal
    const grid = new THREE.GridHelper(22, 24, '#312e81', '#1e1b4b');
    grid.position.y = 0;
    scene.add(grid);

    const tableGeo = new THREE.CylinderGeometry(3.2, 3.4, 0.22, 48);
    const tableMat = new THREE.MeshStandardMaterial({
      color: '#111827',
      metalness: 0.65,
      roughness: 0.28,
    });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.position.y = 0.11;
    scene.add(table);

    const rimRingGeo = new THREE.TorusGeometry(3.25, 0.04, 16, 72);
    const rimRingMat = new THREE.MeshBasicMaterial({ color: '#7c3aed' });
    const rimRing = new THREE.Mesh(rimRingGeo, rimRingMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.23;
    scene.add(rimRing);

    // Central Holographic Core
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 1.65, 0);
    scene.add(coreGroup);

    const outerGeo = new THREE.IcosahedronGeometry(0.78, 1);
    const outerMat = new THREE.MeshStandardMaterial({
      color: '#8b5cf6',
      emissive: '#4c1d95',
      emissiveIntensity: 0.8,
      wireframe: true,
    });
    const outerCore = new THREE.Mesh(outerGeo, outerMat);
    coreGroup.add(outerCore);

    const innerGeo = new THREE.OctahedronGeometry(0.42, 0);
    const innerMat = new THREE.MeshStandardMaterial({
      color: '#10b981',
      emissive: '#059669',
      emissiveIntensity: 1.1,
      metalness: 0.5,
      roughness: 0.2,
    });
    const innerCore = new THREE.Mesh(innerGeo, innerMat);
    coreGroup.add(innerCore);

    const orbitRing1 = new THREE.Mesh(
      new THREE.TorusGeometry(1.12, 0.025, 12, 64),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    orbitRing1.rotation.x = Math.PI / 3;
    coreGroup.add(orbitRing1);

    const orbitRing2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.32, 0.02, 12, 64),
      new THREE.MeshBasicMaterial({ color: '#10b981' })
    );
    orbitRing2.rotation.y = Math.PI / 3;
    coreGroup.add(orbitRing2);

    // Shockwave Pulse Ring (hidden until celebrate)
    const pulseGeo = new THREE.TorusGeometry(0.9, 0.04, 12, 64);
    const pulseMat = new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0 });
    const pulseRing = new THREE.Mesh(pulseGeo, pulseMat);
    pulseRing.rotation.x = Math.PI / 2;
    pulseRing.position.y = 0.35;
    scene.add(pulseRing);

    // 4 Strategic 3D Pillars / Brewery Vessels
    const pillarConfigs = [
      { angle: Math.PI * 0.25, color: '#7c3aed', emissive: '#4c1d95', key: 'level1Pct' },
      { angle: Math.PI * 0.75, color: '#2563eb', emissive: '#1e3a8a', key: 'level2Pct' },
      { angle: Math.PI * 1.25, color: '#10b981', emissive: '#065f46', key: 'level3Pct' },
      { angle: Math.PI * 1.75, color: '#f59e0b', emissive: '#92400e', key: 'progressPct' },
    ];
    const pillars = pillarConfigs.map((cfg) => {
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, 1, 24),
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.emissive,
          emissiveIntensity: 0.55,
          metalness: 0.45,
          roughness: 0.25,
        })
      );
      const r = 2.2;
      mesh.position.set(Math.cos(cfg.angle) * r, 0.72, Math.sin(cfg.angle) * r);
      scene.add(mesh);

      const cap = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.03, 10, 28),
        new THREE.MeshBasicMaterial({ color: '#ffffff' })
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.set(mesh.position.x, 1.22, mesh.position.z);
      scene.add(cap);

      return { mesh, cap, key: cfg.key, currentScale: 0.4 };
    });

    // Floating Starfield / Data Particles
    const pCount = 160;
    const pPositions = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i += 1) {
      pPositions[i * 3] = (Math.random() - 0.5) * 14;
      pPositions[i * 3 + 1] = Math.random() * 6 + 0.3;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({ color: '#a78bfa', size: 0.075, transparent: true, opacity: 0.78 });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const resize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 270;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const s = stateRef.current;

      // Smooth camera preset fly-to
      if (cameraTargetRef.current?.lerping) {
        camera.position.lerp(cameraTargetRef.current.pos, 0.08);
        controls.target.lerp(cameraTargetRef.current.target, 0.08);
        if (camera.position.distanceTo(cameraTargetRef.current.pos) < 0.05) {
          cameraTargetRef.current.lerping = false;
        }
      }

      // Alert vs Normal hologram colors
      if (s.isAlert) {
        outerMat.color.set('#f59e0b');
        outerMat.emissive.set('#b91c1c');
        innerMat.color.set('#ef4444');
        rimRingMat.color.set('#ef4444');
      } else {
        outerMat.color.set('#8b5cf6');
        outerMat.emissive.set('#4c1d95');
        innerMat.color.set('#10b981');
        rimRingMat.color.set('#7c3aed');
      }

      const speedMult = s.isAlert ? 2.1 : 1 + s.burstPower * 2.5;
      coreGroup.position.y = 1.65 + Math.sin(t * 2.0) * 0.12;
      outerCore.rotation.y += 0.01 * speedMult;
      outerCore.rotation.x += 0.005 * speedMult;
      innerCore.rotation.y -= 0.018 * speedMult;
      orbitRing1.rotation.z += 0.014 * speedMult;
      orbitRing2.rotation.x -= 0.012 * speedMult;

      // Shockwave burst decay
      if (s.burstPower > 0.01) {
        s.burstPower *= 0.94;
        const sc = 1 + (1 - s.burstPower) * 2.8;
        pulseRing.scale.set(sc, sc, 1);
        pulseMat.opacity = s.burstPower * 0.9;
      } else {
        s.burstPower = 0;
        pulseMat.opacity = 0;
      }

      // Animate 4 3D Pillars to match live scores
      pillars.forEach((p, idx) => {
        const pct = Math.max(8, Math.min(100, Number(s[p.key] || 0)));
        const targetH = 0.35 + (pct / 100) * 2.1;
        p.currentScale = THREE.MathUtils.lerp(p.currentScale, targetH, 0.07);
        p.mesh.scale.y = p.currentScale;
        p.mesh.position.y = 0.22 + p.currentScale / 2 + Math.sin(t * 1.8 + idx) * 0.02;
        p.cap.position.y = 0.22 + p.currentScale + 0.04;
      });

      particles.rotation.y = t * 0.04;
      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      tableGeo.dispose();
      tableMat.dispose();
      rimRingGeo.dispose();
      rimRingMat.dispose();
      outerGeo.dispose();
      outerMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      pulseGeo.dispose();
      pulseMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
    };
  }, [collapsed]);

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 14, border: isAlert ? '1.5px solid #ef4444' : '1.5px solid rgba(124,58,237,0.35)' }}>
      <div
        className="row"
        style={{
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '10px 14px',
          background: 'linear-gradient(90deg, #0f172a, #1e1b4b)',
          color: '#f8fafc',
          gap: 8,
        }}
      >
        <div className="row" style={{ gap: 8, alignItems: 'center' }}>
          <span style={{ padding: '2px 8px', borderRadius: 999, background: isAlert ? 'rgba(239,68,68,0.28)' : 'rgba(16,185,129,0.22)', fontSize: 11, fontWeight: 800 }}>
            {isAlert ? '⚠ 3D ALERT' : '🧊 THREE.JS 3D STAGE'}
          </span>
          <b style={{ fontSize: 13 }}>{title}</b>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>· {stageLabel} · Drag to rotate 360°</span>
        </div>

        <div className="row" style={{ gap: 6 }}>
          {!collapsed && (
            <>
              {['overview', 'hologram', 'pillars'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCamPreset(preset)}
                  className="sb-hud-btn"
                  style={{
                    padding: '4px 9px',
                    fontSize: 11.5,
                    background: camPreset === preset ? 'rgba(124,58,237,0.55)' : 'rgba(255,255,255,0.1)',
                    textTransform: 'capitalize',
                  }}
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                className="sb-hud-btn"
                style={{ padding: '4px 9px', fontSize: 11.5 }}
              >
                {autoRotate ? '⏸ Orbit' : '▶ Orbit'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="sb-hud-btn"
            style={{ padding: '4px 9px', fontSize: 11.5 }}
          >
            {collapsed ? 'Show 3D' : 'Hide 3D'}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div style={{ position: 'relative' }}>
          <div ref={mountRef} style={{ width: '100%', height: 260, cursor: 'grab' }} />
          <div
            style={{
              position: 'absolute',
              bottom: 10,
              left: 12,
              right: 12,
              display: 'flex',
              justifyContent: 'space-between',
              pointerEvents: 'none',
              fontSize: 11,
              color: '#cbd5e1',
            }}
          >
            <span style={{ background: 'rgba(15,23,42,0.72)', padding: '4px 10px', borderRadius: 8 }}>
              <b style={{ color: '#a78bfa' }}>■</b> L1: {level1Pct}% &nbsp;
              <b style={{ color: '#60a5fa' }}>■</b> L2: {level2Pct}% &nbsp;
              <b style={{ color: '#34d399' }}>■</b> L3: {level3Pct}% &nbsp;
              <b style={{ color: '#fbbf24' }}>■</b> Progress: {progressPct}%
            </span>
            <span style={{ background: 'rgba(15,23,42,0.72)', padding: '4px 10px', borderRadius: 8 }}>
              Live Score: <b style={{ color: '#34d399' }}>{score}%</b>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
