// ── MAIN GAME ENGINE ──
class Game {
  constructor() {
    this.state = 'loading'; // loading | title | playing | inventory | paused | gameover
    this.currentMission = 0;
    this.timeLeft = 60;
    this.gameStarted = false;
    this.inventoryOpen = false;

    // Three.js
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.clock = new THREE.Clock();

    // Systems
    this.world = null;
    this.player = null;
    this.ui = null;

    this.init();
  }

  async init() {
    this._setupThree();
    this._setupLighting();

    this.ui = new UI();
    window.ui = this.ui;

    // Fake loading
    await this._fakeLoad();

    document.getElementById('loading-screen').style.display = 'none';
    document.getElementById('title-screen').style.display = 'flex';
    this._setupMenuListeners();
    this.state = 'title';
  }

  _setupThree() {
    const canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.fog = new THREE.Fog(0x87CEEB, 20, 60);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87CEEB);
    this.scene.fog = new THREE.Fog(0x87CEEB, 20, 60);

    this.camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 100);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _setupLighting() {
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);

    const sun = new THREE.DirectionalLight(0xffffff, 0.8);
    sun.position.set(10, 20, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    this.scene.add(sun);

    // Stars / sky dome
    const skyGeo = new THREE.SphereGeometry(80, 16, 16);
    const skyMat = new THREE.MeshBasicMaterial({
      color: 0x87CEEB, side: THREE.BackSide
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));
  }

  async _fakeLoad() {
    const bar = document.getElementById('loading-bar');
    const text = document.getElementById('loading-text');
    const steps = [
      [20, '세계 생성 중...'],
      [40, '아이템 로딩...'],
      [60, '미션 로딩...'],
      [80, '플레이어 초기화...'],
      [100, '준비 완료!'],
    ];
    for (const [pct, msg] of steps) {
      bar.style.width = pct + '%';
      if (text) text.textContent = msg;
      await new Promise(r => setTimeout(r, 300));
    }
  }

  _setupMenuListeners() {
    document.getElementById('start-btn')?.addEventListener('click', () => this.startGame());
    document.getElementById('rules-btn')?.addEventListener('click', () => {
      document.getElementById('title-screen').style.display = 'none';
      document.getElementById('rules-screen').style.display = 'flex';
    });
    document.getElementById('back-btn')?.addEventListener('click', () => {
      document.getElementById('rules-screen').style.display = 'none';
      document.getElementById('title-screen').style.display = 'flex';
    });
    document.getElementById('retry-btn')?.addEventListener('click', () => {
      this.ui.hideGameOver();
      this.startGame();
    });
    document.getElementById('menu-btn')?.addEventListener('click', () => {
      this.ui.hideGameOver();
      document.getElementById('title-screen').style.display = 'flex';
      this.state = 'title';
    });
    document.getElementById('close-inventory')?.addEventListener('click', () => {
      this.closeInventory();
    });
  }

  startGame() {
    // Clear old world
    if (this.scene) {
      while (this.scene.children.length > 0) {
        const obj = this.scene.children[0];
        this.scene.remove(obj);
        if (obj.geometry) obj.geometry.dispose();
      }
      this._setupLighting();
    }

    // Init systems
    this.world = new World(this.scene);
    this.world.generate();
    this.player = new Player(this.camera, this.world);
    window.game = this;

    this.world.spawnEntityMeshes(this.scene);

    // Give starter items
    this.player.addItem('wood_plank', 20);
    this.player.addItem('stick', 8);
    this.player.addItem('wood_log', 2);
    this.player.addItem('stone', 8);
    this.player.addItem('sapling', 2);
    this.player.addItem('bone', 4);
    this.player.addItem('snowball', 4);
    this.player.addItem('crafting_table', 1);

    // Reset state
    this.currentMission = 0;
    this.timeLeft = 60;
    this.gameStarted = false;

    // UI
    this.ui.init();
    this.ui.updateHotbar();
    this.ui.updateMission(MISSIONS[0], 1, 100);
    this.ui.buildMissionList(MISSIONS, 0);

    // Screens
    document.getElementById('title-screen').style.display = 'none';
    document.getElementById('rules-screen').style.display = 'none';
    document.getElementById('game-hud').style.display = 'block';
    document.getElementById('pointer-lock-overlay').style.display = 'flex';

    this.state = 'playing';

    // Pointer lock
    this._setupPointerLock();

    // Start loop
    this.clock.start();
    this._loop();
  }

  _setupPointerLock() {
    const canvas = document.getElementById('game-canvas');
    const overlay = document.getElementById('pointer-lock-overlay');

    overlay.addEventListener('click', () => {
      canvas.requestPointerLock();
    });
    canvas.addEventListener('click', () => {
      if (this.state === 'playing' && !this.inventoryOpen) {
        canvas.requestPointerLock();
      }
    });

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === canvas;
      this.player.pointerLocked = locked;
      overlay.style.display = locked ? 'none' : 'flex';
      if (locked && !this.gameStarted) {
        this.gameStarted = true;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        document.exitPointerLock();
      }
    });
  }

  toggleInventory() {
    if (this.inventoryOpen) this.closeInventory();
    else this.openInventory();
  }

  openInventory() {
    this.inventoryOpen = true;
    document.exitPointerLock();
    document.getElementById('inventory-screen').style.display = 'flex';
    this.ui.updateInventory();
    // Track opens
    this.player.flags.inventoryOpenCount = (this.player.flags.inventoryOpenCount || 0) + 1;
  }

  closeInventory() {
    this.inventoryOpen = false;
    document.getElementById('inventory-screen').style.display = 'none';
    document.getElementById('game-canvas').requestPointerLock();
    this._setupCraftingListeners();
  }

  _setupCraftingListeners() {
    const craftBtn = document.getElementById('craft-btn');
    if (!craftBtn || craftBtn._bound) return;
    craftBtn._bound = true;
    craftBtn.addEventListener('click', () => {
      const slots = [...document.querySelectorAll('.craft-slot')].map(s => s.dataset.item || '');
      const result = tryGetCraftResult(slots);
      if (result) {
        // Consume
        for (const id of slots.filter(s => s)) this.player.removeItem(id, 1);
        this.player.addItem(result.id, result.count);
        this.ui.notify(`제작: ${getItem(result.id).name} x${result.count}`);
        this.ui.updateHotbar();
        this.ui.updateInventory();
      } else {
        this.ui.notify('제작 불가 — 재료를 확인하세요');
      }
    });
  }

  _loop() {
    requestAnimationFrame(() => this._loop());

    if (this.state !== 'playing') {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const delta = Math.min(this.clock.getDelta(), 0.05);

    // Timer
    if (this.gameStarted) {
      this.timeLeft -= delta;
      this.ui.updateTimer(this.timeLeft);

      if (this.timeLeft <= 0) {
        this._endGame(false);
        return;
      }
    }

    // Update systems
    this.player.update(delta, this.world);
    this.world.updateEntities(delta);

    // Check current mission
    this._checkMissions();

    // Render
    this.renderer.render(this.scene, this.camera);
  }

  _checkMissions() {
    if (this.currentMission >= MISSIONS.length) return;
    const mission = MISSIONS[this.currentMission];
    const state = this.player.getState();

    try {
      if (mission.check(state)) {
        this.ui.showMissionComplete(mission.text);
        this.currentMission++;

        if (this.currentMission >= MISSIONS.length) {
          this._endGame(true);
          return;
        }

        const next = MISSIONS[this.currentMission];
        this.ui.updateMission(next, this.currentMission + 1, MISSIONS.length);
        this.ui.buildMissionList(MISSIONS, this.currentMission);
        this.ui.notify(`✅ 미션 ${this.currentMission} 완료! → ${next.text}`);
      }
    } catch (e) {
      // Silent fail on mission check errors
    }
  }

  _endGame(won) {
    this.state = 'gameover';
    document.exitPointerLock();
    document.getElementById('game-hud').style.display = 'none';
    this.ui.showGameOver(won, this.currentMission, this.timeLeft);
  }
}

// Boot
window.addEventListener('load', () => {
  window.game = new Game();
});
