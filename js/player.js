import * as THREE from 'three';

export class Player {
  constructor(game) {
    this.game = game;
    this.camera = game.camera;
    this.controls = game.controls;

    // Movement
    this.velocity = new THREE.Vector3();
    this.walkSpeed = 5.5;
    this.sprintSpeed = 9.0;
    this.friction = 10.0;
    this.playerRadius = 0.3;
    this.sprinting = false;

    // Keys state
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false
    };

    // Head bob
    this.bobTime = 0;
    this.bobAmount = 0.025;
    this.bobSpeed = 9;
    this.baseY = 1.7;

    // Footstep timing
    this.stepTimer = 0;
    this.stepInterval = 0.45;

    // Setup event listeners
    document.addEventListener('keydown', (e) => this._onKeyDown(e));
    document.addEventListener('keyup', (e) => this._onKeyUp(e));

    // Initial position (exterior, near cabin)
    this.camera.position.set(0, this.baseY, 17);
  }

  _onKeyDown(e) {
    if (this.game.state !== 'playing') return;

    switch (e.code) {
      case 'KeyW': case 'KeyZ': this.keys.forward = true; break;
      case 'KeyS': this.keys.backward = true; break;
      case 'KeyA': case 'KeyQ': this.keys.left = true; break;
      case 'KeyD': this.keys.right = true; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = true; break;
      case 'KeyE': this.game.interactions.interact(); break;
      case 'KeyF': this.game.lighting.toggleFlashlight(); break;
    }
  }

  _onKeyUp(e) {
    switch (e.code) {
      case 'KeyW': case 'KeyZ': this.keys.forward = false; break;
      case 'KeyS': this.keys.backward = false; break;
      case 'KeyA': case 'KeyQ': this.keys.left = false; break;
      case 'KeyD': this.keys.right = false; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = false; break;
    }
  }

  update(delta) {
    // Sprint state
    this.sprinting = this.keys.sprint;
    const speed = this.sprinting ? this.sprintSpeed : this.walkSpeed;

    // Head bob faster when sprinting
    const currentBobSpeed = this.sprinting ? 14 : this.bobSpeed;
    const currentBobAmount = this.sprinting ? 0.04 : this.bobAmount;
    const currentStepInterval = this.sprinting ? 0.28 : this.stepInterval;

    // FOV shift when sprinting
    const targetFov = this.sprinting ? 82 : 72;
    this.camera.fov += (targetFov - this.camera.fov) * delta * 8;
    this.camera.updateProjectionMatrix();

    // Get camera forward/right vectors (horizontal only)
    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

    // Build acceleration from input
    const accel = new THREE.Vector3();
    if (this.keys.forward) accel.add(forward);
    if (this.keys.backward) accel.sub(forward);
    if (this.keys.right) accel.add(right);
    if (this.keys.left) accel.sub(right);

    const isMoving = accel.lengthSq() > 0;
    if (isMoving) {
      accel.normalize().multiplyScalar(speed);
    }

    // Apply movement with friction
    this.velocity.x += (accel.x - this.velocity.x * this.friction) * delta;
    this.velocity.z += (accel.z - this.velocity.z * this.friction) * delta;

    // Clamp very small velocities to zero
    if (Math.abs(this.velocity.x) < 0.01) this.velocity.x = 0;
    if (Math.abs(this.velocity.z) < 0.01) this.velocity.z = 0;

    // New position
    const nx = this.camera.position.x + this.velocity.x * delta;
    const nz = this.camera.position.z + this.velocity.z * delta;

    // Collision detection with wall sliding
    const world = this.game.world;
    if (world.isPositionValid(nx, nz, this.playerRadius)) {
      this.camera.position.x = nx;
      this.camera.position.z = nz;
    } else if (world.isPositionValid(nx, this.camera.position.z, this.playerRadius)) {
      this.camera.position.x = nx;
      this.velocity.z = 0;
    } else if (world.isPositionValid(this.camera.position.x, nz, this.playerRadius)) {
      this.camera.position.z = nz;
      this.velocity.x = 0;
    } else {
      this.velocity.set(0, 0, 0);
    }

    // Head bob
    if (isMoving && (Math.abs(this.velocity.x) > 0.1 || Math.abs(this.velocity.z) > 0.1)) {
      this.bobTime += delta * currentBobSpeed;
      this.camera.position.y = this.baseY + Math.sin(this.bobTime) * currentBobAmount;

      // Footstep timing
      this.stepTimer += delta;
      if (this.stepTimer >= currentStepInterval) {
        this.stepTimer = 0;
        this.game.audio.playStep();
      }
    } else {
      this.camera.position.y += (this.baseY - this.camera.position.y) * delta * 5;
      this.bobTime = 0;
      this.stepTimer = currentStepInterval * 0.8;
    }

    // Update current room
    const room = this.game.world.getRoomAt(this.camera.position.x, this.camera.position.z);
    if (room && room !== this.game.currentRoom) {
      this.game.currentRoom = room;
      this.game.ui.updateRoomName(
        this.game.world.getRoomName(room)
      );
    }

    // Battery drain when flashlight is on
    if (this.game.lighting.flashlightOn) {
      this.game.battery = Math.max(0, this.game.battery - delta * 0.2);
      this.game.ui.updateBattery(this.game.battery);
      if (this.game.battery <= 0) {
        this.game.lighting.forceOff();
        this.game.ui.showHint('La batterie est epuisee...');
      }
    }
  }
}
