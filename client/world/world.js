import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { Sky } from 'https://unpkg.com/three@0.160.0/examples/jsm/objects/Sky.js';

export class GameWorld {
  constructor(scene, renderer) {
    this.scene = scene;
    this.renderer = renderer;
    this._initLights();
    this._initSky();
    this._initGround();
    this.timeOfDay = 0.3; // 0..1
    this.weather = { cloudiness: 0.2, fog: 0.0 };
  }

  _initLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x404040, 0.7);
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 0.8);
    this.sun.position.set(1000, 1000, 0);
    this.sun.castShadow = true;
    this.scene.add(this.sun);
  }

  _initSky() {
    this.sky = new Sky();
    this.sky.scale.setScalar(45000);
    this.scene.add(this.sky);
    this.sunSphere = new THREE.Vector3();
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this._updateSky();
  }

  _initGround() {
    const geo = new THREE.PlaneGeometry(100000, 100000);
    const mat = new THREE.MeshStandardMaterial({ color: 0x223344, roughness: 1.0, metalness: 0.0 });
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  setTimeOfDay01(v) { this.timeOfDay = Math.min(1, Math.max(0, v)); this._updateSky(); }
  setWeatherCloudiness(v) { this.weather.cloudiness = Math.min(1, Math.max(0, v)); }

  _updateSky() {
    const uniforms = this.sky.material.uniforms;
    const elevation = THREE.MathUtils.lerp(0, 90, this.timeOfDay);
    const azimuth = 180;
    uniforms['turbidity'].value = 10;
    uniforms['rayleigh'].value = 2;
    uniforms['mieCoefficient'].value = 0.005;
    uniforms['mieDirectionalG'].value = 0.8;

    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);
    this.sunSphere.setFromSphericalCoords(1, phi, theta);
    this.sky.material.uniforms['sunPosition'].value.copy(this.sunSphere);
    this.sun.position.copy(this.sunSphere).multiplyScalar(10000);
  }

  update(dt, now) {
    // Advance time of day slowly
    this.timeOfDay = (this.timeOfDay + dt * 0.002) % 1;
    this._updateSky();
    // Adjust fog based on cloudiness
    const fogDensity = 0.00002 + this.weather.cloudiness * 0.0001;
    this.scene.fog = new THREE.FogExp2(0x223344, fogDensity);
  }
}
