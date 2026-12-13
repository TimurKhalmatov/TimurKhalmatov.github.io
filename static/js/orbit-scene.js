import * as THREE from '/static/vendor/three/three.module.js';

/* A real-time architectural diagram, not a medical or business metric. */
export function mountOrbit(stage, { dark = false, reduced = false } = {}) {
  if (reduced || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) return null;
  const viewport = stage.querySelector('.orbit-viewport');
  const host = stage.querySelector('.orbit-canvas');
  const button = stage.querySelector('.scene-pause');
  if (!viewport || !host) return null;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia('(max-width:760px)').matches ? 1.25 : 1.75));
  renderer.setClearColor(0x000000, 0);
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, .1, 100);
  camera.position.set(5.2, 4.4, 7.8);
  camera.lookAt(0, 0, 0);
  const group = new THREE.Group(); scene.add(group);
  scene.add(new THREE.AmbientLight(dark ? 0x9dc6ff : 0xffffff, 2));
  const key = new THREE.DirectionalLight(0xcfe8ff, 3.5); key.position.set(3, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0x6daaff, 2); rim.position.set(-4, 2, -3); scene.add(rim);
  const geometries = new Set(), materials = new Set();
  const track = (geo, mat) => { geometries.add(geo); materials.add(mat); return new THREE.Mesh(geo, mat); };
  const layers = [];
  const materialColors = dark ? [0x95c6ff, 0x366fb6, 0x1d477b] : [0xc1dbff, 0x5d91d0, 0x28598e];
  for (let i = 0; i < 3; i++) {
    const layer = new THREE.Group();
    const geo = new THREE.BoxGeometry(3.3, .18, 2.2);
    const mat = new THREE.MeshStandardMaterial({ color: materialColors[i], metalness: .4, roughness: .32 });
    const slab = track(geo, mat); layer.add(slab);
    const edgeGeo = new THREE.EdgesGeometry(geo); geometries.add(edgeGeo);
    const edgeMat = new THREE.LineBasicMaterial({ color: dark ? 0xc6e3ff : 0x4275a3, transparent: true, opacity: .7 }); materials.add(edgeMat);
    const edges = new THREE.LineSegments(edgeGeo, edgeMat); layer.add(edges);
    // Small blocks represent modules of the application architecture.
    for (let j = 0; j < (i === 1 ? 3 : 4); j++) {
      const block = track(new THREE.BoxGeometry(i === 1 ? .62 : .46, .22, .52),
        new THREE.MeshStandardMaterial({ color: i === 1 ? 0xc6e1ff : (dark ? 0x4f87c4 : 0x8db6e0), roughness: .4, metalness: .25 }));
      block.position.set((j - (i === 1 ? 1 : 1.5)) * .7, .2, 0);
      layer.add(block);
    }
    group.add(layer); layers.push(layer);
  }
  const wirePositions = [];
  [-1, 1].forEach(x => [-.65, .65].forEach(z => wirePositions.push(x, -1.65, z, x, 1.65, z)));
  const wireGeo = new THREE.BufferGeometry(); wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wirePositions, 3)); geometries.add(wireGeo);
  const wireMat = new THREE.LineDashedMaterial({ color: dark ? 0x8ebcff : 0x4574a0, dashSize: .09, gapSize: .09, transparent: true, opacity: .5 }); materials.add(wireMat);
  const wires = new THREE.LineSegments(wireGeo, wireMat); wires.computeLineDistances(); group.add(wires);
  const state = { spread: .9 };
  let destroyed = false, paused = false, inView = true, frame = 0, last = 0, remaining = 0;
  let targetX = 0, targetY = 0;
  group.rotation.set(.03, -.2, -.05);
  function render() {
    if (destroyed || paused || !inView || document.hidden) return;
    layers.forEach((layer, index) => { layer.position.y = (1 - index) * state.spread; });
    renderer.render(scene, camera);
  }
  function draw(time) {
    frame = 0;
    if (destroyed || paused || !inView || document.hidden) return;
    const dt = Math.min((time - last) / 1000 || .016, .05); last = time;
    const t = 1 - Math.exp(-dt * 9);
    group.rotation.y += (targetX - group.rotation.y) * t;
    group.rotation.x += (targetY - group.rotation.x) * t;
    render();
    remaining--;
    if (remaining > 0) frame = requestAnimationFrame(draw);
  }
  function requestFrames(count = 40) {
    if (destroyed || paused || !inView || document.hidden) return;
    remaining = Math.max(remaining, count);
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
  }
  function resize() {
    if (destroyed) return;
    const width = Math.max(1, viewport.clientWidth), height = Math.max(1, viewport.clientHeight);
    camera.aspect = width / height;
    camera.position.set(width < 400 ? 6.4 : 5.2, 4.4, width < 400 ? 9.2 : 7.8);
    camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    renderer.setSize(width, height, false); requestFrames(1);
  }
  const ro = new ResizeObserver(resize); ro.observe(viewport);
  const io = new IntersectionObserver(entries => { inView = entries[0].isIntersecting; if (inView) requestFrames(20); else if (frame) { cancelAnimationFrame(frame); frame = 0; } }); io.observe(stage);
  function pointer(event) {
    if (!matchMedia('(hover:hover) and (pointer:fine)').matches || paused) return;
    const box = viewport.getBoundingClientRect();
    targetX = ((event.clientX - box.left) / box.width - .5) * .45 - .2;
    targetY = -((event.clientY - box.top) / box.height - .5) * .18;
    requestFrames();
  }
  function leave() { targetX = -.2; targetY = .03; requestFrames(); }
  function visibility() { if (document.hidden && frame) { cancelAnimationFrame(frame); frame = 0; } else requestFrames(1); }
  function toggle() {
    paused = !paused; button.setAttribute('aria-pressed', String(paused));
    button.textContent = paused ? 'Продолжить 3D' : 'Пауза 3D';
    if (paused && frame) { cancelAnimationFrame(frame); frame = 0; } else requestFrames(1);
  }
  viewport.addEventListener('pointermove', pointer); viewport.addEventListener('pointerleave', leave);
  document.addEventListener('visibilitychange', visibility);
  button.hidden = false; button.addEventListener('click', toggle);
  function destroy() {
    if (destroyed) return; destroyed = true;
    if (frame) cancelAnimationFrame(frame);
    ro.disconnect(); io.disconnect();
    viewport.removeEventListener('pointermove', pointer); viewport.removeEventListener('pointerleave', leave);
    document.removeEventListener('visibilitychange', visibility);
    button.removeEventListener('click', toggle); button.hidden = true;
    renderer.domElement.removeEventListener('webglcontextlost', lost);
    geometries.forEach(geo => geo.dispose()); materials.forEach(mat => mat.dispose());
    renderer.dispose(); renderer.domElement.remove(); stage.classList.remove('scene-ready');
  }
  function lost(event) { event.preventDefault(); destroy(); }
  renderer.domElement.addEventListener('webglcontextlost', lost);
  resize(); render(); stage.classList.add('scene-ready');
  requestFrames(40);
  return { state, render, destroy };
}
