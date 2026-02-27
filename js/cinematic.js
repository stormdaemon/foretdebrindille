import * as THREE from 'three';

export class CinematicSystem {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.elapsed = 0;
    this.duration = 20;

    this.textPhases = [
      { start: 1.5, end: 5.5, text: "La foret de Brindille." },
      { start: 6, end: 10.5, text: "Ils disent que les arbres bougent quand on ne les regarde pas." },
      { start: 11, end: 15.5, text: "Que la cabane grandit dans le noir." },
      { start: 16, end: 19, text: "Vous n'auriez pas du vous perdre ici." }
    ];

    this.overlay = document.getElementById('cinematic-overlay');
    this.textEl = document.getElementById('cinematic-text');
    this.fadeEl = document.getElementById('cinematic-fade');
  }

  start() {
    this.active = true;
    this.elapsed = 0;
    this.overlay.classList.remove('hidden');
    this.fadeEl.style.opacity = 0;
    this.textEl.style.opacity = 0;

    const cam = this.game.camera;
    cam.position.set(2, 4, 19);
    cam.lookAt(0, 2, 10);

    // Start ambient sounds for cinematic
    this.game.audio._loopStart('main_theme');
    this.game.audio._loopStart('rain');
    this.game.audio._loopVol('rain', 0.15);
    this.game.audio._loopStart('wind');
    this.game.audio._loopVol('wind', 0.25);
  }

  update(delta) {
    if (!this.active) return;
    this.elapsed += delta;

    const t = Math.min(this.elapsed / this.duration, 1);
    const cam = this.game.camera;

    // Smooth easing
    const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    // Camera path through the forest
    cam.position.x = Math.sin(t * Math.PI * 1.3) * 2;
    cam.position.y = 4 - ease * 2.2;
    cam.position.z = 19 - ease * 12;

    // Look ahead toward cabin
    cam.lookAt(
      Math.sin(t * Math.PI * 0.5) * 0.5,
      1.5 - ease * 0.3,
      cam.position.z - 7
    );

    // Update text
    this._updateText();

    // Fade to black in last 2.5s
    if (this.elapsed > this.duration - 2.5) {
      const fadeT = (this.elapsed - (this.duration - 2.5)) / 2.5;
      this.fadeEl.style.opacity = Math.min(fadeT, 1);
    }

    // End
    if (this.elapsed >= this.duration) {
      this.end();
    }
  }

  _updateText() {
    const phase = this.textPhases.find(p =>
      this.elapsed >= p.start && this.elapsed < p.end
    );

    if (phase && phase.text) {
      this.textEl.textContent = phase.text;
      const phaseDur = phase.end - phase.start;
      const phaseT = (this.elapsed - phase.start) / phaseDur;

      if (phaseT < 0.15) {
        this.textEl.style.opacity = phaseT / 0.15;
      } else if (phaseT > 0.85) {
        this.textEl.style.opacity = (1 - phaseT) / 0.15;
      } else {
        this.textEl.style.opacity = 1;
      }
    } else {
      this.textEl.style.opacity = 0;
    }
  }

  end() {
    this.active = false;
    this.fadeEl.style.opacity = 1;
    this.textEl.style.opacity = 0;
    this.game.state = 'continue';
    this.game.ui.showContinueScreen();
  }

  hide() {
    this.overlay.classList.add('hidden');
  }
}
