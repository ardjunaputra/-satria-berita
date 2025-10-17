import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://unpkg.com/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { AudioEngine } from '../utils/audio.js';
import { GameWorld } from '../world/world.js';
import { PlayerController } from '../entities/playerController.js';
import { RemotePlayers } from '../entities/remotePlayers.js';
import { Hud } from '../ui/hud.js';
import { LobbyUI } from '../ui/lobby.js';
import { NetClient } from '../net/netClient.js';
import { ReplayRecorder, ReplayPlayer } from '../replay/recorder.js';

export function startGame() {
  const canvas = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 50000);
  camera.position.set(0, 5, 12);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  const world = new GameWorld(scene, renderer);
  const audio = new AudioEngine();

  const net = new NetClient();

  const player = new PlayerController(scene, camera, net);
  player.weapons.setAudio(audio);
  const remotes = new RemotePlayers(scene);
  net.onWorldState((players) => {
    remotes.applySnapshot(players);
  });

  // simple tick to update weapon projectiles and potential net reconciliation later
  function lateUpdate(dt){
    player.weapons.update(dt);
  }

  const hud = new Hud();
  new LobbyUI(net);
  const recorder = new ReplayRecorder();
  let replayPlayer = null;

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    world.update(dt, now);
    player.update(dt);
    remotes.update(dt);
    net.update(dt);
    lateUpdate(dt);
    audio.setEngine(player.throttle01);
    hud.update(player.getHudState(), net.lastWorld);
    recorder.record('hud', player.getHudState());
    if (replayPlayer) replayPlayer.update();

    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
