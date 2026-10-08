import fs from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
// Node adapter for the exporter's binary Blob conversion.
globalThis.FileReader = class { readAsArrayBuffer(blob) { blob.arrayBuffer().then(buffer=>{this.result=buffer;this.onloadend?.();}); } };
const scene=new THREE.Scene();scene.name='INFIRALS arena stage';
const black=new THREE.MeshStandardMaterial({color:0x252926,metalness:.65,roughness:.3});
const mint=new THREE.MeshStandardMaterial({color:0xd1ffca,emissive:0x80d98c,emissiveIntensity:.5,metalness:.25,roughness:.3});
function mesh(name,geometry,material,position,rotation=[0,0,0]) { const object=new THREE.Mesh(geometry,material);object.name=name;object.position.set(...position);object.rotation.set(...rotation);scene.add(object); }
mesh('Mint portal',new THREE.TorusGeometry(2.65,.065,16,120),mint,[0,.1,-.7],[0,.28,0]);
mesh('Outer frame',new THREE.TorusGeometry(2.85,.022,12,120),black,[0,.1,-.8],[0,.28,0]);
mesh('Character podium',new THREE.CylinderGeometry(1.65,1.85,.22,80),black,[0,-2.75,0]);
mesh('Podium light',new THREE.TorusGeometry(1.67,.025,12,90),mint,[0,-2.63,0],[Math.PI/2,0,0]);
const output=await new GLTFExporter().parseAsync(scene,{binary:true});
await fs.writeFile('public/assets/landing/gaming/arena-stage.glb',Buffer.from(output));
console.log('Exported reusable arena-stage.glb');
scene.traverse(object=>{if(object.isMesh)object.geometry.dispose();});black.dispose();mint.dispose();
