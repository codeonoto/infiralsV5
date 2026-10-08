"use client";
import Image from "next/image";
import type { BufferGeometry } from "three";
import { useMotionPreference, setMotionPreference } from "@/lib/motion-preference";
import { useEffect, useRef } from "react";
import { PauseIcon, PlayIcon } from "@phosphor-icons/react";

/** Generated character art staged inside a live, depth-aware Three.js arena. */
export function GamingScene() {
  const mount = useRef<HTMLDivElement>(null);
  const enabled = useMotionPreference();
  const enabledRef = useRef(enabled);
  const syncRef = useRef<() => void>(() => {});
  useEffect(() => { enabledRef.current = enabled; syncRef.current(); }, [enabled]);
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let disposed = false;
    let cleanup: (() => void) | undefined;
    import("three").then(async THREE => {
      if (disposed) return;
      let renderer: InstanceType<typeof THREE.WebGLRenderer>;
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" }); } catch { return; }
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, .1, 40);
      camera.position.set(0, .2, 10.7);
      const stage = new THREE.Group(); scene.add(stage);
      const graphite = new THREE.MeshStandardMaterial({color:0x252926,metalness:.65,roughness:.3});
      const mint = new THREE.MeshStandardMaterial({color:0xd1ffca,emissive:0x80d98c,emissiveIntensity:.5,metalness:.25,roughness:.3});
      const geometries: BufferGeometry[] = [];
      const materials: InstanceType<typeof THREE.Material>[] = [graphite,mint];
      const add=(geometry:BufferGeometry,material:InstanceType<typeof THREE.Material>,x:number,y:number,z:number)=>{geometries.push(geometry);const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);stage.add(mesh);return mesh;};
      const portal=add(new THREE.TorusGeometry(2.65,.065,16,120),mint,0,.1,-.7);
      portal.rotation.y=.28;
      const rim=add(new THREE.TorusGeometry(2.85,.022,12,120),graphite,0,.1,-.8);rim.rotation.y=.28;
      const pedestal=add(new THREE.CylinderGeometry(1.65,1.85,.22,80),graphite,0,-2.75,0);
      const baseRing=add(new THREE.TorusGeometry(1.67,.025,12,90),mint,0,-2.63,0);baseRing.rotation.x=Math.PI/2;
      const blocks=[[-2,1.3,-.25],[2,-.6,-.6],[1.85,1.65,-1.2]].map((p,i)=>{const mesh=add(new THREE.OctahedronGeometry(.12+i*.035),i===1?graphite:mint,...p as [number,number,number]);return mesh;});
      scene.add(new THREE.HemisphereLight(0xffffff,0x404b40,3));
      const light=new THREE.DirectionalLight(0xffffff,4);light.position.set(-4,5,5);scene.add(light);
      const secondary=new THREE.DirectionalLight(0xd1ffca,3);secondary.position.set(4,1,3);scene.add(secondary);
      host.appendChild(renderer.domElement);renderer.domElement.setAttribute("aria-hidden","true");
      let texture:InstanceType<typeof THREE.Texture>|undefined;
      let character:InstanceType<typeof THREE.Mesh>|undefined;
      let visible=true;
      const target={x:0,y:0};

      const draw=()=>renderer.render(scene,camera);
      const resize=()=>{const {width,height}=host.getBoundingClientRect();renderer.setSize(width,height);camera.aspect=width/Math.max(1,height);camera.position.z=width/height<.8?12.5:10.7;camera.updateProjectionMatrix();draw();};
      resize();const observer=new ResizeObserver(resize);observer.observe(host);
      const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});intersection.observe(host);
      const pointer=(event:PointerEvent)=>{const rect=host.getBoundingClientRect();target.x=((event.clientX-rect.left)/rect.width-.5)*.18;target.y=((event.clientY-rect.top)/rect.height-.5)*.08;};
      const leave=()=>{target.x=0;target.y=0;};host.addEventListener("pointermove",pointer);host.addEventListener("pointerleave",leave);
      const animate=(time:number)=>{if(disposed||!visible||document.hidden||!enabledRef.current)return;stage.rotation.y+=(target.x-stage.rotation.y)*.04;stage.rotation.x+=(-target.y-stage.rotation.x)*.04;portal.rotation.z=time*.00006;rim.rotation.z=-time*.00004;if(character)character.position.y=Math.sin(time*.0008)*.045;blocks.forEach((block,i)=>{block.rotation.y=time*.0004+i;block.rotation.x=time*.0003;});pedestal.rotation.y=time*.00003;draw();};
      const sync=()=>{renderer.setAnimationLoop(enabledRef.current?animate:null);draw();};syncRef.current=sync;sync();
      const contextLost=()=>{delete host.dataset.ready;renderer.setAnimationLoop(null);};renderer.domElement.addEventListener("webglcontextlost",contextLost);
      cleanup=()=>{renderer.setAnimationLoop(null);observer.disconnect();intersection.disconnect();syncRef.current=()=>{};host.removeEventListener("pointermove",pointer);host.removeEventListener("pointerleave",leave);renderer.domElement.removeEventListener("webglcontextlost",contextLost);geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());texture?.dispose();renderer.dispose();renderer.domElement.remove();delete host.dataset.ready;};
      try {
        const loaded=await new THREE.TextureLoader().loadAsync("/assets/landing/gaming/champion.webp");
        if(disposed){loaded.dispose();return;}
        texture=loaded;texture.colorSpace=THREE.SRGBColorSpace;
        const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.04,toneMapped:false});materials.push(material);
        character=add(new THREE.PlaneGeometry(3.65,5.48),material,0,.08,.25);
        draw();host.dataset.ready="true";
      } catch { renderer.setAnimationLoop(null); }
    }).catch(()=>{});
    return ()=>{disposed=true;cleanup?.();};
  },[]);
  return <div className="gaming-scene-wrap"><div className="gaming-scene" ref={mount} role="img" aria-label="Esports character in a live three-dimensional mint-lit arena"><Image className="scene-fallback" src="/assets/landing/gaming/champion.webp" alt="" fill sizes="(max-width: 767px) 100vw, 55vw" priority /></div><button type="button" className="scene-control" onClick={()=>setMotionPreference(!enabled)} aria-label={enabled?"Pause all animations":"Enable animations"}>{enabled?<PauseIcon aria-hidden="true"/>:<PlayIcon aria-hidden="true"/>}{enabled?"Pause motion":"Enable animations"}</button><span className="scene-caption">PLAY / CREATE / COMPETE</span></div>;
}
