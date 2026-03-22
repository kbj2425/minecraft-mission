// ── UI SYSTEM ──
class UI {
  constructor() {
    this.notifQueue = [];
    this.notifTimeout = null;
    this._missionListBuilt = false;
  }

  init() {
    this._buildHotbarSlots();
    this._buildInventoryGrid();
    this.updateStatusBars();
  }

  _buildHotbarSlots() {
    const container = document.getElementById('hotbar-slots');
    if (!container) return;
    container.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const slot = document.createElement('div');
      slot.className = 'hotbar-slot' + (i === 0 ? ' active' : '');
      slot.id = `hb-${i}`;
      slot.innerHTML = `<span class="slot-num">${i + 1}</span><span class="item-icon"></span><span class="item-count"></span>`;
      slot.addEventListener('click', () => {
        if (window.game && window.game.player) {
          window.game.player.hotbarIndex = i;
          this.updateHotbar();
        }
      });
      container.appendChild(slot);
    }
  }

  _buildInventoryGrid() {
    const grid = document.getElementById('inventory-grid');
    if (!grid) return;
    grid.innerHTML = '';
    for (let i = 0; i < 36; i++) {
      const slot = document.createElement('div');
      slot.className = 'inv-slot';
      slot.id = `inv-${i}`;
      slot.addEventListener('click', () => this._onInventorySlotClick(i));
      grid.appendChild(slot);
    }
  }

  _onInventorySlotClick(i) {
    if (!window.game || !window.game.player) return;
    const player = window.game.player;
    const item = player.inventory[i];
    if (!item) return;
    
    // Try to equip armor
    const info = getItem(item.id);
    if (info.type === 'armor') {
      player.armor[info.slot] = item.id;
      player.inventory[i] = null;
      this.notify(`${info.name} 착용!`);
    } else if (info.wearable) {
      player.armor.head = item.id;
      player.inventory[i] = null;
      this.notify(`${info.name} 착용!`);
    }
    this.updateInventory();
    this.updateHotbar();
  }

  updateHotbar() {
    if (!window.game || !window.game.player) return;
    const player = window.game.player;
    for (let i = 0; i < 9; i++) {
      const slot = document.getElementById(`hb-${i}`);
      if (!slot) continue;
      slot.className = 'hotbar-slot' + (i === player.hotbarIndex ? ' active' : '');
      const item = player.inventory[i];
      slot.querySelector('.item-icon').textContent = item ? getItem(item.id).icon : '';
      const countEl = slot.querySelector('.item-count');
      countEl.textContent = item && item.count > 1 ? item.count : '';
    }
  }

  updateInventory() {
    if (!window.game || !window.game.player) return;
    const player = window.game.player;
    for (let i = 0; i < 36; i++) {
      const slot = document.getElementById(`inv-${i}`);
      if (!slot) continue;
      const item = player.inventory[i];
      slot.innerHTML = item ? `${getItem(item.id).icon}${item.count > 1 ? `<span class="item-count">${item.count}</span>` : ''}` : '';
    }
  }

  updateStatusBars() {
    if (!window.game || !window.game.player) return;
    const player = window.game.player;
    const healthEl = document.getElementById('health-icons');
    const hungerEl = document.getElementById('hunger-icons');
    if (healthEl) {
      let h = '';
      for (let i = 0; i < 10; i++) {
        if (i * 2 < player.health) h += '<span class="heart">❤️</span>';
        else h += '<span class="heart" style="opacity:0.3">❤️</span>';
      }
      healthEl.innerHTML = h;
    }
    if (hungerEl) {
      let h = '';
      for (let i = 0; i < 10; i++) {
        if (i * 2 < player.hunger) h += '<span class="drumstick">🍗</span>';
        else h += '<span class="drumstick" style="opacity:0.3">🍗</span>';
      }
      hungerEl.innerHTML = h;
    }
  }

  updateTimer(seconds) {
    const el = document.getElementById('timer-text');
    if (!el) return;
    const s = Math.max(0, seconds);
    el.textContent = s.toFixed(2);
    const display = document.getElementById('timer-display');
    if (display) {
      display.className = '';
      if (s < 10) display.classList.add('critical');
      else if (s < 20) display.classList.add('warning');
    }
  }

  updateMission(mission, index, total) {
    const numEl = document.getElementById('current-mission-num');
    const textEl = document.getElementById('mission-text');
    const fillEl = document.getElementById('mission-progress-fill');
    if (numEl) numEl.textContent = index;
    if (textEl) textEl.textContent = mission ? `${index}. ${mission.text}` : '클리어!';
    if (mission && mission.hint) textEl.title = mission.hint;
    if (fillEl) fillEl.style.width = `${(index / total) * 100}%`;
  }

  buildMissionList(missions, currentIndex) {
    const list = document.getElementById('mission-list-items');
    if (!list) return;
    list.innerHTML = '';
    const start = Math.max(0, currentIndex - 3);
    const end = Math.min(missions.length, currentIndex + 7);
    for (let i = start; i < end; i++) {
      const div = document.createElement('div');
      div.className = 'mission-item' + (i < currentIndex ? ' done' : i === currentIndex ? ' current' : '');
      div.textContent = `${i + 1}. ${missions[i].text}`;
      list.appendChild(div);
    }
  }

  showMissionComplete(missionText) {
    const flash = document.createElement('div');
    flash.className = 'mission-flash';
    flash.textContent = `✅ ${missionText}`;
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 900);
  }

  notify(message) {
    const el = document.createElement('div');
    el.className = 'notification';
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }

  showGameOver(won, missionsDone, timeLeft) {
    const screen = document.getElementById('gameover-screen');
    const title = document.getElementById('gameover-title');
    const subtitle = document.getElementById('gameover-subtitle');
    const score = document.getElementById('final-score');
    if (!screen) return;

    if (won) {
      title.textContent = '🏆 게임 클리어!';
      title.style.color = '#ffcc00';
      subtitle.textContent = '모든 100개 미션을 완료했습니다!';
    } else {
      title.textContent = '⏰ 시간 초과!';
      title.style.color = '#cc2222';
      subtitle.textContent = '1분 안에 클리어하지 못했습니다.';
    }
    score.innerHTML = `
      <span>완료 미션: ${missionsDone} / 100</span>
      <span>남은 시간: ${Math.max(0, timeLeft).toFixed(2)}초</span>
    `;
    screen.style.display = 'flex';
    document.getElementById('game-hud').style.display = 'none';
  }

  hideGameOver() {
    const screen = document.getElementById('gameover-screen');
    if (screen) screen.style.display = 'none';
  }
}
