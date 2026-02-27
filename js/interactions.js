import * as THREE from 'three';
import { DOOR_REQUIREMENTS } from './data/rooms.js';

export class InteractionSystem {
  constructor(game) {
    this.game = game;
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 3.5;
    this.currentTarget = null;
    this.screenCenter = new THREE.Vector2(0, 0);
  }

  update() {
    // Cast ray from camera center forward
    this.raycaster.setFromCamera(this.screenCenter, this.game.camera);

    const intersects = this.raycaster.intersectObjects(this.game.world.interactables);

    if (intersects.length > 0) {
      const target = intersects[0].object;

      if (this.currentTarget !== target) {
        // Unhighlight previous
        if (this.currentTarget) this._unhighlight(this.currentTarget);
        this.currentTarget = target;
        this._highlight(target);
      }

      // Show appropriate prompt
      const data = target.userData;
      if (data.type === 'door') {
        const required = DOOR_REQUIREMENTS[data.doorKey];
        const hasEnough = required === undefined || required <= this.game.notesFound.length;
        if (hasEnough) {
          this.game.ui.showPrompt(data.promptText || 'Appuyer [E] pour ouvrir');
        } else {
          this.game.ui.showPrompt(`Verrouille (${this.game.notesFound.length}/${required} notes)`);
        }
      } else {
        this.game.ui.showPrompt(data.promptText || 'Appuyer [E] pour interagir');
      }
    } else {
      if (this.currentTarget) {
        this._unhighlight(this.currentTarget);
        this.currentTarget = null;
      }
      this.game.ui.hidePrompt();
    }
  }

  interact() {
    if (!this.currentTarget) return;
    if (this.game.state !== 'playing') return;

    const data = this.currentTarget.userData;

    switch (data.type) {
      case 'note':
        this._collectNote(data.noteId);
        break;

      case 'door':
        this._openDoor(data.doorKey);
        break;

      case 'exit':
        this._triggerExit();
        break;
    }
  }

  _collectNote(noteId) {
    // Remove note mesh from scene
    const mesh = this.currentTarget;
    this.game.scene.remove(mesh);
    this.game.world.interactables = this.game.world.interactables.filter(o => o !== mesh);
    this._unhighlight(mesh);
    this.currentTarget = null;
    this.game.ui.hidePrompt();

    // Trigger note collection in game
    this.game.collectNote(noteId);
  }

  _openDoor(doorKey) {
    // Check if player has enough notes
    const required = DOOR_REQUIREMENTS[doorKey];
    if (required !== undefined && required > this.game.notesFound.length) {
      // Door is locked
      this.game.audio._oneShot('serrure', 0.3);
      this.game.ui.showHint(`Il vous faut ${required} notes pour ouvrir cette porte (${this.game.notesFound.length}/${required})`);
      return;
    }

    this.game.world.openDoor(doorKey);
    this._unhighlight(this.currentTarget);
    this.currentTarget = null;
    this.game.ui.hidePrompt();
  }

  _triggerExit() {
    const notesCount = this.game.notesFound.length;
    if (notesCount >= 8) {
      this.game.triggerEnding('truth');
    } else if (notesCount >= 3) {
      this.game.triggerEnding('escape');
    } else {
      this.game.triggerEnding('absorbed');
    }
  }

  _highlight(mesh) {
    if (mesh.material && mesh.material.emissive) {
      mesh._origEmissive = mesh.material.emissiveIntensity;
      mesh.material.emissiveIntensity = 0.4;
    }
  }

  _unhighlight(mesh) {
    if (mesh.material && mesh.material.emissive && mesh._origEmissive !== undefined) {
      mesh.material.emissiveIntensity = mesh._origEmissive;
    }
  }
}
