// ── PLAYER SYSTEM ──
class Player {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;

    // Position & physics
    this.pos = new THREE.Vector3(0, 2.6, 0);
    this.vel = new THREE.Vector3();
    this.onGround = false;
    this.height = 1.8;
    this.eyeHeight = 1.62;

    // Input state
    this.keys = {};
    this.mouseButtons = {};
    this.yaw = 0;
    this.pitch = 0;
    this.pointerLocked = false;

    // Inventory: 36 slots (9 hotbar + 27 main)
    this.inventory = new Array(36).fill(null);
    this.hotbarIndex = 0;
    this.offhand = null;
    this.armor = { head: null, chest: null, legs: null, feet: null };

    // Game state flags
    this.flags = {};
    this.stats = { blocksPlaced: 0, blocksDestroyed: 0, jumps: 0, runTime: 0, kills: {} };
    this.mined = {};
    this.killed = {};
    this.health = 20;
    this.maxHealth = 20;
    this.hunger = 20;
    this.maxHunger = 20;

    // Interaction
    this.breakProgress = 0;
    this.breakTarget = null;
    this.interactCooldown = 0;
    this.attackCooldown = 0;

    // Special states
    this.inRoom = false;
    this.insideBuilding = false;
    this.frameRotations = 0;
    this.itemInFrame = null;
    this.repeaterDelay = 1;
    this.cauldronWater = 0;
    this.tntCount = 0;

    this._setupControls();
  }

  _setupControls() {
    document.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      this._handleKeyDown(e);
    });
    document.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.pointerLocked) return;
      const sens = 0.002;
      this.yaw -= e.movementX * sens;
      this.pitch -= e.movementY * sens;
      this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
    });
    document.addEventListener('mousedown', (e) => {
      if (!this.pointerLocked) return;
      this.mouseButtons[e.button] = true;
    });
    document.addEventListener('mouseup', (e) => {
      this.mouseButtons[e.button] = false;
      this.breakProgress = 0;
      this.breakTarget = null;
    });
    document.addEventListener('wheel', (e) => {
      const dir = e.deltaY > 0 ? 1 : -1;
      this.hotbarIndex = (this.hotbarIndex + dir + 9) % 9;
      window.ui && window.ui.updateHotbar();
    });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _handleKeyDown(e) {
    // Hotbar 1-9
    if (e.code >= 'Digit1' && e.code <= 'Digit9') {
      this.hotbarIndex = parseInt(e.code.replace('Digit', '')) - 1;
      window.ui && window.ui.updateHotbar();
    }
    // Drop item
    if (e.code === 'KeyQ') {
      this.dropItem();
    }
    // Swap offhand
    if (e.code === 'KeyF') {
      this.swapOffhand();
    }
    // Inventory
    if (e.code === 'KeyE') {
      window.game && window.game.toggleInventory();
    }
  }

  getHeldItem() {
    return this.inventory[this.hotbarIndex];
  }

  setHeldItem(stack) {
    this.inventory[this.hotbarIndex] = stack;
  }

  addItem(id, count = 1) {
    const item = getItem(id);
    // Try to stack
    for (let i = 0; i < this.inventory.length; i++) {
      const slot = this.inventory[i];
      if (slot && slot.id === id && slot.count < item.stackable) {
        const space = item.stackable - slot.count;
        const add = Math.min(space, count);
        slot.count += add;
        count -= add;
        if (count <= 0) return true;
      }
    }
    // New slot
    for (let i = 0; i < this.inventory.length; i++) {
      if (!this.inventory[i]) {
        this.inventory[i] = { id, count: Math.min(count, item.stackable) };
        count -= this.inventory[i].count;
        if (count <= 0) return true;
      }
    }
    return false;
  }

  hasItem(id, count = 1) {
    let total = 0;
    for (const slot of this.inventory) {
      if (slot && slot.id === id) total += slot.count;
    }
    return total >= count;
  }

  removeItem(id, count = 1) {
    for (let i = 0; i < this.inventory.length; i++) {
      const slot = this.inventory[i];
      if (slot && slot.id === id) {
        const remove = Math.min(slot.count, count);
        slot.count -= remove;
        count -= remove;
        if (slot.count <= 0) this.inventory[i] = null;
        if (count <= 0) return true;
      }
    }
    return false;
  }

  // Inventory wrapper with has() method for missions
  get inventoryProxy() {
    const self = this;
    return {
      has: (id) => self.hasItem(id),
    };
  }

  dropItem() {
    const held = this.getHeldItem();
    if (!held) return;
    held.count--;
    if (held.count <= 0) this.setHeldItem(null);
    this.flags.itemDropped = true;
    window.ui && window.ui.notify('아이템을 버렸습니다');
    window.ui && window.ui.updateHotbar();
  }

  swapOffhand() {
    const held = this.getHeldItem();
    const tmp = this.offhand;
    this.offhand = held;
    this.setHeldItem(tmp);
    this.flags.offhandUsed = true;
    window.ui && window.ui.notify('오프핸드로 교체');
    window.ui && window.ui.updateHotbar();
  }

  wearArmor(id) {
    const item = getItem(id);
    if (!item || item.type !== 'armor') return false;
    this.armor[item.slot] = id;
    this.removeItem(id);
    window.ui && window.ui.notify(`${item.name} 착용!`);
    return true;
  }

  update(delta, world) {
    if (!this.pointerLocked) return;
    this._updateMovement(delta, world);
    this._updateCamera();
    this._updateInteraction(delta, world);
    this._updateStats(delta);
  }

  _updateMovement(delta, world) {
    const speed = 5;
    const jumpForce = 8;
    const gravity = -20;

    // Direction
    const dir = new THREE.Vector3();
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    if (this.keys['KeyW']) dir.add(forward);
    if (this.keys['KeyS']) dir.sub(forward);
    if (this.keys['KeyA']) dir.sub(right);
    if (this.keys['KeyD']) dir.add(right);
    if (dir.length() > 0) dir.normalize();

    this.vel.x = dir.x * speed;
    this.vel.z = dir.z * speed;

    // Jump
    if (this.keys['Space'] && this.onGround) {
      this.vel.y = jumpForce;
      this.onGround = false;
      this.stats.jumps++;
    }

    // Gravity
    this.vel.y += gravity * delta;

    // Move
    this.pos.x += this.vel.x * delta;
    this.pos.z += this.vel.z * delta;
    this.pos.y += this.vel.y * delta;

    // Ground check (simple)
    const groundY = this._getGroundY(world);
    if (this.pos.y < groundY + this.eyeHeight) {
      this.pos.y = groundY + this.eyeHeight;
      this.vel.y = 0;
      this.onGround = true;
    }

    // Bounds
    this.pos.x = Math.max(-20, Math.min(20, this.pos.x));
    this.pos.z = Math.max(-25, Math.min(15, this.pos.z));

    // Update flags based on position
    this._checkPositionFlags();
  }

  _getGroundY(world) {
    const px = Math.round(this.pos.x);
    const pz = Math.round(this.pos.z);
    for (let y = Math.floor(this.pos.y); y >= -5; y--) {
      if (world.hasBlock(px, y, pz)) return y;
    }
    return -1;
  }

  _updateCamera() {
    this.camera.position.copy(this.pos);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  _checkPositionFlags() {
    const px = this.pos.x, py = this.pos.y, pz = this.pos.z;

    // Pressure plate (spawn, mission 1)
    if (Math.abs(px) < 0.8 && Math.abs(pz) < 0.8) {
      this.flags.pressurePlateStood = true;
    }

    // Room entrance (z between 6-10, x between -2 and 2)
    const wasInRoom = this.inRoom;
    this.inRoom = (pz > 6.5 && pz < 10.5 && Math.abs(px) < 2);
    if (!wasInRoom && this.inRoom && this.flags.doorOpened) this.flags.enteredRoom = true;
    if (wasInRoom && !this.inRoom && this.flags.enteredRoom) this.flags.exitedRoom = true;

    // Gold block check
    if (this.flags.goldBlockPlaced) {
      const gb = this.world.specialBlocks['gold_block_placed'];
      if (gb && Math.abs(px - gb.x) < 0.7 && py > gb.y + 0.5 && Math.abs(pz - gb.z) < 0.7) {
        this.flags.climbedGoldBlock = true;
        this._lastOnGoldBlock = true;
      } else if (this._lastOnGoldBlock) {
        this.flags.descendedFromBlock = true;
        this._lastOnGoldBlock = false;
      }
    }

    // Center emerald
    if (Math.abs(px - 5) < 0.8 && Math.abs(pz - 5) < 0.8) {
      this.flags.centerEmeraldStood = true;
      if (this.keys['Space']) this.flags.jumpedOnEmerald = true;
    }

    // Emerald jumps
    if (Math.abs(px) < 0.8 && Math.abs(pz) < 0.8 && this.keys['Space']) {
      this.flags.emeraldJumps = (this.flags.emeraldJumps || 0) + (this.onGround ? 0 : 1);
    }

    // Dragon nest
    if (Math.abs(px) < 4 && pz < -12) {
      this.flags.reachedDragonNest = true;
    }

    // End world
    if (pz < -13) this.flags.enteredEnd = true;
  }

  _updateInteraction(delta, world) {
    this.interactCooldown = Math.max(0, this.interactCooldown - delta);
    this.attackCooldown = Math.max(0, this.attackCooldown - delta);

    const targetBlock = world.raycast(this.camera);
    const targetEntity = world.raycastEntities(this.camera);

    // Left click: break block or attack
    if (this.mouseButtons[0]) {
      if (targetEntity && targetEntity.distance < 4 && this.attackCooldown <= 0) {
        this._attackEntity(targetEntity.entity);
        this.attackCooldown = 0.5;
      } else if (targetBlock && targetBlock.distance < 5) {
        this._breakBlock(targetBlock, delta, world);
      }
    } else {
      this.breakProgress = 0;
      this.breakTarget = null;
    }

    // Right click: place block or interact
    if (this.mouseButtons[2] && this.interactCooldown <= 0) {
      if (targetBlock && targetBlock.distance < 5) {
        this._interact(targetBlock, world);
      }
      this.interactCooldown = 0.25;
      this.mouseButtons[2] = false;
    }

    // Update block info display
    if (targetBlock) {
      const el = document.getElementById('block-info');
      if (el) el.textContent = `${getItem(targetBlock.blockId).name}\n[${targetBlock.x}, ${targetBlock.y}, ${targetBlock.z}]`;
    } else {
      const el = document.getElementById('block-info');
      if (el) el.textContent = '';
    }
  }

  _breakBlock(target, delta, world) {
    const item = getItem(target.blockId);
    if (item.hardness < 0) return; // unbreakable

    const k = world.key(target.x, target.y, target.z);
    if (this.breakTarget !== k) {
      this.breakTarget = k;
      this.breakProgress = 0;
    }

    const breakTime = (item.hardness || 1) * 0.5;
    this.breakProgress += delta;

    if (this.breakProgress >= breakTime) {
      world.removeBlock(target.x, target.y, target.z);
      this.addItem(target.blockId, 1);
      this.mined[target.blockId] = (this.mined[target.blockId] || 0) + 1;
      this.stats.blocksDestroyed++;
      this.breakProgress = 0;
      this.breakTarget = null;

      // Special flags
      const bid = target.blockId;
      if (bid === 'snow_layer' || bid === 'snow_block') {
        const snowLeft = [...world.blocks.values()].filter(b => b.id === 'snow_layer' || b.id === 'snow_block').length;
        if (snowLeft === 0) this.flags.allSnowMined = true;
        // Convert snow to snowballs
        this.addItem('snowball', 4);
      }
      if (bid === 'wood_log') {
        // auto-craft some planks
      }
      if (bid === 'glowstone') {
        this.addItem('glowstone_dust', 4);
      }
      if (bid === 'bamboo') {
        const bambooLeft = [...world.blocks.values()].filter(b => b.id === 'bamboo').length;
        if (bambooLeft === 0) this.flags.bambooHarvested = true;
      }
      if (bid === 'chest') {
        this.flags.endChestOpened = true;
      }

      window.ui && window.ui.updateHotbar();
    }
  }

  _interact(target, world) {
    const held = this.getHeldItem();
    const heldId = held ? held.id : null;
    const bid = target.blockId;
    const { x, y, z } = target;

    // Door
    if (bid === 'door_oak' || bid === 'door_iron') {
      if (bid === 'door_iron' && !this.flags.ironDoorOpened) {
        // Need signal — simplified: allow with button
        this.flags.ironDoorOpened = true;
      }
      this.flags.doorOpened = true;
      if (bid === 'door_iron') this.flags.ironDoorEntered = true;
      world.removeBlock(x, y, z);
      window.ui && window.ui.notify('문을 열었습니다!');
      return;
    }

    // Button
    if (bid === 'button_oak' || bid === 'button_stone') {
      const special = world.blocks.get(world.key(x,y,z))?.special;
      if (special === 'back_button') this.flags.backButtonPressed = true;
      if (bid === 'button_stone') {
        this.flags.stoneButtonPressed = true;
        this.flags.stoneButtonCount = (this.flags.stoneButtonCount || 0) + 1;
        this._checkCombos();
      }
      if (special === 'btn_combo_1' || special === 'btn_combo_2') {
        this._btnComboTimestamp = Date.now();
        this._btnComboCount = (this._btnComboCount || 0) + 1;
        if (this._btnComboCount >= 2) this.flags.twoButtonsPressed = true;
      }
      window.ui && window.ui.notify('버튼을 눌렀습니다!');
      return;
    }

    // Lever
    if (bid === 'lever') {
      const special = world.blocks.get(world.key(x,y,z))?.special;
      if (special === 'main_lever') this.flags.leverPulled = true;
      else if (special?.includes('left')) this.flags.leftLeverPulled = true;
      else {
        this.flags.leverPulled = true;
        this.flags.endLeverPulled = true;
      }
      window.ui && window.ui.notify('레버를 당겼습니다!');
      return;
    }

    // Chest
    if (bid === 'chest') {
      // Give player some items from chest
      const special = world.blocks.get(world.key(x,y,z))?.special;
      if (special === 'main_chest' && !this.flags.mainChestOpened) {
        this.addItem('gold_block', 1);
        this.addItem('stick', 16);
        this.addItem('wood_plank', 16);
        this.addItem('bone', 4);
        this.addItem('diamond', 3);
        this.addItem('wheat_seeds', 8);
        this.addItem('water_bucket', 1);
        this.addItem('glass_bottle', 3);
        this.addItem('iron_ingot', 8);
        this.addItem('gold_ingot', 24);
        this.addItem('emerald', 4);
        this.addItem('ender_pearl', 4);
        this.addItem('blaze_rod', 2);
        this.addItem('bamboo', 1);
        this.addItem('lead', 2);
        this.addItem('music_disc', 1);
        this.addItem('copper_block', 2);
        this.addItem('carved_pumpkin', 1);
        this.addItem('gunpowder', 4);
        this.addItem('sand', 4);
        this.addItem('flint', 4);
        this.addItem('snowball', 8);
        this.addItem('tnt', 3);
        this.addItem('hoe', 1);
        this.addItem('shears', 1);
        this.addItem('eye_of_ender', 8);
        this.addItem('end_crystal', 2);
        this.addItem('iron_sword', 1);
        this.addItem('iron_pickaxe', 1);
        this.addItem('flint_steel', 1);
        this.addItem('sapling', 2);
        this.flags.mainChestOpened = true;
        window.ui && window.ui.notify('상자에서 아이템을 꺼냈습니다!');
      } else if (special === 'main_chest' && this.flags.mainChestOpened) {
        this.flags.endChestOpened = true;
      }
      window.ui && window.ui.updateHotbar();
      return;
    }

    // Dispenser
    if (bid === 'dispenser') {
      if (!this.flags.dispenserEmptied) {
        this.addItem('snowball', 6);
        this.addItem('arrow', 8);
        this.flags.dispenserEmptied = true;
        window.ui && window.ui.notify('발사기에서 아이템을 꺼냈습니다!');
        window.ui && window.ui.updateHotbar();
      }
      return;
    }

    // Hopper
    if (bid === 'hopper') {
      if (held && !this.flags.hopperFilled) {
        this.removeItem(heldId, 1);
        this.flags.hopperFilled = true;
        window.ui && window.ui.notify('호퍼에 아이템을 넣었습니다!');
        window.ui && window.ui.updateHotbar();
      }
      return;
    }

    // Item frame interaction
    if (bid === 'item_frame' || (world.blocks.get(world.key(x,y,z))?.special === 'item_frame')) {
      if (!this.flags.itemInFrame && held) {
        this._frameItem = heldId;
        this.removeItem(heldId, 1);
        this.flags.itemInFrame = true;
        window.ui && window.ui.notify('액자에 아이템을 넣었습니다!');
      } else if (this.flags.itemInFrame && !this.flags.itemRemovedFromFrame) {
        this.flags.frameRotations = (this.flags.frameRotations || 0) + 1;
        if (this.flags.frameRotations >= 8) {
          this.addItem(this._frameItem || 'stick');
          this.flags.itemRemovedFromFrame = true;
          window.ui && window.ui.notify('액자에서 아이템을 꺼냈습니다!');
        } else {
          window.ui && window.ui.notify(`회전 ${this.flags.frameRotations}/8`);
        }
      }
      window.ui && window.ui.updateHotbar();
      return;
    }

    // Repeater
    if (bid === 'repeater') {
      this.repeaterDelay = (this.repeaterDelay % 4) + 1;
      if (this.repeaterDelay === 4) this.flags.repeaterMaxDelay = true;
      window.ui && window.ui.notify(`중계기 딜레이: ${this.repeaterDelay}`);
      return;
    }

    // Cauldron
    if (bid === 'cauldron') {
      if (heldId === 'water_bucket' && this.cauldronWater < 3) {
        this.removeItem('water_bucket', 1);
        this.addItem('empty_bucket', 1);
        this.cauldronWater = 3;
        this.flags.cauldronFilled = true;
        window.ui && window.ui.notify('가마솥에 물을 채웠습니다!');
        window.ui && window.ui.updateHotbar();
      } else if (heldId === 'glass_bottle' && this.cauldronWater > 0) {
        this.removeItem('glass_bottle', 1);
        this.addItem('water_bottle', 1);
        this.cauldronWater--;
        this.flags.bottleFilledFromCauldron = true;
        window.ui && window.ui.notify('물병에 물을 담았습니다!');
        window.ui && window.ui.updateHotbar();
      }
      return;
    }

    // Bed
    if (bid === 'bed') {
      this.flags.sleptInBed = true;
      window.ui && window.ui.notify('잠을 잤습니다! 💤');
      return;
    }

    // Placing blocks on top of existing blocks
    if (held) {
      const heldItem = getItem(heldId);
      if (heldItem.type === 'block') {
        const nx = x + Math.round(target.normal.x);
        const ny = y + Math.round(target.normal.y);
        const nz = z + Math.round(target.normal.z);

        // Special placements
        if (heldId === 'crafting_table') {
          const below = world.getBlock(nx, ny - 1, nz);
          if (below && below.id === 'emerald_block') {
            world.placeBlock(nx, ny, nz, heldId, 'crafting_table_placed');
            this.flags.craftingTablePlaced = true;
          } else {
            world.placeBlock(nx, ny, nz, heldId);
          }
        } else if (heldId === 'gold_block') {
          world.placeBlock(nx, ny, nz, heldId, 'gold_block_placed');
          this.flags.goldBlockPlaced = true;
        } else if (heldId === 'tnt') {
          world.placeBlock(nx, ny, nz, heldId, `tnt_placed_${Date.now()}`);
          this.tntCount++;
          this.flags.tntPlaced = true;
        } else if (heldId === 'sapling' || heldId === 'bamboo_sapling') {
          world.placeBlock(nx, ny, nz, 'sapling');
          this.flags.saplingPlanted = true;
        } else if (heldId === 'bamboo') {
          world.placeBlock(nx, ny, nz, 'bamboo');
          this.flags.bambooPlanted = true;
        } else if (heldId === 'snow_block') {
          world.placeBlock(nx, ny, nz, heldId);
          // Check snowman
          this._checkSnowman(world, nx, ny, nz);
        } else if (heldId === 'carved_pumpkin') {
          world.placeBlock(nx, ny, nz, heldId);
          this._checkSnowman(world, nx, ny, nz);
        } else if (heldId === 'repeater') {
          world.placeBlock(nx, ny, nz, heldId, 'repeater_placed');
          this.flags.repeaterPlaced = true;
        } else if (heldId === 'redstone_dust') {
          world.placeBlock(nx, ny, nz, heldId);
          const dustCount = [...world.blocks.values()].filter(b => b.id === 'redstone_dust').length;
          if (dustCount >= 3) this.flags.redstoneConnected = true;
        } else if (heldId === 'glowstone') {
          world.placeBlock(nx, ny, nz, heldId);
          this.flags.glowstonePlaced = true;
        } else if (heldId === 'jukebox') {
          world.placeBlock(nx, ny, nz, heldId);
          this.flags.jukeboxPlaced = true;
        } else if (heldId === 'copper_block') {
          world.placeBlock(nx, ny, nz, heldId, `copper_${Date.now()}`);
          const copperCount = [...world.blocks.values()].filter(b => b.id === 'copper_block').length;
          if (copperCount >= 2) {
            this.flags.copperBlocksPlaced = true;
            this._checkCopperGolem(world);
          }
        } else if (heldId === 'bed') {
          world.placeBlock(nx, ny, nz, heldId);
          this.flags.bedPlaced = true;
        } else if (heldId === 'end_crystal') {
          world.placeBlock(nx, ny, nz, heldId);
          this.flags.endCrystalPlaced = true;
        } else if (heldId === 'eye_of_ender') {
          // Fill end portal
          this.flags.endPortalComplete = true;
          world.placeBlock(nx, ny, nz, 'end_portal');
          window.ui && window.ui.notify('엔더 포탈이 완성됩니다!');
        } else if (heldId === 'nether_portal') {
          this.flags.netherPortalLit = true;
        } else {
          world.placeBlock(nx, ny, nz, heldId);
        }

        this.removeItem(heldId, 1);
        this.stats.blocksPlaced++;

        // Pillar detection
        if (ny > 4) this.flags.pillarBuilt = true;

        // Farmland
        if (heldId === 'farmland' || (world.getBlock(nx,ny,nz)?.id === 'farmland')) {
          this.flags.farmlandCreated = true;
        }

        window.ui && window.ui.updateHotbar();
      }
      // Hoe on dirt/grass
      else if (heldItem.toolType === 'hoe') {
        if (bid === 'grass' || bid === 'dirt') {
          world.removeBlock(x, y, z);
          world.placeBlock(x, y, z, 'farmland');
          this.flags.farmlandCreated = true;
          window.ui && window.ui.notify('땅을 경작했습니다!');
        }
      }
      // Seeds on farmland
      else if (heldId === 'wheat_seeds') {
        if (bid === 'farmland') {
          world.placeBlock(x, y + 1, z, 'wheat_seeds');
          this.removeItem('wheat_seeds', 1);
          this.flags.seedsPlanted = true;
          window.ui && window.ui.notify('씨앗을 심었습니다!');
          window.ui && window.ui.updateHotbar();
        }
      }
      // Water bucket
      else if (heldId === 'water_bucket') {
        world.placeBlock(x + Math.round(target.normal.x), y, z + Math.round(target.normal.z), 'water', 'water_placed');
        this.removeItem('water_bucket', 1);
        this.addItem('empty_bucket', 1);
        this.flags.waterFlowing = true;
        window.ui && window.ui.updateHotbar();
      }
      // Glass bottle on water
      else if (heldId === 'glass_bottle' && bid === 'water') {
        this.removeItem('glass_bottle', 1);
        this.addItem('water_bottle', 1);
        window.ui && window.ui.notify('물병에 물을 담았습니다!');
        window.ui && window.ui.updateHotbar();
      }
      // Flint steel on TNT
      else if (heldItem.type === 'tool' && (heldId === 'flint_steel') && bid === 'tnt') {
        world.removeBlock(x, y, z);
        this.tntCount--;
        this.flags.tntIgnited = true;
        window.ui && window.ui.notify('💥 TNT 점화!');
        // Explosion effect: remove nearby blocks
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
          const b = world.getBlock(x+dx, y+dy, z+dz);
          if (b && b.id !== 'bedrock' && b.id !== 'obsidian') world.removeBlock(x+dx, y+dy, z+dz);
        }
      }
      // Bone meal on sapling/bamboo
      else if (heldId === 'bone') {
        if (bid === 'sapling') {
          world.removeBlock(x, y, z);
          this._growTree(world, x, y, z);
          this.flags.treeGrown = true;
          window.ui && window.ui.notify('나무가 자랐습니다! 🌳');
        } else if (bid === 'bamboo') {
          this._growBamboo(world, x, y, z);
        }
      }
      // Shears on sheep
      else if (heldItem.toolType === 'shears') {
        // handled in entity interaction
      }
      // Lead on entity
      else if (heldId === 'lead') {
        // handled via entity interaction
      }
    }

    // Eat item interaction
    if (held) {
      const heldItem = getItem(heldId);
      if (heldItem.edible) {
        this._eatItem(heldId);
        return;
      }
    }
  }

  _eatItem(id) {
    const item = getItem(id);
    this.removeItem(id, 1);
    if (item.hunger) this.hunger = Math.min(this.maxHunger, this.hunger + item.hunger);
    if (id === 'diamond') {
      this.flags.diamondEaten = true;
      this.flags.itemEatenAgain = true;
      window.ui && window.ui.notify('💎 다이아몬드를 먹었습니다!');
    } else {
      this.flags.foodEaten = true;
      window.ui && window.ui.notify(`${item.name}을 먹었습니다!`);
    }
    window.ui && window.ui.updateStatusBars();
    window.ui && window.ui.updateHotbar();
  }

  _attackEntity(entity) {
    if (!entity || !entity.alive) return;
    const held = this.getHeldItem();
    const heldItem = held ? getItem(held.id) : null;
    let dmg = heldItem && heldItem.damage ? heldItem.damage : 1;

    // Shears on sheep
    if (heldItem && heldItem.toolType === 'shears' && entity.type === 'sheep') {
      if (!entity.sheared) {
        entity.sheared = true;
        this.addItem('wool_white', 1 + Math.floor(Math.random() * 3));
        this.flags.sheepSheared = true;
        window.ui && window.ui.notify('양털을 깎았습니다! ✂️');
        return;
      }
    }

    // Lead on sheep
    if (held && held.id === 'lead' && entity.type === 'sheep') {
      entity.leashed = true;
      this.removeItem('lead', 1);
      this.flags.sheepLeashed = true;
      window.ui && window.ui.notify('양에게 끈을 묶었습니다!');
      window.ui && window.ui.updateHotbar();
      return;
    }

    entity.hp -= dmg;
    window.ui && window.ui.notify(`${entity.type} 공격! HP: ${Math.max(0,entity.hp)}/${entity.maxHp}`);

    if (entity.hp <= 0) {
      // Drop loot
      if (entity.type === 'enderman') { this.addItem('ender_pearl', 1 + Math.floor(Math.random()*2)); }
      if (entity.type === 'blaze') { this.addItem('blaze_rod', Math.floor(Math.random()*2)); }
      if (entity.type === 'sheep') { this.addItem('mutton', 1+Math.floor(Math.random()*2)); if(!entity.sheared) this.addItem('wool_white',1); }
      if (entity.type === 'ender_dragon') {
        this.addItem('nether_star', 1);
        this.flags.finalClear = true;
        window.ui && window.ui.notify('🐉 엔더 드래곤을 처치했습니다!');
      }

      this.killed[entity.type] = (this.killed[entity.type] || 0) + 1;
      this.world.killEntity(entity);

      // Copper golem hit
      if (entity.type === 'copper_golem') this.flags.copperGolemHit = true;

      window.ui && window.ui.notify(`${entity.type} 처치!`);
      window.ui && window.ui.updateHotbar();
    }
  }

  _checkCombos() {
    // Check if stone button pressed enough times
    if ((this.flags.stoneButtonCount || 0) >= 7) {
      // handled in missions check
    }
  }

  _checkSnowman(world, x, y, z) {
    const bid = world.getBlock(x, y, z)?.id;
    if (bid === 'snow_block') {
      const below = world.getBlock(x, y - 1, z);
      if (below && below.id === 'snow_block') {
        this.flags.snowmanBodyMade = true;
      }
    }
    if (bid === 'carved_pumpkin') {
      const below = world.getBlock(x, y - 1, z);
      if (below && below.id === 'snow_block') {
        const below2 = world.getBlock(x, y - 2, z);
        if (below2 && below2.id === 'snow_block') {
          this.flags.snowmanComplete = true;
          // Add snow golem entity
          window.ui && window.ui.notify('⛄ 눈사람 완성!');
        }
      }
    }
  }

  _checkCopperGolem(world) {
    // Simplified: 2 copper blocks = golem body
    const copperBlocks = [...world.blocks.values()].filter(b => b.id === 'copper_block');
    if (copperBlocks.length >= 2) {
      // Check if there's a carved pumpkin on top
      for (const cb of copperBlocks) {
        const above = world.getBlock(cb.mesh.userData.x, cb.mesh.userData.y + 1, cb.mesh.userData.z);
        if (above && above.id === 'carved_pumpkin') {
          this.flags.copperGolemMade = true;
          // Add golem entity
          const golemEnt = {
            type: 'copper_golem', x: cb.mesh.userData.x, y: cb.mesh.userData.y, z: cb.mesh.userData.z,
            hp: 30, maxHp: 30, id: 'copper_golem_1', alive: true, mesh: null,
          };
          world.entities.push(golemEnt);
          world.spawnEntityMeshes(world.scene || window.game?.scene);
          window.ui && window.ui.notify('🤖 구리 고렘 완성!');
          break;
        }
      }
    }
  }

  _growTree(world, x, y, z) {
    const h = 4 + Math.floor(Math.random() * 3);
    for (let dy = 0; dy < h; dy++) {
      world.placeBlock(x, y + dy, z, 'wood_log');
    }
    // Leaves
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = h - 2; dy <= h; dy++) {
      if (!world.hasBlock(x + dx, y + dy, z + dz)) {
        world.placeBlock(x + dx, y + dy, z + dz, 'leaves');
      }
    }
    window.ui && window.ui.notify('🌳 나무가 자랐습니다!');
  }

  _growBamboo(world, x, y, z) {
    let topY = y;
    while (world.hasBlock(x, topY + 1, z)) topY++;
    for (let dy = 1; dy <= 5; dy++) {
      if (!world.hasBlock(x, topY + dy, z)) {
        world.placeBlock(x, topY + dy, z, 'bamboo');
      }
    }
    const bambooCount = [...world.blocks.values()].filter(b => b.id === 'bamboo').length;
    if (bambooCount >= 8) this.flags.bambooGrown = true;
    window.ui && window.ui.notify('🎋 대나무가 자랐습니다!');
  }

  _updateStats(delta) {
    if ((this.keys['KeyW'] || this.keys['KeyS'] || this.keys['KeyA'] || this.keys['KeyD'])) {
      this.stats.runTime += delta;
    }

    // Pillar destroyed check
    if (this.flags.pillarBuilt && this.stats.blocksDestroyed > 10) {
      this.flags.pillarDestroyed = true;
    }

    // All snowballs thrown
    if (!this.hasItem('snowball') && this.flags.dispenserEmptied) {
      this.flags.allSnowballsThrown = true;
    }

    // All wood to sticks (simplified)
    if (!this.hasItem('wood_plank') && !this.hasItem('wood_log') && this.hasItem('stick')) {
      this.flags.allWoodToSticks = true;
    }

    // Block reinstalled
    if (this.stats.blocksDestroyed >= 1 && this.stats.blocksPlaced >= 1) {
      this.flags.blockReinstalled = true;
    }

    // Nether portal lit
    if (this.hasItem('flint_steel') && this.flags.netherPortalLit === undefined) {
      // check if obsidian frame exists
    }

    // House flags (simplified based on position and room flags)
    if (this.flags.bedPlaced && this.inRoom) this.flags.enteredHouse = true;
    if (this.flags.enteredHouse && !this.inRoom) this.flags.exitedHouse = true;

    // House destroyed
    if (this.stats.blocksDestroyed >= 15) this.flags.houseDestroyed = true;

    // Gold traded
    if (!this.hasItem('gold_ingot') && !this.hasItem('gold_block') && this.flags.goldBlockPlaced) {
      this.flags.goldTraded = true;
    }
  }

  // For mission checking: build game state object
  getState() {
    return {
      flags: this.flags,
      inventory: this.inventoryProxy,
      hotbar: this.inventory.slice(0, 9),
      armor: { head: this.armor.head, chest: this.armor.chest },
      mined: this.mined,
      killed: this.killed,
      stats: this.stats,
      currentMission: window.game ? window.game.currentMission : 0,
    };
  }
}
