/* ============================================
   Cakey Bakey — Recipe Manager + Cupcake Catch
   ============================================ */

const STORAGE_KEY = 'cakey-bakey-recipes';
const BEST_SCORE_KEY = 'cakey-bakey-best-score';

const CATEGORY_EMOJI = {
  cake: '🎂',
  cookie: '🍪',
  cupcake: '🧁',
  bread: '🥐',
  other: '✨'
};

const CATEGORY_LABEL = {
  cake: 'Cake',
  cookie: 'Cookie',
  cupcake: 'Cupcake',
  bread: 'Bread & Pastry',
  other: 'Other'
};

// ── State ──
let recipes = [];
let viewingRecipeId = null;

// ── DOM ──
const recipeGrid = document.getElementById('recipe-grid');
const emptyState = document.getElementById('empty-state');
const recipeCount = document.getElementById('recipe-count');
const heroBestScore = document.getElementById('hero-best-score');
const searchInput = document.getElementById('search-input');

const recipeModal = document.getElementById('recipe-modal');
const viewModal = document.getElementById('view-modal');
const gameModal = document.getElementById('game-modal');

const recipeForm = document.getElementById('recipe-form');
const addRecipeBtn = document.getElementById('add-recipe-btn');
const modalClose = document.getElementById('modal-close');
const cancelBtn = document.getElementById('cancel-btn');
const viewClose = document.getElementById('view-close');
const viewContent = document.getElementById('view-content');
const editRecipeBtn = document.getElementById('edit-recipe-btn');
const deleteRecipeBtn = document.getElementById('delete-recipe-btn');

const gameFab = document.getElementById('game-fab');
const heroPlayBtn = document.getElementById('hero-play-btn');
const gameClose = document.getElementById('game-close');
const gameArea = document.getElementById('game-area');
const gameCanvas = document.getElementById('game-canvas');
const gameScoreEl = document.getElementById('game-score');
const gameTimeEl = document.getElementById('game-time');
const gameBestEl = document.getElementById('game-best');
const gameActionBtn = document.getElementById('game-action-btn');
const gameOverlay = document.getElementById('game-overlay');
const gameOverlayText = document.getElementById('game-overlay-text');

const navToggle = document.getElementById('nav-toggle');
const mainNav = document.getElementById('main-nav');
const navLinks = document.querySelectorAll('.nav-link');

// ══════════════════════════════════════════
//  RECIPES
// ══════════════════════════════════════════

function loadRecipes() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    recipes = saved ? JSON.parse(saved) : [];
  } catch {
    recipes = [];
  }
}

function saveRecipes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
}

function generateId() {
  return 'recipe-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7);
}

function getBestScore() {
  return parseInt(localStorage.getItem(BEST_SCORE_KEY) || '0', 10);
}

function setBestScore(val) {
  localStorage.setItem(BEST_SCORE_KEY, String(val));
  updateBestScoreUI(val);
}

function updateBestScoreUI(score) {
  const val = String(score);
  gameBestEl.textContent = val;
  heroBestScore.textContent = val;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function renderRecipes(filter = '') {
  const query = filter.toLowerCase().trim();
  const filtered = recipes.filter(r =>
    r.name.toLowerCase().includes(query) ||
    r.category.toLowerCase().includes(query) ||
    (r.ingredients && r.ingredients.toLowerCase().includes(query))
  );

  recipeCount.textContent = recipes.length;
  recipeGrid.querySelectorAll('.recipe-card').forEach(c => c.remove());

  if (filtered.length === 0) {
    emptyState.style.display = 'block';
    if (recipes.length > 0 && query) {
      emptyState.querySelector('h3').textContent = 'No matches found';
      emptyState.querySelector('p').innerHTML = 'Try a different search term.';
    } else {
      emptyState.querySelector('h3').textContent = 'No recipes yet';
      emptyState.querySelector('p').innerHTML = 'Your collection is empty. Click <strong>Add Recipe</strong> to save your first one.';
    }
    return;
  }

  emptyState.style.display = 'none';

  filtered.forEach(recipe => {
    const card = document.createElement('article');
    card.className = 'recipe-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');
    card.setAttribute('aria-label', `View recipe: ${recipe.name}`);

    const preview = recipe.ingredients
      ? recipe.ingredients.split('\n').filter(Boolean).slice(0, 2).join(', ')
      : 'Tap to view full recipe';

    card.innerHTML = `
      <span class="card-emoji" aria-hidden="true">${CATEGORY_EMOJI[recipe.category] || '✨'}</span>
      <h3 class="card-title">${escapeHtml(recipe.name)}</h3>
      <span class="card-category ${recipe.category}">${CATEGORY_LABEL[recipe.category] || 'Other'}</span>
      <p class="card-preview">${escapeHtml(preview)}</p>
    `;

    card.addEventListener('click', () => openViewModal(recipe.id));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openViewModal(recipe.id);
      }
    });

    recipeGrid.appendChild(card);
  });
}

// ── Modals ──

function openModal(overlay) {
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal(overlay) {
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

function openAddModal(editId = null) {
  recipeForm.reset();
  document.getElementById('recipe-id').value = '';

  if (editId) {
    const recipe = recipes.find(r => r.id === editId);
    if (!recipe) return;
    document.getElementById('modal-title').textContent = 'Edit Recipe';
    document.getElementById('recipe-id').value = recipe.id;
    document.getElementById('recipe-name').value = recipe.name;
    document.getElementById('recipe-category').value = recipe.category;
    document.getElementById('recipe-ingredients').value = recipe.ingredients || '';
    document.getElementById('recipe-steps').value = recipe.steps || '';
    document.getElementById('recipe-notes').value = recipe.notes || '';
  } else {
    document.getElementById('modal-title').textContent = 'Add Recipe';
  }

  openModal(recipeModal);
  document.getElementById('recipe-name').focus();
}

function openViewModal(id) {
  const recipe = recipes.find(r => r.id === id);
  if (!recipe) return;

  viewingRecipeId = id;

  viewContent.innerHTML = `
    <span class="card-emoji" aria-hidden="true">${CATEGORY_EMOJI[recipe.category] || '✨'}</span>
    <h2 class="view-recipe-title" id="view-recipe-title">${escapeHtml(recipe.name)}</h2>
    <span class="card-category ${recipe.category} view-recipe-category">${CATEGORY_LABEL[recipe.category]}</span>
    ${recipe.ingredients ? `<div class="view-section"><h4>Ingredients</h4><pre>${escapeHtml(recipe.ingredients)}</pre></div>` : ''}
    ${recipe.steps ? `<div class="view-section"><h4>Steps</h4><pre>${escapeHtml(recipe.steps)}</pre></div>` : ''}
    ${recipe.notes ? `<div class="view-section"><h4>Notes</h4><pre>${escapeHtml(recipe.notes)}</pre></div>` : ''}
  `;

  openModal(viewModal);
}

recipeForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const id = document.getElementById('recipe-id').value;
  const data = {
    id: id || generateId(),
    name: document.getElementById('recipe-name').value.trim(),
    category: document.getElementById('recipe-category').value,
    ingredients: document.getElementById('recipe-ingredients').value.trim(),
    steps: document.getElementById('recipe-steps').value.trim(),
    notes: document.getElementById('recipe-notes').value.trim(),
    createdAt: id ? (recipes.find(r => r.id === id)?.createdAt || Date.now()) : Date.now(),
    updatedAt: Date.now()
  };

  if (id) {
    const idx = recipes.findIndex(r => r.id === id);
    if (idx !== -1) recipes[idx] = data;
  } else {
    recipes.unshift(data);
  }

  saveRecipes();
  renderRecipes(searchInput.value);
  closeModal(recipeModal);
});

addRecipeBtn.addEventListener('click', () => openAddModal());
modalClose.addEventListener('click', () => closeModal(recipeModal));
cancelBtn.addEventListener('click', () => closeModal(recipeModal));
viewClose.addEventListener('click', () => closeModal(viewModal));

editRecipeBtn.addEventListener('click', () => {
  closeModal(viewModal);
  openAddModal(viewingRecipeId);
});

deleteRecipeBtn.addEventListener('click', () => {
  if (!viewingRecipeId) return;
  if (confirm('Delete this recipe permanently?')) {
    recipes = recipes.filter(r => r.id !== viewingRecipeId);
    saveRecipes();
    renderRecipes(searchInput.value);
    closeModal(viewModal);
    viewingRecipeId = null;
  }
});

searchInput.addEventListener('input', () => renderRecipes(searchInput.value));

[recipeModal, viewModal].forEach(overlay => {
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal(overlay);
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    [recipeModal, viewModal].forEach(o => {
      if (o.classList.contains('open')) closeModal(o);
    });
  }
});

// ══════════════════════════════════════════
//  NAVIGATION
// ══════════════════════════════════════════

navToggle.addEventListener('click', () => {
  const open = mainNav.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(open));
});

navLinks.forEach(link => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
});

function updateActiveNav() {
  const scrollY = window.scrollY + varHeaderOffset();
  let current = 'home';

  document.querySelectorAll('main > section[id]').forEach(section => {
    if (scrollY >= section.offsetTop - 100) {
      current = section.id;
    }
  });

  navLinks.forEach(link => {
    link.classList.toggle('active', link.dataset.section === current);
  });
}

function varHeaderOffset() {
  return parseInt(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 72;
}

window.addEventListener('scroll', updateActiveNav, { passive: true });

// ══════════════════════════════════════════
//  CUPCAKE CATCH — Canvas Game (30s timer)
// ══════════════════════════════════════════

const GAME_DURATION = 30;
const GOOD_TREATS = ['🧁', '🍰', '🍩', '🥐', '🍪'];
const BURNT_COOKIE = '🍪';

class CupcakeCatch {
  constructor(canvas, area) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.area = area;
    this.dpr = window.devicePixelRatio || 1;

    this.running = false;
    this.score = 0;
    this.timeLeft = GAME_DURATION;
    this.items = [];
    this.pops = [];

    this.plateX = 0;
    this.targetPlateX = 0;
    this.plateWidth = 72;
    this.plateY = 0;

    this.lastFrame = 0;
    this.spawnTimer = 0;
    this.timerAccumulator = 0;
    this.rafId = null;

    this.width = 0;
    this.height = 0;

    this._onResize = () => this.resize();
    this._onPointer = (e) => this.handlePointer(e);
    this._onTouch = (e) => this.handleTouch(e);
    this._onKey = (e) => this.handleKey(e);
  }

  resize() {
    const rect = this.area.getBoundingClientRect();
    this.width = rect.width;
    this.height = rect.height;

    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;
    this.canvas.style.width = this.width + 'px';
    this.canvas.style.height = this.height + 'px';

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.plateY = this.height - 36;
    if (this.plateX === 0) {
      this.plateX = this.width / 2;
      this.targetPlateX = this.plateX;
    }
  }

  bindEvents() {
    window.addEventListener('resize', this._onResize);
    this.area.addEventListener('pointermove', this._onPointer);
    this.area.addEventListener('touchmove', this._onTouch, { passive: false });
    window.addEventListener('keydown', this._onKey);
  }

  unbindEvents() {
    window.removeEventListener('resize', this._onResize);
    this.area.removeEventListener('pointermove', this._onPointer);
    this.area.removeEventListener('touchmove', this._onTouch);
    window.removeEventListener('keydown', this._onKey);
  }

  handlePointer(e) {
    if (!this.running) return;
    const rect = this.area.getBoundingClientRect();
    this.targetPlateX = e.clientX - rect.left;
  }

  handleTouch(e) {
    if (!this.running || !e.touches[0]) return;
    e.preventDefault();
    const rect = this.area.getBoundingClientRect();
    this.targetPlateX = e.touches[0].clientX - rect.left;
  }

  handleKey(e) {
    if (!this.running || !gameModal.classList.contains('open')) return;
    const step = this.width * 0.06;
    if (e.key === 'ArrowLeft')  this.targetPlateX -= step;
    if (e.key === 'ArrowRight') this.targetPlateX += step;
  }

  reset() {
    this.stop();
    this.score = 0;
    this.timeLeft = GAME_DURATION;
    this.items = [];
    this.pops = [];
    this.spawnTimer = 0;
    this.timerAccumulator = 0;
    this.plateX = this.width / 2;
    this.targetPlateX = this.plateX;

    gameScoreEl.textContent = '0';
    gameTimeEl.textContent = GAME_DURATION + 's';
    gameOverlay.classList.remove('hidden');
    gameOverlayText.textContent = 'Tap Start to play';
    gameActionBtn.textContent = 'Start';

    this.draw();
  }

  start() {
    this.reset();
    this.running = true;
    gameOverlay.classList.add('hidden');
    gameActionBtn.textContent = 'Playing…';
    gameActionBtn.disabled = true;
    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    gameActionBtn.disabled = false;
  }

  end() {
    this.stop();
    this.items = [];
    gameOverlay.classList.remove('hidden');
    gameOverlayText.textContent = `Time's up! Score: ${this.score}`;

    if (this.score > getBestScore()) {
      setBestScore(this.score);
      gameOverlayText.textContent += ' — New best!';
    }

    gameActionBtn.textContent = 'Play Again';
    this.draw();
  }

  spawnItem() {
    const isBad = Math.random() < 0.22;
    const size = 28;
    const elapsed = GAME_DURATION - this.timeLeft;
    const speed = 110 + elapsed * 2.5 + Math.random() * 40;

    this.items.push({
      x: size + Math.random() * (this.width - size * 2),
      y: -size,
      size,
      speed,
      isBad,
      emoji: isBad ? BURNT_COOKIE : GOOD_TREATS[Math.floor(Math.random() * GOOD_TREATS.length)],
      rotation: (Math.random() - 0.5) * 0.4,
      rotSpeed: (Math.random() - 0.5) * 2
    });
  }

  addPop(x, y, text, isBad) {
    this.pops.push({ x, y, baseY: y, text, isBad, life: 0.7 });
  }

  catchItem(item) {
    if (item.isBad) {
      this.score = Math.max(0, this.score - 5);
      this.addPop(item.x, item.y, '-5', true);
    } else {
      this.score += 10;
      this.addPop(item.x, item.y, '+10', false);
    }
    gameScoreEl.textContent = this.score;
  }

  update(dt) {
    const margin = this.plateWidth / 2 + 8;
    this.targetPlateX = Math.max(margin, Math.min(this.width - margin, this.targetPlateX));
    this.plateX += (this.targetPlateX - this.plateX) * Math.min(1, dt * 14);

    this.spawnTimer += dt;
    const interval = Math.max(0.35, 0.75 - (GAME_DURATION - this.timeLeft) * 0.012);
    if (this.spawnTimer >= interval) {
      this.spawnItem();
      this.spawnTimer = 0;
    }

    this.timerAccumulator += dt;
    if (this.timerAccumulator >= 1) {
      this.timeLeft = Math.max(0, this.timeLeft - 1);
      gameTimeEl.textContent = this.timeLeft + 's';
      this.timerAccumulator -= 1;

      if (this.timeLeft <= 0) {
        this.end();
        return;
      }
    }

    const plateLeft = this.plateX - this.plateWidth / 2;
    const plateRight = this.plateX + this.plateWidth / 2;
    const catchY = this.plateY - 8;

    this.items = this.items.filter(item => {
      item.y += item.speed * dt;
      item.rotation += item.rotSpeed * dt;

      const itemCenterX = item.x + item.size / 2;
      const itemBottom = item.y + item.size;

      if (itemBottom >= catchY && item.y < catchY + 20) {
        if (itemCenterX >= plateLeft && itemCenterX <= plateRight) {
          this.catchItem(item);
          return false;
        }
      }

      return item.y < this.height + 40;
    });

    this.pops = this.pops.filter(pop => {
      pop.life -= dt;
      pop.y = pop.baseY - (0.7 - pop.life) * 55;
      return pop.life > 0;
    });
  }

  drawPlate() {
    const ctx = this.ctx;
    const x = this.plateX;
    const y = this.plateY;

    ctx.save();
    ctx.fillStyle = '#c4b0d4';
    ctx.beginPath();
    ctx.ellipse(x, y + 8, this.plateWidth / 2, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#d8c8e4';
    ctx.beginPath();
    ctx.ellipse(x, y, this.plateWidth / 2 - 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#a890bc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(x, y + 8, this.plateWidth / 2, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawItem(item) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(item.x + item.size / 2, item.y + item.size / 2);
    ctx.rotate(item.rotation);
    ctx.font = `${item.size}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (item.isBad) {
      ctx.filter = 'grayscale(0.7) brightness(0.55) sepia(0.3)';
    }

    ctx.fillText(item.emoji, 0, 0);

    if (item.isBad) {
      ctx.filter = 'none';
      ctx.font = 'bold 11px DM Sans, sans-serif';
      ctx.fillStyle = '#8b4513';
      ctx.fillText('burnt', 0, item.size / 2 + 4);
    }

    ctx.restore();
  }

  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, '#f8f0fc');
    grad.addColorStop(1, '#ede4f5');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    this.items.forEach(item => this.drawItem(item));
    this.drawPlate();

    this.pops.forEach(pop => {
      ctx.save();
      ctx.globalAlpha = pop.life / 0.7;
      ctx.font = 'bold 15px DM Sans, sans-serif';
      ctx.fillStyle = pop.isBad ? '#e74c3c' : '#ff1493';
      ctx.textAlign = 'center';
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    });
  }

  loop(timestamp) {
    if (!this.running) return;

    const dt = Math.min((timestamp - this.lastFrame) / 1000, 0.05);
    this.lastFrame = timestamp;

    this.update(dt);
    this.draw();

    if (this.running) {
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }
  }

  open() {
    this.unbindEvents();
    this.resize();
    this.bindEvents();
    updateBestScoreUI(getBestScore());
    this.reset();
    openModal(gameModal);
  }

  close() {
    this.stop();
    this.unbindEvents();
    closeModal(gameModal);
  }
}

const cupcakeCatch = new CupcakeCatch(gameCanvas, gameArea);

function openGame() {
  cupcakeCatch.open();
}

gameFab.addEventListener('click', openGame);
heroPlayBtn.addEventListener('click', openGame);
gameClose.addEventListener('click', () => cupcakeCatch.close());

gameModal.addEventListener('click', (e) => {
  if (e.target === gameModal) cupcakeCatch.close();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && gameModal.classList.contains('open')) {
    cupcakeCatch.close();
  }
});

gameActionBtn.addEventListener('click', () => {
  if (cupcakeCatch.running) return;
  cupcakeCatch.start();
});

// ── Init ──
loadRecipes();
renderRecipes();
updateBestScoreUI(getBestScore());
updateActiveNav();
