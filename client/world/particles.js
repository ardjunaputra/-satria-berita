import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export class ExhaustTrail {
  constructor(scene, sourceFn) {
    this.scene = scene;
    this.sourceFn = sourceFn;
    this.particles = [];
    this.material = new THREE.PointsMaterial({ color: 0x99ddff, size: 0.2, transparent: true, opacity: 0.7 });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([], 3));
    this.points = new THREE.Points(g, this.material);
    this.scene.add(this.points);
  }

  update(dt) {
    // spawn
    const src = this.sourceFn();
    for (let i = 0; i < 3; i++) {
      this.particles.push({ x: src.x + (Math.random()-0.5)*0.2, y: src.y + (Math.random()-0.5)*0.2, z: src.z + (Math.random()-0.5)*0.2, life: 1 });
    }
    // integrate
    for (let p of this.particles) { p.z -= dt * 5; p.life -= dt; }
    this.particles = this.particles.filter(p => p.life > 0);
    const pos = new Float32Array(this.particles.length * 3);
    for (let i=0;i<this.particles.length;i++){ const p=this.particles[i]; pos[i*3]=p.x; pos[i*3+1]=p.y; pos[i*3+2]=p.z; }
    this.points.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.points.geometry.computeBoundingSphere();
  }
}

export class Explosion {
  constructor(scene, position) {
    this.scene = scene;
    this.life = 0.4;
    const geo = new THREE.SphereGeometry(0.2, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffaa33, transparent: true, opacity: 0.9 });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.copy(position);
    this.scene.add(this.mesh);
  }
  update(dt) {
    this.life -= dt;
    const s = 1 + (0.8 - this.life) * 4;
    this.mesh.scale.setScalar(s);
    this.mesh.material.opacity = Math.max(0, this.life * 2.2);
    if (this.life <= 0) {
      this.scene.remove(this.mesh);
      return false;
    }
    return true;
  }
}
