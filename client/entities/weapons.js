import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { Explosion } from '../world/particles.js';

export class Weapons {
  constructor(scene, owner) {
    this.scene = scene;
    this.owner = owner;
    this.projectiles = [];
    this.cooldown = 0;
    this.primaryName = 'Cannon';
    this.net = owner.net;
    this.audio = null;
  }

  getActiveWeaponName(){ return this.primaryName; }

  setAudio(audio){ this.audio = audio; }

  firePrimary(origin, forward, ownerVelocity) {
    if (this.cooldown > 0) return;
    this.cooldown = 0.08; // 12.5 rps
    const speed = 220;
    const vel = forward.clone().multiplyScalar(speed).add(ownerVelocity);
    const geom = new THREE.SphereGeometry(0.05, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(origin).add(forward.clone().multiplyScalar(3));
    this.scene.add(mesh);
    this.projectiles.push({ mesh, vel, life: 3 });
    if (this.audio) this.audio.pulseFire();
  }

  update(dt) {
    if (this.cooldown > 0) this.cooldown -= dt;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.mesh.position.addScaledVector(p.vel, dt);
      p.life -= dt;
      // rudimentary hit detection vs latest server snapshot
      if (!p.hit && this.net && this.net.lastWorld && Array.isArray(this.net.lastWorld.players)) {
        const myId = this.net.lastWorld.you;
        for (const remote of this.net.lastWorld.players) {
          if (remote.id === myId) continue;
          const rp = remote.pose && remote.pose.p ? remote.pose.p : null;
          if (!rp) continue;
          const dx = p.mesh.position.x - rp[0];
          const dy = p.mesh.position.y - rp[1];
          const dz = p.mesh.position.z - rp[2];
          const d2 = dx*dx + dy*dy + dz*dz;
          if (d2 < 1.0) {
            this.net.send('hit', { targetId: remote.id, damage: 12 });
            // client-side explosion fx
            new Explosion(this.scene, p.mesh.position.clone());
            p.hit = true; p.life = 0;
            break;
          }
        }
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }
}
