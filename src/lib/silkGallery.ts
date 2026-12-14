import * as THREE from 'three';
import { silkFragmentShader, silkVertexShader } from './silkShader';

export type Rect = { x: number; y: number; w: number; h: number };

interface Override {
  from: Rect;
  to: Rect;
  fromR: number;
  toR: number;
  start: number;
  dur: number;
  ease: (t: number) => number;
  resolve: () => void;
}

interface Plane {
  id: string;
  el: HTMLElement;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  rect: Rect;
  radius: number;
  opacity: number;
  targetOpacity: number;
  hover: number;
  targetHover: number;
  override: Override | null;
  slotX: number;
  slotY: number;
  slotSize: number;
  hidden: boolean;
  loaded: boolean;
  texAspect: number;
}

interface InitOptions {
  onLoad?: (id: string) => void;
  onError?: (id: string) => void;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Renders every thumbnail as a texture-mapped plane on one fixed,
 * full-viewport WebGL canvas. A single rAF loop:
 *  - reads the tiles' DOM rects when the page scrolls or resizes,
 *  - converts scroll delta into a silk-bend + chromatic-shift uniform,
 *  - plays FLIP-style rect animations when a study expands or closes.
 */
export class SilkGallery {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.OrthographicCamera;
  private planes = new Map<string, Plane>();
  private loader = new THREE.TextureLoader();
  private clock = new THREE.Clock();

  private vw = 1;
  private vh = 1;
  private raf = 0;
  private running = false;
  private active = true;
  private dirty = true;

  private velocity = 0;
  private targetVelocity = 0;
  private lastScrollY = 0;
  private lastScrollAt = 0;
  private expansion = 0;
  private expansionTarget = 0;
  private pulse = 0;

  private reducedMotion: boolean;
  private onLoad?: (id: string) => void;
  private onError?: (id: string) => void;
  private disposed = false;

  private readonly geometry = new THREE.PlaneGeometry(1, 1);
  private stage: THREE.WebGLRenderTarget;
  private streamScene = new THREE.Scene();
  private streamCamera = new THREE.Camera();
  private streamMat!: THREE.ShaderMaterial;
  private scrollHandler: () => void;
  private resizeHandler: () => void;
  private visibilityHandler: () => void;

  constructor(canvas: HTMLCanvasElement, opts: InitOptions = {}) {
    // Read at construction: React state is not committed yet when this runs.
    this.reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.onLoad = opts.onLoad;
    this.onError = opts.onError;

    // autoClear must be off: the stage texture accumulates a frame at every
    // plane's slot, so one flush can draw six thumbnails or one hero.
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.autoClear = false;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    this.camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -10, 10);

    this.stage = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthBuffer: false,
      stencilBuffer: false,
      generateMipmaps: false,
    });
    this.stage.texture.colorSpace = THREE.NoColorSpace;
    this.streamMat = new THREE.ShaderMaterial({
      uniforms: {
        uStream: { value: this.stage.texture },
        uRes: { value: new THREE.Vector2(1, 1) },
      },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `
        precision highp float;
        varying vec2 vUv;
        uniform sampler2D uStream;
        void main() { gl_FragColor = texture2D(uStream, vUv); }
      `,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.streamScene = new THREE.Scene();
    const streamQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.streamMat);
    streamQuad.frustumCulled = false;
    this.streamScene.add(streamQuad);
    this.streamCamera = new THREE.Camera();

    this.resize();

    this.lastScrollY = window.scrollY;

    this.scrollHandler = () => {
      const y = window.scrollY;
      const dy = y - this.lastScrollY;
      this.lastScrollY = y;
      this.lastScrollAt = performance.now();
      const next = Math.max(-1.6, Math.min(1.6, dy / 70));
      if (Math.abs(next) > Math.abs(this.targetVelocity)) {
        this.targetVelocity = next;
      }
      this.dirty = true;
      this.ensureRunning();
    };

    this.resizeHandler = () => {
      this.resize();
      this.dirty = true;
      this.ensureRunning();
    };

    this.visibilityHandler = () => {
      if (document.hidden) this.pause();
      else if (this.active) this.ensureRunning();
    };

    window.addEventListener('scroll', this.scrollHandler, { passive: true });
    window.addEventListener('resize', this.resizeHandler);
    document.addEventListener('visibilitychange', this.visibilityHandler);
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        this.dirty = true;
      }).catch(() => {});
    }

    this.ensureRunning();
  }

  /* ------------------------------------------------------------------ */
  /* Setup                                                               */
  /* ------------------------------------------------------------------ */

  private resize() {
    this.vw = Math.max(1, window.innerWidth);
    this.vh = Math.max(1, window.innerHeight);
    this.renderer.setSize(this.vw, this.vh, false);
    this.camera.left = -this.vw / 2;
    this.camera.right = this.vw / 2;
    this.camera.top = this.vh / 2;
    this.camera.bottom = -this.vh / 2;
    this.camera.updateProjectionMatrix();
    this.stage.setSize(this.vw, this.vh);
    (this.streamMat.uniforms.uRes.value as THREE.Vector2).set(this.vw, this.vh);
    this.planes.forEach((p) => {
      (p.mesh.material.uniforms.uStageRes.value as THREE.Vector2).set(this.vw, this.vh);
    });
    this.dirty = true;
  }

  addPlane(id: string, el: HTMLElement, url: string) {
    if (this.planes.has(id)) return;

    const material = new THREE.ShaderMaterial({
      vertexShader: silkVertexShader,
      fragmentShader: silkFragmentShader,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.NormalBlending,
      uniforms: {
        uTex: { value: null },
        uSize: { value: new THREE.Vector2(1, 1) },
        uTime: { value: 0 },
        uVelocity: { value: 0 },
        uHover: { value: 0 },
        uIntensity: { value: 1 },
        uOpacity: { value: 0 },
        uRadius: { value: 14 },
        uTexAspect: { value: 1 },
        uExpand: { value: 0 },
        uPulse: { value: 0 },
        uStage: { value: null },
        uStageRes: { value: new THREE.Vector2(1, 1) },
        uSlot: { value: new THREE.Vector2(0, 0) },
        uSlotSize: { value: 1 },
      },
    });

    const mesh = new THREE.Mesh(this.geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    this.scene.add(mesh);

    const r = el.getBoundingClientRect();
    const plane: Plane = {
      id,
      el,
      mesh,
      rect: { x: r.left, y: r.top, w: Math.max(1, r.width), h: Math.max(1, r.height) },
      radius: 14,
      opacity: 0,
      targetOpacity: 1,
      hover: 0,
      targetHover: 0,
      override: null,
      slotX: 0,
      slotY: 0,
      slotSize: 1,
      hidden: false,
      loaded: false,
      texAspect: 1,
    };
    material.uniforms.uStage.value = this.stage.texture;
    (material.uniforms.uStageRes.value as THREE.Vector2).set(this.vw, this.vh);
    this.planes.set(id, plane);

    this.loader.load(
      url,
      (texture) => {
        if (this.disposed) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.LinearFilter;
        texture.generateMipmaps = false;
        material.uniforms.uTex.value = texture;
        plane.texAspect =
          (texture.image as HTMLImageElement)?.naturalWidth /
            (texture.image as HTMLImageElement)?.naturalHeight || 1;
        material.uniforms.uTexAspect.value = plane.texAspect;
        plane.loaded = true;
        plane.opacity = 0;
        this.onLoad?.(id);
        this.ensureRunning();
      },
      undefined,
      () => {
        plane.loaded = false;
        this.onError?.(id);
      }
    );

    this.ensureRunning();
  }

  setIntensity(value: number) {
    this.planes.forEach((p) => {
      p.mesh.material.uniforms.uIntensity.value = value;
    });
  }

  /** Feed each window the slot it should sample from the shared stage. */
  setSampling(id: string, slotX: number, slotY: number, slotSize: number) {
    const p = this.planes.get(id);
    if (!p) return;
    p.slotX = slotX;
    p.slotY = slotY;
    p.slotSize = slotSize;
    const u = p.mesh.material.uniforms;
    (u.uSlot.value as THREE.Vector2).set(slotX, slotY);
    u.uSlotSize.value = slotSize;
  }

  /** Hide a plane's window while the expanded study owns the screen. */
  setHidden(id: string, hidden: boolean) {
    const p = this.planes.get(id);
    if (!p) return;
    p.hidden = hidden;
    this.ensureRunning();
  }

  setHover(id: string | null) {
    this.planes.forEach((p) => {
      p.targetHover = p.id === id ? 1 : 0;
    });
    this.ensureRunning();
  }

  /** Call after fonts load or the grid reflows so rects are re-read. */
  invalidateLayout() {
    this.dirty = true;
    this.ensureRunning();
  }

  isLoaded(id: string) {
    return this.planes.get(id)?.loaded ?? false;
  }

  setActive(active: boolean) {
    this.active = active;
    if (active) this.ensureRunning();
    else this.pause();
  }

  /* ------------------------------------------------------------------ */
  /* Layout                                                              */
  /* ------------------------------------------------------------------ */

  private syncRects() {
    this.planes.forEach((p) => {
      if (!p.el.isConnected) return;
      if (p.override) return;
      const r = p.el.getBoundingClientRect();
      p.rect = {
        x: r.left,
        y: r.top,
        w: Math.max(1, r.width),
        h: Math.max(1, r.height),
      };
      p.radius = 14;
    });
    this.dirty = false;
  }

  private applyRect(p: Plane, rect: Rect, radius: number) {
    const u = p.mesh.material.uniforms;
    p.mesh.scale.set(rect.w, rect.h, 1);
    p.mesh.position.set(
      rect.x + rect.w / 2 - this.vw / 2,
      -(rect.y + rect.h / 2 - this.vh / 2),
      0
    );
    (u.uSize.value as THREE.Vector2).set(rect.w, rect.h);
    u.uRadius.value = radius;
    // While drawing into the stage the texel grid must match the plane's own
    // size, so uSize drives the mask; the on-screen quad samples that slot.
    u.uStageRes.value = (u.uStageRes.value as THREE.Vector2).set(rect.w, rect.h);
  }

  /* ------------------------------------------------------------------ */
  /* FLIP expand / collapse                                              */
  /* ------------------------------------------------------------------ */

  private beginOverride(p: Plane, to: Rect, toR: number, dur: number, ease: (t: number) => number) {
    const done = new Promise<void>((resolve) => {
      p.override = {
        from: { ...p.rect },
        to,
        fromR: p.radius,
        toR,
        start: performance.now(),
        dur: this.reducedMotion ? Math.min(dur, 200) : dur,
        ease,
        resolve,
      };
    });
    this.ensureRunning();
    return done;
  }

  private fadeOthers(exceptId: string | null, to: number) {
    this.planes.forEach((p) => {
      if (p.id === exceptId) return;
      p.targetOpacity = to;
    });
  }

  expand(id: string, to: Rect): Promise<void> {
    const p = this.planes.get(id);
    if (!p) return Promise.resolve();

    // Normalise any in-flight state first.
    this.planes.forEach((other) => {
      if (other.override && other.id !== id) {
        other.rect = { ...other.override.to };
        other.radius = other.override.toR;
        other.override.resolve();
        other.override = null;
      }
    });

    p.override?.resolve();
    p.override = null;
    p.targetOpacity = 1;
    p.radius = 14;
    this.fadeOthers(id, 0);
    this.expansionTarget = 1;
    this.pulse = 1;
    return this.beginOverride(p, to, 0, 900, easeOut);
  }

  collapse(id: string, to: Rect): Promise<void> {
    const p = this.planes.get(id);
    if (!p) return Promise.resolve();
    this.fadeOthers(null, 1);
    this.expansionTarget = 0;
    this.pulse = 1;
    const done = this.beginOverride(p, to, 14, 760, easeInOut);
    return done.then(() => {
      p.radius = 14;
      this.dirty = true;
    });
  }

  swap(nextId: string, to: Rect) {
    const next = this.planes.get(nextId);
    if (!next) return;

    this.planes.forEach((p) => {
      if (p.override) {
        p.rect = { ...p.override.to };
        p.radius = p.override.toR;
        p.override.resolve();
        p.override = null;
      }
      if (p.id !== nextId) p.targetOpacity = 0;
    });

    next.rect = { ...to };
    next.radius = 0;
    next.opacity = 0;
    next.targetOpacity = 1;
    this.expansionTarget = 1;
    this.pulse = 1;
    this.ensureRunning();
  }

  /* ------------------------------------------------------------------ */
  /* Loop                                                                */
  /* ------------------------------------------------------------------ */

  private ensureRunning() {
    if (this.running || !this.active || this.disposed) return;
    this.running = true;
    this.raf = requestAnimationFrame(this.frame);
  }

  private pause() {
    cancelAnimationFrame(this.raf);
    this.running = false;
  }

  private frame = () => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(64, this.clock.getDelta() * 1000);
    const t = this.reducedMotion ? 0 : this.clock.elapsedTime;

    // Scroll impulse decays shortly after the wheel stops.
    if (now - this.lastScrollAt > 80) {
      this.targetVelocity *= Math.pow(0.86, dt / 16.67);
      if (Math.abs(this.targetVelocity) < 0.001) this.targetVelocity = 0;
    }
    const follow = 1 - Math.exp(-dt / 90);
    this.velocity += (this.targetVelocity - this.velocity) * follow;
    this.expansion += (this.expansionTarget - this.expansion) * (1 - Math.exp(-dt / 140));
    this.pulse *= Math.exp(-dt / 240);

    if (this.dirty) this.syncRects();

    const uTime = t;
    const toDraw: Plane[] = [];
    this.planes.forEach((p) => {
      const u = p.mesh.material.uniforms;
      p.hover += (p.targetHover - p.hover) * (1 - Math.exp(-dt / 110));
      p.opacity += (p.targetOpacity - p.opacity) * (1 - Math.exp(-dt / 190));

      if (p.override) {
        const o = p.override;
        const k = Math.min(1, (now - o.start) / o.dur);
        const e = o.ease(k);
        const rect: Rect = {
          x: lerp(o.from.x, o.to.x, e),
          y: lerp(o.from.y, o.to.y, e),
          w: lerp(o.from.w, o.to.w, e),
          h: lerp(o.from.h, o.to.h, e),
        };
        p.rect = rect;
        p.radius = lerp(o.fromR, o.toR, e);
        if (!p.loaded) p.opacity = Math.max(p.opacity, 0.9);
        if (k >= 1) {
          p.override = null;
          o.resolve();
        }
      }

      p.mesh.visible = p.opacity > 0.004 && p.loaded && !p.hidden;
      this.applyRect(p, p.rect, p.radius);
      u.uTime.value = uTime;
      u.uVelocity.value = this.reducedMotion ? 0 : this.velocity;
      u.uHover.value = p.hover;
      u.uOpacity.value = p.opacity;
      u.uExpand.value = this.expansion;
      u.uPulse.value = this.reducedMotion ? 0 : this.pulse;
      if (p.mesh.visible) toDraw.push(p);
    });

    // One accumulated draw of every visible window into the stage, then the
    // stage is presented as a single full-viewport stream. There is exactly
    // one WebGL canvas on the page and it never has to track scroll.
    const r = this.renderer;
    r.setRenderTarget(this.stage);
    r.setViewport(0, 0, this.vw, this.vh);
    r.clear(true, true, true);
    if (toDraw.length) r.render(this.scene, this.camera);


    r.setRenderTarget(null);
    r.setViewport(0, 0, this.vw, this.vh);
    this.streamMat.uniforms.uStream.value = this.stage.texture;
    (this.streamMat.uniforms.uRes.value as THREE.Vector2).set(this.vw, this.vh);
    r.render(this.streamScene, this.streamCamera);
    r.setScissorTest(false);
    r.setViewport(0, 0, this.vw, this.vh);

    // Idle silk motion keeps the surface alive; park the loop if the tab is
    // hidden or the gallery has been scrolled far out of view.
    if (!this.active) {
      this.pause();
      return;
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  /* ------------------------------------------------------------------ */
  /* Teardown                                                            */
  /* ------------------------------------------------------------------ */

  dispose() {
    this.disposed = true;
    this.pause();
    window.removeEventListener('scroll', this.scrollHandler);
    window.removeEventListener('resize', this.resizeHandler);
    document.removeEventListener('visibilitychange', this.visibilityHandler);

    this.planes.forEach((p) => {
      this.scene.remove(p.mesh);
      const tex = p.mesh.material.uniforms.uTex.value as THREE.Texture | null;
      tex?.dispose();
      p.mesh.material.dispose();
    });
    this.planes.clear();
    this.geometry.dispose();
    this.stage.dispose();
    this.streamMat.dispose();
    this.renderer.dispose();
  }
}
