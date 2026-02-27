import * as THREE from 'three';

// Predefined ghost spawn positions per room (updated for new layout)
const GHOST_SPAWNS = {
  salon:        [{ x: 2.5, z: -2.5 }, { x: -2.5, z: 2.5 }],
  cuisine:      [{ x: -7, z: 1.5 }, { x: -5, z: -1.5 }],
  chambre:      [{ x: 1.5, z: -7 }, { x: -1.5, z: -5.5 }],
  couloir:      [{ x: 15, z: 0 }, { x: 7, z: 0 }, { x: 11, z: 0 }],
  sdb:          [{ x: 21, z: 0.5 }],
  sous_sol:     [{ x: -8, z: 7 }, { x: -4, z: 4.5 }],
  grenier:      [{ x: -1, z: -12 }, { x: 1, z: -10 }],
  serre:        [{ x: -12, z: 1 }, { x: -10, z: -1 }],
  piece_cachee: [{ x: -1.5, z: 6.5 }],
  exterior:     [{ x: -5, z: 14 }, { x: 5, z: 12 }, { x: 0, z: 18 }]
};

export class HorrorSystem {
  constructor(game) {
    this.game = game;
    this.intensity = 0; // Increases with each note found (0-8)
    this.time = 0;

    // Ghost
    this.ghost = null;
    this.ghostVisible = false;
    this.ghostFadeTimer = 0;
    this.ghostFadeDuration = 0;

    // Timers
    this.eventTimer = 0;
    this.nextEventTime = 20;
    this.jumpscareActive = false;
    this.blackoutActive = false;

    this._createGhost();
    this._createJumpscareDOM();
  }

  // ── Ghost mesh ─────────────────────────────────────────

  _createGhost() {
    const group = new THREE.Group();

    const ghostMat = new THREE.MeshBasicMaterial({
      color: 0x050505,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });

    // Body - tall dark shape
    const bodyGeo = new THREE.CylinderGeometry(0.12, 0.45, 2.2, 8);
    const body = new THREE.Mesh(bodyGeo, ghostMat.clone());
    body.position.y = 1.1;
    group.add(body);

    // Head
    const headGeo = new THREE.SphereGeometry(0.22, 8, 8);
    const head = new THREE.Mesh(headGeo, ghostMat.clone());
    head.position.y = 2.3;
    group.add(head);

    // Eyes - red glow
    const eyeMat = new THREE.MeshBasicMaterial({
      color: 0xff0000,
      transparent: true,
      opacity: 0
    });
    const eyeGeo = new THREE.SphereGeometry(0.035, 6, 6);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat.clone());
    leftEye.position.set(-0.08, 2.35, 0.18);
    group.add(leftEye);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat.clone());
    rightEye.position.set(0.08, 2.35, 0.18);
    group.add(rightEye);

    // Point light for eerie red glow around ghost
    const glow = new THREE.PointLight(0xff0000, 0, 3, 2);
    glow.position.set(0, 1.5, 0);
    group.add(glow);

    group.visible = false;
    this.game.scene.add(group);

    this.ghost = group;
    this.ghostBodyMats = [body.material, head.material];
    this.ghostEyeMats = [leftEye.material, rightEye.material];
    this.ghostGlow = glow;
  }

  // ── Jumpscare DOM ──────────────────────────────────────

  _createJumpscareDOM() {
    const el = document.createElement('div');
    el.id = 'jumpscare-overlay';
    el.classList.add('hidden');
    el.innerHTML = '<div class="jumpscare-face"></div>';
    document.body.appendChild(el);
    this.jumpscareEl = el;
  }

  // ── Note event triggers ────────────────────────────────

  onNoteCollected(noteNumber) {
    this.intensity = noteNumber;

    // Reduce time between random events as intensity grows
    this.nextEventTime = Math.max(8, 30 - noteNumber * 3);

    // Each note triggers a scripted event after a short delay
    const delay = 1200 + Math.random() * 800;

    switch (noteNumber) {
      case 1:
        setTimeout(() => this._flickerLights(1.5), delay);
        break;
      case 2:
        setTimeout(() => {
          this.game.audio._oneShot('door', 0.5);
          this._screenShake(0.5);
        }, delay);
        break;
      case 3:
        setTimeout(() => this._spawnGhostFar(5), delay);
        break;
      case 4:
        setTimeout(() => {
          this._jumpscare(0.5);
        }, delay);
        break;
      case 5:
        setTimeout(() => {
          this._flickerLights(1);
          setTimeout(() => this._spawnGhostFar(3.5), 1200);
        }, delay);
        break;
      case 6:
        setTimeout(() => {
          this._blackout(2.5);
          setTimeout(() => {
            this.game.audio.playStinger();
            this._screenShake(0.6);
          }, 2600);
        }, delay);
        break;
      case 7:
        setTimeout(() => {
          this._jumpscare(0.4);
          setTimeout(() => {
            this._spawnGhostClose();
          }, 800);
        }, delay);
        break;
      case 8:
        // Grand finale
        setTimeout(() => this._finalEvent(), delay);
        break;
    }
  }

  // ── Scare effects ──────────────────────────────────────

  _flickerLights(duration) {
    if (this.blackoutActive) return;
    const fl = this.game.lighting.flashlight;
    const orig = fl.intensity;
    let elapsed = 0;

    const tick = () => {
      if (elapsed >= duration) { fl.intensity = orig; return; }
      fl.intensity = Math.random() > 0.4 ? orig : orig * 0.1;
      elapsed += 0.08;
      setTimeout(tick, 60 + Math.random() * 60);
    };
    tick();
  }

  _screenShake(duration) {
    const cam = this.game.camera;
    let elapsed = 0;

    const tick = () => {
      if (elapsed >= duration) { cam.rotation.z = 0; return; }
      const strength = 0.025 * (1 - elapsed / duration);
      cam.rotation.z = (Math.random() - 0.5) * strength;
      elapsed += 0.016;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  _jumpscare(duration) {
    if (this.jumpscareActive) return;
    this.jumpscareActive = true;

    this.jumpscareEl.classList.remove('hidden');
    this.game.audio.playStinger();
    this._screenShake(duration);

    setTimeout(() => {
      this.jumpscareEl.classList.add('hidden');
      this.jumpscareActive = false;
    }, duration * 1000);
  }

  _blackout(duration) {
    this.blackoutActive = true;
    const fl = this.game.lighting.flashlight;
    const amb = this.game.lighting.ambient;
    const origF = fl.intensity;
    const origA = amb.intensity;

    fl.intensity = 0;
    amb.intensity = 0;

    // Play creepy sounds during blackout
    this.game.audio._oneShot('vibration', 0.25);

    setTimeout(() => {
      fl.intensity = origF;
      amb.intensity = origA;
      this.blackoutActive = false;
    }, duration * 1000);
  }

  _spawnGhostFar(distance) {
    const cam = this.game.camera;
    const dir = new THREE.Vector3();
    cam.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();

    const pos = new THREE.Vector3(
      cam.position.x + dir.x * distance,
      0,
      cam.position.z + dir.z * distance
    );

    this._showGhost(pos, 4);
  }

  _spawnGhostClose() {
    // Spawn ghost in a nearby room
    const room = this.game.currentRoom;
    const spawns = GHOST_SPAWNS[room];
    if (!spawns || spawns.length === 0) return;

    const spawn = spawns[Math.floor(Math.random() * spawns.length)];
    this._showGhost(new THREE.Vector3(spawn.x, 0, spawn.z), 5);
  }

  _spawnGhostInAdjacentRoom() {
    // Find a spawn point NOT in the current room
    const currentRoom = this.game.currentRoom;
    const otherRooms = Object.keys(GHOST_SPAWNS).filter(r => r !== currentRoom);
    if (otherRooms.length === 0) return;

    const room = otherRooms[Math.floor(Math.random() * otherRooms.length)];
    const spawns = GHOST_SPAWNS[room];
    if (!spawns || spawns.length === 0) return;

    const spawn = spawns[Math.floor(Math.random() * spawns.length)];
    this._showGhost(new THREE.Vector3(spawn.x, 0, spawn.z), 3 + Math.random() * 3);
  }

  _showGhost(position, duration) {
    this.ghost.position.copy(position);
    this.ghost.visible = true;
    this.ghostVisible = true;
    this.ghostFadeTimer = 0;
    this.ghostFadeDuration = duration;

    // Set initial opacity
    this._setGhostOpacity(0.7);
    this.ghostGlow.intensity = 0.5;
  }

  _hideGhost() {
    this.ghost.visible = false;
    this.ghostVisible = false;
    this._setGhostOpacity(0);
    this.ghostGlow.intensity = 0;
  }

  _setGhostOpacity(bodyOp) {
    this.ghostBodyMats.forEach(m => { m.opacity = bodyOp; });
    this.ghostEyeMats.forEach(m => { m.opacity = bodyOp * 0.7; });
  }

  _finalEvent() {
    // Note 8 collected - big scare then reveal exit

    // Phase 1: blackout
    this._blackout(2);

    // Phase 2: ghost appears very close
    setTimeout(() => {
      const cam = this.game.camera;
      const dir = new THREE.Vector3();
      cam.getWorldDirection(dir);
      dir.y = 0;
      dir.normalize();
      const pos = new THREE.Vector3(
        cam.position.x + dir.x * 2,
        0,
        cam.position.z + dir.z * 2
      );
      this._showGhost(pos, 2);
    }, 2100);

    // Phase 3: jumpscare
    setTimeout(() => {
      this._jumpscare(0.6);
    }, 3000);

    // Phase 4: reveal exit door
    setTimeout(() => {
      this.game.world.showExitDoor();
      this.game.ui.showHint('Une lumiere apparait dans la piece cachee...');
    }, 4500);
  }

  // ── Update loop ────────────────────────────────────────

  update(delta) {
    if (this.intensity < 1) return;
    this.time += delta;

    // ── Ghost update ──
    if (this.ghostVisible) {
      this.ghostFadeTimer += delta;
      const cam = this.game.camera;

      // Ghost always faces player
      this.ghost.lookAt(cam.position.x, 1.5, cam.position.z);

      // Ghost hovers/bobs
      this.ghost.position.y = Math.sin(this.time * 2) * 0.05;

      // Fade out over time
      const t = this.ghostFadeTimer / this.ghostFadeDuration;
      if (t >= 1) {
        this._hideGhost();
      } else {
        const opacity = 0.7 * (1 - t * t); // Ease out
        this._setGhostOpacity(opacity);
        this.ghostGlow.intensity = 0.5 * (1 - t);
      }

      // Distance check - if player gets too close
      const dx = cam.position.x - this.ghost.position.x;
      const dz = cam.position.z - this.ghost.position.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (this.intensity >= 5) {
        // Ghost slowly drifts toward player
        if (dist > 2) {
          const speed = (0.3 + this.intensity * 0.1) * delta;
          this.ghost.position.x += (dx / dist) * speed;
          this.ghost.position.z += (dz / dist) * speed;
        }
      }

      // Jumpscare if ghost reaches player
      if (dist < 1.2 && this.ghostFadeTimer > 0.5) {
        this._hideGhost();
        this._jumpscare(0.5);
        this.game.fear = Math.min(100, this.game.fear + 15);
      }
    }

    // ── Random events ──
    if (this.intensity >= 2) {
      this.eventTimer += delta;

      if (this.eventTimer >= this.nextEventTime) {
        this.eventTimer = 0;
        this.nextEventTime = Math.max(8, 25 - this.intensity * 2) + Math.random() * 10;
        this._randomEvent();
      }
    }
  }

  _randomEvent() {
    const roll = Math.random();

    if (roll < 0.25 && this.intensity >= 3) {
      // Ghost appearance
      if (Math.random() < 0.5) {
        this._spawnGhostClose();
      } else {
        this._spawnGhostInAdjacentRoom();
      }
    } else if (roll < 0.45) {
      // Flicker lights
      this._flickerLights(0.5 + Math.random() * 1.5);
    } else if (roll < 0.55 && this.intensity >= 4) {
      // Brief screen shake + door slam
      this.game.audio._oneShot('door', 0.3 + Math.random() * 0.2);
      this._screenShake(0.3);
    } else if (roll < 0.65 && this.intensity >= 5) {
      // Quick blackout (0.5s)
      this._blackout(0.5);
    } else if (roll < 0.72 && this.intensity >= 6) {
      // Jumpscare
      this._jumpscare(0.35);
    } else if (roll < 0.85) {
      // Just a stinger sound (tension)
      this.game.audio.playStinger();
    }
    // else: nothing happens (false alarm - also scary)
  }
}
