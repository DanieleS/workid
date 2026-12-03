import { useEffect, useRef } from "react";
import * as THREE from "three";
import { onPoke } from "../input";
import { useStore } from "../store";

/*
 * 3D desktop wallpaper: low-poly shapes and the project's emoji float upwards.
 * Every key press makes them jump and shoots a new shape out of the bottom.
 */

interface Floater {
  obj: THREE.Object3D;
  vy: number;
  spin: THREE.Vector3;
  scale: number;
  // bursts only
  life?: number;
  vx?: number;
}

const emojiCache = new Map<string, THREE.Texture>();
function emojiTexture(e: string) {
  let tex = emojiCache.get(e);
  if (tex) return tex;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.font = "100px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(e, 64, 72);
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  emojiCache.set(e, tex);
  return tex;
}

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pickOf = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function Wallpaper3D() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
    camera.position.z = 20;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x3a1d6e, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(6, 10, 8);
    scene.add(sun);
    const glow = new THREE.PointLight(0xff8a5c, 60, 40);
    glow.position.set(-8, -6, 6);
    scene.add(glow);

    const geos: THREE.BufferGeometry[] = [
      new THREE.IcosahedronGeometry(1, 0),
      new THREE.TorusGeometry(0.8, 0.32, 10, 24),
      new THREE.BoxGeometry(1.3, 1.3, 1.3),
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.TorusKnotGeometry(0.6, 0.22, 64, 8),
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.ConeGeometry(0.9, 1.6, 5),
    ];

    let colors: string[] = useStore.getState().scene.colors;
    let emojis: string[] = useStore.getState().scene.emojis;

    const makeShape = (): THREE.Object3D =>
      new THREE.Mesh(
        pickOf(geos),
        new THREE.MeshStandardMaterial({ color: pickOf(colors), flatShading: true, roughness: 0.35, metalness: 0.15, transparent: true }),
      );
    const makeEmoji = (): THREE.Object3D => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTexture(pickOf(emojis)), transparent: true }));
      s.scale.setScalar(2.2);
      return s;
    };

    const floaters: Floater[] = [];
    const bursts: Floater[] = [];

    const dispose = (o: THREE.Object3D) => {
      scene.remove(o);
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      m?.dispose();
    };

    function populate() {
      floaters.splice(0).forEach((f) => dispose(f.obj));
      for (let i = 0; i < 26; i++) {
        const obj = i % 3 === 0 ? makeEmoji() : makeShape();
        const scale = obj instanceof THREE.Sprite ? rnd(1.6, 2.8) : rnd(0.5, 1.3);
        obj.scale.setScalar(scale);
        obj.position.set(rnd(-18, 18), rnd(-12, 12), rnd(-14, 3));
        scene.add(obj);
        floaters.push({ obj, scale, vy: rnd(0.25, 0.9), spin: new THREE.Vector3(rnd(-0.6, 0.6), rnd(-0.6, 0.6), rnd(-0.3, 0.3)) });
      }
    }
    populate();

    let pulse = 0;
    function burst() {
      pulse = 1;
      if (bursts.length > 40) return;
      const obj = Math.random() < 0.45 ? makeEmoji() : makeShape();
      const scale = obj instanceof THREE.Sprite ? 1.8 : rnd(0.5, 0.9);
      obj.scale.setScalar(scale);
      obj.position.set(rnd(-9, 9), -13, rnd(0, 5));
      scene.add(obj);
      bursts.push({ obj, scale, vy: rnd(9, 15), vx: rnd(-2, 2), life: 0, spin: new THREE.Vector3(rnd(-4, 4), rnd(-4, 4), rnd(-2, 2)) });
    }
    const offPoke = onPoke(burst);

    const unsub = useStore.subscribe((s, prev) => {
      if (s.scene !== prev.scene) {
        colors = s.scene.colors;
        emojis = s.scene.emojis;
        populate();
      }
    });

    const mouse = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX / innerWidth - 0.5;
      mouse.y = e.clientY / innerHeight - 0.5;
    };
    addEventListener("pointermove", onMove);
    const onResize = () => {
      renderer.setSize(innerWidth, innerHeight);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
    };
    addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      pulse *= Math.pow(0.02, dt);

      for (const f of floaters) {
        f.obj.position.y += f.vy * dt * (1 + pulse * 6);
        if (f.obj.position.y > 13) f.obj.position.y = -13;
        if (!(f.obj instanceof THREE.Sprite)) {
          f.obj.rotation.x += f.spin.x * dt * (1 + pulse * 4);
          f.obj.rotation.y += f.spin.y * dt * (1 + pulse * 4);
        } else {
          f.obj.position.x += Math.sin(t + f.scale * 10) * 0.004;
        }
        f.obj.scale.setScalar(f.scale * (1 + pulse * 0.35));
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life! += dt;
        b.vy -= 6 * dt;
        b.obj.position.y += b.vy * dt;
        b.obj.position.x += b.vx! * dt;
        b.obj.rotation.x += b.spin.x * dt;
        b.obj.rotation.y += b.spin.y * dt;
        const mat = (b.obj as THREE.Mesh).material as THREE.Material;
        mat.opacity = Math.max(0, 1 - Math.max(0, b.life! - 1.6) / 1.2);
        if (b.life! > 2.8) {
          dispose(b.obj);
          bursts.splice(i, 1);
        }
      }

      camera.position.x += (mouse.x * 3 - camera.position.x) * 0.03;
      camera.position.y += (-mouse.y * 2 - camera.position.y) * 0.03;
      camera.lookAt(0, 0, 0);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      offPoke();
      unsub();
      removeEventListener("pointermove", onMove);
      removeEventListener("resize", onResize);
      [...floaters, ...bursts].forEach((f) => dispose(f.obj));
      geos.forEach((g) => g.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={ref} className="wallpaper3d" />;
}
