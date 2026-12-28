'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const CAMERA_PRESETS = {
  office: { pos: [0, 6.4, 9.6], target: [0, 0.9, 0] },
  conference: { pos: [0, 3.2, 4.4], target: [0, 1.0, 0] },
  desks: { pos: [6.8, 3.6, 5.4], target: [-0.5, 0.9, -0.5] },
};

function createPerson({ shirtColor = '#2563eb', pantsColor = '#1e293b', skinColor = '#8d5524', hasFolder = false }) {
  const group = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.6 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.55 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.7 });

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), skinMat);
  head.position.y = 1.48;
  group.add(head);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.22), shirtMat);
  torso.position.y = 1.08;
  group.add(torso);

  // Left & Right Arms (pivoted at shoulder)
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.24, 1.28, 0);
  const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), shirtMat);
  lArmMesh.position.y = -0.18;
  leftArm.add(lArmMesh);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.24, 1.28, 0);
  const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.11), shirtMat);
  rArmMesh.position.y = -0.18;
  rightArm.add(rArmMesh);
  if (hasFolder) {
    const folder = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.24, 0.3),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 })
    );
    folder.position.set(0, -0.36, 0.1);
    rightArm.add(folder);
  }
  group.add(rightArm);

  // Left & Right Legs (pivoted at hip)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.1, 0.82, 0);
  const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.14), pantsMat);
  lLegMesh.position.y = -0.28;
  leftLeg.add(lLegMesh);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.1, 0.82, 0);
  const rLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.14), pantsMat);
  rLegMesh.position.y = -0.28;
  rightLeg.add(rLegMesh);
  group.add(rightLeg);

  return { group, head, leftArm, rightArm, leftLeg, rightLeg };
}

function createPlant(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.2, 0.42, 16),
    new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 })
  );
  pot.position.y = 0.21;
  g.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.6 });
  const leaf1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 1), leafMat);
  leaf1.position.y = 0.64;
  g.add(leaf1);
  const leaf2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), leafMat);
  leaf2.position.set(0.12, 0.88, 0.06);
  g.add(leaf2);
  return g;
}

export default function DecisionScene3D({
  title = 'Sheffield Brew 3D Ghana Office',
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

  const [camPreset, setCamPreset] = useState('office');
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
    const height = container.clientHeight || 290;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dbeafe');
    scene.fog = new THREE.Fog('#dbeafe', 14, 28);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 60);
    camera.position.set(0, 6.4, 9.6);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.65;
    controls.minDistance = 3.5;
    controls.maxDistance = 15;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.target.set(0, 0.9, 0);
    controlsRef.current = controls;

    // Warm Daytime Office Lighting
    scene.add(new THREE.AmbientLight('#ffffff', 1.1));
    const sun = new THREE.DirectionalLight('#fffbeb', 1.45);
    sun.position.set(6, 10, 7);
    scene.add(sun);
    const fill = new THREE.DirectionalLight('#bfdbfe', 0.6);
    fill.position.set(-6, 5, -5);
    scene.add(fill);

    // Polished Office Floor + Subtle Tile Grid
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(13, 0.16, 10),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, metalness: 0.05 })
    );
    floor.position.y = -0.08;
    scene.add(floor);

    const carpet = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.02, 3.8),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 })
    );
    carpet.position.y = 0.01;
    scene.add(carpet);

    // Back & Side Glass-and-Wall Office Panels
    const wallMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(13, 3.2, 0.18), wallMat);
    backWall.position.set(0, 1.6, -5);
    scene.add(backWall);

    // Panoramic Office Window Band on Back Wall
    const windowGlass = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 1.7, 0.22),
      new THREE.MeshStandardMaterial({ color: '#93c5fd', transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2 })
    );
    windowGlass.position.set(0, 1.85, -5);
    scene.add(windowGlass);

    // Central Executive Conference Table (Walnut Wood)
    const tableTop = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.12, 2.0),
      new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.35, metalness: 0.1 })
    );
    tableTop.position.y = 0.78;
    scene.add(tableTop);

    const legMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.7, roughness: 0.3 });
    [[-1.6, -0.75], [1.6, -0.75], [-1.6, 0.75], [1.6, 0.75]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.76, 12), legMat);
      leg.position.set(lx, 0.38, lz);
      scene.add(leg);
    });

    // Conference Chairs around the table
    const chairMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6 });
    [[-1.1, -1.25, 0], [0, -1.25, 0], [1.1, -1.25, 0], [-1.1, 1.25, Math.PI], [0, 1.25, Math.PI], [1.1, 1.25, Math.PI]].forEach(([cx, cz, rotY]) => {
      const chair = new THREE.Group();
      chair.position.set(cx, 0, cz);
      chair.rotation.y = rotY;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), chairMat);
      seat.position.y = 0.45;
      chair.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.08), chairMat);
      back.position.set(0, 0.68, -0.17);
      chair.add(back);
      scene.add(chair);
    });

    // Live Score-Reactive 3D KPI Bars on the Conference Table
    const kpiConfigs = [
      { x: -0.9, color: '#7c3aed', key: 'level1Pct' },
      { x: -0.3, color: '#2563eb', key: 'level2Pct' },
      { x: 0.3, color: '#10b981', key: 'level3Pct' },
      { x: 0.9, color: '#f59e0b', key: 'progressPct' },
    ];
    const kpiBars = kpiConfigs.map((cfg) => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 1, 0.28),
        new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.3 })
      );
      mesh.position.set(cfg.x, 1.0, 0);
      scene.add(mesh);
      return { mesh, key: cfg.key, curH: 0.2 };
    });

    // Alert Status Ring on the Table
    const alertRingMat = new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.6 });
    const alertRing = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.03, 12, 48), alertRingMat);
    alertRing.rotation.x = Math.PI / 2;
    alertRing.position.y = 0.85;
    scene.add(alertRing);

    // 4 Office Workstations (Desks + Monitors + Seated Staff)
    const deskPositions = [
      { x: -4.4, z: -2.4, rot: 0, shirt: '#2563eb', skin: '#6b4423' },
      { x: 4.4, z: -2.4, rot: 0, shirt: '#7c3aed', skin: '#8d5524' },
      { x: -4.4, z: 2.3, rot: Math.PI, shirt: '#059669', skin: '#c68642' },
      { x: 4.4, z: 2.3, rot: Math.PI, shirt: '#d97706', skin: '#5c3818' },
    ];
    const seatedWorkers = deskPositions.map((d) => {
      const desk = new THREE.Group();
      desk.position.set(d.x, 0, d.z);
      desk.rotation.y = d.rot;

      const top = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.08, 0.8),
        new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.4 })
      );
      top.position.y = 0.74;
      desk.add(top);

      const monitor = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.4, 0.05),
        new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#38bdf8', emissiveIntensity: 0.45 })
      );
      monitor.position.set(0, 1.0, -0.2);
      desk.add(monitor);

      // Seated employee at desk
      const worker = createPerson({ shirtColor: d.shirt, skinColor: d.skin });
      worker.group.position.set(0, -0.18, 0.45);
      worker.leftArm.rotation.x = -0.85;
      worker.rightArm.rotation.x = -0.85;
      desk.add(worker.group);

      scene.add(desk);
      return worker;
    });

    // Potted Plants in Office Corners
    scene.add(createPlant(-5.7, -4.1));
    scene.add(createPlant(5.7, -4.1));
    scene.add(createPlant(-5.7, 3.8));
    scene.add(createPlant(5.7, 3.8));

    // Walking Office Staff Patrolling Day-to-Day Business Routes
    const walkers = [
      {
        person: createPerson({ shirtColor: '#0284c7', skinColor: '#6b4423', hasFolder: true }),
        waypoints: [[-3.1, -3.5], [3.1, -3.5], [3.1, 3.4], [-3.1, 3.4]],
        speed: 0.95,
        progress: 0.0,
      },
      {
        person: createPerson({ shirtColor: '#be185d', skinColor: '#8d5524', hasFolder: true }),
        waypoints: [[3.2, 3.2], [-3.2, 3.2], [-3.2, -1.6], [3.2, -1.6]],
        speed: 0.8,
        progress: 1.4,
      },
      {
        person: createPerson({ shirtColor: '#15803d', skinColor: '#c68642', hasFolder: false }),
        waypoints: [[-5.2, 0.2], [-2.5, 0.2], [-2.5, -3.2], [-5.2, -3.2]],
        speed: 0.72,
        progress: 2.1,
      },
    ];
    walkers.forEach((w) => scene.add(w.person.group));

    // Celebration Ring
    const pulseMat = new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0 });
    const pulseRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.05, 12, 48), pulseMat);
    pulseRing.rotation.x = Math.PI / 2;
    pulseRing.position.y = 0.88;
    scene.add(pulseRing);

    const resize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 290;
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
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.elapsedTime;
      const s = stateRef.current;

      // Smooth camera preset fly-to
      if (cameraTargetRef.current?.lerping) {
        camera.position.lerp(cameraTargetRef.current.pos, 0.08);
        controls.target.lerp(cameraTargetRef.current.target, 0.08);
        if (camera.position.distanceTo(cameraTargetRef.current.pos) < 0.05) {
          cameraTargetRef.current.lerping = false;
        }
      }

      // Seated workers typing & nodding subtly
      seatedWorkers.forEach((w, idx) => {
        w.leftArm.rotation.x = -0.85 + Math.sin(t * 9 + idx) * 0.08;
        w.rightArm.rotation.x = -0.85 + Math.cos(t * 9 + idx) * 0.08;
        w.head.rotation.y = Math.sin(t * 1.2 + idx * 2) * 0.14;
      });

      // Walking employees moving smoothly around the office
      walkers.forEach((wk) => {
        const pts = wk.waypoints;
        wk.progress = (wk.progress + dt * wk.speed * 0.35) % pts.length;
        const idxA = Math.floor(wk.progress);
        const idxB = (idxA + 1) % pts.length;
        const frac = wk.progress - idxA;
        const [ax, az] = pts[idxA];
        const [bx, bz] = pts[idxB];
        const x = THREE.MathUtils.lerp(ax, bx, frac);
        const z = THREE.MathUtils.lerp(az, bz, frac);
        wk.person.group.position.set(x, 0, z);
        wk.person.group.rotation.y = Math.atan2(bx - ax, bz - az);

        // Walking stride animation
        const swing = Math.sin(t * 6.5 * wk.speed) * 0.45;
        wk.person.leftLeg.rotation.x = swing;
        wk.person.rightLeg.rotation.x = -swing;
        wk.person.leftArm.rotation.x = -swing * 0.7;
        wk.person.rightArm.rotation.x = swing * 0.4;
      });

      // Live KPI Bars on Conference Table
      kpiBars.forEach((b) => {
        const pct = Math.max(8, Math.min(100, Number(s[b.key] || 0)));
        const targetH = 0.15 + (pct / 100) * 0.85;
        b.curH = THREE.MathUtils.lerp(b.curH, targetH, 0.08);
        b.mesh.scale.y = b.curH;
        b.mesh.position.y = 0.84 + b.curH / 2;
      });

      // Alert ring color
      if (s.isAlert) {
        alertRingMat.color.set('#ef4444');
        alertRingMat.opacity = 0.45 + Math.abs(Math.sin(t * 5)) * 0.5;
      } else {
        alertRingMat.color.set('#10b981');
        alertRingMat.opacity = 0.55;
      }

      // Celebration shockwave
      if (s.burstPower > 0.01) {
        s.burstPower *= 0.94;
        const sc = 1 + (1 - s.burstPower) * 2.2;
        pulseRing.scale.set(sc, sc, 1);
        pulseMat.opacity = s.burstPower * 0.9;
      } else {
        s.burstPower = 0;
        pulseMat.opacity = 0;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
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
            {isAlert ? '⚠ OFFICE ALERT' : '🏢 LIVE 3D OFFICE'}
          </span>
          <b style={{ fontSize: 13 }}>{title}</b>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>· {stageLabel} · Drag to rotate 360°</span>
        </div>

        <div className="row" style={{ gap: 6 }}>
          {!collapsed && (
            <>
              {['office', 'conference', 'desks'].map((preset) => (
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
          <div ref={mountRef} style={{ width: '100%', height: 290, cursor: 'grab' }} />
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
            <span style={{ background: 'rgba(15,23,42,0.78)', padding: '4px 10px', borderRadius: 8 }}>
              <b style={{ color: '#a78bfa' }}>■</b> L1: {level1Pct}% &nbsp;
              <b style={{ color: '#60a5fa' }}>■</b> L2: {level2Pct}% &nbsp;
              <b style={{ color: '#34d399' }}>■</b> L3: {level3Pct}% &nbsp;
              <b style={{ color: '#fbbf24' }}>■</b> Progress: {progressPct}%
            </span>
            <span style={{ background: 'rgba(15,23,42,0.78)', padding: '4px 10px', borderRadius: 8 }}>
              Live Score: <b style={{ color: '#34d399' }}>{score}%</b>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
