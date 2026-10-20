"use client";
import { useEffect, useRef } from "react";
export function BrandMotion() {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = mount.current; if (!host) return;
    let disposed = false; let cleanup: (() => void) | undefined;
    import("three").then(THREE => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch { return; }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40); camera.position.set(0, 0, 9.5);
      const group = new THREE.Group();
      const orange = new THREE.MeshStandardMaterial({ color: 0xe96d3a, roughness: 0.5, metalness: 0.15 });
      const black = new THREE.MeshStandardMaterial({ color: 0x20221f, roughness: 0.35, metalness: 0.2 });
      const white = new THREE.MeshStandardMaterial({ color: 0xf2eee8, roughness: 0.65 });
      const geometries = [new THREE.TorusGeometry(1.42, 0.3, 24, 80), new THREE.SphereGeometry(0.63, 32, 32), new THREE.BoxGeometry(0.88, 0.88, 0.88), new THREE.OctahedronGeometry(0.62), new THREE.TorusGeometry(0.5, 0.13, 16, 50)];
      const materials = [orange, black, white, black, orange]; const positions: [number, number, number][] = [[0, 0, 0], [0, 0, 0], [1.68, 1.25, 0.1], [-1.7, 1.25, 0], [-1.72, -1.55, 0]];
      const objects = geometries.map((geometry, i) => { const object = new THREE.Mesh(geometry, materials[i]); object.position.set(...positions[i]); group.add(object); return object; });
      objects[0].rotation.set(0.45, -0.45, 0.1); objects[2].rotation.set(0.4, 0.6, 0.2);
      scene.add(group, new THREE.AmbientLight(0xffffff, 2.6));
      const light = new THREE.DirectionalLight(0xffffff, 4); light.position.set(-3, 5, 6); scene.add(light);
      const fill = new THREE.DirectionalLight(0xfad6bc, 1.5); fill.position.set(3, -2, 2); scene.add(fill);
      let renderFrame = () => {};
      const resize = () => { const { width, height } = host.getBoundingClientRect(); renderer.setSize(width, height); camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix(); renderFrame(); };
      host.appendChild(renderer.domElement); renderer.domElement.setAttribute("aria-hidden", "true"); resize();
      const observer = new ResizeObserver(resize); observer.observe(host); let visible = true;
      const inView = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) renderFrame(); }); inView.observe(host);
      const preference = matchMedia("(prefers-reduced-motion: reduce)");
      const draw = (time = 0) => {
        if (!visible || document.hidden || disposed) return;
        if (!preference.matches) { objects[0].rotation.y = -0.45 + Math.sin(time * 0.00025) * 0.4; objects[2].rotation.y = time * 0.0002 + 0.6; objects[3].rotation.y = -time * 0.00018; objects[4].rotation.x = Math.sin(time * 0.0003) * 0.6; group.position.y = Math.sin(time * 0.00045) * 0.07; }
        renderer.render(scene, camera);
      };
      const syncMotion = () => { renderer.setAnimationLoop(preference.matches ? null : draw); draw(); };
      renderFrame = draw;
      draw(); host.dataset.ready = "true"; syncMotion(); preference.addEventListener("change", syncMotion);
      const contextLost = () => { renderer.setAnimationLoop(null); delete host.dataset.ready; }; renderer.domElement.addEventListener("webglcontextlost", contextLost);
      cleanup = () => { renderer.setAnimationLoop(null); observer.disconnect(); inView.disconnect(); preference.removeEventListener("change", syncMotion); renderer.domElement.removeEventListener("webglcontextlost", contextLost); geometries.forEach(g => g.dispose()); [orange, black, white].forEach(m => m.dispose()); renderer.dispose(); renderer.domElement.remove(); delete host.dataset.ready; };
    }).catch(() => {});
    return () => { disposed = true; cleanup?.(); };
  }, []);
  return <div className="brand-motion" ref={mount} role="img" aria-label="Animated geometric forms representing connected creative paths"><div className="brand-fallback" aria-hidden="true"><span /><span /><span /></div></div>;
}
