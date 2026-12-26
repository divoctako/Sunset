import {
  DirectionalLight, HemisphereLight, OrthographicCamera, Scene, WebGLRenderer
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function mountSorbet(button, canvas, context, signal) {
  const holder = button.querySelector('.solar-body');
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  const camera = new OrthographicCamera(-1.12, 1.12, 1.12, -1.12, .1, 10);
  camera.position.z = 4;
  const scene = new Scene();
  const light = new DirectionalLight(0xfffaf0, 2.2);
  light.position.set(-4, 6, 4);
  const rim = new DirectionalLight(0xffe2b0, 2.5);
  rim.position.set(3, 2, -4);
  scene.add(light, rim, new HemisphereLight(0xffffff, 0xffdbb5, 1.65));

  let model;
  let frame;
  let pointer;
  let yaw = 0;
  let tilt = 0;
  let suppressTap = false;
  const options = { signal };
  const observer = new ResizeObserver(resize);

  function dispose() {
    cancelAnimationFrame(frame);
    observer.disconnect();
    holder.classList.remove('rendered');
    canvas.remove();
    button.removeAttribute('aria-keyshortcuts');
    model?.traverse(child => {
      if (child.isMesh) {
        child.geometry.dispose();
        child.material.dispose();
      }
    });
    renderer.dispose();
  }

  function draw() {
    frame = 0;
    const progress = Math.min(1, Math.max(0, Number(button.dataset.turn) || 0));
    model.rotation.set(tilt + .18 * progress, yaw + progress * 2.35, -.05);
    renderer.render(scene, camera);
  }

  function requestDraw() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const size = Math.min(1024, Math.ceil(holder.clientWidth * Math.min(2, devicePixelRatio)));
    renderer.setSize(size, size, false);
    requestDraw();
  }

  try {
    const response = await fetch('assets/orange-sorbet.glb', { signal });
    if (!response.ok) throw new Error('GLB unavailable');
    const asset = await new GLTFLoader().parseAsync(await response.arrayBuffer(), '');
    model = asset.scene;
    signal.throwIfAborted();
    scene.add(model);
    resize();
    renderer.render(scene, camera);
    holder.appendChild(canvas);
    holder.classList.add('rendered');
  } catch (error) {
    dispose();
    throw error;
  }
  signal.addEventListener('abort', dispose, { once: true });
  canvas.addEventListener('webglcontextlost', dispose, { once: true, signal });
  observer.observe(holder);
  button.addEventListener('sorbetturn', requestDraw, options);
  button.setAttribute('aria-keyshortcuts', 'ArrowLeft ArrowRight Home');
  button.addEventListener('keydown', event => {
    if (event.key === 'Home') {
      yaw = tilt = 0;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      yaw += event.key === 'ArrowRight' ? Math.PI / 8 : -Math.PI / 8;
    } else return;
    event.preventDefault();
    requestDraw();
  }, options);

  button.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressTap = false;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, yaw, tilt };
    button.setPointerCapture(event.pointerId);
  }, options);
  button.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!suppressTap && Math.abs(dx) < 6 && (event.pointerType === 'touch' || Math.abs(dy) < 6)) return;
    suppressTap = true;
    yaw = pointer.yaw + dx / holder.clientWidth * Math.PI * 2;
    tilt = Math.max(-1.4, Math.min(1.4, pointer.tilt + dy / holder.clientWidth * Math.PI));
    requestDraw();
  }, options);
  button.addEventListener('lostpointercapture', () => { pointer = null; }, options);
  button.addEventListener('click', event => {
    if (suppressTap && event.detail) event.stopImmediatePropagation();
    suppressTap = false;
  }, { capture: true, signal });
}
