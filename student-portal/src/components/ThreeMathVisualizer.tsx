'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { VizType } from '@/lib/types';

interface ThreeMathVisualizerProps {
  vizType: VizType;
  conceptTitle?: string;
}

function makeTextSprite(text: string, color = '#E2E8F0'): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, 128, 32);
  }
  const texture = new THREE.CanvasTexture(canvas);
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(1.5, 0.38, 1);
  return sprite;
}

export function ThreeMathVisualizer({ vizType, conceptTitle }: ThreeMathVisualizerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [lr, setLr] = useState(0.2);
  const [pcaAngle, setPcaAngle] = useState(32);
  const [vecAngle, setVecAngle] = useState(40);
  const [webglError, setWebglError] = useState(false);

  const orbitRef = useRef({
    theta: 0.78,
    phi: 0.92,
    radius: 6.6,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  // Live numeric readout for the active 3D example
  const liveMetric = useMemo(() => {
    if (vizType === 'gd') {
      return lr > 0.95
        ? `Status: Diverging (η = ${lr.toFixed(2)} > 0.95)`
        : `Status: Converging smoothly (η = ${lr.toFixed(2)})`;
    }
    if (vizType === 'pca') {
      const rad = (pcaAngle * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uz = Math.sin(rad);
      const baseRad = (32 * Math.PI) / 180;
      const bx = Math.cos(baseRad);
      const bz = Math.sin(baseRad);
      const alignment = Math.abs(ux * bx + uz * bz);
      return `Captured Variance: ${(alignment * 94 + 4).toFixed(1)}% (peaks at 32°)`;
    }
    const rad = (vecAngle * Math.PI) / 180;
    return `Dot Product a · b = cos(${vecAngle}°) = ${Math.cos(rad).toFixed(3)}`;
  }, [vizType, lr, pcaAngle, vecAngle]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      const t = setTimeout(() => setWebglError(true), 0);
      return () => clearTimeout(t);
    }

    const width = container.clientWidth || 480;
    const height = 290;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0F172A');

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    const updateCamera = () => {
      const { theta, phi, radius } = orbitRef.current;
      camera.position.set(
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.cos(phi),
        radius * Math.sin(phi) * Math.sin(theta)
      );
      camera.lookAt(0, 0.5, 0);
    };
    updateCamera();

    scene.add(new THREE.AmbientLight('#ffffff', 0.8));
    const dirLight = new THREE.DirectionalLight('#93C5FD', 1.1);
    dirLight.position.set(4, 7, 5);
    scene.add(dirLight);
    const grid = new THREE.GridHelper(6, 12, '#334155', '#1E293B');
    grid.position.y = -0.05;
    scene.add(grid);

    // Add 3D coordinate axis arrows + readable labels
    const axisOrigin = new THREE.Vector3(0, 0, 0);
    scene.add(new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), axisOrigin, 2.8, 0x64748b, 0.16, 0.08));
    scene.add(new THREE.ArrowHelper(new THREE.Vector3(0, 1, 0), axisOrigin, 2.3, 0x64748b, 0.16, 0.08));
    scene.add(new THREE.ArrowHelper(new THREE.Vector3(0, 0, 1), axisOrigin, 2.8, 0x64748b, 0.16, 0.08));

    const labelX = makeTextSprite(vizType === 'gd' ? 'Weight w₁' : 'Feature x₁', '#94A3B8');
    labelX.position.set(3.0, 0.15, 0);
    scene.add(labelX);

    const labelY = makeTextSprite(vizType === 'gd' ? 'Loss L(w)' : 'Feature x₃', '#94A3B8');
    labelY.position.set(0, 2.55, 0);
    scene.add(labelY);

    const labelZ = makeTextSprite(vizType === 'gd' ? 'Weight w₂' : 'Feature x₂', '#94A3B8');
    labelZ.position.set(0, 0.15, 3.0);
    scene.add(labelZ);

    if (vizType === 'gd') {
      const segs = 28;
      const geo = new THREE.PlaneGeometry(4.4, 4.4, segs, segs);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        pos.setY(i, 0.22 * x * x + 0.45 * z * z);
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshStandardMaterial({
        color: '#3B82F6',
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      });
      scene.add(new THREE.Mesh(geo, mat));

      const pts: THREE.Vector3[] = [];
      let w1 = -1.9;
      let w2 = 1.6;
      for (let i = 0; i < 14; i++) {
        const y = 0.22 * w1 * w1 + 0.45 * w2 * w2 + 0.06;
        const clampedY = Math.min(4.5, y);
        const p = new THREE.Vector3(w1, clampedY, w2);
        pts.push(p);
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(i === 0 ? 0.12 : 0.08, 16, 16),
          new THREE.MeshBasicMaterial({
            color: i === 0 ? '#F59E0B' : lr > 0.95 ? '#EF4444' : '#34D399',
          })
        );
        sphere.position.copy(p);
        scene.add(sphere);
        if (i === 0) {
          const startLbl = makeTextSprite('Start w₀', '#FCD34D');
          startLbl.position.set(w1, clampedY + 0.35, w2);
          scene.add(startLbl);
        }
        w1 -= lr * (0.44 * w1);
        w2 -= lr * (0.9 * w2);
        if (Math.abs(w1) > 3.2 || Math.abs(w2) > 3.2) break;
      }
      if (pts.length > 1) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
        const lineMat = new THREE.LineBasicMaterial({
          color: lr > 0.95 ? '#EF4444' : '#34D399',
        });
        scene.add(new THREE.Line(lineGeo, lineMat));
      }
    } else if (vizType === 'pca') {
      const rad = (pcaAngle * Math.PI) / 180;
      const axisDir = new THREE.Vector3(Math.cos(rad), 0.35, Math.sin(rad)).normalize();
      const center = new THREE.Vector3(0, 1.0, 0);
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        axisDir.clone().multiplyScalar(-2.8).add(center),
        axisDir.clone().multiplyScalar(2.8).add(center),
      ]);
      scene.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: '#3B82F6' })));

      const pcLbl = makeTextSprite('Candidate Axis', '#60A5FA');
      pcLbl.position.copy(axisDir.clone().multiplyScalar(2.6).add(new THREE.Vector3(0, 1.3, 0)));
      scene.add(pcLbl);

      const baseDir = new THREE.Vector3(
        Math.cos((32 * Math.PI) / 180),
        0.35,
        Math.sin((32 * Math.PI) / 180)
      ).normalize();

      for (let i = 0; i < 40; i++) {
        const t = ((i - 20) / 20) * 2.2;
        const nx = Math.sin(i * 7.1) * 0.35;
        const ny = Math.cos(i * 5.3) * 0.28;
        const pt = baseDir.clone().multiplyScalar(t).add(new THREE.Vector3(nx, 1.0 + ny, -nx * 0.5));
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 10, 10),
          new THREE.MeshBasicMaterial({ color: '#CBD5E1' })
        );
        dot.position.copy(pt);
        scene.add(dot);

        // Projected point onto candidate axis
        const rel = pt.clone().sub(center);
        const projDist = rel.dot(axisDir);
        const projPt = center.clone().add(axisDir.clone().multiplyScalar(projDist));
        const projDot = new THREE.Mesh(
          new THREE.SphereGeometry(0.04, 8, 8),
          new THREE.MeshBasicMaterial({ color: '#34D399' })
        );
        projDot.position.copy(projPt);
        scene.add(projDot);
      }
    } else {
      const rad = (vecAngle * Math.PI) / 180;
      const origin = new THREE.Vector3(0, 0.2, 0);
      const aDir = new THREE.Vector3(1, 0, 0);
      const bDir = new THREE.Vector3(Math.cos(rad), Math.sin(rad) * 0.7, Math.sin(rad) * 0.7).normalize();
      scene.add(new THREE.ArrowHelper(aDir, origin, 2.1, 0xf59e0b, 0.25, 0.14));
      scene.add(new THREE.ArrowHelper(bDir, origin, 2.1, 0x3b82f6, 0.25, 0.14));

      const lblA = makeTextSprite('Vector a', '#FCD34D');
      lblA.position.set(2.3, 0.45, 0);
      scene.add(lblA);

      const lblB = makeTextSprite('Vector b', '#93C5FD');
      lblB.position.copy(bDir.clone().multiplyScalar(2.35).add(new THREE.Vector3(0, 0.4, 0)));
      scene.add(lblB);
    }

    let rafId = 0;
    const renderLoop = () => {
      updateCamera();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };
    renderLoop();

    const dom = renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      orbitRef.current.dragging = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return;
      const dx = e.clientX - orbitRef.current.lastX;
      const dy = e.clientY - orbitRef.current.lastY;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      orbitRef.current.theta -= dx * 0.01;
      orbitRef.current.phi = Math.max(0.28, Math.min(1.38, orbitRef.current.phi - dy * 0.01));
    };
    const onPointerUp = () => {
      orbitRef.current.dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbitRef.current.radius = Math.max(4.2, Math.min(10.5, orbitRef.current.radius + e.deltaY * 0.004));
    };

    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || 480;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      renderer.dispose();
    };
  }, [vizType, lr, pcaAngle, vecAngle]);

  const exampleDesc =
    vizType === 'gd'
      ? 'Example: 3D quadratic error bowl L(w₁, w₂) = 0.22w₁² + 0.45w₂². Amber dot is your starting weight; green dots show steps rolling downhill (red if learning rate η > 0.95 overshoots).'
      : vizType === 'pca'
        ? `Example (${conceptTitle ?? 'PCA'}): 40 3D data samples (grey) tilted at 32° being projected (green dots) onto the blue candidate axis. Peak variance occurs when the axis aligns with the cloud.`
        : `Example (${conceptTitle ?? 'Vectors'}): Two 3D unit vectors a (amber) and b (blue). Changing angle θ shifts their alignment score a · b = cos(θ).`;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-indigo-700">
            Interactive 3D Math Space · Drag to Rotate, Scroll to Zoom
          </span>
          <h3 className="text-sm font-bold text-slate-900">
            {vizType === 'gd'
              ? '3D Loss Surface L(w₁, w₂)'
              : vizType === 'pca'
                ? '3D Data Cloud & Principal Axis'
                : '3D Vector Alignment'}
          </h3>
        </div>

        <div className="text-xs">
          {vizType === 'gd' && (
            <label className="flex items-center gap-2 font-medium text-slate-700">
              η: <span className="font-mono text-blue-700">{lr.toFixed(2)}</span>
              <input
                type="range"
                min={0.05}
                max={1.1}
                step={0.05}
                value={lr}
                onChange={(e) => setLr(Number(e.target.value))}
                className="w-28 accent-blue-600"
              />
            </label>
          )}
          {vizType === 'pca' && (
            <label className="flex items-center gap-2 font-medium text-slate-700">
              Axis: <span className="font-mono text-blue-700">{pcaAngle}°</span>
              <input
                type="range"
                min={0}
                max={180}
                value={pcaAngle}
                onChange={(e) => setPcaAngle(Number(e.target.value))}
                className="w-28 accent-blue-600"
              />
            </label>
          )}
          {vizType === 'dot' && (
            <label className="flex items-center gap-2 font-medium text-slate-700">
              θ: <span className="font-mono text-blue-700">{vecAngle}°</span>
              <input
                type="range"
                min={0}
                max={180}
                value={vecAngle}
                onChange={(e) => setVecAngle(Number(e.target.value))}
                className="w-28 accent-blue-600"
              />
            </label>
          )}
        </div>
      </div>

      {webglError ? (
        <div className="h-[290px] rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-600">
          3D WebGL is unavailable in this browser — switch to 2D Slice above.
        </div>
      ) : (
        <div
          ref={mountRef}
          className="w-full h-[290px] rounded-lg overflow-hidden border border-slate-800 cursor-grab active:cursor-grabbing"
        />
      )}

      {/* Live Readout + Color Legend + Example Explanation */}
      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-[11px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono font-bold text-blue-700">{liveMetric}</span>
          <div className="flex flex-wrap items-center gap-3 text-slate-600">
            {vizType === 'gd' ? (
              <>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />Start w₀</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Steps</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500" />Loss Surface</span>
              </>
            ) : vizType === 'pca' ? (
              <>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400" />Data Samples</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-600" />Axis</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" />Projections</span>
              </>
            ) : (
              <>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" />Vector a</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-600" />Vector b</span>
              </>
            )}
          </div>
        </div>
        <p className="text-slate-600 leading-relaxed">{exampleDesc}</p>
      </div>
    </div>
  );
}
