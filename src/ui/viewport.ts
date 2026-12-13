/**
 * The 3D viewport: scene, lights, camera, animation playback, slot markers
 * and the transform gizmo for attachments. Knows nothing about the UI panels.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { BuiltCharacter } from '../core/build';
import { CLIP_BY_ID, bakeClip } from '../core/anim';
import { SLOT_BY_ID } from '../core/slots';

export class Viewport {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  gizmo: TransformControls;
  built: BuiltCharacter | null = null;
  mixer: THREE.AnimationMixer | null = null;
  action: THREE.AnimationAction | null = null;
  clipId: string | null = 'idle';
  paused = false;
  speed = 1;
  turntable = false;
  showSlots = false;
  showSkeleton = false;
  wireframe = false;
  onTransform: (uid: string, pos: THREE.Vector3, rot: THREE.Euler) => void = () => {};
  onTick: (time: number, duration: number) => void = () => {};

  private clock = new THREE.Clock();
  private clips = new Map<string, THREE.AnimationClip>();
  private skeletonHelper: THREE.SkeletonHelper | null = null;
  private slotMarkers = new THREE.Group();
  private labels: HTMLDivElement;
  private selected: string | null = null;
  private grid: THREE.GridHelper;
  private firstFrame = true;

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(this.renderer.domElement);
    this.labels = document.createElement('div');
    this.labels.className = 'slot-labels';
    host.appendChild(this.labels);

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.05, 200);
    this.camera.position.set(1.9, 1.5, 4.2);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.95, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.maxPolarAngle = Math.PI * 0.55;
    this.controls.minDistance = 0.3;
    this.controls.maxDistance = 30;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    this.scene.add(new THREE.HemisphereLight('#dfe6ff', '#4a4038', 0.9));
    const key = new THREE.DirectionalLight('#fff4e6', 2.4);
    key.position.set(2.5, 5, 3.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    const sc = key.shadow.camera;
    sc.left = sc.bottom = -3.5;
    sc.right = sc.top = 3.5;
    sc.near = 0.5;
    sc.far = 16;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight('#9db4ff', 1.1);
    rim.position.set(-3, 2.5, -3.5);
    this.scene.add(rim);

    const ground = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.ShadowMaterial({ opacity: 0.32 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.grid = new THREE.GridHelper(12, 24, '#6b6f86', '#3a3d4c');
    (this.grid.material as THREE.Material).transparent = true;
    (this.grid.material as THREE.Material).opacity = 0.55;
    this.scene.add(this.grid);
    this.scene.add(this.slotMarkers);

    this.gizmo = new TransformControls(this.camera, this.renderer.domElement);
    this.gizmo.setSize(0.7);
    this.gizmo.setSpace('local');
    this.gizmo.addEventListener('dragging-changed', (e: any) => (this.controls.enabled = !e.value));
    this.gizmo.addEventListener('objectChange', () => {
      const o = this.gizmo.object;
      if (o && this.selected) this.onTransform(this.selected, o.position, o.rotation);
    });
    this.scene.add(this.gizmo.getHelper());

    new ResizeObserver(() => this.resize()).observe(host);
    this.resize();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  setGrid(on: boolean) {
    this.grid.visible = on;
  }

  private resize() {
    const w = this.host.clientWidth || 800, h = this.host.clientHeight || 600;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setCharacter(built: BuiltCharacter) {
    const time = this.action ? this.action.time : 0;
    if (this.built) {
      this.gizmo.detach();
      this.scene.remove(this.built.root);
      this.built.dispose();
    }
    if (this.skeletonHelper) {
      this.scene.remove(this.skeletonHelper);
      this.skeletonHelper.dispose();
      this.skeletonHelper = null;
    }
    this.built = built;
    this.clips.clear();
    this.scene.add(built.root);
    this.mixer = new THREE.AnimationMixer(built.root);
    this.action = null;
    this.applyView();
    this.play(this.clipId, time);
    this.select(this.selected);
    if (this.firstFrame) {
      this.frame();
      this.firstFrame = false;
    }
  }

  /** Re-apply wireframe / skeleton / slot marker toggles. */
  applyView() {
    const b = this.built;
    if (!b) return;
    b.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) for (const mat of Array.isArray(m.material) ? m.material : [m.material]) (mat as THREE.MeshStandardMaterial).wireframe = this.wireframe;
    });
    if (this.showSkeleton && !this.skeletonHelper) {
      this.skeletonHelper = new THREE.SkeletonHelper(b.rig.root);
      (this.skeletonHelper.material as THREE.LineBasicMaterial).depthTest = false;
      this.skeletonHelper.renderOrder = 10;
      this.scene.add(this.skeletonHelper);
    } else if (!this.showSkeleton && this.skeletonHelper) {
      this.scene.remove(this.skeletonHelper);
      this.skeletonHelper.dispose();
      this.skeletonHelper = null;
    }
    this.slotMarkers.clear();
    this.labels.innerHTML = '';
    if (this.showSlots) {
      const geo = new THREE.OctahedronGeometry(0.014);
      const mat = new THREE.MeshBasicMaterial({ color: '#ffb454', depthTest: false, transparent: true, opacity: 0.95 });
      for (const [id, node] of Object.entries(b.slots)) {
        const m = new THREE.Mesh(geo, mat);
        m.renderOrder = 20;
        m.userData = { node, id };
        this.slotMarkers.add(m);
        const el = document.createElement('div');
        el.textContent = SLOT_BY_ID[id]?.label ?? id;
        el.dataset.slot = id;
        this.labels.appendChild(el);
      }
    }
  }

  play(id: string | null, at = 0) {
    this.clipId = id;
    const b = this.built;
    if (!b || !this.mixer) return;
    this.mixer.stopAllAction();
    this.action = null;
    if (!id || !CLIP_BY_ID[id]) {
      // rest (T) pose
      for (const bone of b.rig.bones) {
        bone.quaternion.identity();
        if (bone.name === 'Hips') bone.position.copy(b.rig.rest.Hips);
      }
      b.rig.byName.Root.position.set(0, 0, 0);
      return;
    }
    let clip = this.clips.get(id);
    if (!clip) {
      clip = bakeClip(CLIP_BY_ID[id], b.metrics, b.rig, { fps: 30, rootMotion: false, ...b.grip });
      this.clips.set(id, clip);
    }
    const action = this.mixer.clipAction(clip);
    action.setLoop(CLIP_BY_ID[id].loop ? THREE.LoopRepeat : THREE.LoopRepeat, Infinity);
    action.play();
    action.time = Math.min(at, clip.duration);
    this.action = action;
    this.mixer.update(0);
  }

  get duration() {
    return this.action ? this.action.getClip().duration : 0;
  }

  seek(t: number) {
    if (!this.action || !this.mixer) return;
    this.action.time = t;
    this.mixer.update(0);
  }

  select(uid: string | null, mode: 'translate' | 'rotate' | 'scale' = this.gizmo.mode as any) {
    this.selected = uid;
    const holder = uid ? this.built?.attachments[uid] : null;
    if (holder) {
      this.gizmo.attach(holder);
      this.gizmo.setMode(mode === 'scale' ? 'translate' : mode);
    } else this.gizmo.detach();
  }

  frame() {
    const b = this.built;
    if (!b) return;
    const h = b.metrics.H;
    const dir = this.camera.position.clone().sub(this.controls.target).normalize();
    this.controls.target.set(0, h * 0.52, 0);
    this.camera.position.copy(this.controls.target).addScaledVector(dir, h * 2.55 + 0.4);
    this.controls.update();
  }

  screenshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private tmp = new THREE.Vector3();
  private tick() {
    const dt = Math.min(0.1, this.clock.getDelta());
    if (this.mixer && this.action && !this.paused) this.mixer.update(dt * this.speed);
    if (this.action) this.onTick(this.action.time, this.duration);
    if (this.turntable && this.built) this.built.root.rotation.y += dt * 0.6;
    this.controls.update();
    if (this.showSlots && this.built) {
      const w = this.host.clientWidth, h = this.host.clientHeight;
      const els = this.labels.children;
      this.slotMarkers.children.forEach((m, i) => {
        (m.userData.node as THREE.Object3D).getWorldPosition(m.position);
        this.tmp.copy(m.position).project(this.camera);
        const el = els[i] as HTMLElement;
        if (el) el.style.transform = `translate(${((this.tmp.x + 1) / 2) * w + 8}px, ${((1 - this.tmp.y) / 2) * h - 8}px)`;
      });
    }
    this.renderer.render(this.scene, this.camera);
  }
}
