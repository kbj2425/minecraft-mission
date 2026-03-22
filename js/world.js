// ── WORLD SYSTEM ──
class World {
  constructor(scene) {
    this.scene = scene;
    this.blocks = new Map(); // key: "x,y,z" => { id, mesh }
    this.entities = []; // mobs, items on ground
    this.specialBlocks = {}; // named special block positions
    this.materials = {};
    this.initMaterials();
  }

  key(x, y, z) { return `${Math.round(x)},${Math.round(y)},${Math.round(z)}`; }

  initMaterials() {
    const colors = {
      grass: 0x5a9e2f, dirt: 0x8b5e3c, stone: 0x808080, cobblestone: 0x707070,
      wood_log: 0x8B6914, wood_plank: 0xc4982e, crafting_table: 0xa0782a,
      sand: 0xf0d070, emerald_block: 0x17dd62, gold_block: 0xffcc00,
      iron_block: 0xd0d0d0, diamond_block: 0x00bcd4, snow_block: 0xffffff,
      snow_layer: 0xeeeeff, ice: 0x90d0ff, pumpkin: 0xff8800,
      leaves: 0x2d8b2d, glowstone: 0xffee88, netherrack: 0x8b2020,
      nether_brick: 0x5a1515, obsidian: 0x1a0a2e, end_stone: 0xd4d48a,
      bedrock: 0x333333, tnt: 0xcc2222, chest: 0xc4982e, hopper: 0x555555,
      dispenser: 0x808080, copper_block: 0xe07030, bamboo: 0x5a9e2f,
      water: 0x2244cc, farmland: 0x5a3a1a, jukebox: 0x6b3a2a,
      end_portal: 0x000011, nether_portal: 0x7700cc, end_crystal: 0xff44aa,
      wool_white: 0xffffff, iron_ore: 0xd0a060, gold_ore: 0xffcc00,
      coal_ore: 0x303030, diamond_ore: 0x00d4d4, cauldron: 0x555555,
      copper_block: 0xe07030, slab_oak: 0xc4982e, default: 0x888888,
    };
    for (const [id, color] of Object.entries(colors)) {
      const mat = new THREE.MeshLambertMaterial({ color });
      if (id === 'water') mat.transparent = true, mat.opacity = 0.7;
      if (id === 'nether_portal') mat.transparent = true, mat.opacity = 0.6;
      if (id === 'end_portal') mat.transparent = true, mat.opacity = 0.9;
      if (id === 'glowstone') mat.emissive = new THREE.Color(0xffcc44), mat.emissiveIntensity = 0.5;
      this.materials[id] = mat;
    }
  }

  getMat(id) {
    return this.materials[id] || this.materials.default || new THREE.MeshLambertMaterial({ color: 0x888888 });
  }

  placeBlock(x, y, z, id, special) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    const k = this.key(x, y, z);
    if (this.blocks.has(k)) this.removeBlock(x, y, z);
    
    const item = getItem(id);
    let geo, height = 1;
    if (id === 'snow_layer') height = 0.2;
    else if (id === 'slab_oak') height = 0.5;
    else if (id === 'pressure_plate') height = 0.1;
    else if (id === 'farmland') height = 0.9;
    
    geo = new THREE.BoxGeometry(1, height, 1);
    const mesh = new THREE.Mesh(geo, this.getMat(id));
    mesh.position.set(x, y - (1 - height) / 2, z);
    mesh.userData = { blockId: id, x, y, z };
    this.scene.add(mesh);
    this.blocks.set(k, { id, mesh, special });
    if (special) this.specialBlocks[special] = { x, y, z, id };
    return mesh;
  }

  removeBlock(x, y, z) {
    x = Math.round(x); y = Math.round(y); z = Math.round(z);
    const k = this.key(x, y, z);
    const block = this.blocks.get(k);
    if (block) {
      this.scene.remove(block.mesh);
      block.mesh.geometry.dispose();
      this.blocks.delete(k);
      // Remove from specialBlocks
      for (const [name, pos] of Object.entries(this.specialBlocks)) {
        if (pos.x === x && pos.y === y && pos.z === z) delete this.specialBlocks[name];
      }
    }
    return block;
  }

  getBlock(x, y, z) {
    return this.blocks.get(this.key(Math.round(x), Math.round(y), Math.round(z)));
  }

  hasBlock(x, y, z) {
    return this.blocks.has(this.key(Math.round(x), Math.round(y), Math.round(z)));
  }

  // Raycast to find targeted block
  raycast(camera) {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const meshes = [...this.blocks.values()].map(b => b.mesh);
    const hits = raycaster.intersectObjects(meshes);
    if (hits.length === 0) return null;
    const hit = hits[0];
    const mesh = hit.object;
    const { x, y, z } = mesh.userData;
    // Face normal
    const normal = hit.face.normal.clone().applyEuler(mesh.rotation);
    return {
      x, y, z,
      blockId: mesh.userData.blockId,
      normal: normal,
      distance: hit.distance,
      point: hit.point,
    };
  }

  // Generate the initial world layout
  generate() {
    // Ground floor (20x20)
    for (let x = -10; x <= 10; x++) {
      for (let z = -10; z <= 10; z++) {
        this.placeBlock(x, 0, z, 'grass');
      }
    }
    // Subsurface dirt
    for (let x = -10; x <= 10; x++) {
      for (let z = -10; z <= 10; z++) {
        this.placeBlock(x, -1, z, 'dirt');
        this.placeBlock(x, -2, z, 'stone');
      }
    }

    // Emerald block markers (mission checkpoints)
    this.placeBlock(0, 1, 0, 'emerald_block', 'emerald_start');
    this.placeBlock(5, 1, 5, 'emerald_block', 'emerald_2');
    this.placeBlock(-5, 1, -5, 'emerald_block', 'emerald_3');

    // Pressure plate at spawn
    this.placeBlock(0, 1, 0, 'pressure_plate', 'spawn_plate');

    // Room structure (mission 2-4)
    this._buildRoom();

    // Tree spot
    this.placeBlock(3, 1, 3, 'grass', 'tree_spot');

    // Snow area
    for (let x = -8; x <= -4; x++) {
      for (let z = -8; z <= -4; z++) {
        this.placeBlock(x, 1, z, 'snow_layer');
      }
    }

    // Chest with gold block
    this.placeBlock(4, 1, -4, 'chest', 'main_chest');

    // Lever
    this.placeBlock(-3, 1, 3, 'lever', 'main_lever');

    // Item frame position marker
    this.placeBlock(2, 2, -2, 'stone');

    // Dispenser
    this.placeBlock(-4, 1, 4, 'dispenser', 'dispenser_1');

    // Hopper
    this.placeBlock(-5, 1, 5, 'hopper', 'hopper_1');

    // Water source
    this.placeBlock(7, 1, 0, 'water', 'water_source');

    // Cauldron
    this.placeBlock(7, 1, 2, 'cauldron', 'cauldron_1');

    // Nether portal frame (pre-built with obsidian)
    this._buildNetherPortalFrame();

    // End portal room
    this._buildEndPortalRoom();

    // Dragon nest area
    this._buildDragonNest();

    // Stone buttons for combo
    this.placeBlock(6, 1, -6, 'button_stone', 'btn_combo_1');
    this.placeBlock(7, 1, -6, 'button_stone', 'btn_combo_2');
    for (let i = 0; i < 7; i++) {
      this.placeBlock(8 + i, 1, -6, 'button_stone', `btn_stone_${i}`);
    }

    // TNT area
    this.placeBlock(0, 1, 8, 'tnt', 'tnt_area');

    // Repeater
    this.placeBlock(2, 1, 8, 'repeater', 'repeater_1');

    // Redstone dust spots
    for (let i = -2; i <= 2; i++) {
      this.placeBlock(i, 1, 9, 'stone'); // floor for redstone
    }

    // Sheep (entity)
    this.entities.push({
      type: 'sheep', x: -7, y: 1, z: 7,
      hp: 8, maxHp: 8, id: 'sheep_1',
      alive: true, leashed: false, sheared: false,
      mesh: null,
    });

    // Enderman
    this.entities.push({
      type: 'enderman', x: 8, y: 1, z: 8,
      hp: 40, maxHp: 40, id: 'enderman_1',
      alive: true, mesh: null,
    });

    // Blaze
    this.entities.push({
      type: 'blaze', x: -8, y: 2, z: 8,
      hp: 20, maxHp: 20, id: 'blaze_1',
      alive: true, mesh: null,
    });

    // Dragon
    this.entities.push({
      type: 'ender_dragon', x: 0, y: 5, z: -15,
      hp: 200, maxHp: 200, id: 'dragon_1',
      alive: true, mesh: null,
    });
  }

  _buildRoom() {
    // Simple 4x4 room
    const walls = [
      // north wall
      [-2,1,6],[-1,1,6],[0,1,6],[1,1,6],[2,1,6],
      [-2,2,6],[-1,2,6],[0,2,6],[1,2,6],[2,2,6],
      // south wall
      [-2,1,10],[-1,1,10],[0,1,10],[1,1,10],[2,1,10],
      [-2,2,10],[-1,2,10],[0,2,10],[1,2,10],[2,2,10],
      // east wall
      [-2,1,7],[-2,1,8],[-2,1,9],[-2,2,7],[-2,2,8],[-2,2,9],
      // west wall
      [2,1,7],[2,1,8],[2,1,9],[2,2,7],[2,2,8],[2,2,9],
      // roof
      [-2,3,6],[-1,3,6],[0,3,6],[1,3,6],[2,3,6],
      [-2,3,7],[-1,3,7],[0,3,7],[1,3,7],[2,3,7],
      [-2,3,8],[-1,3,8],[0,3,8],[1,3,8],[2,3,8],
      [-2,3,9],[-1,3,9],[0,3,9],[1,3,9],[2,3,9],
      [-2,3,10],[-1,3,10],[0,3,10],[1,3,10],[2,3,10],
    ];
    walls.forEach(([x,y,z]) => this.placeBlock(x, y, z, 'cobblestone'));
    // Door
    this.placeBlock(0, 1, 6, 'door_oak', 'front_door');
    this.placeBlock(0, 2, 6, 'air'); // remove block above door
    // Back button
    this.placeBlock(0, 2, 10, 'button_oak', 'back_button');
    // Iron door inside
    this.placeBlock(-1, 1, 8, 'door_iron', 'iron_door');
  }

  _buildNetherPortalFrame() {
    // Obsidian frame 4x5
    const px = 10, py = 1, pz = 0;
    const frameBlocks = [
      [0,0],[0,1],[0,2],[0,3],[0,4],
      [1,0],[1,4],[2,0],[2,4],[3,4],[3,0],
      [3,1],[3,2],[3,3],
    ];
    frameBlocks.forEach(([dx,dy]) => this.placeBlock(px+dx, py+dy, pz, 'obsidian'));
    // Portal inside (needs igniting)
    for (let dy = 1; dy <= 3; dy++) {
      for (let dx = 1; dx <= 2; dx++) {
        // leave empty, will fill when ignited
      }
    }
    this.specialBlocks['nether_portal_frame'] = { x: px, y: py, z: pz };
  }

  _buildEndPortalRoom() {
    // End portal frame blocks
    const cx = -12, cy = 1, cz = 0;
    const framePositions = [
      [-1,0],[0,0],[1,0],  // south
      [-1,2],[0,2],[1,2],  // north
      [-2,1],[2,1],        // sides (simplified)
    ];
    framePositions.forEach(([dx,dz]) => {
      this.placeBlock(cx+dx, cy, cz+dz, 'end_portal_frame', `ep_frame_${dx}_${dz}`);
    });
    this.specialBlocks['end_portal_center'] = { x: cx, y: cy, z: cz };
  }

  _buildDragonNest() {
    // End platform
    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        this.placeBlock(x, 1, z - 15, 'end_stone');
      }
    }
    // Obsidian pillars
    for (let h = 1; h <= 4; h++) {
      this.placeBlock(-2, 1 + h, -15, 'obsidian');
      this.placeBlock(2, 1 + h, -15, 'obsidian');
    }
    this.specialBlocks['dragon_nest'] = { x: 0, y: 1, z: -15 };
  }

  spawnEntityMeshes(scene) {
    for (const ent of this.entities) {
      if (ent.mesh) continue;
      let color = 0xffffff;
      let w = 0.8, h = 1.4, d = 0.8;
      if (ent.type === 'enderman') { color = 0x111111; h = 2.9; w = 0.5; d = 0.5; }
      else if (ent.type === 'blaze') { color = 0xffaa00; h = 1.8; }
      else if (ent.type === 'ender_dragon') { color = 0x222244; w = 3; h = 2; d = 5; }
      else if (ent.type === 'sheep') { color = 0xeeeeee; }
      
      const geo = new THREE.BoxGeometry(w, h, d);
      const mat = new THREE.MeshLambertMaterial({ color });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(ent.x, ent.y + h / 2, ent.z);
      mesh.userData = { entityId: ent.id, entityType: ent.type };
      scene.add(mesh);
      ent.mesh = mesh;

      // Eyes for enderman
      if (ent.type === 'enderman') {
        const eyeGeo = new THREE.BoxGeometry(0.2, 0.1, 0.1);
        const eyeMat = new THREE.MeshLambertMaterial({ color: 0xff0000, emissive: 0xff0000 });
        const eye1 = new THREE.Mesh(eyeGeo, eyeMat);
        const eye2 = new THREE.Mesh(eyeGeo, eyeMat);
        eye1.position.set(-0.15, 1.3, -0.26);
        eye2.position.set(0.15, 1.3, -0.26);
        mesh.add(eye1, eye2);
      }
    }
  }

  raycastEntities(camera) {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
    const meshes = this.entities.filter(e => e.alive && e.mesh).map(e => e.mesh);
    const hits = raycaster.intersectObjects(meshes, true);
    if (hits.length === 0) return null;
    const hit = hits[0];
    let obj = hit.object;
    while (obj && !obj.userData.entityId) obj = obj.parent;
    if (!obj) return null;
    return {
      entity: this.entities.find(e => e.id === obj.userData.entityId),
      distance: hit.distance,
    };
  }

  updateEntities(delta) {
    for (const ent of this.entities) {
      if (!ent.alive || !ent.mesh) continue;
      // Simple idle animation
      ent.mesh.rotation.y += delta * 0.5;
      if (ent.type === 'blaze') {
        ent.mesh.position.y = ent.y + 1 + Math.sin(Date.now() * 0.002) * 0.3;
      }
      if (ent.type === 'ender_dragon') {
        ent.mesh.position.y = ent.y + 1 + Math.sin(Date.now() * 0.001) * 0.5;
      }
    }
  }

  getEntityById(id) {
    return this.entities.find(e => e.id === id);
  }

  killEntity(ent) {
    ent.alive = false;
    if (ent.mesh) {
      this.scene.remove(ent.mesh);
      ent.mesh = null;
    }
  }
}
