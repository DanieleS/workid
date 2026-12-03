import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { Item3D, World3D, WorldId } from "../content3d";

/*
 * Renders a 3D project inside the fake browser. The engine changes the World3D
 * state task by task; this component reconciles it into a live three.js scene.
 */

const std = (color: THREE.ColorRepresentation, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.6, ...extra });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
};

function buildItem(it: Item3D): THREE.Group {
  const g = new THREE.Group();
  const c = it.color;
  switch (it.kind) {
    case "albero":
      g.add(mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.8, 6), std("#8b5a2b"), 0, 0.4));
      g.add(mesh(new THREE.ConeGeometry(0.7, 1.4, 8), std(c), 0, 1.5));
      break;
    case "casetta": {
      g.add(mesh(new THREE.BoxGeometry(1, 0.8, 1), std(c), 0, 0.4));
      const roof = mesh(new THREE.ConeGeometry(0.85, 0.6, 4), std("#e03131"), 0, 1.1);
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      g.add(mesh(new THREE.BoxGeometry(0.25, 0.4, 0.05), std("#5c3d2e"), 0, 0.2, 0.51));
      break;
    }
    case "stella":
      g.add(mesh(new THREE.OctahedronGeometry(0.4), std(c, { emissive: c, emissiveIntensity: 0.6 }), 0, 1.2));
      break;
    case "fiore":
      g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 5), std("#2f9e44"), 0, 0.3));
      g.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), std("#ffd43b"), 0, 0.62));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(mesh(new THREE.SphereGeometry(0.12, 8, 6), std(c), Math.cos(a) * 0.17, 0.62, Math.sin(a) * 0.17));
      }
      break;
    case "pianeta": {
      g.add(mesh(new THREE.SphereGeometry(1, 20, 12), std(c)));
      if (it.id % 2 === 0) {
        const ring = mesh(new THREE.TorusGeometry(1.55, 0.08, 6, 40), std("#f1f3f5"));
        ring.rotation.x = Math.PI / 2.4;
        g.add(ring);
      }
      break;
    }
    case "luna":
      g.add(mesh(new THREE.SphereGeometry(1, 16, 10), std(c)));
      break;
    case "razzo": {
      g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 1.2, 10), std(c)));
      g.add(mesh(new THREE.ConeGeometry(0.3, 0.5, 10), std("#e03131"), 0, 0.85));
      g.add(mesh(new THREE.SphereGeometry(0.13, 10, 8), std("#74c0fc", { emissive: "#74c0fc", emissiveIntensity: 0.4 }), 0, 0.25, 0.27));
      g.add(mesh(new THREE.ConeGeometry(0.22, 0.5, 8), std("#ff922b", { emissive: "#ff922b", emissiveIntensity: 1 }), 0, -0.85));
      g.children[3].rotation.x = Math.PI;
      for (let i = 0; i < 3; i++) {
        const fin = mesh(new THREE.BoxGeometry(0.05, 0.35, 0.3), std("#e03131"), 0, -0.45);
        fin.rotation.y = (i / 3) * Math.PI * 2;
        fin.translateZ(0.3);
        g.add(fin);
      }
      g.rotation.z = -Math.PI / 2;
      break;
    }
    case "pesce": {
      const body = mesh(new THREE.SphereGeometry(0.5, 12, 8), std(c));
      body.scale.set(1.4, 0.8, 0.6);
      const tail = mesh(new THREE.ConeGeometry(0.32, 0.5, 4), std(c), -0.8);
      tail.rotation.z = Math.PI / 2;
      g.add(body, tail);
      g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), std("#111"), 0.45, 0.12, 0.22));
      g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), std("#111"), 0.45, 0.12, -0.22));
      break;
    }
    case "medusa": {
      const m = std(c, { transparent: true, opacity: 0.8, emissive: c, emissiveIntensity: 0.3 });
      g.add(mesh(new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), m));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(mesh(new THREE.CylinderGeometry(0.03, 0.01, 0.9, 4), m, Math.cos(a) * 0.3, -0.45, Math.sin(a) * 0.3));
      }
      break;
    }
    case "alga":
      for (let i = 0; i < 6; i++) g.add(mesh(new THREE.BoxGeometry(0.15, 0.4, 0.05), std(c), 0, 0.2 + i * 0.38));
      break;
    case "macchinina": {
      g.add(mesh(new THREE.BoxGeometry(1.2, 0.35, 0.6), std(c), 0, 0.35));
      g.add(mesh(new THREE.BoxGeometry(0.6, 0.3, 0.5), std("#e7f5ff"), -0.1, 0.65));
      for (const x of [-0.4, 0.4])
        for (const z of [-0.32, 0.32]) {
          const w = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10), std("#212529"), x, 0.16, z);
          w.rotation.x = Math.PI / 2;
          g.add(w);
        }
      break;
    }
    case "birillo":
      g.add(mesh(new THREE.ConeGeometry(0.25, 0.7, 12), std(c), 0, 0.35));
      g.add(mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.1, 12), std("#fff"), 0, 0.4));
      break;
  }
  return g;
}

interface Base {
  hero?: THREE.Group;
  heroMat?: THREE.MeshStandardMaterial;
  sun?: THREE.Mesh;
  sunLight?: THREE.PointLight;
}

function buildBase(world: WorldId, scene: THREE.Scene, p: string): Base {
  const b: Base = {};
  if (world === "island") {
    const sea = mesh(new THREE.CircleGeometry(40, 32), std("#4dabf7"), 0, -0.35);
    sea.rotation.x = -Math.PI / 2;
    scene.add(sea);
    scene.add(mesh(new THREE.CylinderGeometry(5, 5.6, 0.8, 20), std("#f4d58d"), 0, -0.3));
    scene.add(mesh(new THREE.CylinderGeometry(4.5, 4.6, 0.14, 20), std("#69db7c"), 0, 0.03));
    b.heroMat = std(p);
    const hero = new THREE.Group();
    hero.add(mesh(new THREE.SphereGeometry(0.45, 16, 12), b.heroMat, 0, 0.45));
    for (const z of [-0.15, 0.15]) {
      hero.add(mesh(new THREE.SphereGeometry(0.12, 10, 8), std("#fff"), 0.36, 0.6, z));
      hero.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), std("#111"), 0.46, 0.6, z));
      hero.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), b.heroMat, 0, 0.05, z * 1.6));
    }
    scene.add(hero);
    b.hero = hero;
  } else if (world === "space") {
    b.sun = mesh(new THREE.SphereGeometry(1.4, 24, 16), std(p, { emissive: p, emissiveIntensity: 1 }));
    scene.add(b.sun);
    b.sunLight = new THREE.PointLight(0xffffff, 250, 60, 1.6);
    scene.add(b.sunLight);
  } else if (world === "ocean") {
    const floor = mesh(new THREE.CircleGeometry(14, 32), std("#e9d8a6"));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 2 + Math.random() * 5;
      scene.add(mesh(new THREE.DodecahedronGeometry(0.3 + Math.random() * 0.4), std("#868e96"), Math.cos(a) * r, 0.1, Math.sin(a) * r));
    }
  } else {
    const grass = mesh(new THREE.CircleGeometry(16, 32), std("#8ce99a"));
    grass.rotation.x = -Math.PI / 2;
    scene.add(grass);
    const track = mesh(new THREE.RingGeometry(4.3, 5.7, 48), std("#495057"), 0, 0.01);
    track.rotation.x = -Math.PI / 2;
    scene.add(track);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const d = mesh(new THREE.BoxGeometry(0.5, 0.02, 0.08), std("#fff"), Math.cos(a) * 5, 0.03, Math.sin(a) * 5);
      d.rotation.y = -a + Math.PI / 2;
      scene.add(d);
    }
  }
  return b;
}

const SKY: Record<WorldId, [string, string]> = {
  island: ["#a5d8ff", "#0b1030"],
  space: ["#06041a", "#06041a"],
  ocean: ["#1c7ed6", "#062240"],
  track: ["#bfe8ff", "#0b1030"],
};

const backOut = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

export function Scene3D({ w }: { w: World3D }) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef(w);
  const sync = useRef<(w: World3D) => void>(() => {});
  state.current = w;

  useEffect(() => {
    const el = host.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const world = state.current.world;
    const [daySky, nightSky] = SKY[world];
    scene.background = new THREE.Color(daySky);
    if (world === "ocean") scene.fog = new THREE.Fog("#1c7ed6", 10, 30);

    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
    const camDist = world === "space" ? 17 : 12;
    const camH = world === "space" ? 9 : 6.5;

    const hemi = new THREE.HemisphereLight(0xffffff, 0x445566, 1.5);
    const sunDir = new THREE.DirectionalLight(0xffffff, 2);
    sunDir.position.set(5, 10, 6);
    const amb = new THREE.AmbientLight(0xffffff, 0.25);
    scene.add(hemi, sunDir, amb);

    const base = buildBase(world, scene, state.current.p);

    // Stars (night or space)
    const starGeo = new THREE.BufferGeometry();
    const sp = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(60 + Math.random() * 20);
      v.y = Math.abs(v.y);
      sp.set([v.x, v.y, v.z], i * 3);
    }
    starGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35 }));
    scene.add(stars);

    // Weather / particles
    const N = 500;
    const pp = new Float32Array(N * 3);
    const pc = new Float32Array(N * 3);
    const col = new THREE.Color();
    for (let i = 0; i < N; i++) {
      pp.set([(Math.random() - 0.5) * 24, Math.random() * 12, (Math.random() - 0.5) * 24], i * 3);
      if (world === "track") col.setHSL(Math.random(), 0.9, 0.6);
      else if (world === "ocean") col.set("#d0ebff");
      else if (world === "space") col.set("#ffe066");
      else col.set("#ffffff");
      pc.set([col.r, col.g, col.b], i * 3);
    }
    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute("position", new THREE.BufferAttribute(pp, 3));
    partGeo.setAttribute("color", new THREE.BufferAttribute(pc, 3));
    const parts = new THREE.Points(partGeo, new THREE.PointsMaterial({ size: world === "space" ? 0.3 : 0.16, vertexColors: true, transparent: true }));
    scene.add(parts);

    // Items: reconcile with state
    const objs = new Map<number, THREE.Group>();
    const clock = new THREE.Clock();
    sync.current = (ws: World3D) => {
      for (const it of ws.items) {
        const prev = objs.get(it.id);
        if (prev && prev.userData.color === it.color) continue;
        const g = buildItem(it);
        g.userData = { color: it.color, born: prev ? -10 : clock.elapsedTime, item: it };
        if (prev) scene.remove(prev);
        objs.set(it.id, g);
        scene.add(g);
      }
      base.heroMat?.color.set(ws.p);
      if (base.sun) {
        (base.sun.material as THREE.MeshStandardMaterial).color.set(ws.p);
        (base.sun.material as THREE.MeshStandardMaterial).emissive.set(ws.p);
      }
    };
    sync.current(state.current);

    const ro = new ResizeObserver(() => {
      const { clientWidth: cw, clientHeight: ch } = el;
      renderer.setSize(cw, ch);
      camera.aspect = cw / Math.max(ch, 1);
      camera.updateProjectionMatrix();
    });
    ro.observe(el);

    const bg = new THREE.Color();
    let camA = Math.PI / 2;
    let time = 0;
    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const s = state.current;
      const dt = Math.min(clock.getDelta(), 0.05);
      const now = clock.elapsedTime;
      time += dt * s.speed;
      const t = time;

      // lights, sky, night
      const lit = s.lights ? 1 : 0;
      const night = s.night ? 1 : 0;
      bg.set(!s.lights ? "#000000" : night ? nightSky : daySky);
      (scene.background as THREE.Color).lerp(bg, 0.08);
      if (scene.fog) (scene.fog as THREE.Fog).color.copy(scene.background as THREE.Color);
      hemi.intensity = lit * (world === "space" ? 0.25 : night ? 0.35 : 1.5);
      sunDir.intensity = lit * (world === "space" ? 0.2 : night ? 0.25 : 2);
      amb.intensity = lit * 0.25;
      if (base.sunLight) base.sunLight.intensity = lit * 250;
      if (base.sun) {
        (base.sun.material as THREE.MeshStandardMaterial).emissiveIntensity = lit;
        base.sun.rotation.y += dt * 0.3;
        base.sun.scale.setScalar(1 + Math.sin(now * 2) * 0.03);
      }
      stars.visible = s.lights && (world === "space" || s.night);
      parts.visible = s.particles && s.lights;

      // particles
      if (parts.visible) {
        const a = partGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < N; i++) {
          let x = a.getX(i), y = a.getY(i), z = a.getZ(i);
          if (world === "ocean") { y += dt * (1 + (i % 5) * 0.3); x += Math.sin(now * 2 + i) * 0.005; if (y > 10) y = 0; }
          else if (world === "space") { x -= dt * 9; y -= dt * 4; if (x < -14 || y < -4) { x = 14 + Math.random() * 10; y = 4 + Math.random() * 10; } }
          else { y -= dt * (world === "track" ? 2 : 1.2); x += Math.sin(now + i) * 0.01; if (y < 0) y = 12; }
          a.setXYZ(i, x, y, z);
        }
        a.needsUpdate = true;
      }

      // character
      if (base.hero) {
        const ha = t * 0.6;
        const jumpH = s.jump ? 1.6 : 0.35;
        base.hero.position.set(Math.cos(ha) * 2.9, 0.1 + Math.abs(Math.sin(t * 4)) * jumpH, Math.sin(ha) * 2.9);
        base.hero.rotation.y = -(ha + Math.PI / 2);
        base.hero.rotation.z = s.jump ? Math.sin(t * 4) * 0.3 : 0;
      }

      // items
      for (const g of objs.values()) {
        const it = g.userData.item as Item3D;
        const k = Math.min(1, (now - g.userData.born) / 0.7);
        const sc = it.size * (k < 1 ? backOut(k) : 1);
        g.scale.setScalar(Math.max(0.001, sc));
        const ph = it.id * 1.7;
        let a = it.angle;
        switch (it.kind) {
          case "pianeta": case "luna":
            a += t * (1.4 / Math.sqrt(it.r));
            g.position.set(Math.cos(a) * it.r, 0, Math.sin(a) * it.r);
            g.rotation.y += dt;
            break;
          case "razzo":
            a += t * 0.35;
            g.position.set(Math.cos(a) * it.r, it.h + Math.sin(t * 2 + ph) * 0.4, Math.sin(a) * it.r);
            g.rotation.y = -(a + Math.PI / 2) + Math.PI;
            break;
          case "pesce":
            a += t * (0.8 / it.r) * 2;
            g.position.set(Math.cos(a) * it.r, it.h + Math.sin(t * 2 + ph) * 0.3, Math.sin(a) * it.r);
            g.rotation.y = -(a + Math.PI / 2);
            g.children[1].rotation.y = Math.sin(t * 10) * 0.5;
            break;
          case "macchinina":
            a += t * 0.7 + (it.id % 3) * 0.05 * t;
            g.position.set(Math.cos(a) * it.r, 0, Math.sin(a) * it.r);
            g.rotation.y = -(a + Math.PI / 2);
            break;
          case "medusa":
            g.position.set(Math.cos(a) * it.r, it.h + Math.sin(t * 1.5 + ph) * 0.6, Math.sin(a) * it.r);
            g.scale.y = sc * (1 + Math.sin(t * 3 + ph) * 0.12);
            break;
          case "alga":
            g.position.set(Math.cos(a) * it.r, 0, Math.sin(a) * it.r);
            g.children.forEach((c, i) => (c.rotation.z = Math.sin(t * 1.5 + ph + i * 0.4) * 0.12 * i));
            break;
          case "stella":
            g.position.set(Math.cos(a) * it.r, Math.sin(t * 2 + ph) * 0.2 + (s.jump ? Math.abs(Math.sin(t * 3 + ph)) * 0.8 : 0), Math.sin(a) * it.r);
            g.rotation.y += dt * 2 * s.speed;
            break;
          default:
            g.position.set(Math.cos(a) * it.r, s.jump && world === "island" ? Math.abs(Math.sin(t * 4 + ph)) * 0.5 : 0, Math.sin(a) * it.r);
        }
      }

      // camera
      if (s.orbit) camA += dt * 0.35;
      camera.position.set(Math.cos(camA) * camDist, camH, Math.sin(camA) * camDist);
      camera.lookAt(0, world === "ocean" ? 1.8 : 0.8, 0);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => sync.current(w), [w]);

  return <div ref={host} className="scene3d" />;
}
