import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { KeyInput } from '../utils/input.js';
import { Weapons } from './weapons.js';
import { ExhaustTrail } from '../world/particles.js';
import { DefaultLoadouts } from './loadouts.js';

export class PlayerController {
  constructor(scene, camera, net) {
    this.scene = scene;
    this.camera = camera;
    this.net = net;

    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.velocity = new THREE.Vector3();
    this.angularVelocity = new THREE.Vector3(); // pitch, yaw, roll rates
    this.throttle01 = 0.5;

    this._buildSimpleAirframe();
    this.input = new KeyInput();
    this.weapons = new Weapons(this.scene, this);
    this.loadout = DefaultLoadouts.interceptor;
    this.exhaust = new ExhaustTrail(this.scene, () => this.group.position.clone().add(new THREE.Vector3(-3,0,0).applyQuaternion(this.group.quaternion)));

    this.cameraMode = 'chase'; // cockpit|chase|orbital
  }

  _buildSimpleAirframe() {
    const fuselage = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.5, 6, 4, 12),
      new THREE.MeshStandardMaterial({ color: 0x8899aa, metalness: 0.3, roughness: 0.6 })
    );
    fuselage.rotation.z = Math.PI / 2;
    this.group.add(fuselage);

    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.2, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x667788 })
    );
    wing.position.y = 0.1;
    this.group.add(wing);

    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.2, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x708090 })
    );
    tail.position.set(-3.2, 0.2, 0);
    this.group.add(tail);
  }

  getHudState() {
    const forward = new THREE.Vector3(1,0,0).applyQuaternion(this.group.quaternion);
    const speed = this.velocity.length();
    const altitude = this.group.position.y;
    const heading = Math.atan2(forward.z, forward.x) * 180 / Math.PI;
    let health = 100; let team = 'A';
    if (this.net && this.net.lastWorld) {
      const me = this.net.lastWorld.players?.find(p => p.id === this.net.lastWorld.you);
      if (me) { health = me.health ?? health; team = me.team ?? team; }
    }
    return {
      speed, altitude, heading,
      health, team, weapon: this.weapons.getActiveWeaponName(), throttle: this.throttle01,
    };
  }

  _updateCamera() {
    const forward = new THREE.Vector3(1,0,0).applyQuaternion(this.group.quaternion);
    if (this.cameraMode === 'chase') {
      const target = this.group.position.clone()
        .add(new THREE.Vector3().copy(forward).multiplyScalar(-10))
        .add(new THREE.Vector3(0, 3, 0));
      this.camera.position.lerp(target, 0.1);
      const lookAt = this.group.position.clone().add(forward.multiplyScalar(20));
      this.camera.lookAt(lookAt);
    } else if (this.cameraMode === 'cockpit') {
      const target = this.group.position.clone().add(new THREE.Vector3(1.5, 0.6, 0));
      this.camera.position.lerp(target, 0.3);
      const lookAt = this.group.position.clone().add(forward.multiplyScalar(50));
      this.camera.lookAt(lookAt);
    } else if (this.cameraMode === 'orbital') {
      const r = 20; const t = performance.now() * 0.0004;
      const target = this.group.position.clone().add(new THREE.Vector3(Math.cos(t)*r, 6, Math.sin(t)*r));
      this.camera.position.lerp(target, 0.08);
      this.camera.lookAt(this.group.position);
    }
  }

  update(dt) {
    // Input
    let pitchInput = (this.input.key('ArrowUp') ? 1 : 0) + (this.input.key('KeyW') ? 1 : 0) - ((this.input.key('ArrowDown') || this.input.key('KeyS')) ? 1 : 0);
    let yawInput = (this.input.key('ArrowLeft') ? 1 : 0) - (this.input.key('ArrowRight') ? 1 : 0);
    let rollInput = (this.input.key('KeyA') ? 1 : 0) - (this.input.key('KeyD') ? 1 : 0);
    let throttleInput = (this.input.key('ShiftLeft') || this.input.key('ShiftRight')) ? 1 : (this.input.key('ControlLeft') || this.input.key('ControlRight')) ? -1 : 0;
    const pad = this.input.gamepadAxes();
    if (pad) {
      pitchInput += pad.pitch;
      yawInput += pad.yaw;
      rollInput += pad.roll;
      throttleInput += pad.throttleDelta;
    }

    // Throttle management
    this.throttle01 = THREE.MathUtils.clamp(this.throttle01 + throttleInput * dt * 0.5, 0, 1);

    // Simplified flight physics
    const forward = new THREE.Vector3(1,0,0).applyQuaternion(this.group.quaternion);
    const right = new THREE.Vector3(0,0,-1).applyQuaternion(this.group.quaternion);
    const up = new THREE.Vector3(0,1,0).applyQuaternion(this.group.quaternion);

    const maxThrust = 120;
    const thrust = maxThrust * this.throttle01;
    const dragCoeff = 0.04;
    const liftCoeff = 14.0; // simplistic lift proportional to forward speed and angle of attack

    const speed = this.velocity.length();
    const drag = this.velocity.clone().multiplyScalar(-dragCoeff * speed);

    // Controls to angular rates
    const pitchRate = THREE.MathUtils.lerp(-1.5, 1.5, (pitchInput + 1) / 2);
    const yawRate = THREE.MathUtils.lerp(-1.0, 1.0, (yawInput + 1) / 2);
    const rollRate = THREE.MathUtils.lerp(-2.5, 2.5, (rollInput + 1) / 2);

    this.angularVelocity.set(pitchRate, yawRate, rollRate);

    // Integrate orientation
    const q = new THREE.Quaternion().copy(this.group.quaternion);
    const dq = new THREE.Quaternion();
    const axisX = new THREE.Vector3(0,0,1); // pitch about Z in our airplane local frame due to model orientation
    const axisY = new THREE.Vector3(0,1,0);
    const axisZ = new THREE.Vector3(1,0,0);
    dq.setFromAxisAngle(axisX, this.angularVelocity.x * dt);
    q.multiply(dq);
    dq.setFromAxisAngle(axisY, this.angularVelocity.y * dt);
    q.multiply(dq);
    dq.setFromAxisAngle(axisZ, this.angularVelocity.z * dt);
    q.multiply(dq);
    this.group.quaternion.copy(q).normalize();

    // Forces
    const force = new THREE.Vector3();
    force.add(forward.clone().multiplyScalar(thrust));
    // Lift roughly proportional to forward speed and roll/pitch; project up component
    const angleOfAttack = up.dot(new THREE.Vector3(0,1,0));
    const lift = liftCoeff * speed * (1 - Math.abs(angleOfAttack));
    force.add(new THREE.Vector3(0, lift, 0));
    // Gravity
    force.add(new THREE.Vector3(0, -9.81 * 8, 0));
    // Drag
    force.add(drag);

    // Integrate linear motion
    const mass = 10;
    const acc = force.multiplyScalar(1 / mass);
    this.velocity.addScaledVector(acc, dt);
    this.group.position.addScaledVector(this.velocity, dt);

    // Weapon firing
    if (this.input.key('Space')) {
      this.weapons.firePrimary(this.group.position, forward, this.velocity);
    }
    // simple afterburner ability
    if (this.loadout.abilities.afterburner && this.input.key('ShiftLeft')) {
      this.throttle01 = Math.min(1.2, this.throttle01 + dt * 0.6);
    }

    // Networking: expose local pose for client updates
    if (!this._netPoseHooked) {
      this.net.onLocalPose(() => ({
        p: [this.group.position.x, this.group.position.y, this.group.position.z],
        // quaternion in XYZW order
        q: [this.group.quaternion.x, this.group.quaternion.y, this.group.quaternion.z, this.group.quaternion.w],
        v: [this.velocity.x, this.velocity.y, this.velocity.z],
      }));
      this._netPoseHooked = true;
    }

    // Camera
    if (this.input.keyPressed('Digit1')) this.cameraMode = 'cockpit';
    if (this.input.keyPressed('Digit2')) this.cameraMode = 'chase';
    if (this.input.keyPressed('Digit3')) this.cameraMode = 'orbital';
    this._updateCamera();
    this.exhaust.update(dt);
  }
}
