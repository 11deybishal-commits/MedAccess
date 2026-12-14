import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw, Layers, Eye, Sparkles, ZoomIn, ZoomOut, Move3d } from 'lucide-react';
import { ANATOMY_SYSTEMS } from '../data/anatomyCatalog';

function createOrganicMesh(radius, widthSeg, heightSeg, deformFn, material) {
  const geo = new THREE.SphereGeometry(radius, widthSeg, heightSeg);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    deformFn(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function createNerveTube(points, radius, color, emissiveIntensity = 0.75) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const geo = new THREE.TubeGeometry(curve, 32, radius, 8, false);
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    roughness: 0.25,
    metalness: 0.1,
  });
  return new THREE.Mesh(geo, mat);
}

function buildOrganModel(systemId, viewMode) {
  const root = new THREE.Group();
  const isTranslucent = viewMode === 'neural';
  const isWireframe = viewMode === 'thermal';

  const makeMat = (hex, opts = {}) =>
    new THREE.MeshPhysicalMaterial({
      color: hex,
      roughness: opts.roughness ?? (isTranslucent ? 0.18 : 0.3),
      metalness: opts.metalness ?? 0.06,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
      transparent: isTranslucent || isWireframe || opts.transparent,
      opacity: isWireframe ? 0.65 : isTranslucent ? 0.68 : (opts.opacity ?? 1.0),
      wireframe: isWireframe,
      emissive: opts.emissive ?? 0x000000,
      emissiveIntensity: opts.emissiveIntensity ?? 0.14,
    });

  const registerPart = (obj, partId, offset) => {
    obj.userData.partId = partId;
    obj.userData.basePos = obj.position.clone();
    obj.userData.explodeOffset = new THREE.Vector3(...offset);
    obj.traverse((child) => {
      if (child.isMesh) child.userData.partId = partId;
    });
    root.add(obj);
  };

  if (systemId === 'neurology') {
    const gyriDeform = (side) => (v) => {
      const sulci =
        0.045 * Math.sin(v.x * 14 + v.y * 9) * Math.cos(v.z * 12) +
        0.022 * Math.sin(v.y * 20 - v.z * 15);
      v.x *= 0.66;
      v.y *= 0.82;
      v.z *= 1.16;
      if (side < 0 && v.x > 0.04) v.x *= 0.25;
      if (side > 0 && v.x < -0.04) v.x *= 0.25;
      v.addScaledVector(v.clone().normalize(), sulci);
    };
    const leftGroup = new THREE.Group();
    const lMesh = createOrganicMesh(0.84, 44, 44, gyriDeform(-1), makeMat(0x3b82f6, { emissive: 0x0ea5e9, emissiveIntensity: 0.18 }));
    lMesh.position.set(-0.34, 0.14, 0);
    leftGroup.add(lMesh, createNerveTube([[-0.18, 0.06, 0.48], [-0.42, 0.26, 0.14], [-0.44, 0.32, -0.44]], 0.024, 0x2dd4bf, 1.1));
    registerPart(leftGroup, 'left_hemisphere', [-0.56, 0.12, 0.06]);

    const rightGroup = new THREE.Group();
    const rMesh = createOrganicMesh(0.84, 44, 44, gyriDeform(1), makeMat(0x0d9488, { emissive: 0x14b8a6, emissiveIntensity: 0.18 }));
    rMesh.position.set(0.34, 0.14, 0);
    rightGroup.add(rMesh, createNerveTube([[0.18, 0.06, 0.48], [0.42, 0.26, 0.14], [0.44, 0.32, -0.44]], 0.024, 0x38bdf8, 1.1));
    registerPart(rightGroup, 'right_hemisphere', [0.56, 0.12, 0.06]);

    const cranialGroup = new THREE.Group();
    cranialGroup.add(createNerveTube([[-0.2, -0.18, 0.4], [-0.34, -0.22, 0.88]], 0.024, 0x00e5ff, 1.2));
    cranialGroup.add(createNerveTube([[0.2, -0.18, 0.4], [0.34, -0.22, 0.88]], 0.024, 0x00e5ff, 1.2));
    registerPart(cranialGroup, 'optic_trigeminal', [0, -0.12, 0.56]);

    const cerebGroup = new THREE.Group();
    const cMat = makeMat(0x1d4ed8, { emissive: 0x1e40af, emissiveIntensity: 0.2 });
    const cL = createOrganicMesh(0.36, 28, 28, (v) => { v.x *= 1.08; v.y *= 0.7; v.z *= 0.82; }, cMat);
    cL.position.set(-0.24, -0.42, -0.5);
    const cR = cL.clone();
    cR.position.x = 0.24;
    cerebGroup.add(cL, cR);
    registerPart(cerebGroup, 'cerebellum', [0, -0.34, -0.48]);

    const stemGroup = new THREE.Group();
    const stemCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.1, 0.06), new THREE.Vector3(0, -0.8, -0.14), new THREE.Vector3(0, -1.2, -0.18)]);
    stemGroup.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 22, 0.14, 16, false), makeMat(0x0f2958, { emissive: 0x0284c7, emissiveIntensity: 0.35 })));
    stemGroup.add(createNerveTube([[0.12, -0.58, 0], [0.34, -0.92, 0.18]], 0.022, 0x34d399, 1.1));
    stemGroup.add(createNerveTube([[-0.12, -0.58, 0], [-0.34, -0.92, 0.18]], 0.022, 0x34d399, 1.1));
    registerPart(stemGroup, 'brainstem_vagus', [0, -0.52, 0]);
  } else if (systemId === 'cardiology') {
    const ventGroup = new THREE.Group();
    const vent = createOrganicMesh(0.75, 42, 42, (v) => {
      v.x *= 0.84; v.y *= 1.14; v.z *= 0.76;
      if (v.y < 0) { const t = 1 + v.y * 0.42; v.x = v.x * t - v.y * 0.24; }
    }, makeMat(0xdc2626, { emissive: 0x7f1d1d, emissiveIntensity: 0.2 }));
    vent.position.set(-0.08, -0.2, 0);
    ventGroup.add(vent);
    registerPart(ventGroup, 'left_ventricle', [-0.4, -0.28, 0.15]);

    const aortaGroup = new THREE.Group();
    const arch = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.05, 0.25, 0.05), new THREE.Vector3(-0.06, 0.74, 0.06), new THREE.Vector3(0.24, 0.88, -0.05), new THREE.Vector3(0.26, -0.42, -0.24)]);
    aortaGroup.add(new THREE.Mesh(new THREE.TubeGeometry(arch, 30, 0.15, 16, false), makeMat(0xef4444)));
    aortaGroup.add(createNerveTube([[0.42, 0.24, 0], [0.46, 1.06, -0.02]], 0.11, 0x2563eb, 0.2));
    registerPart(aortaGroup, 'aortic_arch', [0, 0.5, 0]);

    const saGroup = new THREE.Group();
    saGroup.add(createOrganicMesh(0.4, 24, 24, (v) => { v.y *= 0.84; }, makeMat(0xb91c1c)));
    saGroup.position.set(0.4, 0.24, 0.1);
    const node = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 16), makeMat(0x0066ff, { emissive: 0x38bdf8, emissiveIntensity: 1.4 }));
    node.position.set(0.06, 0.12, 0.28);
    saGroup.add(node);
    registerPart(saGroup, 'sa_av_node', [0.5, 0.22, 0.2]);

    const corGroup = new THREE.Group();
    corGroup.add(createNerveTube([[0.04, 0.26, 0.54], [-0.1, -0.12, 0.62], [-0.24, -0.56, 0.42]], 0.026, 0xf43f5e, 0.85));
    corGroup.add(createNerveTube([[0.22, 0.2, 0.5], [0.32, -0.18, 0.46]], 0.022, 0x38bdf8, 0.8));
    registerPart(corGroup, 'coronary_tree', [0, -0.05, 0.52]);
  } else if (systemId === 'pulmonology') {
    const lMat = makeMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.2, opacity: 0.72, transparent: true });
    const mk = (s) => createOrganicMesh(0.72, 36, 36, (v) => { v.x *= 0.66; v.y *= 1.28; v.z *= 0.8; if (v.y < -0.2) v.x *= 1.14; if (s > 0 && v.x < -0.1 && v.y < 0.1) v.x *= 0.65; }, lMat);
    const rG = new THREE.Group(); const rM = mk(-1); rM.position.set(-0.56, -0.04, 0); rG.add(rM, createNerveTube([[-0.2, 0.24, 0], [-0.52, -0.2, 0.12]], 0.024, 0x2dd4bf, 1.1)); registerPart(rG, 'right_lung', [-0.52, 0, 0.04]);
    const lG = new THREE.Group(); const lM = mk(1); lM.position.set(0.56, -0.04, 0); lG.add(lM, createNerveTube([[0.2, 0.24, 0], [0.52, -0.2, 0.12]], 0.024, 0x2dd4bf, 1.1)); registerPart(lG, 'left_lung', [0.52, 0, 0.04]);
    const tG = new THREE.Group(); tG.add(createNerveTube([[0, 1.12, 0], [0, 0.34, 0]], 0.1, 0x94a3b8, 0.2), createNerveTube([[0, 0.36, 0], [-0.36, 0.16, 0]], 0.06, 0x64748b, 0.2), createNerveTube([[0, 0.36, 0], [0.36, 0.16, 0]], 0.06, 0x64748b, 0.2)); registerPart(tG, 'trachea_bronchi', [0, 0.42, 0.15]);
  } else if (systemId === 'hepatology') {
    const lMat = makeMat(0xe2e8f0, { roughness: 0.35 });
    const rG = new THREE.Group(); const rM = createOrganicMesh(0.74, 34, 34, (v) => { v.x *= 1.08; v.y *= 0.84; v.z *= 0.7; }, lMat); rM.position.set(-0.3, 0.08, 0); rG.add(rM); registerPart(rG, 'right_hepatic_lobe', [-0.46, 0.12, 0]);
    const lG = new THREE.Group(); const lM = createOrganicMesh(0.52, 30, 30, (v) => { v.x *= 1.15; v.y *= 0.56; v.z *= 0.6; }, lMat); lM.position.set(0.42, 0.2, 0.04); lG.add(lM); registerPart(lG, 'left_hepatic_lobe', [0.46, 0.2, 0]);
    const pG = new THREE.Group(); const gb = createOrganicMesh(0.2, 20, 20, (v) => { v.y *= 1.4; v.x *= 0.75; }, makeMat(0x0d9488)); gb.position.set(-0.24, -0.34, 0.24); pG.add(gb, createNerveTube([[0, -0.84, 0], [0, -0.22, 0.12]], 0.06, 0x2563eb, 0.3)); registerPart(pG, 'gallbladder_portal', [0, -0.4, 0.26]);
  } else if (systemId === 'nephrology') {
    const kMat = makeMat(0xb45309, { roughness: 0.32 });
    const mk = (s) => createOrganicMesh(0.45, 30, 30, (v) => { v.x *= 0.7; v.y *= 1.24; v.z *= 0.54; if ((s < 0 && v.x > 0.1) || (s > 0 && v.x < -0.1)) v.x *= 0.55; }, kMat);
    const lK = new THREE.Group(); const lk = mk(1); lk.position.set(0.6, 0.1, 0); lK.add(lk); registerPart(lK, 'left_kidney', [0.52, 0.08, 0]);
    const rK = new THREE.Group(); const rk = mk(-1); rk.position.set(-0.6, 0.02, 0); rK.add(rk); registerPart(rK, 'right_kidney', [-0.52, 0, 0]);
    const vG = new THREE.Group(); vG.add(createNerveTube([[-0.1, 0.85, 0], [-0.1, -0.85, 0]], 0.07, 0xdc2626, 0.25), createNerveTube([[0.1, 0.85, 0], [0.1, -0.85, 0]], 0.075, 0x2563eb, 0.25), createNerveTube([[-0.42, -0.05, 0.04], [-0.26, -1.0, 0.04]], 0.026, 0xfde68a, 0.3), createNerveTube([[0.42, 0.05, 0.04], [0.26, -1.0, 0.04]], 0.026, 0xfde68a, 0.3)); registerPart(vG, 'ureters_vessels', [0, -0.4, 0.2]);
  } else if (systemId === 'gastroenterology') {
    const sG = new THREE.Group(); sG.add(createOrganicMesh(0.7, 34, 34, (v) => { v.x *= 0.86; v.y *= 1.12; v.z *= 0.62; v.x += Math.sin(v.y * 1.6) * 0.24; }, makeMat(0xea580c))); registerPart(sG, 'gastric_fundus_body', [-0.32, 0.18, 0.12]);
    const pG = new THREE.Group(); pG.add(createNerveTube([[0.14, -0.52, 0.05], [0.68, -0.34, 0.06], [0.76, -0.84, 0]], 0.13, 0xfb923c, 0.2)); registerPart(pG, 'pylorus_duodenum', [0.5, -0.25, 0.14]);
    const eG = new THREE.Group(); eG.add(createNerveTube([[-0.15, 1.12, 0], [-0.14, 0.6, 0.02]], 0.1, 0xf97316, 0.2), createNerveTube([[-0.12, 1.12, 0.12], [-0.11, 0.6, 0.12]], 0.022, 0x2dd4bf, 1.1)); registerPart(eG, 'esophagus_les', [-0.16, 0.48, 0]);
  } else {
    const sp = new THREE.Group();
    [-0.6, -0.2, 0.2, 0.6].forEach((y, i) => {
      const vert = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.26, 24), makeMat(0xe2e8f0));
      vert.position.set(0, y, 0);
      sp.add(vert);
      if (i < 3) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.09, 24), makeMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.4 }));
        d.position.set(0, y + 0.19, 0);
        sp.add(d);
      }
    });
    registerPart(sp, 'vertebrae_discs', [0, 0.4, 0]);
    const drg = new THREE.Group();
    drg.add(createNerveTube([[0, 0.85, -0.24], [0, -0.85, -0.24]], 0.065, 0x0066ff, 0.9));
    registerPart(drg, 'dorsal_root_ganglia', [-0.42, 0, -0.32]);
    const sc = new THREE.Group();
    sc.add(createNerveTube([[0.24, 0.04, -0.2], [0.58, -1.0, 0.1]], 0.036, 0x0d9488, 1.1), createNerveTube([[-0.24, 0.04, -0.2], [-0.58, -1.0, 0.1]], 0.036, 0x0d9488, 1.1));
    registerPart(sc, 'sciatic_branches', [0.48, -0.38, 0.12]);
  }
  return root;
}

const STUDIO_HOTSPOTS = [
  { x: 42, y: 28, side: 'left', slotY: 22 },
  { x: 58, y: 34, side: 'right', slotY: 22 },
  { x: 44, y: 52, side: 'left', slotY: 50 },
  { x: 56, y: 58, side: 'right', slotY: 50 },
  { x: 50, y: 74, side: 'left', slotY: 77 },
];

const Anatomy3DStage = ({
  systemId = 'neurology',
  selectedPartId = null,
  isPartitioned = false,
  onTogglePartition,
  onSelectPart,
  compact = false,
}) => {
  const system = ANATOMY_SYSTEMS[systemId] || ANATOMY_SYSTEMS.neurology;
  const mountRef = useRef(null);
  const stateRef = useRef({
    rotX: 0.18,
    rotY: -0.2,
    targetRotX: 0.18,
    targetRotY: -0.2,
    zoom: 3.65,
    targetZoom: 3.65,
    autoRotate: true,
    explodeProgress: 0,
    isDragging: false,
    pointerDownPos: { x: 0, y: 0 },
    lastPointer: { x: 0, y: 0 },
  });

  // Default to ultra-realistic Studio HD 3D mode (zero blob look on first load!)
  const [viewMode, setViewMode] = useState('studio');
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [autoRotate, setAutoRotate] = useState(true);
  const [studioDrag, setStudioDrag] = useState(false);
  const [studioZoom, setStudioZoom] = useState(1);

  const isPartitionedRef = useRef(isPartitioned);
  const selectedPartRef = useRef(selectedPartId);
  const onSelectPartRef = useRef(onSelectPart);
  const onTogglePartitionRef = useRef(onTogglePartition);

  useEffect(() => { isPartitionedRef.current = isPartitioned; }, [isPartitioned]);
  useEffect(() => { selectedPartRef.current = selectedPartId; }, [selectedPartId]);
  useEffect(() => { onSelectPartRef.current = onSelectPart; }, [onSelectPart]);
  useEffect(() => { onTogglePartitionRef.current = onTogglePartition; }, [onTogglePartition]);
  useEffect(() => { stateRef.current.autoRotate = autoRotate; }, [autoRotate]);

  useEffect(() => {
    stateRef.current.targetRotX = systemId === 'neurology' ? 0.52 : 0.14;
    stateRef.current.targetRotY = -0.2;
    setTilt({ rx: 0, ry: 0 });
    setStudioZoom(1);
  }, [systemId]);

  useEffect(() => {
    if (viewMode === 'studio') return undefined;
    const container = mountRef.current;
    if (!container) return undefined;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 440;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, stateRef.current.zoom);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 1.0);
    const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(3, 5, 4);
    const fill = new THREE.DirectionalLight(0x93c5fd, 1.0); fill.position.set(-4, 2, 2);
    const rim = new THREE.DirectionalLight(0x2dd4bf, 0.85); rim.position.set(0, -3, -4);
    scene.add(ambient, key, fill, rim);

    const organGroup = buildOrganModel(systemId, viewMode);
    scene.add(organGroup);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let animId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const s = stateRef.current;
      if (s.autoRotate && !s.isDragging) s.targetRotY += 0.006;
      s.rotX += (s.targetRotX - s.rotX) * 0.1;
      s.rotY += (s.targetRotY - s.rotY) * 0.1;
      s.zoom += (s.targetZoom - s.zoom) * 0.12;
      camera.position.z = s.zoom;
      organGroup.rotation.set(s.rotX, s.rotY, 0);

      const scale = systemId === 'cardiology' ? 1 + Math.pow(Math.sin(t * 3.2), 6) * 0.035 : 1 + Math.sin(t * 1.6) * 0.012;
      organGroup.scale.setScalar(scale);

      const targetExplode = isPartitionedRef.current ? 1 : 0;
      s.explodeProgress += (targetExplode - s.explodeProgress) * 0.09;
      organGroup.children.forEach((child) => {
        if (child.userData.basePos && child.userData.explodeOffset) {
          child.position.copy(child.userData.basePos).addScaledVector(child.userData.explodeOffset, s.explodeProgress);
        }
      });
      renderer.render(scene, camera);
    };
    animate();

    const onDown = (e) => {
      stateRef.current.isDragging = true;
      stateRef.current.pointerDownPos = { x: e.clientX, y: e.clientY };
      stateRef.current.lastPointer = { x: e.clientX, y: e.clientY };
    };
    const onMove = (e) => {
      const s = stateRef.current;
      if (!s.isDragging) return;
      s.targetRotY += (e.clientX - s.lastPointer.x) * 0.01;
      s.targetRotX = Math.max(-1.3, Math.min(1.3, s.targetRotX + (e.clientY - s.lastPointer.y) * 0.01));
      s.lastPointer = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e) => {
      const s = stateRef.current;
      const moved = Math.hypot(e.clientX - s.pointerDownPos.x, e.clientY - s.pointerDownPos.y);
      s.isDragging = false;
      if (moved < 6) {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(organGroup.children, true);
        if (hits.length > 0) {
          const pid = hits[0].object.userData.partId;
          const pObj = system.parts.find((p) => p.id === pid);
          onTogglePartitionRef.current?.(true);
          if (pObj) onSelectPartRef.current?.(pObj);
        }
      }
    };
    const onResize = () => {
      const nw = container.clientWidth || width;
      const nh = container.clientHeight || height;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const el = renderer.domElement;
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(animId);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      organGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      renderer.dispose();
      if (el.parentNode === container) {
        container.removeChild(el);
      }
      container.innerHTML = '';
    };
  }, [systemId, viewMode, system.parts]);

  // Collision-free Left & Right label layout calculation
  const leftParts = system.parts.filter((_, idx) => idx % 2 === 0);
  const rightParts = system.parts.filter((_, idx) => idx % 2 === 1);

  const handleStudioPointerMove = (e) => {
    if (!studioDrag) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({ rx: -ny * 18, ry: nx * 24 });
  };

  return (
    <div className="relative flex flex-col items-center w-full select-none">
      <div className={`relative w-full ${compact ? 'h-[380px]' : 'h-[490px]'} flex items-center justify-center`}>
        {/* Subtle Orbital Rings */}
        <div className="absolute w-[340px] h-[340px] md:w-[390px] md:h-[390px] rounded-full border border-slate-300/60 pointer-events-none" />
        <div className="absolute w-[280px] h-[280px] md:w-[320px] md:h-[320px] rounded-full border border-dashed border-slate-200 pointer-events-none" />

        {/* Top Mode Pill */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-white/95 backdrop-blur-md px-2 py-1 rounded-full border border-slate-200/80 shadow-sm">
          {[
            { id: 'studio', label: 'HD 3D' },
            { id: 'neural', label: 'WebGL Neural' },
            { id: 'clinical', label: 'Solid 3D' },
            { id: 'thermal', label: 'Mesh' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                viewMode === m.id ? 'bg-[#0F2958] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Center Interactive Organ */}
        {viewMode === 'studio' ? (
          <div
            key="studio-stage"
            onPointerDown={() => setStudioDrag(true)}
            onPointerUp={() => setStudioDrag(false)}
            onPointerLeave={() => setStudioDrag(false)}
            onPointerMove={handleStudioPointerMove}
            onClick={() => onTogglePartition?.(!isPartitioned)}
            style={{ perspective: '1000px' }}
            className="relative w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing"
          >
            <div
              className="relative flex items-center justify-center transition-transform duration-300 ease-out"
              style={{
                transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${studioZoom * (isPartitioned ? 0.92 : 1.0)})`,
                transformStyle: 'preserve-3d',
              }}
            >
              <img
                src={system.renderImage}
                alt={system.title}
                draggable={false}
                className="w-60 h-60 md:w-72 md:h-72 object-contain rounded-full mix-blend-multiply drop-shadow-[0_24px_38px_rgba(15,41,88,0.16)]"
              />
              {/* Pulsing Anatomical Hotspot Dots on the Organ */}
              {system.parts.map((part, idx) => {
                const spot = STUDIO_HOTSPOTS[idx % STUDIO_HOTSPOTS.length];
                const isSelected = selectedPartId === part.id;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTogglePartition?.(true);
                      onSelectPart?.(part);
                    }}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border-2 flex items-center justify-center shadow-md transition-all z-20 ${
                      isSelected
                        ? 'bg-[#0066FF] border-white scale-125'
                        : 'bg-white/95 border-[#0066FF] hover:scale-125'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-white' : 'bg-[#0066FF]'}`} />
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div key="webgl-stage" ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
        )}

        {/* COLLISION-FREE NON-OVERLAPPING LEFT & RIGHT NERVE CALLOUT COLUMNS */}
        {isPartitioned && (
          <>
            {/* Connecting SVG Leader Lines Layer */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="hidden md:block absolute inset-0 w-full h-full pointer-events-none z-10">
              {leftParts.map((part, i) => {
                const targetY = 24 + i * 26;
                const active = selectedPartId === part.id;
                return (
                  <polyline
                    key={part.id}
                    points={`26,${targetY} 36,${targetY} 44,${32 + i * 18}`}
                    fill="none"
                    stroke={active ? '#0066FF' : '#64748b'}
                    strokeWidth={active ? '0.45' : '0.28'}
                    strokeDasharray={active ? 'none' : '1 1'}
                  />
                );
              })}
              {rightParts.map((part, i) => {
                const targetY = 30 + i * 32;
                const active = selectedPartId === part.id;
                return (
                  <polyline
                    key={part.id}
                    points={`74,${targetY} 64,${targetY} 56,${36 + i * 22}`}
                    fill="none"
                    stroke={active ? '#0066FF' : '#64748b'}
                    strokeWidth={active ? '0.45' : '0.28'}
                    strokeDasharray={active ? 'none' : '1 1'}
                  />
                );
              })}
            </svg>

            {/* Left Column Nerve Cards */}
            <div className="hidden md:flex flex-col justify-center gap-3 absolute left-2 top-14 bottom-16 w-[180px] z-20">
              {leftParts.map((part) => {
                const active = selectedPartId === part.id;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => onSelectPart?.(part)}
                    className={`w-full text-left rounded-2xl p-2.5 border shadow-md transition-all ${
                      active
                        ? 'bg-[#0F2958] text-white border-[#0066FF] scale-[1.03]'
                        : 'bg-white/96 backdrop-blur-md text-[#111315] border-slate-200 hover:border-[#0066FF]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: part.color }} />
                      <span className={`text-[9px] font-extrabold uppercase tracking-wider ${active ? 'text-blue-200' : 'text-[#0066FF]'}`}>
                        {part.nerveCode}
                      </span>
                    </div>
                    <div className="text-[11px] font-bold leading-snug">{part.nerveLabel}</div>
                  </button>
                );
              })}
            </div>

            {/* Right Column Nerve Cards */}
            <div className="hidden md:flex flex-col justify-center gap-3 absolute right-2 top-14 bottom-16 w-[180px] z-20">
              {rightParts.map((part) => {
                const active = selectedPartId === part.id;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => onSelectPart?.(part)}
                    className={`w-full text-left rounded-2xl p-2.5 border shadow-md transition-all ${
                      active
                        ? 'bg-[#0F2958] text-white border-[#0066FF] scale-[1.03]'
                        : 'bg-white/96 backdrop-blur-md text-[#111315] border-slate-200 hover:border-[#0066FF]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: part.color }} />
                      <span className={`text-[9px] font-extrabold uppercase tracking-wider ${active ? 'text-blue-200' : 'text-[#0066FF]'}`}>
                        {part.nerveCode}
                      </span>
                    </div>
                    <div className="text-[11px] font-bold leading-snug">{part.nerveLabel}</div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Quick Orbit/Zoom Controls (only positioned cleanly at bottom-right so never overlaps nerve cards) */}
        <div className="absolute right-3 bottom-14 z-30 flex items-center gap-1.5 bg-white/90 rounded-full p-1 border border-slate-200 shadow-sm">
          <button
            type="button"
            title="Zoom In"
            onClick={() => {
              setStudioZoom((z) => Math.min(1.28, z + 0.1));
              stateRef.current.targetZoom = Math.max(2.6, stateRef.current.targetZoom - 0.3);
            }}
            className="w-7 h-7 rounded-full hover:bg-[#F4F5F7] flex items-center justify-center text-slate-700"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Zoom Out"
            onClick={() => {
              setStudioZoom((z) => Math.max(0.8, z - 0.1));
              stateRef.current.targetZoom = Math.min(5.0, stateRef.current.targetZoom + 0.3);
            }}
            className="w-7 h-7 rounded-full hover:bg-[#F4F5F7] flex items-center justify-center text-slate-700"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Auto-Rotate"
            onClick={() => setAutoRotate((v) => !v)}
            className={`w-7 h-7 rounded-full flex items-center justify-center ${
              autoRotate ? 'bg-[#0066FF] text-white' : 'hover:bg-[#F4F5F7] text-slate-600'
            }`}
          >
            <Move3d className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Reset"
            onClick={() => {
              setTilt({ rx: 0, ry: 0 });
              setStudioZoom(1);
              stateRef.current.targetRotX = systemId === 'neurology' ? 0.52 : 0.14;
              stateRef.current.targetRotY = -0.2;
            }}
            className="w-7 h-7 rounded-full hover:bg-[#F4F5F7] flex items-center justify-center text-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Bottom Status & Partition Action */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2">
          <span className="px-4 py-1.5 rounded-full bg-[#0F2958] text-white text-[10px] font-bold tracking-widest uppercase shadow-md whitespace-nowrap">
            {system.scanStatus}
          </span>
          <button
            type="button"
            onClick={() => onTogglePartition?.(!isPartitioned)}
            className={`px-4 py-1.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 shadow-md transition-all whitespace-nowrap ${
              isPartitioned ? 'bg-[#0066FF] text-white' : 'bg-white text-slate-800 border border-slate-200 hover:border-[#0066FF]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {isPartitioned ? 'Reassemble Organ' : 'Partition Nerves'}
          </button>
        </div>
      </div>

      {/* Bottom View Thumbnails Strip */}
      {!compact && (
        <div className="mt-4 flex items-center justify-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => { setViewMode('studio'); onTogglePartition?.(false); }}
            className={`w-20 h-16 rounded-2xl bg-white p-1.5 shadow-sm transition-all flex flex-col items-center justify-center border-2 ${
              viewMode === 'studio' && !isPartitioned ? 'border-[#0F2958]' : 'border-slate-200 hover:border-[#0066FF]'
            }`}
          >
            <img src={system.renderImage} alt="HD 3D" className="w-10 h-10 object-contain mix-blend-multiply" />
            <span className="text-[9px] font-semibold text-slate-600">HD Organ</span>
          </button>
          <button
            type="button"
            onClick={() => { onTogglePartition?.(true); }}
            className={`w-20 h-16 rounded-2xl bg-white p-1.5 shadow-sm transition-all flex flex-col items-center justify-center border-2 ${
              isPartitioned ? 'border-[#0066FF]' : 'border-slate-200 hover:border-[#0066FF]'
            }`}
          >
            <img src={system.thermalImage} alt="Nerves" className="w-10 h-10 object-cover rounded-lg" />
            <span className="text-[9px] font-semibold text-slate-700">Dissect</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'neural' ? 'studio' : 'neural')}
            className="w-20 h-16 rounded-2xl bg-white border border-dashed border-slate-300 p-1.5 hover:border-[#0066FF] transition-all flex flex-col items-center justify-center gap-1 text-slate-600"
          >
            {viewMode === 'neural' ? <Eye className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
            <span className="text-[9px] font-semibold">{viewMode === 'neural' ? 'HD View' : 'WebGL 3D'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default Anatomy3DStage;
