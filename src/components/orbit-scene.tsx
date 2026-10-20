"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";

export function OrbitScene() {
  const mount = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    // The static artwork is also the fallback for reduced motion, narrow screens, and unavailable WebGL.
    if (preference.matches || window.innerWidth < 768) return;
    import("three").then((THREE) => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" }); } catch { return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setClearColor(0x0b0b10, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.5;
      host.appendChild(renderer.domElement);
      renderer.domElement.setAttribute("aria-hidden", "true");
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
      camera.position.set(0, 0.2, 10.3);
      const sculpture = new THREE.Group();
      const points = Array.from({ length: 161 }, (_, i) => {
        const t = (i / 160) * Math.PI * 2;
        return new THREE.Vector3(2.5 * Math.sin(t), 1.2 * Math.sin(2 * t), 0.62 * Math.cos(t));
      });
      const curve = new THREE.CatmullRomCurve3(points, true);
      const tube = new THREE.TubeGeometry(curve, 260, 0.2, 16, true);
      const material = new THREE.MeshStandardMaterial({ color: 0x787181, metalness: 0.82, roughness: 0.24 });
      sculpture.add(new THREE.Mesh(tube, material));
      const edgeMaterial = new THREE.MeshBasicMaterial({ color: 0xb7a0f3, transparent: true, opacity: 0.65 });
      const wireGeometry = new THREE.TubeGeometry(curve, 260, 0.204, 5, true);
      const wire = new THREE.Mesh(wireGeometry, edgeMaterial);
      edgeMaterial.wireframe = true;
      sculpture.add(wire);
      const ringMaterial = new THREE.MeshStandardMaterial({ color: 0xb5adca, metalness: 0.76, roughness: 0.32 });
      const ringGeometry = new THREE.TorusGeometry(2.85, 0.018, 8, 100);
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.set(1.04, 0.34, 0.28);
      sculpture.add(ring);
      sculpture.rotation.z = -0.23;
      scene.add(sculpture);
      scene.add(new THREE.AmbientLight(0xafa6c6, 2.5));
      const key = new THREE.PointLight(0xd0c5f0, 85); key.position.set(-3, 4, 4); scene.add(key);
      const accent = new THREE.PointLight(0x9672e5, 65); accent.position.set(3, -1, 2); scene.add(accent);
      const rim = new THREE.PointLight(0xe1dfec, 100); rim.position.set(0, 3, -2); scene.add(rim);
      let inView = true;
      let pointerX = 0;
      let pointerY = 0;
      let ready = false;
      const resize = () => { const { width, height } = host.getBoundingClientRect(); renderer.setSize(width, height); camera.aspect = width / Math.max(height, 1); camera.updateProjectionMatrix(); };
      resize();
      const resizeObserver = new ResizeObserver(resize); resizeObserver.observe(host);
      const visibilityObserver = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; }); visibilityObserver.observe(host);
      const pointer = (event: PointerEvent) => { const rect = host.getBoundingClientRect(); pointerX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.2; pointerY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.12; };
      host.addEventListener("pointermove", pointer, { passive: true });
      const reset = () => { pointerX = 0; pointerY = 0; }; host.addEventListener("pointerleave", reset);
      // The orbit represents the shared rotation described in the brand brief.
      renderer.setAnimationLoop((time) => {
        if (!inView || document.hidden || disposed) return;
        sculpture.rotation.y += ((Math.sin(time * 0.00016) * 0.24 + pointerX) - sculpture.rotation.y) * 0.025;
        sculpture.rotation.x += (pointerY - sculpture.rotation.x) * 0.025;
        ring.rotation.z = time * 0.00006;
        renderer.render(scene, camera);
        if (!ready) { host.dataset.ready = "true"; ready = true; }
      });
      const contextLost = (event: Event) => { event.preventDefault(); renderer.setAnimationLoop(null); delete host.dataset.ready; };
      renderer.domElement.addEventListener("webglcontextlost", contextLost);
      const motionChanged = () => {
        if (preference.matches) { renderer.setAnimationLoop(null); delete host.dataset.ready; }
      };
      preference.addEventListener("change", motionChanged);
      cleanup = () => {
        renderer.setAnimationLoop(null); resizeObserver.disconnect(); visibilityObserver.disconnect();
        host.removeEventListener("pointermove", pointer); host.removeEventListener("pointerleave", reset);
        preference.removeEventListener("change", motionChanged); renderer.domElement.removeEventListener("webglcontextlost", contextLost);
        tube.dispose(); wireGeometry.dispose(); ringGeometry.dispose(); material.dispose(); edgeMaterial.dispose(); ringMaterial.dispose(); renderer.dispose(); renderer.domElement.remove(); delete host.dataset.ready;
      };
    }).catch(() => { /* Keep the static artwork when the optional 3D module cannot load. */ });
    return () => { disposed = true; cleanup?.(); };
  }, []);
  return <div className="orbit-scene" ref={mount} role="img" aria-label="An infinity-shaped orbital sculpture symbolizing the connected INFIRALS ecosystem"><Image className="orbit-poster" src="/images/orbit-sculpture.webp" alt="" fill sizes="(max-width: 767px) 100vw, 55vw" priority /><div className="orbit-halo" aria-hidden="true" /></div>;
}
