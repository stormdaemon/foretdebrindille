import * as THREE from 'three';
import { ROOMS, DOOR_REQUIREMENTS } from './data/rooms.js';
import { TextureGenerator } from './textures.js';

export class World {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;
    this.textures = new TextureGenerator();
    this.walkableZones = [];
    this.interactables = [];
    this.roomMap = {};
    this.time = 0;
    this.animatedObjects = [];
    this.doors = {};
    this.closedDoors = new Set();
    this.roomVisits = {};

    this.WALL_THICKNESS = 0.15;
    this.DOOR_WIDTH = 1.2;
    this.DOOR_HEIGHT = 2.2;

    this._createMaterials();
    this._buildAllRooms();
    this._addDoors();
    this._addNotes();
    this._addProps();
    this._addHorrorDetails();
    this._addExitDoor();
    this._addExteriorTrees();
    this._addRain();
  }

  // ── Materials ──────────────────────────────────────────

  _createMaterials() {
    this.mat = {
      woodFloor: new THREE.MeshStandardMaterial({
        map: this.textures.wood({ planks: 8, horizontal: true, baseColor: [75, 48, 22] }),
        roughness: 0.9
      }),
      woodWall: new THREE.MeshStandardMaterial({
        map: this.textures.wood({ planks: 6, horizontal: false, baseColor: [95, 65, 35] }),
        roughness: 0.85
      }),
      woodCeiling: new THREE.MeshStandardMaterial({
        map: this.textures.wood({ planks: 10, horizontal: true, baseColor: [55, 35, 18] }),
        roughness: 0.9
      }),
      stone: new THREE.MeshStandardMaterial({
        map: this.textures.stone(),
        roughness: 0.95
      }),
      overgrown: new THREE.MeshStandardMaterial({
        map: this.textures.overgrown(),
        roughness: 0.95
      }),
      ground: new THREE.MeshStandardMaterial({
        color: 0x1a120a,
        roughness: 0.95
      }),
      bark: new THREE.MeshStandardMaterial({
        color: 0x2a1a0a,
        roughness: 0.9
      }),
      leaves: new THREE.MeshStandardMaterial({
        color: 0x0a1a08,
        roughness: 0.9
      }),
      door: new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.8 }),
      prop: new THREE.MeshStandardMaterial({ color: 0x4a3520, roughness: 0.9 }),
      propDark: new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.9 }),
      metal: new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.6, metalness: 0.4 }),
      fabric: new THREE.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.95 }),
      mirror: new THREE.MeshStandardMaterial({ color: 0x556677, roughness: 0.1, metalness: 0.9 }),
      ritual: new THREE.MeshStandardMaterial({ color: 0x220000, roughness: 0.9, emissive: 0x110000, emissiveIntensity: 0.3 }),
      root: new THREE.MeshStandardMaterial({ color: 0x2a1a08, roughness: 0.95 }),
      note: new THREE.MeshStandardMaterial({ color: 0xd4c4a8, roughness: 0.9, emissive: 0x221a0a, emissiveIntensity: 0.15 })
    };
  }

  // ── Room Building ──────────────────────────────────────

  _buildAllRooms() {
    ROOMS.forEach(r => this._buildRoom(r));
  }

  _buildRoom(data) {
    const { x, z, width, depth } = data;
    const h = data.height || 3;
    const hw = width / 2;
    const hd = depth / 2;

    if (data.isExterior) {
      // Exterior room: ground floor, no ceiling, no walls
      this._addBox(width, 0.1, depth, x, -0.05, z, this.mat.ground, true);
    } else {
      // Pick materials
      const floorMat = data.floorType === 'stone' ? this.mat.stone :
                       data.isOvergrown ? this.mat.overgrown : this.mat.woodFloor;
      const wallMat = data.wallType === 'stone' ? this.mat.stone :
                      data.isOvergrown ? this.mat.overgrown : this.mat.woodWall;
      const ceilMat = data.isOvergrown ? this.mat.overgrown : this.mat.woodCeiling;

      // Floor
      this._addBox(width, 0.1, depth, x, -0.05, z, floorMat, true);

      // Ceiling
      this._addBox(width, 0.1, depth, x, h + 0.05, z, ceilMat);

      // Walls
      this._buildWalls(data, wallMat, h);
    }

    // Walkable zone
    const m = 0.3;
    this.walkableZones.push({
      id: data.id,
      minX: x - hw + m, maxX: x + hw - m,
      minZ: z - hd + m, maxZ: z + hd - m
    });

    // Door connection zones (tagged with doorKey for blocking)
    if (data.doors) {
      data.doors.forEach(door => {
        const zone = this._getDoorZone(data, door);
        if (zone) {
          zone.doorKey = [data.id, door.to].sort().join('_');
          this.walkableZones.push(zone);
        }
      });
    }

    this.roomMap[data.id] = data;
  }

  _buildWalls(data, material, height) {
    const { x, z, width, depth } = data;
    const hw = width / 2;
    const hd = depth / 2;

    const wallDefs = [
      { dir: 'north', cx: x, cz: z - hd, extent: width, axis: 'x' },
      { dir: 'south', cx: x, cz: z + hd, extent: width, axis: 'x' },
      { dir: 'east',  cx: x + hw, cz: z, extent: depth, axis: 'z' },
      { dir: 'west',  cx: x - hw, cz: z, extent: depth, axis: 'z' }
    ];

    wallDefs.forEach(w => {
      const door = data.doors?.find(d => d.wall === w.dir);
      if (door) {
        this._buildWallWithDoor(w, door, material, height);
      } else {
        this._buildSolidWall(w, material, height);
      }
    });
  }

  _buildSolidWall(w, material, height) {
    const t = this.WALL_THICKNESS;
    if (w.axis === 'x') {
      this._addBox(w.extent, height, t, w.cx, height / 2, w.cz, material);
    } else {
      this._addBox(t, height, w.extent, w.cx, height / 2, w.cz, material);
    }
  }

  _buildWallWithDoor(w, door, material, height) {
    const t = this.WALL_THICKNESS;
    const dw = this.DOOR_WIDTH;
    const dh = this.DOOR_HEIGHT;
    const doorAt = door.at || 0.5;
    const doorCenter = (doorAt - 0.5) * w.extent;

    const leftW = (w.extent / 2) + doorCenter - dw / 2;
    const rightW = (w.extent / 2) - doorCenter - dw / 2;
    const topH = height - dh;

    const isX = w.axis === 'x';

    // Left segment
    if (leftW > 0.02) {
      const offset = -w.extent / 2 + leftW / 2;
      if (isX) {
        this._addBox(leftW, height, t, w.cx + offset, height / 2, w.cz, material);
      } else {
        this._addBox(t, height, leftW, w.cx, height / 2, w.cz + offset, material);
      }
    }

    // Right segment
    if (rightW > 0.02) {
      const offset = w.extent / 2 - rightW / 2;
      if (isX) {
        this._addBox(rightW, height, t, w.cx + offset, height / 2, w.cz, material);
      } else {
        this._addBox(t, height, rightW, w.cx, height / 2, w.cz + offset, material);
      }
    }

    // Top segment (above door)
    if (topH > 0.02) {
      if (isX) {
        this._addBox(dw, topH, t, w.cx + doorCenter, dh + topH / 2, w.cz, material);
      } else {
        this._addBox(t, topH, dw, w.cx, dh + topH / 2, w.cz + doorCenter, material);
      }
    }

    // Door frame (thin dark borders)
    const frameMat = this.mat.propDark;
    const frameT = 0.05;
    if (isX) {
      // Left frame
      this._addBox(frameT, dh, t + 0.02, w.cx + doorCenter - dw / 2, dh / 2, w.cz, frameMat);
      // Right frame
      this._addBox(frameT, dh, t + 0.02, w.cx + doorCenter + dw / 2, dh / 2, w.cz, frameMat);
      // Top frame
      this._addBox(dw + frameT * 2, frameT, t + 0.02, w.cx + doorCenter, dh, w.cz, frameMat);
    } else {
      this._addBox(t + 0.02, dh, frameT, w.cx, dh / 2, w.cz + doorCenter - dw / 2, frameMat);
      this._addBox(t + 0.02, dh, frameT, w.cx, dh / 2, w.cz + doorCenter + dw / 2, frameMat);
      this._addBox(t + 0.02, frameT, dw + frameT * 2, w.cx, dh, w.cz + doorCenter, frameMat);
    }
  }

  _getDoorZone(roomData, door) {
    const { x, z, width, depth } = roomData;
    const hw = width / 2;
    const hd = depth / 2;
    const dw = this.DOOR_WIDTH / 2 + 0.2; // Slightly wider than door for comfort
    const doorAt = door.at || 0.5;
    const inset = 2.0;  // How far INTO the room the zone extends
    const outset = 1.5; // How far BEYOND the wall (toward next room)

    switch (door.wall) {
      case 'north': {
        const dx = x + (doorAt - 0.5) * width;
        return { minX: dx - dw, maxX: dx + dw, minZ: z - hd - outset, maxZ: z - hd + inset };
      }
      case 'south': {
        const dx = x + (doorAt - 0.5) * width;
        return { minX: dx - dw, maxX: dx + dw, minZ: z + hd - inset, maxZ: z + hd + outset };
      }
      case 'east': {
        const dz = z + (doorAt - 0.5) * depth;
        return { minX: x + hw - inset, maxX: x + hw + outset, minZ: dz - dw, maxZ: dz + dw };
      }
      case 'west': {
        const dz = z + (doorAt - 0.5) * depth;
        return { minX: x - hw - outset, maxX: x - hw + inset, minZ: dz - dw, maxZ: dz + dw };
      }
    }
    return null;
  }

  // ── Collision ──────────────────────────────────────────

  isPositionValid(x, z, radius) {
    return this.walkableZones.some(zone => {
      // Block passage through closed doors
      if (zone.doorKey && this.closedDoors.has(zone.doorKey)) return false;
      return (x - radius) >= zone.minX && (x + radius) <= zone.maxX &&
             (z - radius) >= zone.minZ && (z + radius) <= zone.maxZ;
    });
  }

  getRoomAt(x, z) {
    for (const zone of this.walkableZones) {
      if (zone.id && x >= zone.minX && x <= zone.maxX && z >= zone.minZ && z <= zone.maxZ) {
        return zone.id;
      }
    }
    return null;
  }

  getRoomName(id) {
    return this.roomMap[id]?.name || '';
  }

  // ── Notes ──────────────────────────────────────────────

  _addNotes() {
    const geo = new THREE.BoxGeometry(0.3, 0.02, 0.4);

    this.game.notesData.forEach(note => {
      const mesh = new THREE.Mesh(geo, this.mat.note.clone());
      mesh.position.set(note.x, note.y, note.z);
      mesh.rotation.y = Math.random() * Math.PI;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { type: 'note', noteId: note.id, promptText: 'Appuyer [E] pour lire' };
      this.scene.add(mesh);
      this.interactables.push(mesh);
    });
  }

  // ── Physical Doors (closed, interactive) ─────────────────

  _addDoors() {
    const processed = new Set();
    const dw = this.DOOR_WIDTH;
    const dh = this.DOOR_HEIGHT;
    const w = dw * 0.9;
    const h = dh - 0.05;
    const thick = 0.06;

    ROOMS.forEach(room => {
      if (!room.doors) return;
      // Don't create physical doors for exterior room
      if (room.isExterior) return;

      const hw = room.width / 2;
      const hd = room.depth / 2;

      room.doors.forEach(door => {
        // Don't create a door panel for exterior connections
        if (door.to === 'exterior' || room.id === 'exterior') return;

        const key = [room.id, door.to].sort().join('_');
        if (processed.has(key)) return;
        processed.add(key);

        const doorAt = door.at || 0.5;
        const group = new THREE.Group();
        let geo, meshOffX = 0, meshOffZ = 0;
        let closedAngle = 0, openAngle = 0;

        switch (door.wall) {
          case 'north': {
            const dx = room.x + (doorAt - 0.5) * room.width;
            geo = new THREE.BoxGeometry(w, h, thick);
            group.position.set(dx - dw / 2, 0, room.z - hd);
            meshOffX = w / 2;
            closedAngle = 0;
            openAngle = -1.4;
            break;
          }
          case 'south': {
            const dx = room.x + (doorAt - 0.5) * room.width;
            geo = new THREE.BoxGeometry(w, h, thick);
            group.position.set(dx + dw / 2, 0, room.z + hd);
            meshOffX = -w / 2;
            closedAngle = 0;
            openAngle = 1.4;
            break;
          }
          case 'east': {
            const dz = room.z + (doorAt - 0.5) * room.depth;
            geo = new THREE.BoxGeometry(thick, h, w);
            group.position.set(room.x + hw, 0, dz + dw / 2);
            meshOffZ = -w / 2;
            closedAngle = 0;
            openAngle = -1.4;
            break;
          }
          case 'west': {
            const dz = room.z + (doorAt - 0.5) * room.depth;
            geo = new THREE.BoxGeometry(thick, h, w);
            group.position.set(room.x - hw, 0, dz - dw / 2);
            meshOffZ = w / 2;
            closedAngle = 0;
            openAngle = 1.4;
            break;
          }
        }

        // Door panel
        const mesh = new THREE.Mesh(geo, this.mat.door.clone());
        mesh.position.set(meshOffX, h / 2, meshOffZ);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        // Door handle (small box)
        const handleGeo = new THREE.BoxGeometry(0.04, 0.12, 0.06);
        const handle = new THREE.Mesh(handleGeo, this.mat.metal);
        // Place handle on the side opposite to hinge, at knob height
        const hx = meshOffX > 0 ? meshOffX + w / 2 - 0.1 :
                   meshOffX < 0 ? meshOffX - w / 2 + 0.1 : 0.03;
        const hz = meshOffZ > 0 ? meshOffZ + w / 2 - 0.1 :
                   meshOffZ < 0 ? meshOffZ - w / 2 + 0.1 : 0.03;
        handle.position.set(hx, h * 0.45, hz);
        group.add(handle);

        // Setup
        mesh.userData = {
          type: 'door',
          doorKey: key,
          promptText: 'Appuyer [E] pour ouvrir'
        };

        group.rotation.y = closedAngle;
        group.add(mesh);
        this.scene.add(group);
        this.interactables.push(mesh);

        this.doors[key] = {
          group,
          mesh,
          closedAngle,
          openAngle,
          isOpen: false,
          targetAngle: closedAngle
        };

        this.closedDoors.add(key);
      });
    });

    // Open doors that require 0 notes by default
    for (const [doorKey, required] of Object.entries(DOOR_REQUIREMENTS)) {
      if (required === 0) {
        // These doors start open (no physical blocker)
        this.closedDoors.delete(doorKey);
        const door = this.doors[doorKey];
        if (door) {
          door.isOpen = true;
          door.targetAngle = door.openAngle;
          door.group.rotation.y = door.openAngle;
          // Remove from interactables
          this.interactables = this.interactables.filter(o => o !== door.mesh);
        }
      }
    }
  }

  openDoor(doorKey) {
    const door = this.doors[doorKey];
    if (!door || door.isOpen) return;

    door.isOpen = true;
    door.targetAngle = door.openAngle;
    this.closedDoors.delete(doorKey);

    // Play door sound
    this.game.audio._oneShot('door', 0.4);

    // Remove from interactables
    this.interactables = this.interactables.filter(o => o !== door.mesh);
  }

  // ── Props / Furniture ──────────────────────────────────

  _addProps() {
    // Salon - table
    this._addBox(1.4, 0.06, 0.9, 0, 0.78, 0, this.mat.prop);
    this._addBox(0.06, 0.78, 0.06, -0.6, 0.39, -0.35, this.mat.propDark);
    this._addBox(0.06, 0.78, 0.06, 0.6, 0.39, -0.35, this.mat.propDark);
    this._addBox(0.06, 0.78, 0.06, -0.6, 0.39, 0.35, this.mat.propDark);
    this._addBox(0.06, 0.78, 0.06, 0.6, 0.39, 0.35, this.mat.propDark);

    // Salon - fireplace (northwest corner, away from all 4 doors)
    this._addBox(1.8, 1.2, 0.5, -2.5, 0.6, -3.2, this.mat.stone);
    this._addBox(1.2, 0.8, 0.05, -2.5, 0.4, -2.9, this.mat.propDark);
    this._addBox(2.0, 0.08, 0.55, -2.5, 1.22, -3.2, this.mat.stone);

    // Salon - armchair
    this._addBox(0.8, 0.45, 0.8, -1.5, 0.225, 1, this.mat.fabric);
    this._addBox(0.8, 0.4, 0.1, -1.5, 0.65, 0.65, this.mat.fabric);
    this._addBox(0.1, 0.3, 0.7, -1.1, 0.45, 1, this.mat.fabric);
    this._addBox(0.1, 0.3, 0.7, -1.9, 0.45, 1, this.mat.fabric);

    // Cuisine - counter
    this._addBox(3.5, 0.9, 0.6, -6, 0.45, -2.3, this.mat.prop);

    // Chambre - bed
    this._addBox(1.6, 0.35, 2.2, -0.8, 0.175, -7, this.mat.prop);
    this._addBox(1.6, 0.15, 2.2, -0.8, 0.42, -7, this.mat.fabric);
    this._addBox(1.6, 0.6, 0.08, -0.8, 0.3, -8.05, this.mat.propDark);
    this._addBox(0.5, 0.55, 0.5, 0.6, 0.275, -7.5, this.mat.prop);

    // Sdb - bathtub + mirror
    this._addBox(1.6, 0.6, 0.8, 21.5, 0.3, -1, this.mat.metal);
    this._addBox(0.8, 1.0, 0.05, 20.5, 1.5, -1.85, this.mat.mirror);

    // Sous-sol - ritual circle (updated position for moved room)
    const circleGeo = new THREE.CylinderGeometry(1.5, 1.5, 0.02, 32);
    const circleMesh = new THREE.Mesh(circleGeo, this.mat.ritual);
    circleMesh.position.set(-6, 0.02, 5.75);
    circleMesh.receiveShadow = true;
    this.scene.add(circleMesh);
    this.animatedObjects.push({ mesh: circleMesh, type: 'pulse' });

    // Grenier - crates
    this._addBox(0.8, 0.6, 0.8, -1.5, 0.3, -12, this.mat.prop);
    this._addBox(0.6, 0.8, 0.6, 1.2, 0.4, -11.5, this.mat.prop);
    this._addBox(0.5, 0.5, 0.5, 1.5, 0.25, -12.5, this.mat.propDark);
  }

  // ── Exterior Trees ─────────────────────────────────────

  _addExteriorTrees() {
    const exterior = ROOMS.find(r => r.id === 'exterior');
    if (!exterior) return;

    const { x, z, width, depth } = exterior;
    const hw = width / 2;
    const hd = depth / 2;

    // Generate trees — avoid path to cabin entrance
    const treePositions = [];
    for (let i = 0; i < 60; i++) {
      const tx = x + (Math.random() - 0.5) * width * 0.95;
      const tz = z + (Math.random() - 0.5) * depth * 0.95;

      // Keep clear path to cabin entrance (x near 0, z < 6)
      if (Math.abs(tx) < 1.8 && tz < z - hd + 4) continue;
      // Don't place too close to cabin wall
      if (tz < z - hd + 1) continue;

      treePositions.push({ x: tx, z: tz });
    }

    // Also add decorative trees outside walkable zone for cinematic depth
    for (let i = 0; i < 25; i++) {
      const tx = (Math.random() - 0.5) * 30;
      const tz = z + hd + Math.random() * 5; // Behind spawn
      treePositions.push({ x: tx, z: tz });
    }
    for (let i = 0; i < 15; i++) {
      const side = Math.random() < 0.5 ? -1 : 1;
      const tx = (hw + 1 + Math.random() * 5) * side;
      const tz = z + (Math.random() - 0.5) * depth;
      treePositions.push({ x: tx, z: tz });
    }

    treePositions.forEach(pos => {
      const height = 5 + Math.random() * 5;
      const trunkR = 0.12 + Math.random() * 0.1;

      // Trunk
      const trunkGeo = new THREE.CylinderGeometry(trunkR * 0.6, trunkR, height, 6);
      const trunk = new THREE.Mesh(trunkGeo, this.mat.bark);
      trunk.position.set(pos.x, height / 2, pos.z);
      trunk.castShadow = true;
      this.scene.add(trunk);

      // Canopy (dark, barely visible)
      const canopyR = 1.2 + Math.random() * 1.8;
      const canopyH = 2.5 + Math.random() * 2.5;
      const canopyGeo = new THREE.ConeGeometry(canopyR, canopyH, 7);
      const canopy = new THREE.Mesh(canopyGeo, this.mat.leaves);
      canopy.position.set(pos.x, height + canopyH * 0.3, pos.z);
      canopy.castShadow = true;
      this.scene.add(canopy);
    });

    // ── Cabin exterior facade ──────────────────────────────
    // The salon south wall (z=3.5) is the cabin front, but only 7 units wide.
    // Add full cabin structure visible from exterior.

    const facadeZ = 3.5;   // Same z as salon south wall
    const cabinH = 3;
    const t = this.WALL_THICKNESS;

    // Extended facade walls (left and right of salon's south wall)
    // Salon goes x=-3.5 to 3.5. Extend to x=±5 for a wider cabin look
    this._addBox(1.5, cabinH, t, -4.25, cabinH / 2, facadeZ, this.mat.woodWall);  // Left
    this._addBox(1.5, cabinH, t, 4.25, cabinH / 2, facadeZ, this.mat.woodWall);   // Right

    // Side walls of cabin (visible from exterior)
    // West side: x=-5, from z=3.5 to z=-3.5 (depth=7)
    this._addBox(t, cabinH, 7, -5, cabinH / 2, 0, this.mat.woodWall);
    // East side: x=5, from z=3.5 to z=-3.5
    this._addBox(t, cabinH, 7, 5, cabinH / 2, 0, this.mat.woodWall);

    // Roof (visible from exterior)
    this._addBox(10.5, 0.15, 8, 0, cabinH + 0.07, 0, this.mat.propDark);
    // Pitched roof shape (two angled planes)
    const roofGeo = new THREE.BoxGeometry(10.5, 0.1, 4.5);
    const roofL = new THREE.Mesh(roofGeo, this.mat.propDark);
    roofL.position.set(0, cabinH + 0.8, -1.5);
    roofL.rotation.x = 0.25;
    this.scene.add(roofL);
    const roofR = new THREE.Mesh(roofGeo, this.mat.propDark);
    roofR.position.set(0, cabinH + 0.8, 1.5);
    roofR.rotation.x = -0.25;
    this.scene.add(roofR);

    // Entrance porch / door frame (visual cue for the entrance)
    // Two pillars on each side of the entrance
    this._addBox(0.15, cabinH, 0.15, -0.7, cabinH / 2, facadeZ + 0.3, this.mat.propDark);
    this._addBox(0.15, cabinH, 0.15, 0.7, cabinH / 2, facadeZ + 0.3, this.mat.propDark);
    // Porch roof (small overhang above entrance)
    this._addBox(1.8, 0.08, 0.8, 0, cabinH - 0.3, facadeZ + 0.4, this.mat.propDark);

    // Lantern light near entrance (warm glow to guide player)
    this.entranceLight = new THREE.PointLight(0xffaa44, 0.8, 8, 2);
    this.entranceLight.position.set(0, 2.5, facadeZ + 0.5);
    this.scene.add(this.entranceLight);
  }

  // ── Rain Particle System ───────────────────────────────

  _addRain() {
    const count = 3000;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 30;
      positions[i * 3 + 1] = Math.random() * 15;
      positions[i * 3 + 2] = 11.5 + (Math.random() - 0.5) * 22;
      velocities[i] = 8 + Math.random() * 5;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      color: 0x8899aa,
      size: 0.03,
      transparent: true,
      opacity: 0.35
    });

    this.rain = new THREE.Points(geo, mat);
    this.rainVelocities = velocities;
    this.scene.add(this.rain);
  }

  // ── Exit Door (hidden until revealed) ──────────────────

  _addExitDoor() {
    // Exit door in piece_cachee - on east wall
    // piece_cachee at (-1, 5.75), width=4 → east wall at x = -1 + 2 = 1
    const doorGeo = new THREE.BoxGeometry(0.08, 2.2, 1.2);
    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x88aa55,
      emissive: 0x225511,
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.8,
      roughness: 0.5
    });

    this.exitDoor = new THREE.Mesh(doorGeo, doorMat);
    this.exitDoor.position.set(1, 1.1, 5.75);
    this.exitDoor.userData = { type: 'exit', promptText: 'Appuyer [E] pour quitter la cabane' };
    this.exitDoor.visible = false;
    this.scene.add(this.exitDoor);

    // Exit door light
    this.exitLight = new THREE.PointLight(0x88cc44, 0, 5, 2);
    this.exitLight.position.set(1.5, 1.5, 5.75);
    this.scene.add(this.exitLight);
  }

  showExitDoor() {
    if (!this.exitDoor) return;
    this.exitDoor.visible = true;
    this.exitLight.intensity = 1.5;
    this.interactables.push(this.exitDoor);
  }

  // ── Horror Details ─────────────────────────────────────

  _addHorrorDetails() {
    // Roots growing through walls in various rooms (updated positions)
    this._addRoots(-6, 0.2, -2, 8);       // Cuisine - sink roots
    this._addRoots(-6, 0.1, 5.75, 15);    // Sous-sol - many roots
    this._addRoots(-11, 0.1, 0, 20);      // Serre - overgrown
    this._addRoots(-1, 0.1, 5.75, 10);    // Piece cachee
    this._addRoots(14, 0.05, 0.8, 5);     // Couloir - subtle

    // Serre - thick vegetation
    for (let i = 0; i < 12; i++) {
      const rx = -11 + (Math.random() - 0.5) * 4;
      const rz = (Math.random() - 0.5) * 4;
      const h = Math.random() * 1.5 + 0.5;
      this._addBox(0.08, h, 0.08, rx, h / 2, rz, this.mat.root);
    }
  }

  _addRoots(cx, cy, cz, count) {
    const rootGeo = new THREE.CylinderGeometry(0.02, 0.04, 1, 5);

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(rootGeo, this.mat.root);
      const x = cx + (Math.random() - 0.5) * 3;
      const z = cz + (Math.random() - 0.5) * 3;
      const scale = Math.random() * 0.8 + 0.3;
      mesh.position.set(x, cy + scale / 2, z);
      mesh.rotation.x = (Math.random() - 0.5) * 0.8;
      mesh.rotation.z = (Math.random() - 0.5) * 0.8;
      mesh.scale.set(1, scale, 1);
      this.scene.add(mesh);
    }
  }

  // ── Utility ────────────────────────────────────────────

  _addBox(w, h, d, x, y, z, material, receiveShadow = false) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = receiveShadow || true;
    this.scene.add(mesh);
    return mesh;
  }

  // ── Update Loop ────────────────────────────────────────

  update(delta) {
    this.time += delta;

    // Animate doors opening
    Object.values(this.doors).forEach(door => {
      const diff = door.targetAngle - door.group.rotation.y;
      if (Math.abs(diff) > 0.01) {
        door.group.rotation.y += diff * delta * 3.5;
      } else {
        door.group.rotation.y = door.targetAngle;
      }
    });

    // Animate exit door glow
    if (this.exitDoor && this.exitDoor.visible) {
      this.exitDoor.material.emissiveIntensity = 0.4 + Math.sin(this.time * 2) * 0.25;
      this.exitLight.intensity = 1.2 + Math.sin(this.time * 1.5) * 0.5;
    }

    // Animate ritual circle pulse
    this.animatedObjects.forEach(obj => {
      if (obj.type === 'pulse') {
        const s = 1 + Math.sin(this.time * 2) * 0.03;
        obj.mesh.scale.set(s, 1, s);
        obj.mesh.material.emissiveIntensity = 0.2 + Math.sin(this.time * 1.5) * 0.15;
      }
    });

    // Make notes glow slightly to help players find them
    this.interactables.forEach(obj => {
      if (obj.userData.type === 'note') {
        obj.material.emissiveIntensity = 0.1 + Math.sin(this.time * 3 + obj.position.x) * 0.08;
      }
    });

    // Entrance light flicker (guides player)
    if (this.entranceLight) {
      this.entranceLight.intensity = 0.6 + Math.sin(this.time * 3.2) * 0.15 + Math.random() * 0.05;
    }

    // Animate rain
    if (this.rain) {
      const positions = this.rain.geometry.attributes.position.array;
      for (let i = 0; i < positions.length / 3; i++) {
        positions[i * 3 + 1] -= this.rainVelocities[i] * delta;
        if (positions[i * 3 + 1] < -0.5) {
          positions[i * 3 + 1] = 12 + Math.random() * 3;
        }
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
  }
}
