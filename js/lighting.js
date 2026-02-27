import * as THREE from 'three';

export class LightingSystem {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.camera = game.camera;
    this.time = 0;
    this.flashlightOn = true;

    // Very dim ambient - the cabin is DARK
    this.ambient = new THREE.AmbientLight(0x0a0a15, 0.08);
    this.scene.add(this.ambient);

    // Flashlight (SpotLight attached to camera)
    this.flashlight = new THREE.SpotLight(0xffeedd, 5, 25, Math.PI / 4.5, 0.35, 1.2);
    this.flashlight.castShadow = true;
    this.flashlight.shadow.mapSize.width = 1024;
    this.flashlight.shadow.mapSize.height = 1024;
    this.flashlight.shadow.camera.near = 0.1;
    this.flashlight.shadow.camera.far = 18;
    this.flashlight.shadow.bias = -0.002;

    // Position flashlight slightly to the right (held in hand)
    this.flashlight.position.set(0.3, -0.15, -0.3);
    this.flashlight.target.position.set(0, -0.1, -5);

    this.camera.add(this.flashlight);
    this.camera.add(this.flashlight.target);
    this.scene.add(this.camera);

    // Fireplace glow in salon
    this.fireplaceLight = new THREE.PointLight(0xff5500, 0.4, 6, 2);
    this.fireplaceLight.position.set(-2.5, 0.5, -2.8);
    this.scene.add(this.fireplaceLight);

    // Faint eerie glow in sous-sol ritual circle (updated position)
    this.ritualLight = new THREE.PointLight(0x660000, 0.2, 4, 2);
    this.ritualLight.position.set(-6, 0.3, 5.75);
    this.scene.add(this.ritualLight);

    // Serre - faint green glow (bioluminescence)
    this.serreLight = new THREE.PointLight(0x003300, 0.3, 5, 2);
    this.serreLight.position.set(-11, 1, 0);
    this.scene.add(this.serreLight);

    // Update UI indicator
    this._updateIndicator();
  }

  toggleFlashlight() {
    // Can't turn on if battery is dead
    if (!this.flashlightOn && this.game.battery <= 0) {
      this.game.ui.showHint('La batterie est epuisee...');
      return;
    }

    this.flashlightOn = !this.flashlightOn;
    this.flashlight.intensity = this.flashlightOn ? 5 : 0;
    this._updateIndicator();
    this.game.audio.playFlashlightToggle();
  }

  forceOff() {
    this.flashlightOn = false;
    this.flashlight.intensity = 0;
    this._updateIndicator();
  }

  _updateIndicator() {
    const el = document.getElementById('flashlight-indicator');
    if (el) el.textContent = `Lampe: ${this.flashlightOn ? 'ON' : 'OFF'}`;
  }

  update(delta) {
    this.time += delta;

    // Fireplace flicker
    this.fireplaceLight.intensity = 0.35 +
      Math.sin(this.time * 4.7) * 0.08 +
      Math.sin(this.time * 8.3) * 0.05 +
      Math.random() * 0.03;

    // Ritual circle pulse
    this.ritualLight.intensity = 0.15 + Math.sin(this.time * 1.5) * 0.1;

    // Serre bioluminescence pulse
    this.serreLight.intensity = 0.2 + Math.sin(this.time * 0.8) * 0.1;

    // Flashlight with battery and fear effects
    if (this.flashlightOn) {
      const battery = this.game.battery;
      const batteryFactor = battery > 20 ? 1.0 : battery / 20;
      let intensity = 5 * batteryFactor;

      // Flicker at low battery
      if (battery < 15 && battery > 0) {
        if (Math.random() < 0.03) {
          intensity *= 0.2;
        }
      }

      // Flicker at high fear
      const fear = this.game.fear || 0;
      if (fear > 30) {
        const flicker = Math.random() < (fear / 500) ? 0.5 : 0;
        intensity -= flicker;
      }

      this.flashlight.intensity = intensity;
    }

    // Adjust ambient based on current room
    const room = this.game.currentRoom;
    if (room === 'sous_sol' || room === 'piece_cachee') {
      this.ambient.intensity += (0.02 - this.ambient.intensity) * delta * 2;
    } else if (room === 'serre') {
      this.ambient.intensity += (0.04 - this.ambient.intensity) * delta * 2;
    } else if (room === 'exterior') {
      this.ambient.intensity += (0.12 - this.ambient.intensity) * delta * 2;
    } else {
      this.ambient.intensity += (0.08 - this.ambient.intensity) * delta * 2;
    }
  }
}
