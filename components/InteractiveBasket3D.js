'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function makeLabelTexture(text, bg = '#1e1b4b', fg = '#ffffff', border = '#8b5cf6') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, canvas.width - 10, canvas.height - 10);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const words = String(text || '').split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (test.length > 22 && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  const shown = lines.slice(0, 3);
  const fontSize = shown.length > 2 ? 28 : shown.length === 2 ? 33 : 38;
  ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;

  const lineH = fontSize + 8;
  const startY = canvas.height / 2 - ((shown.length - 1) * lineH) / 2;
  shown.forEach((ln, i) => {
    ctx.fillText(ln, canvas.width / 2, startY + i * lineH, canvas.width - 36);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

const DEFAULT_BASKET_COLORS = ['#7c3aed', '#2563eb', '#10b981', '#f59e0b', '#ec4899', '#06b6d4', '#64748b'];

export default function InteractiveBasket3D({
  title = '3D Pick & Drop Challenge',
  items = [],
  baskets = [],
  value = {},
  onAssign,
  readOnly = false,
}) {
  const mountRef = useRef(null);
  const itemLabelRefs = useRef({});
  const basketLabelRefs = useRef({});
  const valueRef = useRef(value);
  const onAssignRef = useRef(onAssign);
  const [selectedItemId, setSelectedItemId] = useState(null);
  const [hoveredBasketId, setHoveredBasketId] = useState(null);

  useEffect(() => {
    valueRef.current = value || {};
  }, [value]);

  useEffect(() => {
    onAssignRef.current = onAssign;
  }, [onAssign]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    const stageH = items.length >= 7 ? 620 : 540;
    const width = container.clientWidth || 720;
    const height = container.clientHeight || stageH;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0b1024');

    const backCount = baskets.length > 4 ? Math.ceil(baskets.length / 2) : baskets.length;
    const basketRowSpread = Math.max(6.5, (backCount - 1) * 3.4);
    const cols = width < 720 || items.length <= 8 ? 2 : 3;
    const rows = Math.ceil(items.length / cols);
    const spacingX = cols === 2 ? 4.6 : 3.55;
    const spacingZ = 1.65;
    const traySpreadX = (cols - 1) * spacingX + 2.8;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const fitCamera = (w, h) => {
      const aspect = Math.max(0.7, w / Math.max(1, h));
      const halfW = Math.max(basketRowSpread / 2 + 1.9, traySpreadX / 2 + 1.9);
      const tanHalfV = Math.tan((42 * Math.PI) / 360);
      const minZDist = rows >= 4 ? 14.5 : rows >= 3 ? 13.2 : 11.8;
      const dist = Math.max(minZDist, halfW / (tanHalfV * aspect));
      camera.aspect = w / h;
      camera.position.set(0, 8.6 + Math.max(0, dist - 11.8) * 0.5, dist - 1.4);
      camera.lookAt(0, 0.1, rows >= 4 ? 1.35 : 0.75);
      camera.updateProjectionMatrix();
    };
    fitCamera(width, height);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight('#cbd5e1', 0.95));
    const dir = new THREE.DirectionalLight('#ffffff', 1.4);
    dir.position.set(4, 10, 6);
    scene.add(dir);

    // 3D Floor & Grid
    const grid = new THREE.GridHelper(18, 20, '#312e81', '#1e1b4b');
    scene.add(grid);

    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.55);
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    // Build 3D Baskets in 1 or 2 staggered rows so labels and baskets never overlap
    const basketMeshes = [];
    baskets.forEach((b, i) => {
      const inTwoRows = baskets.length > 4;
      const isBackRow = !inTwoRows || i < backCount;
      const rowCount = isBackRow ? backCount : baskets.length - backCount;
      const idxInRow = isBackRow ? i : i - backCount;
      const rowSpread = Math.max(3.8, (rowCount - 1) * 3.6);
      const staggerX = inTwoRows && rowCount === backCount ? (isBackRow ? -0.95 : 0.95) : 0;
      const x = (rowCount === 1 ? 0 : -rowSpread / 2 + (idxInRow / (rowCount - 1)) * rowSpread) + staggerX;
      const z = inTwoRows ? (isBackRow ? -4.3 : -1.0) : -2.2;
      const color = b.color || DEFAULT_BASKET_COLORS[i % DEFAULT_BASKET_COLORS.length];

      const group = new THREE.Group();
      group.position.set(x, 0, z);

      // Tapered open basket body
      const binGeo = new THREE.CylinderGeometry(0.88, 0.66, 0.95, 24, 1, true);
      const binMat = new THREE.MeshStandardMaterial({
        color,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        metalness: 0.3,
        roughness: 0.4,
      });
      const bin = new THREE.Mesh(binGeo, binMat);
      bin.position.y = 0.48;
      group.add(bin);

      // Basket base
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(0.66, 0.66, 0.08, 24),
        new THREE.MeshStandardMaterial({ color, metalness: 0.5, roughness: 0.3 })
      );
      base.position.y = 0.04;
      group.add(base);

      // Glowing rim
      const rim = new THREE.Mesh(
        new THREE.TorusGeometry(0.88, 0.055, 12, 32),
        new THREE.MeshBasicMaterial({ color })
      );
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.95;
      group.add(rim);

      // Floating signboard above basket
      const signTex = makeLabelTexture(b.label, '#0f172a', '#ffffff', color);
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(1.75, 0.65),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      sign.position.set(0, 1.55, 0);
      group.add(sign);

      // Invisible hit cylinder for easy drop detection
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.02, 0.9, 1.6, 16),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.75;
      hitMesh.userData = { basketId: b.id };
      group.add(hitMesh);

      scene.add(group);
      basketMeshes.push({ id: b.id, group, rim, binMat, hitMesh, basePos: new THREE.Vector3(x, 0, z), color });
    });

    // Build 3D Pickable Item Crates in the front staging zone
    const tokenMeshes = [];
    items.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const homeX = (col - (cols - 1) / 2) * spacingX;
      const homeZ = (baskets.length > 4 ? 1.35 : 0.8) + row * spacingZ;

      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 0.56, 0.86),
        new THREE.MeshStandardMaterial({
          color: '#4c1d95',
          emissive: '#3b0764',
          emissiveIntensity: 0.45,
          metalness: 0.4,
          roughness: 0.3,
        })
      );
      mesh.position.set(homeX, 0.35, homeZ);
      mesh.userData = { itemId: item.id };
      scene.add(mesh);

      tokenMeshes.push({
        id: item.id,
        mesh,
        homePos: new THREE.Vector3(homeX, 0.35, homeZ),
        targetPos: new THREE.Vector3(homeX, 0.35, homeZ),
      });
    });

    // Drag state
    let dragging = null;
    let activePickedId = null;
    const dragOffset = new THREE.Vector3();
    const intersectPt = new THREE.Vector3();

    const setPointer = (e) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const findBasketAtPointer = () => {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(basketMeshes.map((b) => b.hitMesh), false);
      return hits.length ? hits[0].object.userData.basketId : null;
    };

    const onPointerDown = (e) => {
      if (readOnly) return;
      setPointer(e);
      raycaster.setFromCamera(pointer, camera);

      const tokenHits = raycaster.intersectObjects(tokenMeshes.map((t) => t.mesh), false);
      if (tokenHits.length) {
        const hitMesh = tokenHits[0].object;
        const tok = tokenMeshes.find((t) => t.mesh === hitMesh);
        if (tok) {
          dragging = tok;
          activePickedId = tok.id;
          setSelectedItemId(tok.id);
          if (raycaster.ray.intersectPlane(dragPlane, intersectPt)) {
            dragOffset.copy(tok.mesh.position).sub(intersectPt);
          }
          renderer.domElement.style.cursor = 'grabbing';
          return;
        }
      }

      // Tap-to-drop fallback: if an item is selected and user taps a basket
      if (activePickedId) {
        const bId = findBasketAtPointer();
        if (bId && onAssignRef.current) {
          onAssignRef.current(activePickedId, bId);
          activePickedId = null;
          setSelectedItemId(null);
        }
      }
    };

    const onPointerMove = (e) => {
      setPointer(e);
      if (dragging) {
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(dragPlane, intersectPt)) {
          dragging.mesh.position.x = THREE.MathUtils.clamp(intersectPt.x + dragOffset.x, -7, 7);
          dragging.mesh.position.z = THREE.MathUtils.clamp(intersectPt.z + dragOffset.z, -3.5, 4.5);
          dragging.mesh.position.y = 1.05;
        }
        const bId = findBasketAtPointer();
        setHoveredBasketId(bId);
        return;
      }

      raycaster.setFromCamera(pointer, camera);
      const tHits = raycaster.intersectObjects(tokenMeshes.map((t) => t.mesh), false);
      const bId = findBasketAtPointer();
      setHoveredBasketId(bId);
      renderer.domElement.style.cursor = tHits.length || (activePickedId && bId) ? 'pointer' : 'default';
    };

    const onPointerUp = () => {
      if (!dragging) return;
      const bId = findBasketAtPointer();
      if (bId && onAssignRef.current) {
        onAssignRef.current(dragging.id, bId);
        activePickedId = null;
        setSelectedItemId(null);
      }
      dragging = null;
      setHoveredBasketId(null);
      renderer.domElement.style.cursor = 'default';
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resize = () => {
      if (!container) return;
      const w = container.clientWidth || 720;
      const h = container.clientHeight || stageH;
      fitCamera(w, h);
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const curVal = valueRef.current || {};
      const cw = container.clientWidth || 720;
      const ch = container.clientHeight || stageH;

      // Position tokens either in their assigned 3D basket or in their home tray
      const countsInBasket = {};
      tokenMeshes.forEach((tok, idx) => {
        const assignedBasketId = curVal[tok.id];
        const bObj = assignedBasketId ? basketMeshes.find((b) => b.id === assignedBasketId) : null;
        if (!(dragging && dragging.id === tok.id)) {
          if (bObj) {
            const stackIdx = countsInBasket[bObj.id] || 0;
            countsInBasket[bObj.id] = stackIdx + 1;
            tok.targetPos.set(
              bObj.basePos.x + ((stackIdx % 2) - 0.5) * 0.25,
              0.35 + stackIdx * 0.28,
              bObj.basePos.z
            );
            tok.mesh.scale.lerp(new THREE.Vector3(0.55, 0.55, 0.55), 0.14);
          } else {
            tok.targetPos.copy(tok.homePos);
            tok.targetPos.y += Math.sin(t * 2 + idx) * 0.04;
            const isSel = activePickedId === tok.id;
            tok.mesh.scale.lerp(isSel ? new THREE.Vector3(1.08, 1.08, 1.08) : new THREE.Vector3(1, 1, 1), 0.15);
            if (isSel) tok.targetPos.y += 0.25;
          }
          tok.mesh.position.lerp(tok.targetPos, 0.16);
        }

        // Update crisp 2D HTML label overlay position
        const el = itemLabelRefs.current[tok.id];
        if (el) {
          if (bObj && !(dragging && dragging.id === tok.id)) {
            el.style.opacity = '0';
          } else {
            projVec.copy(tok.mesh.position);
            projVec.y += 0.36;
            projVec.project(camera);
            const sx = (projVec.x * 0.5 + 0.5) * cw;
            const sy = (-projVec.y * 0.5 + 0.5) * ch;
            el.style.opacity = '1';
            el.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%)`;
          }
        }
      });

      // Pulse hovered baskets & update basket HTML signboards
      basketMeshes.forEach((b) => {
        const hasDrop = Object.values(curVal).includes(b.id);
        b.binMat.opacity = hasDrop ? 0.56 : 0.34;
        const sc = dragging && findBasketAtPointer() === b.id ? 1.12 : 1.0;
        b.group.scale.lerp(new THREE.Vector3(sc, sc, sc), 0.18);

        const bel = basketLabelRefs.current[b.id];
        if (bel) {
          projVec.copy(b.basePos);
          projVec.y += 1.68;
          projVec.project(camera);
          const sx = (projVec.x * 0.5 + 0.5) * cw;
          const sy = (-projVec.y * 0.5 + 0.5) * ch;
          bel.style.transform = `translate(${sx}px, ${sy}px) translate(-50%, -50%)`;
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.dispose();
    };
  }, [items, baskets, readOnly]);

  const assignedCount = items.filter((it) => Boolean(value?.[it.id])).length;

  return (
    <div style={{ borderRadius: 14, overflow: 'hidden', border: '1.5px solid rgba(124,58,237,0.35)', background: '#0b1024', color: '#f8fafc' }}>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'rgba(30,27,75,0.85)' }}>
        <div style={{ fontSize: 13 }}>
          <b>🧊 {title}</b>
          <span style={{ color: '#cbd5e1', marginLeft: 8, fontSize: 12 }}>
            Drag &amp; drop each 3D block into a 3D basket (or tap a block, then tap a basket)
          </span>
        </div>
        <span className="tag good" style={{ marginRight: 0 }}>{assignedCount} / {items.length} Dropped</span>
      </div>

      <div style={{ position: 'relative', width: '100%', height: items.length > 9 ? 580 : 540, overflow: 'hidden' }}>
        <div ref={mountRef} style={{ width: '100%', height: '100%', touchAction: 'none' }} />
        {/* Crisp Retina HTML Labels Projected Onto 3D Baskets & Blocks */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
          {baskets.map((b, i) => {
            const count = Object.values(value || {}).filter((v) => v === b.id).length;
            const color = b.color || DEFAULT_BASKET_COLORS[i % DEFAULT_BASKET_COLORS.length];
            return (
              <div
                key={b.id}
                ref={(el) => { basketLabelRefs.current[b.id] = el; }}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  padding: '4px 8px',
                  borderRadius: 9,
                  background: 'rgba(15, 23, 42, 0.94)',
                  border: `2px solid ${hoveredBasketId === b.id ? '#84cc16' : color}`,
                  color: '#fff',
                  fontSize: 10.5,
                  fontWeight: 800,
                  maxWidth: 128,
                  lineHeight: 1.2,
                  textAlign: 'center',
                  boxShadow: '0 6px 16px rgba(0,0,0,0.45)',
                }}
              >
                {b.label} {count > 0 ? `(${count})` : ''}
              </div>
            );
          })}
          {items.map((it) => (
            <div
              key={it.id}
              ref={(el) => { itemLabelRefs.current[it.id] = el; }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                maxWidth: 185,
                padding: '5px 8px',
                borderRadius: 8,
                background: selectedItemId === it.id ? 'rgba(27, 77, 46, 0.96)' : 'rgba(13, 43, 69, 0.92)',
                border: `1.5px solid ${selectedItemId === it.id ? '#84cc16' : 'rgba(132, 204, 22, 0.55)'}`,
                color: '#f8fafc',
                fontSize: 11,
                fontWeight: 700,
                lineHeight: 1.25,
                textAlign: 'center',
                boxShadow: '0 6px 16px rgba(0,0,0,0.4)',
                transition: 'opacity 0.15s ease',
              }}
            >
              {it.label}
            </div>
          ))}
        </div>
      </div>

      {/* Compact Assignment Tray below 3D canvas */}
      <div style={{ padding: '10px 12px', background: '#0f172a', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {selectedItemId && (
          <span style={{ fontSize: 12, color: '#fbbf24', fontWeight: 700, width: '100%' }}>
            Selected: {items.find((i) => i.id === selectedItemId)?.label} — now click any 3D basket above to drop it!
          </span>
        )}
        {hoveredBasketId && (
          <span style={{ fontSize: 11.5, color: '#34d399', fontWeight: 700, width: '100%' }}>
            Target Basket: {baskets.find((b) => b.id === hoveredBasketId)?.label}
          </span>
        )}
        {items.map((it) => {
          const bId = value?.[it.id];
          const bObj = baskets.find((b) => b.id === bId);
          if (!bObj) return null;
          return (
            <span
              key={it.id}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 9px',
                borderRadius: 999,
                background: 'rgba(124,58,237,0.22)',
                border: '1px solid rgba(167,139,250,0.45)',
                fontSize: 11.5,
              }}
            >
              <span>{it.label.slice(0, 26)}{it.label.length > 26 ? '…' : ''}</span>
              <b style={{ color: '#34d399' }}>→ {bObj.label}</b>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => onAssign && onAssign(it.id, '')}
                  style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontWeight: 800, padding: 0 }}
                  title="Return to tray"
                >
                  ✕
                </button>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
