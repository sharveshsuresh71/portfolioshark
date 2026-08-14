import { useEffect, useRef } from "react";
import * as THREE from "three";

type Item = {
  title: string;
  subtitle: string;
  src: string;
  kind: "blackhole" | "moon" | "galaxy" | "mountains" | "shark";
};

const ITEMS: Item[] = [
  { title: "BLACK HOLE", subtitle: "Gravity / Event Horizon", src: "/blackhole-cinematic.jpg", kind: "blackhole" },
  { title: "MOON", subtitle: "Lunar / Night Signal", src: "/moon-poster.jpg", kind: "moon" },
  { title: "DEEP SPACE", subtitle: "Nebula / Starfield", src: "/galaxy.jpg", kind: "galaxy" },
  { title: "MOUNTAINS", subtitle: "Pixel Horizon / Reflection", src: "/mountains.jpg", kind: "mountains" },
  { title: "SHARK", subtitle: "SHARK / CODING", src: "/shark.jpg", kind: "shark" },
];

export function SpaceGallery3D() {
  const mount = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x020617);
    scene.fog = new THREE.FogExp2(0x020617, 0.018);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.set(0, 1.0, 15);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setSize(host.clientWidth, host.clientHeight);
    host.appendChild(renderer.domElement);

    const root = new THREE.Group();
    scene.add(root);

    const ambient = new THREE.AmbientLight(0x9fb9ff, 1.6);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 3.0);
    key.position.set(4, 6, 8);
    scene.add(key);
    const rim = new THREE.PointLight(0x55aaff, 18, 25);
    rim.position.set(-5, 2, 5);
    scene.add(rim);

    const loader = new THREE.TextureLoader();
    const textures = new Map<string, THREE.Texture>();

    const makeTexture = (src: string) => {
      let t = textures.get(src);
      if (t) return t;
      t = loader.load(src);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = renderer.capabilities.getMaxAnisotropy();
      textures.set(src, t);
      return t;
    };

    const objects: { group: THREE.Group; baseY: number; speed: number; phase: number }[] = [];

    // Deep-space particle field.
    const starCount = 900;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 18;
      const a = Math.random() * Math.PI * 2;
      starPositions[i * 3] = Math.cos(a) * r;
      starPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      starPositions[i * 3 + 2] = Math.sin(a) * r - 8;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xcfe4ff,
      size: 0.045,
      transparent: true,
      opacity: 0.9,
      sizeAttenuation: true,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    function addLabel(parent: THREE.Object3D, title: string, subtitle: string) {
      // Keep typography in DOM for crisp rendering; 3D object carries the visual.
      const el = document.createElement("div");
      el.className = "space-3d-label";
      el.innerHTML = `<strong>${title}</strong><span>${subtitle}</span>`;
      el.style.cssText =
        "position:absolute;pointer-events:none;display:none;transform:translate(-50%,-50%);color:white;font-family:ui-monospace,monospace;letter-spacing:.18em;text-transform:uppercase;text-shadow:0 2px 18px #000";
      return el;
    }

    ITEMS.forEach((item, index) => {
      const g = new THREE.Group();
      const angle = (index - 2) * 0.82;
      const radius = 3.0;
      g.position.set(Math.sin(angle) * radius, (index % 2 ? -0.35 : 0.55), Math.cos(angle) * 1.5);
      g.rotation.y = -angle * 0.65;
      g.rotation.x = index % 2 ? -0.06 : 0.06;

      const tex = makeTexture(item.src);

      if (item.kind === "moon") {
        const sphere = new THREE.Mesh(
          new THREE.SphereGeometry(1.35, 64, 64),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0.02 }),
        );
        g.add(sphere);
        const glow = new THREE.Mesh(
          new THREE.SphereGeometry(1.43, 48, 48),
          new THREE.MeshBasicMaterial({ color: 0x91baff, transparent: true, opacity: 0.08, side: THREE.BackSide }),
        );
        g.add(glow);
      } else if (item.kind === "blackhole") {
        const disk = new THREE.Mesh(
          new THREE.CylinderGeometry(1.55, 1.55, 0.13, 96, 1, true),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }),
        );
        disk.rotation.x = Math.PI / 2.35;
        g.add(disk);
        const horizon = new THREE.Mesh(
          new THREE.SphereGeometry(0.72, 48, 48),
          new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 1, metalness: 0 }),
        );
        g.add(horizon);
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(1.18, 0.07, 16, 128),
          new THREE.MeshBasicMaterial({ color: 0x8dd8ff, transparent: true, opacity: 0.8 }),
        );
        ring.rotation.x = Math.PI / 2.35;
        g.add(ring);
      } else if (item.kind === "mountains") {
        const plane = new THREE.Mesh(
          new THREE.PlaneGeometry(2.9, 2.0, 48, 32),
          new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 1,
            metalness: 0,
            displacementMap: tex,
            displacementScale: 0.12,
          }),
        );
        g.add(plane);
        const frame = new THREE.Mesh(
          new THREE.BoxGeometry(3.05, 2.15, 0.08),
          new THREE.MeshStandardMaterial({ color: 0x0a1329, metalness: 0.5, roughness: 0.45 }),
        );
        frame.position.z = -0.07;
        g.add(frame);
      } else {
        const plane = new THREE.Mesh(
          new THREE.BoxGeometry(2.75, 2.15, 0.16),
          [
            new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }),
            new THREE.MeshStandardMaterial({ color: 0x0a1020, roughness: 0.55 }),
            new THREE.MeshStandardMaterial({ color: 0x111c35, roughness: 0.5 }),
            new THREE.MeshStandardMaterial({ color: 0x111c35, roughness: 0.5 }),
            new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75 }),
            new THREE.MeshStandardMaterial({ color: 0x050814, roughness: 0.8 }),
          ],
        );
        g.add(plane);
      }

      // Decorative floating torus / wireframe around each visual.
      const deco = new THREE.Mesh(
        new THREE.TorusGeometry(item.kind === "moon" ? 1.75 : 1.8, 0.018, 8, 96),
        new THREE.MeshBasicMaterial({ color: 0x6ea8ff, transparent: true, opacity: 0.28 }),
      );
      deco.rotation.x = Math.PI / 2;
      g.add(deco);

      root.add(g);
      objects.push({ group: g, baseY: g.position.y, speed: 0.35 + index * 0.035, phase: index * 0.9 });
    });

    // Central wireframe core for extra 3D depth.
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.72, 1),
      new THREE.MeshBasicMaterial({ color: 0x5aa7ff, wireframe: true, transparent: true, opacity: 0.22 }),
    );
    core.position.set(0, -0.2, -1.5);
    scene.add(core);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onPointer = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      pointer.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointer.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    host.addEventListener("pointermove", onPointer);

    const resize = () => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(host);

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      const t = clock.getElapsedTime();
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      root.rotation.y += (pointer.x * 0.14 - root.rotation.y) * 0.035;
      root.rotation.x += (-pointer.y * 0.07 - root.rotation.x) * 0.035;
      stars.rotation.y = t * 0.006;
      core.rotation.x = t * 0.28;
      core.rotation.y = t * 0.36;

      objects.forEach((o, i) => {
        o.group.position.y = o.baseY + Math.sin(t * o.speed + o.phase) * 0.13;
        o.group.rotation.z = Math.sin(t * 0.3 + i) * 0.025;
        const ring = o.group.children[o.group.children.length - 1];
        if (ring) ring.rotation.z += 0.002 + i * 0.0004;
      });

      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      host.removeEventListener("pointermove", onPointer);
      renderer.dispose();
      renderer.forceContextLoss();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
          materials.forEach((m) => m.dispose());
        }
      });
      textures.forEach((t) => t.dispose());
      starGeo.dispose();
      starMat.dispose();
      host.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <section id="universe" className="relative mx-auto max-w-7xl overflow-hidden px-6 py-28">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow">Visual universe</p>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
          <div>
            <h2 className="text-4xl font-semibold sm:text-5xl">
              Your images, <span className="text-gradient">in real 3D</span>
            </h2>
            <p className="mt-4 max-w-2xl text-muted-foreground">
              Five original images mapped onto real Three.js geometry with lighting, depth, floating
              motion, particles and pointer-controlled camera movement.
            </p>
          </div>
          <span className="rounded-full border border-border px-3 py-1 font-mono text-[10px] tracking-[0.22em] text-muted-foreground uppercase">
            WebGL / THREE.JS / 05
          </span>
        </div>

        <div
          ref={mount}
          className="relative mt-12 h-[620px] overflow-hidden rounded-[2rem] border border-white/10 bg-[#020617] shadow-2xl"
        />
      </div>
    </section>
  );
}
