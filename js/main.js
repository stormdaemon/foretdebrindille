import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Player } from './player.js';
import { World } from './world.js';
import { LightingSystem } from './lighting.js';
import { InteractionSystem } from './interactions.js';
import { UIManager } from './ui.js';
import { AudioManager } from './audio.js';
import { HorrorSystem } from './horror.js';
import { CinematicSystem } from './cinematic.js';
import { NOTES } from './data/notes.js';

// ── Vignette + Horror Post-Processing Shader ────────────

const HorrorShader = {
  uniforms: {
    tDiffuse: { value: null },
    vignetteStrength: { value: 1.3 },
    fear: { value: 0.0 },
    time: { value: 0.0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float vignetteStrength;
    uniform float fear;
    uniform float time;
    varying vec2 vUv;

    void main() {
      vec2 uv = vUv;

      // Subtle distortion at high fear
      if (fear > 0.3) {
        float distort = fear * 0.003;
        uv.x += sin(uv.y * 20.0 + time * 3.0) * distort;
        uv.y += cos(uv.x * 20.0 + time * 2.0) * distort;
      }

      vec4 color = texture2D(tDiffuse, uv);

      // Vignette
      float dist = distance(vUv, vec2(0.5));
      float vignette = 1.0 - dist * vignetteStrength;
      vignette = clamp(vignette, 0.0, 1.0);
      color.rgb *= vignette;

      // Desaturation (more at higher fear)
      float grey = dot(color.rgb, vec3(0.299, 0.587, 0.114));
      color.rgb = mix(color.rgb, vec3(grey), 0.35 + fear * 0.3);

      // Slight warm tint (candlelight feel)
      color.r *= 1.05;
      color.g *= 0.97;
      color.b *= 0.88;

      // Film grain
      float grain = (fract(sin(dot(vUv * time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.06;
      color.rgb += grain;

      gl_FragColor = color;
    }
  `
};

// ── Game Class ───────────────────────────────────────────

class Game {
  constructor() {
    // Three.js core
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x010101);
    this.scene.fog = new THREE.FogExp2(0x020202, 0.045);

    this.camera = new THREE.PerspectiveCamera(
      72, window.innerWidth / window.innerHeight, 0.1, 50
    );
    this.camera.position.set(0, 1.7, 17);

    this.renderer = new THREE.WebGLRenderer({
      canvas: document.getElementById('game-canvas'),
      antialias: true
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.6;

    this.clock = new THREE.Clock();

    // Game state
    this.state = 'menu'; // menu | cinematic | continue | playing | paused | reading | ending
    this.notesFound = [];
    this.totalNotes = 8;
    this.currentRoom = 'exterior';
    this.fear = 0;
    this.gameTime = 0;
    this.battery = 100;
    this.notesData = NOTES;

    // Controls
    this.controls = new PointerLockControls(this.camera, document.body);

    // Systems (order matters - world first since others may reference it)
    this.world = new World(this);
    this.player = new Player(this);
    this.lighting = new LightingSystem(this);
    this.interactions = new InteractionSystem(this);
    this.ui = new UIManager(this);
    this.audio = new AudioManager(this);
    this.horror = new HorrorSystem(this);
    this.cinematic = new CinematicSystem(this);

    // Post-processing
    this._setupPostProcessing();

    // Events
    this._bindEvents();

    console.log('[La Cabane de Brindille] Game initialized');
  }

  _setupPostProcessing() {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.horrorPass = new ShaderPass(HorrorShader);
    this.composer.addPass(this.horrorPass);
  }

  _bindEvents() {
    window.addEventListener('resize', () => this._onResize());

    this.controls.addEventListener('lock', () => {
      if (this.state === 'continue') {
        this.state = 'playing';
        this.cinematic.hide();
        this.ui.hideContinue();
        this.ui.showHUD();
        this.audio.startAmbient();
        // Guide the player toward the cabin
        setTimeout(() => {
          this.ui.showHint('La cabane est devant vous... Avancez vers la lumiere.');
        }, 2000);
      } else if (this.state === 'menu') {
        // Fallback direct start
        this.state = 'playing';
        this.ui.hideMenu();
        this.ui.showHUD();
        this.audio.init().then(() => this.audio.startAmbient());
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.ui.hidePause();
      }
    });

    this.controls.addEventListener('unlock', () => {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.ui.showPause();
      }
    });
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
  }

  // ── Cinematic Flow ────────────────────────────────────

  startCinematic() {
    this.state = 'cinematic';
    this.ui.hideMenu();
    this.audio.init().then(() => {
      this.cinematic.start();
    });
  }

  startGame() {
    // Position player in exterior, facing the cabin (north = -Z)
    this.camera.position.set(0, 1.7, 17);
    this.camera.rotation.set(0, 0, 0);
    this.state = 'continue';
    this.controls.lock();
  }

  start() {
    this.controls.lock();
  }

  collectNote(noteId) {
    if (this.notesFound.includes(noteId)) return;

    this.notesFound.push(noteId);
    const note = this.notesData.find(n => n.id === noteId);

    if (note) {
      this.state = 'reading';
      this.controls.unlock();
      this.ui.showNote(note);
      this.audio.playNotePickup();

      // Increase fear with each note
      this.fear = Math.min(100, this.fear + 12);

      // Trigger horror event for this note number
      this.horror.onNoteCollected(this.notesFound.length);
    }

    this.ui.updateNotesCounter(this.notesFound.length);
  }

  triggerEnding(type) {
    this.state = 'ending';
    this.controls.unlock();
    this.audio.stopAmbient();
    this.ui.showEnding(type);
  }

  // ── Main Game Loop ─────────────────────────────────────

  animate() {
    requestAnimationFrame(() => this.animate());
    const delta = Math.min(this.clock.getDelta(), 0.1);

    if (this.state === 'cinematic') {
      this.cinematic.update(delta);
      // Still update rain during cinematic
      this.world.update(delta);
    }

    if (this.state === 'playing') {
      this.gameTime += delta;
      this.player.update(delta);
      this.lighting.update(delta);
      this.interactions.update();
      this.world.update(delta);
      this.audio.update(delta);
      this.horror.update(delta);

      // Gradual fear increase over time
      this.fear = Math.min(100, this.fear + delta * 0.3);

      // Update fog density based on room
      const room = this.currentRoom;
      let targetFog = 0.045;
      if (room === 'couloir') targetFog = 0.06;
      else if (room === 'sous_sol') targetFog = 0.07;
      else if (room === 'piece_cachee') targetFog = 0.08;
      else if (room === 'serre') targetFog = 0.055;
      else if (room === 'exterior') targetFog = 0.035;
      this.scene.fog.density += (targetFog - this.scene.fog.density) * delta * 2;
    }

    // Update post-processing uniforms
    this.horrorPass.uniforms.fear.value = this.fear / 100;
    this.horrorPass.uniforms.time.value = this.gameTime || 0;

    // Render
    this.composer.render();
  }
}

// ── Start ────────────────────────────────────────────────

const game = new Game();
game.animate();
