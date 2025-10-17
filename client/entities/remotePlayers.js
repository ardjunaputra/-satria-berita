import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

export class RemotePlayers {
  constructor(scene) {
    this.scene = scene;
    this.players = new Map(); // id -> { group, last, target }
  }

  _ensure(id) {
    let p = this.players.get(id);
    if (!p) {
      const group = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.ConeGeometry(0.6, 3, 8),
        new THREE.MeshStandardMaterial({ color: 0xff5555, metalness: 0.2, roughness: 0.7 })
      );
      body.rotation.z = Math.PI / 2;
      group.add(body);
      this.scene.add(group);
      p = { group, last: { p: new THREE.Vector3(), q: new THREE.Quaternion() }, target: { p: new THREE.Vector3(), q: new THREE.Quaternion() }, health: 100 };
      this.players.set(id, p);
    }
    return p;
  }

  applySnapshot(snapshot) {
    for (const s of snapshot) {
      const p = this._ensure(s.id);
      p.target.p.set(s.pose.p[0], s.pose.p[1], s.pose.p[2]);
      p.target.q.set(s.pose.q[0], s.pose.q[1], s.pose.q[2], s.pose.q[3]);
      p.health = s.health ?? p.health;
    }
  }

  update(dt) {
    for (const p of this.players.values()) {
      p.group.position.lerp(p.target.p, 0.2);
      p.group.quaternion.slerp(p.target.q, 0.2);
    }
  }

  getTargets() {
    const arr = [];
    for (const [id, p] of this.players.entries()) arr.push({ id, position: p.group.position });
    return arr;
  }
}
