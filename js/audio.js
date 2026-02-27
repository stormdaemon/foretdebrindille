import * as THREE from 'three';

const SFX = 'assets/sounds/';

export class AudioManager {
  constructor(game) {
    this.game = game;
    this.listener = new THREE.AudioListener();
    game.camera.add(this.listener);

    // Looping sounds (THREE.Audio)
    this.loops = {};
    // One-shot buffers (AudioBuffer)
    this.buffers = {};

    this.loaded = false;
    this.loading = false;

    // Random horror event timer
    this.horrorTimer = 0;
    this.nextHorrorEvent = 6 + Math.random() * 12;
  }

  // ── Init (must be called after user gesture) ───────────

  async init() {
    if (this.loaded || this.loading) return;
    this.loading = true;

    const loader = new THREE.AudioLoader();

    const loadLoop = (name, file, vol) =>
      new Promise(resolve => {
        loader.load(SFX + file, buffer => {
          const audio = new THREE.Audio(this.listener);
          audio.setBuffer(buffer);
          audio.setLoop(true);
          audio.setVolume(vol);
          this.loops[name] = audio;
          resolve();
        }, undefined, () => { console.warn('[audio] Failed:', file); resolve(); });
      });

    const loadBuf = (name, file) =>
      new Promise(resolve => {
        loader.load(SFX + file, buffer => {
          this.buffers[name] = buffer;
          resolve();
        }, undefined, () => { console.warn('[audio] Failed:', file); resolve(); });
      });

    await Promise.all([
      // ── Ambient loops ──
      loadLoop('wind',         'wind.mp3',                      0.20),
      loadLoop('drone',        'dronne_basse_frequence.mp3',    0.10),
      loadLoop('rain',         'rain.mp3',                      0.07),
      loadLoop('murmures',     'murmures.mp3',                  0.00),
      loadLoop('walls_breath', 'walls_breath.mp3',              0.00),
      loadLoop('main_theme',   'main_theme.mp3',                0.12),

      // ── One-shot buffers ──
      loadBuf('steps',     'steps_need_to_be_cut.mp3'),
      loadBuf('paper',     'paper_sound.mp3'),
      loadBuf('light',     'light_sound_need_to_be_cutted.mp3'),
      loadBuf('door',      'door.mp3'),
      loadBuf('serrure',   'serrure.mp3'),
      loadBuf('stinger1',  'stinger_1.mp3'),
      loadBuf('stinger2',  'stinger_2.mp3'),
      loadBuf('branche',   'branche_qui_craque.mp3'),
      loadBuf('racines',   'racines_qui_poussent.mp3'),
      loadBuf('vibration', 'son_grave_de_vibration.mp3'),
      loadBuf('cracking',  'cracking_wood.mp3'),
    ]);

    this.loaded = true;
    this.loading = false;
    console.log('[audio] All sounds loaded');
  }

  // ── Ambient control ────────────────────────────────────

  startAmbient() {
    this._loopStart('wind');
    this._loopStart('drone');
    this._loopStart('rain');
    this._loopStart('main_theme');
    // murmures & walls_breath start muted, volume set in update()
    this._loopStart('murmures');
    this._loopStart('walls_breath');
  }

  stopAmbient() {
    Object.values(this.loops).forEach(l => {
      if (l.isPlaying) l.stop();
    });
  }

  // ── One-shot sound API ─────────────────────────────────

  playStep() {
    this._oneShot('steps', 0.35, 0.4);
  }

  playNotePickup() {
    this._oneShot('paper', 0.40);
  }

  playFlashlightToggle() {
    this._oneShot('light', 0.25, 0.25);
  }

  playDoor() {
    this._oneShot('door', 0.35);
  }

  playStinger() {
    const name = Math.random() < 0.5 ? 'stinger1' : 'stinger2';
    this._oneShot(name, 0.35);
  }

  // ── Internal helpers ───────────────────────────────────

  _loopStart(name) {
    const l = this.loops[name];
    if (l && !l.isPlaying) {
      try { l.play(); } catch (e) { /* already playing */ }
    }
  }

  _loopStop(name) {
    const l = this.loops[name];
    if (l && l.isPlaying) l.stop();
  }

  _loopVol(name, vol) {
    const l = this.loops[name];
    if (l) l.setVolume(vol);
  }

  /**
   * Play a one-shot sound from a loaded AudioBuffer.
   * @param {string} name   - buffer key
   * @param {number} volume - 0..1
   * @param {number} [duration] - seconds (null = full buffer)
   */
  _oneShot(name, volume = 0.3, duration = null) {
    const buffer = this.buffers[name];
    if (!buffer) return;

    const ctx = this.listener.context;
    const source = ctx.createBufferSource();
    source.buffer = buffer;

    const gain = ctx.createGain();
    gain.gain.value = volume;

    source.connect(gain);
    gain.connect(ctx.destination);

    if (duration) {
      source.start(0, 0, duration);
    } else {
      source.start(0);
    }
  }

  // ── Per-frame update ───────────────────────────────────

  update(delta) {
    if (!this.loaded) return;

    const room = this.game.currentRoom;

    // ── Adjust loop volumes per room ──

    // Murmures: sous-sol & piece cachee
    const murmVol = (room === 'sous_sol' || room === 'piece_cachee') ? 0.14 :
                    (room === 'couloir') ? 0.05 : 0.0;
    this._loopVol('murmures', murmVol);

    // Walls breathing: couloir, serre, sous-sol
    const breathVol = (room === 'couloir' || room === 'serre') ? 0.10 :
                      (room === 'sous_sol') ? 0.06 : 0.0;
    this._loopVol('walls_breath', breathVol);

    // Drone: louder in scary rooms, silent outside
    const droneVol = (room === 'exterior') ? 0.03 :
                     (room === 'sous_sol' || room === 'piece_cachee') ? 0.20 :
                     (room === 'couloir') ? 0.16 :
                     (room === 'serre') ? 0.14 : 0.10;
    this._loopVol('drone', droneVol);

    // Wind: loud outside, quieter deep inside
    const windVol = (room === 'exterior') ? 0.30 :
                    (room === 'salon' || room === 'cuisine' || room === 'chambre') ? 0.20 :
                    (room === 'serre') ? 0.12 : 0.06;
    this._loopVol('wind', windVol);

    // Rain: loud outside, fading inside
    const rainVol = (room === 'exterior') ? 0.20 :
                    (room === 'salon' || room === 'cuisine') ? 0.07 :
                    (room === 'serre') ? 0.05 : 0.02;
    this._loopVol('rain', rainVol);

    // Main theme: subtle, quieter in scary rooms
    const themeVol = (room === 'sous_sol' || room === 'piece_cachee') ? 0.05 :
                     (room === 'couloir') ? 0.07 :
                     (room === 'exterior') ? 0.10 : 0.12;
    this._loopVol('main_theme', themeVol);

    // ── Random horror sounds ──

    this.horrorTimer += delta;
    if (this.horrorTimer >= this.nextHorrorEvent) {
      this.horrorTimer = 0;
      this.nextHorrorEvent = 8 + Math.random() * 18;
      this._randomHorrorSound(room);
    }
  }

  _randomHorrorSound(room) {
    const pool = ['branche', 'cracking'];

    if (room === 'sous_sol' || room === 'piece_cachee' || room === 'serre') {
      pool.push('racines', 'vibration');
    }
    if (room === 'couloir') {
      pool.push('vibration');
    }
    if (room === 'exterior') {
      pool.push('branche', 'branche'); // More branch sounds outside
    }

    const pick = pool[Math.floor(Math.random() * pool.length)];
    this._oneShot(pick, 0.12 + Math.random() * 0.12);
  }
}
