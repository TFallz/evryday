const STORAGE_KEY = 'evryday_pwa_v7';
const TABS = ['inicio', 'agenda', 'corpo', 'estoque', 'gastos', 'profile'];
const NOW = new Date();
const CURRENT_MONTH_KEY = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, '0')}`;
const TODAY_ISO = `${NOW.getFullYear()}-${String(NOW.getMonth() + 1).padStart(2, '0')}-${String(NOW.getDate()).padStart(2, '0')}`;

const GASTO_COLORS = {
  'estética facial': '#f28b9a',
  'produto estético': '#d99b9b',
  'manicure': '#fbbf24',
  'cabelo': '#c084fc',
  'exame': '#38bdf8',
  'massagem': '#34d399',
  'depilação': '#a78bfa'
};

const CAT_COLORS = {
  'cronograma capilar': '#d99b9b',
  'skincare': '#fbbf24',
  'treino': '#34d399',
  'consulta': '#38bdf8',
  'manicure': '#f472b6'
};

const DEFAULT_STATE = {
  theme: 'dark',
  activeTab: 'inicio',
  profile: { name: 'Meu Espaço', avatar: null },
  agendaMonth: CURRENT_MONTH_KEY,
  gastosMonth: CURRENT_MONTH_KEY,
  selectedDay: NOW.getDate(),
  corpoSelectedDate: TODAY_ISO,
  calorieGoal: 2000,
  showGoalOverlay: false,
  closedMonths: {},
  recentImages: [],
  tarefas: [
    { id: 1, date: TODAY_ISO, month: CURRENT_MONTH_KEY, dia: NOW.getDate(), titulo: 'Máscara de hidratação', hora: '07:30', cat: 'cronograma capilar', rec: 'Recorrente mensal', status: 'Pendente', isAppointment: false, img: null },
    { id: 2, date: TODAY_ISO, month: CURRENT_MONTH_KEY, dia: NOW.getDate(), titulo: 'Rotina noturna', hora: '22:00', cat: 'skincare', rec: 'Recorrente diária', status: 'Pendente', isAppointment: false, img: null },
    { id: 3, date: TODAY_ISO, month: CURRENT_MONTH_KEY, dia: NOW.getDate(), titulo: 'Musculação: pernas', hora: '18:30', cat: 'treino', rec: 'Única', status: 'Feito', isAppointment: false, img: null }
  ],
  produtos: [
    { id: 1, nome: 'Protetor solar FPS 50', preco: 64.0, cat: 'estética facial', status: 'esgotado', img: null },
    { id: 2, nome: 'Máscara de manteiga de karité', preco: 42.9, cat: 'cabelo', status: 'acabando', img: null },
    { id: 3, nome: 'Esmalte em gel nude', preco: 29.9, cat: 'manicure', status: 'acabando', img: null },
    { id: 4, nome: 'Sérum de niacinamida', preco: 58.5, cat: 'produto estético', status: 'em estoque', img: null },
    { id: 5, nome: 'Shampoo sem sulfato', preco: 37.8, cat: 'cabelo', status: 'em estoque', img: null }
  ],
  wishlist: [
    { id: 1, nome: 'Vitamina C Sérum', preco: 119.9, prio: 1, cat: 'produto estético' },
    { id: 2, nome: 'Escova massageadora', preco: 45.0, prio: 2, cat: 'cabelo' }
  ],
  gastos: [
    { id: 101, nome: 'Protetor solar FPS 50', valor: 64.0, cat: 'estética facial', data: TODAY_ISO, status: 'Pendente', isFutureFromStock: true, origemEstoqueId: 1, img: null },
    { id: 2, nome: 'Manicure mensal', valor: 85.0, cat: 'manicure', data: `${CURRENT_MONTH_KEY}-10`, status: 'Pago', img: null },
    { id: 3, nome: 'Massagem relaxante', valor: 220.0, cat: 'massagem', data: '2026-11-22', status: 'Pago', img: null },
    { id: 4, nome: 'Exames de rotina', valor: 150.0, cat: 'exame', data: '2026-10-14', status: 'Pago', img: null }
  ],
  corpo: [
    { date: '2026-07-15', data: '15 de jul.', peso: 98.0, cons: 1950, goal: 2000 },
    { date: '2026-09-15', data: '15 de set.', peso: 91.0, cons: 1850, goal: 2000 },
    { date: '2026-11-15', data: '15 de nov.', peso: 82.0, cons: 1750, goal: 2000 },
    { date: `${CURRENT_MONTH_KEY}-18`, data: '18 de dez.', peso: 80.5, cons: 2180, goal: 2000 },
    { date: `${CURRENT_MONTH_KEY}-20`, data: '20 de dez.', peso: 80.5, cons: 2450, goal: 2000 },
    { date: TODAY_ISO, data: 'Hoje', peso: 80.0, cons: 1820, goal: 2000 }
  ]
};

let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || JSON.parse(JSON.stringify(DEFAULT_STATE));
if (!state.profile) state.profile = { name: 'Meu Espaço', avatar: null };
if (!state.calorieGoal) state.calorieGoal = 2000;
if (!state.corpoSelectedDate) state.corpoSelectedDate = TODAY_ISO;
if (!state.closedMonths) state.closedMonths = {};
if (!state.theme) state.theme = 'dark';

let gastoChartType = 'bar';
let corpoRange = 'mes';
let chartGastosInstance = null;
let chartCorpoInstance = null;
let tempImages = { tarefa: null, editTarefa: null, produto: null, editProduto: null, gasto: null, editGasto: null };
let estoqueSort = 'recente';
let estoqueCatFilter = 'todas';
let modoAgendamento = { tarefa: false, edit: false };
let pendingConfirmAction = null;
let modalCloseTimer = null;

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function fmtBRL(v) {
  return Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatMonthLabel(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

function addMonths(monthKey, delta) {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function isoToParts(iso) {
  const [y, m, d] = (iso || TODAY_ISO).split('-').map(Number);
  return { y, m, d, month: `${y}-${String(m).padStart(2, '0')}` };
}

function changeMonth(section, delta) {
  if (section === 'agenda') {
    const nextMonth = addMonths(state.agendaMonth, delta);
    state.agendaMonth = nextMonth;
    state.selectedDay = nextMonth === CURRENT_MONTH_KEY ? NOW.getDate() : 1;
    animateContainerSwap('#agenda-lista', renderAgenda);
  } else {
    state.gastosMonth = addMonths(state.gastosMonth, delta);
    animateContainerSwap('#gastos-lista', renderGastos);
  }
  save();
}

function animateContainerSwap(selector, fn) {
  const el = document.querySelector(selector);
  if (el) {
    el.style.transition = 'opacity 0.16s ease, transform 0.16s ease';
    el.style.opacity = '0.25';
    el.style.transform = 'translateY(6px)';
  }
  fn();
  requestAnimationFrame(() => {
    const nextEl = document.querySelector(selector);
    if (nextEl) {
      nextEl.style.opacity = '1';
      nextEl.style.transform = 'translateY(0)';
    }
  });
}

/* TEMA */
function applyTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.body.setAttribute('data-theme', state.theme);
  document.documentElement.classList.toggle('dark', state.theme === 'dark');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = state.theme === 'light' ? '#f6f4f5' : '#111114';

  const darkOpt = document.getElementById('theme-opt-dark');
  const lightOpt = document.getElementById('theme-opt-light');
  if (darkOpt && lightOpt) {
    darkOpt.classList.toggle('border-roseGold', state.theme === 'dark');
    darkOpt.classList.toggle('ring-2', state.theme === 'dark');
    darkOpt.classList.toggle('ring-roseGold/50', state.theme === 'dark');
    lightOpt.classList.toggle('border-roseGold', state.theme === 'light');
    lightOpt.classList.toggle('ring-2', state.theme === 'light');
    lightOpt.classList.toggle('ring-roseGold/50', state.theme === 'light');
  }
}

function setTheme(theme) {
  applyTheme(theme);
  save();
  renderCorpo();
  renderGastos();
  closeModals();
}

/* FECHAMENTO DE MÊS (SNAPSHOT) */
function isMonthLocked(monthKey) {
  return Boolean(monthKey && monthKey < CURRENT_MONTH_KEY);
}

function lockPastMonthsSnapshots() {
  let changed = false;
  const monthKeys = new Set([
    ...state.gastos.map(g => (g.data || '').slice(0, 7)),
    ...state.corpo.map(c => (c.date || '').slice(0, 7))
  ]);

  monthKeys.forEach(mk => {
    if (!isMonthLocked(mk)) return;
    if (!state.closedMonths[mk]) {
      const total = state.gastos.filter(g => (g.data || '').slice(0, 7) === mk).reduce((s, g) => s + Number(g.valor || 0), 0);
      state.closedMonths[mk] = { goal: state.calorieGoal, gastoTotal: total, lockedAt: TODAY_ISO };
      changed = true;
    }
    state.gastos.forEach(g => {
      if ((g.data || '').slice(0, 7) === mk && g.lockedValor == null) {
        g.lockedValor = Number(g.valor || 0);
        changed = true;
      }
    });
    state.corpo.forEach(c => {
      if ((c.date || '').slice(0, 7) === mk && c.lockedGoal == null) {
        c.lockedGoal = c.goal || state.calorieGoal;
        changed = true;
      }
    });
  });

  state.gastos.forEach(g => {
    if (g.status === 'Pendente' && (g.data || '').slice(0, 7) < CURRENT_MONTH_KEY) {
      g.data = TODAY_ISO;
      changed = true;
    }
  });
  if (changed) save();
}

function getEffectiveGastoValor(g) {
  const mk = (g.data || '').slice(0, 7);
  if (isMonthLocked(mk) && g.lockedValor != null) return Number(g.lockedValor);
  return Number(g.valor || 0);
}

function getEffectiveGoalForDate(dateStr, rec = null) {
  const mk = (dateStr || '').slice(0, 7);
  if (isMonthLocked(mk)) {
    if (rec && rec.lockedGoal != null) return Number(rec.lockedGoal);
    if (state.closedMonths[mk]?.goal != null) return Number(state.closedMonths[mk].goal);
  }
  return Number(state.calorieGoal || 2000);
}

/* PERFIL */
function getInitial(name) {
  const trimmed = (name || '').trim();
  return trimmed ? trimmed.slice(0, 1).toUpperCase() : 'M';
}

function renderProfile() {
  const nameInput = document.getElementById('profile-name-input');
  const avatarImg = document.getElementById('profile-avatar-img');
  const avatarInitial = document.getElementById('profile-avatar-initial');
  const navBadge = document.getElementById('nav-profile-badge');
  const initial = getInitial(state.profile.name);

  if (nameInput && document.activeElement !== nameInput) nameInput.value = state.profile.name ?? '';

  if (state.profile.avatar) {
    if (avatarImg) { avatarImg.src = state.profile.avatar; avatarImg.classList.remove('hidden'); }
    if (avatarInitial) avatarInitial.classList.add('hidden');
    if (navBadge) navBadge.innerHTML = `<img src="${state.profile.avatar}" alt="Perfil" class="w-full h-full object-cover" />`;
  } else {
    if (avatarImg) avatarImg.classList.add('hidden');
    if (avatarInitial) { avatarInitial.textContent = initial; avatarInitial.classList.remove('hidden'); }
    if (navBadge) navBadge.textContent = initial;
  }
}

function saveProfileName(name) {
  state.profile.name = name;
  save();
  renderProfile();
}

function finalizeProfileName(name) {
  state.profile.name = (name || '').trim() || 'Meu Espaço';
  save();
  const input = document.getElementById('profile-name-input');
  if (input) input.value = state.profile.name;
  renderProfile();
}

function handleProfileAvatar(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => { state.profile.avatar = e.target.result; save(); renderProfile(); };
  reader.readAsDataURL(file);
}

function clearProfileAvatar() {
  state.profile.avatar = null;
  save();
  renderProfile();
}

/* NAVEGAÇÃO COLADA LADO A LADO + GOTA ROSA */
function moveNavIndicator(tab) {
  const nav = document.getElementById('liquid-nav');
  const indicator = document.getElementById('nav-indicator');
  const btn = document.querySelector(`.nav-btn[data-tab="${tab}"]`);
  if (!nav || !indicator || !btn) return;
  const navRect = nav.getBoundingClientRect();
  const btnRect = btn.getBoundingClientRect();
  indicator.style.width = `${btnRect.width}px`;
  indicator.style.transform = `translateX(${btnRect.left - navRect.left}px)`;
}

function switchTab(tab) {
  const idx = Math.max(0, TABS.indexOf(tab));
  state.activeTab = tab;
  const track = document.getElementById('pages-track');
  if (track) track.style.transform = `translateX(-${idx * 100}%)`;

  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.remove('text-rose-accent');
    b.classList.add('text-muted');
  });
  const active = document.querySelector(`.nav-btn[data-tab="${tab}"]`);
  if (active) {
    active.classList.add('text-rose-accent');
    active.classList.remove('text-muted');
  }
  moveNavIndicator(tab);

  if (tab === 'inicio') renderInicio();
  if (tab === 'agenda') renderAgenda();
  if (tab === 'corpo') renderCorpo();
  if (tab === 'estoque') renderEstoque();
  if (tab === 'gastos') renderGastos();
  if (tab === 'profile') renderProfile();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

window.addEventListener('resize', () => moveNavIndicator(state.activeTab || 'inicio'));

/* MODAIS COM ANIMAÇÃO FADE + SCALE */
function openModal(id, presetDate = null) {
  clearTimeout(modalCloseTimer);
  const overlay = document.getElementById('modal-overlay');
  const box = document.getElementById(id);
  overlay.classList.remove('hidden');
  document.querySelectorAll('.modal-box').forEach(m => {
    m.classList.add('hidden');
    m.classList.remove('is-open');
  });
  box.classList.remove('hidden');

  if (id === 'modal-tarefa') {
    setModoAgendamento('tarefa', false);
    const { y, m } = isoToParts(`${state.agendaMonth}-01`);
    document.getElementById('t-data').value = state.agendaMonth === CURRENT_MONTH_KEY
      ? TODAY_ISO
      : `${y}-${String(m).padStart(2, '0')}-${String(state.selectedDay).padStart(2, '0')}`;
  }
  if (id === 'modal-gasto') document.getElementById('g-data').value = TODAY_ISO;
  if (id === 'modal-corpo') {
    const targetDate = presetDate || state.corpoSelectedDate || TODAY_ISO;
    document.getElementById('c-data').value = targetDate;
    const existing = state.corpo.find(c => c.date === targetDate);
    document.getElementById('c-peso').value = existing ? existing.peso : '';
    document.getElementById('c-cons').value = existing ? existing.cons : '';
  }
  if (id === 'modal-meta-corpo') document.getElementById('meta-kcal-input').value = state.calorieGoal;
  if (id === 'modal-tema') applyTheme(state.theme);

  renderImagePickers();
  requestAnimationFrame(() => {
    overlay.classList.add('is-open');
    box.classList.add('is-open');
  });
}

function closeModals() {
  const overlay = document.getElementById('modal-overlay');
  const openBox = document.querySelector('.modal-box.is-open');
  overlay.classList.remove('is-open');
  if (openBox) openBox.classList.remove('is-open');
  clearTimeout(modalCloseTimer);
  modalCloseTimer = setTimeout(() => {
    overlay.classList.add('hidden');
    document.querySelectorAll('.modal-box').forEach(m => m.classList.add('hidden'));
  }, 240);
}

/* POP-UP APAGAR / RESTAURAR */
function openApagarRestaurarModal() {
  pendingConfirmAction = null;
  document.getElementById('apagar-step-choose').classList.remove('hidden');
  document.getElementById('apagar-step-confirm').classList.add('hidden');
  openModal('modal-apagar-restaurar');
}

function prepareConfirmAction(type) {
  pendingConfirmAction = type;
  document.getElementById('apagar-step-choose').classList.add('hidden');
  document.getElementById('apagar-step-confirm').classList.remove('hidden');
  if (type === 'restore') {
    document.getElementById('confirm-action-title').textContent = 'Restaurar dados de exemplo?';
    document.getElementById('confirm-action-desc').textContent = 'Isso substituirá os registros atuais pelos dados iniciais de demonstração.';
  } else {
    document.getElementById('confirm-action-title').textContent = 'Apagar todos os dados?';
    document.getElementById('confirm-action-desc').textContent = 'Essa ação limpa tarefas, agenda, estoque, wishlist, gastos e histórico corporal.';
  }
}

function backToApagarChoose() {
  pendingConfirmAction = null;
  document.getElementById('apagar-step-confirm').classList.add('hidden');
  document.getElementById('apagar-step-choose').classList.remove('hidden');
}

function executeConfirmedAction() {
  const themeKeep = state.theme;
  if (pendingConfirmAction === 'restore') {
    state = JSON.parse(JSON.stringify(DEFAULT_STATE));
    state.theme = themeKeep;
  } else if (pendingConfirmAction === 'wipe') {
    state = {
      theme: themeKeep,
      activeTab: 'profile',
      profile: { name: 'Meu Espaço', avatar: null },
      agendaMonth: CURRENT_MONTH_KEY,
      gastosMonth: CURRENT_MONTH_KEY,
      selectedDay: NOW.getDate(),
      corpoSelectedDate: TODAY_ISO,
      calorieGoal: 2000,
      showGoalOverlay: false,
      closedMonths: {},
      recentImages: [],
      tarefas: [],
      produtos: [],
      wishlist: [],
      gastos: [],
      corpo: []
    };
  }
  save();
  closeModals();
  init();
}

/* AGENDAMENTO */
function setModoAgendamento(target, active) {
  modoAgendamento[target] = active;
  const isEdit = target === 'edit';
  const fields = document.getElementById(isEdit ? 'edit-t-agendamento-fields' : 't-agendamento-fields');
  const btn = document.getElementById(isEdit ? 'btn-edit-agendamento' : 'btn-alternar-agendamento');
  const title = document.getElementById('modal-tarefa-titulo');
  fields.classList.toggle('hidden', !active);
  btn.textContent = active ? 'Atividade' : 'Agendamento';
  btn.classList.toggle('rose-gradient-btn', active);
  if (!isEdit && title) title.textContent = active ? 'Novo agendamento' : 'Nova atividade';
}

function toggleModoAgendamento(target) {
  setModoAgendamento(target, !modoAgendamento[target]);
}

/* IMAGENS */
function renderImagePickers() {
  document.querySelectorAll('.img-picker-slot').forEach(slot => {
    const target = slot.dataset.target;
    const current = tempImages[target];
    slot.innerHTML = `
      <div class="space-y-2 pt-1">
        <div class="flex items-center justify-between gap-2">
          <label class="cursor-pointer inline-flex items-center gap-2 text-xs bg-bg border border-cardBorder hover:border-roseGold px-3 py-2 rounded-xl text-soft">
            <span>Anexar imagem</span>
            <input type="file" accept="image/*" class="hidden" onchange="handleImageUpload(event, '${target}')"/>
          </label>
          ${current ? `<img src="${current}" class="w-9 h-9 rounded-lg object-cover border border-roseGold/50"/>` : `<span class="text-[11px] text-muted">Sem imagem</span>`}
        </div>
        ${state.recentImages.length ? `
          <div class="flex gap-1.5 overflow-x-auto hide-scrollbar">
            ${state.recentImages.map((src, i) => `
              <button type="button" onclick="pickRecentImage('${target}', ${i})" class="shrink-0 w-9 h-9 rounded-lg overflow-hidden border ${current === src ? 'border-roseGold' : 'border-cardBorder'}">
                <img src="${src}" class="w-full h-full object-cover"/>
              </button>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  });
}

function handleImageUpload(event, target) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const dataUrl = e.target.result;
    tempImages[target] = dataUrl;
    if (!state.recentImages.includes(dataUrl)) {
      state.recentImages.unshift(dataUrl);
      state.recentImages = state.recentImages.slice(0, 8);
      save();
    }
    renderImagePickers();
  };
  reader.readAsDataURL(file);
}

function pickRecentImage(target, index) {
  tempImages[target] = state.recentImages[index];
  renderImagePickers();
}

function createHatchedPattern(ctx, hexColor) {
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 10; pCanvas.height = 10;
  const pctx = pCanvas.getContext('2d');
  pctx.fillStyle = `${hexColor}33`;
  pctx.fillRect(0, 0, 10, 10);
  pctx.strokeStyle = `${hexColor}aa`;
  pctx.lineWidth = 2;
  pctx.beginPath(); pctx.moveTo(0, 10); pctx.lineTo(10, 0); pctx.stroke();
  return ctx.createPattern(pCanvas, 'repeat');
}

/* FONTE ÚNICA DE TAREFAS / RECORRÊNCIAS */
function getTasksForDate(isoDate) {
  const target = new Date(`${isoDate}T12:00:00`);
  const { month, d } = isoToParts(isoDate);

  return state.tarefas.filter(t => {
    const baseIso = t.date || `${t.month || CURRENT_MONTH_KEY}-${String(t.dia || 1).padStart(2, '0')}`;
    if (t.rec === 'Recorrente diária') return baseIso <= isoDate;
    if (t.rec === 'Recorrente semanal') {
      const baseDt = new Date(`${baseIso}T12:00:00`);
      return baseIso <= isoDate && baseDt.getDay() === target.getDay();
    }
    if (t.rec === 'Recorrente mensal') return (t.dia || Number(baseIso.slice(8, 10))) === d;
    return baseIso === isoDate || (t.month === month && t.dia === d);
  });
}

function sortTasks(list) {
  return [...list].sort((a, b) => {
    const aDone = a.status === 'Feito' ? 1 : 0;
    const bDone = b.status === 'Feito' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;
    return (a.hora || '99:99').localeCompare(b.hora || '99:99');
  });
}

function buildTaskCardHTML(t, showICS = false, isInicio = false) {
  const done = t.status === 'Feito';
  const metaExtra = t.isAppointment && t.local ? ` · ${t.local}` : '';
  return `
    <div class="swipe-wrap" data-task-id="${t.id}">
      <div class="swipe-actions">
        <button type="button" onclick="openEditTarefa(${t.id})" class="w-20 bg-zinc-800 text-rose-300 text-xs font-semibold flex items-center justify-center">Editar</button>
        <button type="button" onclick="deleteTarefa(${t.id})" class="w-20 bg-rose-600/90 text-white text-xs font-semibold rounded-r-2xl flex items-center justify-center">Apagar</button>
      </div>
      <div class="swipe-card bg-card border border-cardBorder rounded-2xl p-4 flex flex-col gap-3">
        <div class="flex items-start gap-3">
          <div class="relative w-11 h-11 rounded-xl overflow-hidden border border-cardBorder shrink-0 ${done ? 'thumb-done' : ''}">
            ${t.img
              ? `<img src="${t.img}" class="w-full h-full object-cover"/>`
              : `<div class="w-full h-full bg-bg flex items-center justify-center text-rose-accent text-xs font-bold">•</div>`
            }
            ${done ? `
              <div class="absolute inset-0 bg-emerald-950/45 flex items-center justify-center">
                <span class="w-6 h-6 rounded-full bg-emerald-500 text-zinc-950 flex items-center justify-center shadow">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
                </span>
              </div>
            ` : ''}
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-sm truncate ${done ? 'line-through text-muted' : ''}">${t.titulo}</p>
            <p class="text-xs text-muted mt-0.5">${t.hora} · ${t.rec} · ${t.cat}${metaExtra}</p>
            ${t.isAppointment && (t.local || t.preparo) ? `<p class="text-[11px] text-rose-accent mt-0.5">${[t.local, t.preparo].filter(Boolean).join(' • ')}</p>` : ''}
          </div>
          ${!isInicio ? `<span class="text-[10px] font-medium px-2 py-0.5 rounded-full text-zinc-950 shrink-0" style="background:${CAT_COLORS[t.cat] || '#d99b9b'}">${t.cat}</span>` : ''}
        </div>
        <div class="flex items-center justify-end gap-2">
          ${showICS && t.isAppointment ? `<button type="button" onclick="downloadICS(${t.id})" class="text-[11px] px-2.5 py-1 rounded-full bg-bg border border-cardBorder text-rose-accent">Exportar .ics</button>` : ''}
          <span class="text-[11px] font-medium px-2.5 py-1 rounded-full ${done ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'}">${t.status}</span>
          <button type="button" onclick="event.stopPropagation(); ${isInicio ? `animateToggleInicio(${t.id})` : `toggleTarefa(${t.id})`}" aria-label="${done ? 'Desfazer' : 'Marcar feito'}"
            class="w-9 h-9 rounded-full ${done ? 'bg-rose-500/15 border-rose-500/40 text-rose-500' : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'} border flex items-center justify-center active:scale-95 transition">
            ${done
              ? `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M6 6l12 12M18 6L6 18"/></svg>`
              : `<svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>`
            }
          </button>
        </div>
      </div>
    </div>
  `;
}

/* INÍCIO */
function renderInicio() {
  document.getElementById('inicio-data').textContent = NOW.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const hoje = sortTasks(getTasksForDate(TODAY_ISO));
  document.getElementById('count-pendentes').textContent = hoje.filter(t => t.status === 'Pendente').length;
  document.getElementById('count-feitos').textContent = hoje.filter(t => t.status === 'Feito').length;
  document.getElementById('inicio-lista').innerHTML = hoje.map(t => buildTaskCardHTML(t, false, true)).join('')
    || `<p class="text-xs text-muted text-center py-6">Nenhuma tarefa registrada para hoje.</p>`;
  bindSwipeCards('#inicio-lista');
}

function animateToggleInicio(id) {
  const wrap = document.querySelector(`#inicio-lista .swipe-wrap[data-task-id="${id}"]`);
  const list = document.getElementById('inicio-lista');
  const t = state.tarefas.find(x => x.id === id);
  if (!wrap || !list || !t) return toggleTarefa(id);

  const goingDown = t.status !== 'Feito';
  const wraps = [...list.querySelectorAll('.swipe-wrap')];
  const currentIdx = wraps.indexOf(wrap);
  const targetIdx = goingDown ? wraps.length - 1 : 0;
  const deltaY = (targetIdx - currentIdx) * (wrap.getBoundingClientRect().height + 12);

  wraps.forEach((other, i) => {
    other.style.transition = 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.25s ease';
    if (i === currentIdx) {
      other.style.zIndex = '20';
      other.style.position = 'relative';
      other.style.transform = `translateY(${deltaY}px) scale(0.98)`;
      other.style.boxShadow = '0 12px 28px rgba(0,0,0,0.35)';
    } else if (goingDown && i > currentIdx) {
      other.style.transform = `translateY(-${wrap.getBoundingClientRect().height + 12}px)`;
    } else if (!goingDown && i < currentIdx) {
      other.style.transform = `translateY(${wrap.getBoundingClientRect().height + 12}px)`;
    }
  });

  setTimeout(() => {
    toggleTarefa(id);
  }, 310);
}

function bindSwipeCards(containerSelector = 'body') {
  const MAX_SWIPE = 160;
  document.querySelectorAll(`${containerSelector} .swipe-wrap`).forEach(wrap => {
    const card = wrap.querySelector('.swipe-card');
    let startX = 0, startY = 0, currentX = 0, openOffset = 0, dragging = false, movedHorizontally = false;
    card.addEventListener('touchstart', e => {
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
      movedHorizontally = false; dragging = true; card.classList.add('dragging');
      document.querySelectorAll('.swipe-wrap').forEach(other => {
        if (other !== wrap) {
          other.classList.remove('open', 'swiping');
          const c = other.querySelector('.swipe-card');
          if (c) c.style.transform = 'translateX(0px)';
        }
      });
    }, { passive: true });
    card.addEventListener('touchmove', e => {
      if (!dragging) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (!movedHorizontally && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        movedHorizontally = true; wrap.classList.add('swiping');
      }
      if (!movedHorizontally) return;
      currentX = Math.max(-MAX_SWIPE, Math.min(0, openOffset + dx));
      card.style.transform = `translateX(${currentX}px)`;
    }, { passive: true });
    card.addEventListener('touchend', () => {
      if (!dragging) return;
      dragging = false; card.classList.remove('dragging');
      if (!movedHorizontally) return;
      const isOpen = currentX < -65;
      openOffset = isOpen ? -MAX_SWIPE : 0;
      wrap.classList.toggle('open', isOpen); wrap.classList.toggle('swiping', isOpen);
      card.style.transform = `translateX(${openOffset}px)`;
    });
  });
}

function toggleTarefa(id) {
  const t = state.tarefas.find(x => x.id === id);
  if (t) t.status = t.status === 'Feito' ? 'Pendente' : 'Feito';
  save(); renderInicio(); renderAgenda();
}

function addTarefa() {
  const titulo = document.getElementById('t-titulo').value.trim();
  if (!titulo) return;
  const date = document.getElementById('t-data').value || TODAY_ISO;
  const { month, d } = isoToParts(date);
  const isAppt = modoAgendamento.tarefa;

  state.tarefas.push({
    id: Date.now(), date, month, dia: d, titulo,
    hora: document.getElementById('t-hora').value || '08:00',
    cat: document.getElementById('t-cat').value,
    rec: document.getElementById('t-rec').value,
    status: 'Pendente', isAppointment: isAppt,
    lembrete: isAppt ? document.getElementById('t-lembrete').value : null,
    local: isAppt ? document.getElementById('t-local').value.trim() : '',
    preparo: isAppt ? document.getElementById('t-preparo').value.trim() : '',
    img: tempImages.tarefa
  });

  document.getElementById('t-titulo').value = '';
  document.getElementById('t-local').value = '';
  document.getElementById('t-preparo').value = '';
  tempImages.tarefa = null;
  state.agendaMonth = month; state.selectedDay = d;
  save(); closeModals(); renderInicio(); renderAgenda();
}

function openEditTarefa(id) {
  const t = state.tarefas.find(x => x.id === id);
  if (!t) return;
  document.getElementById('edit-t-id').value = t.id;
  document.getElementById('edit-t-titulo').value = t.titulo;
  document.getElementById('edit-t-data').value = t.date || `${t.month || CURRENT_MONTH_KEY}-${String(t.dia || 1).padStart(2, '0')}`;
  document.getElementById('edit-t-hora').value = t.hora;
  document.getElementById('edit-t-cat').value = t.cat;
  document.getElementById('edit-t-rec').value = t.rec;
  document.getElementById('edit-t-lembrete').value = t.lembrete || '1d';
  document.getElementById('edit-t-local').value = t.local || '';
  document.getElementById('edit-t-preparo').value = t.preparo || '';
  tempImages.editTarefa = t.img || null;
  openModal('modal-editar-tarefa');
  setModoAgendamento('edit', Boolean(t.isAppointment));
}

function saveEditTarefa() {
  const id = Number(document.getElementById('edit-t-id').value);
  const t = state.tarefas.find(x => x.id === id);
  if (!t) return;
  const titulo = document.getElementById('edit-t-titulo').value.trim();
  if (!titulo) return;
  const date = document.getElementById('edit-t-data').value || t.date || TODAY_ISO;
  const { month, d } = isoToParts(date);

  t.titulo = titulo; t.date = date; t.month = month; t.dia = d;
  t.hora = document.getElementById('edit-t-hora').value || '08:00';
  t.cat = document.getElementById('edit-t-cat').value;
  t.rec = document.getElementById('edit-t-rec').value;
  t.isAppointment = modoAgendamento.edit;
  if (t.isAppointment) {
    t.lembrete = document.getElementById('edit-t-lembrete').value;
    t.local = document.getElementById('edit-t-local').value.trim();
    t.preparo = document.getElementById('edit-t-preparo').value.trim();
  }
  t.img = tempImages.editTarefa;
  tempImages.editTarefa = null;
  save(); closeModals(); renderInicio(); renderAgenda();
}

function deleteTarefa(id) {
  state.tarefas = state.tarefas.filter(x => x.id !== id);
  save(); closeModals(); renderInicio(); renderAgenda();
}

/* AGENDA */
function renderAgenda() {
  document.getElementById('agenda-mes-label').textContent = formatMonthLabel(state.agendaMonth);
  const [y, m] = state.agendaMonth.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  const start = Math.max(1, Math.min(state.selectedDay - 3, daysInMonth - 6));
  const weekNums = Array.from({ length: 7 }, (_, i) => start + i).filter(n => n <= daysInMonth);

  document.getElementById('agenda-semana').innerHTML = weekNums.map(num => {
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(num).padStart(2, '0')}`;
    const label = new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 4);
    const dots = getTasksForDate(iso).slice(0, 3);
    const active = num === state.selectedDay;
    return `
      <button type="button" onclick="selectDay(${num})" class="py-2 px-1 rounded-xl flex flex-col items-center gap-1 transition ${active ? 'bg-roseGold/20 border border-roseGold/40' : ''}">
        <span class="text-[10px] ${active ? 'text-rose-accent' : 'text-muted'}">${label}</span>
        <span class="text-xs font-bold">${num}</span>
        <div class="w-full px-1 space-y-0.5 mt-0.5">
          ${dots.map(item => `<div class="h-1 rounded-full" style="background:${CAT_COLORS[item.cat] || '#d99b9b'}"></div>`).join('')}
        </div>
      </button>
    `;
  }).join('');

  const monthlyBox = document.getElementById('agenda-mensal');
  if (!monthlyBox.classList.contains('hidden')) {
    const firstWeekday = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const headers = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(h => `<div class="text-[10px] text-muted pb-1">${h}</div>`).join('');
    const blanks = Array.from({ length: firstWeekday }, () => `<div></div>`).join('');
    const cells = Array.from({ length: daysInMonth }, (_, i) => {
      const num = i + 1;
      const iso = `${y}-${String(m).padStart(2, '0')}-${String(num).padStart(2, '0')}`;
      const dots = getTasksForDate(iso).slice(0, 3);
      const active = num === state.selectedDay;
      return `
        <button type="button" onclick="selectDay(${num})" class="py-1.5 px-0.5 rounded-xl flex flex-col items-center gap-0.5 transition ${active ? 'bg-roseGold/20 border border-roseGold/40' : 'hover:bg-white/5'}">
          <span class="text-[11px] font-semibold ${active ? 'text-rose-accent' : ''}">${num}</span>
          <div class="w-4/5 space-y-0.5">
            ${dots.map(item => `<div class="h-[3px] rounded-full" style="background:${CAT_COLORS[item.cat] || '#d99b9b'}"></div>`).join('')}
          </div>
        </button>
      `;
    }).join('');
    monthlyBox.innerHTML = `<div class="grid grid-cols-7 gap-1 text-center">${headers}${blanks}${cells}</div>`;
  }

  document.getElementById('agenda-dia-titulo').textContent = `Dia ${state.selectedDay} — ${formatMonthLabel(state.agendaMonth)}`;
  const selectedIso = `${y}-${String(m).padStart(2, '0')}-${String(state.selectedDay).padStart(2, '0')}`;
  const list = sortTasks(getTasksForDate(selectedIso));
  document.getElementById('agenda-lista').innerHTML = list.length
    ? list.map(t => buildTaskCardHTML(t, true, false)).join('')
    : `<p class="text-xs text-muted text-center py-6">Nenhuma atividade para este dia.</p>`;
  bindSwipeCards('#agenda-lista');
}

function downloadICS(id) {
  const t = state.tarefas.find(x => x.id === id);
  if (!t) return;
  const baseDate = (t.date || `${t.month}-${String(t.dia).padStart(2, '0')}`).replaceAll('-', '');
  const [hh, mm] = (t.hora || '09:00').split(':');
  const endHour = String((Number(hh) + 1) % 24).padStart(2, '0');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'BEGIN:VEVENT', `DTSTART:${baseDate}T${hh}${mm}00`, `DTEND:${baseDate}T${endHour}${mm}00`, `SUMMARY:${t.titulo}`, `DESCRIPTION:${[t.local, t.preparo].filter(Boolean).join(' - ')}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'agendamento.ics'; a.click();
}

function selectDay(num) { state.selectedDay = num; save(); renderAgenda(); }
function toggleAgendaMensal() {
  const hidden = document.getElementById('agenda-mensal').classList.toggle('hidden');
  document.getElementById('btn-toggle-mes').textContent = hidden ? 'Ver mês' : 'Recolher';
  renderAgenda();
}

/* CORPO */
function getGoalClass(cons, goal) {
  const diff = (Number(cons) || 0) - Number(goal || state.calorieGoal || 2000);
  if (diff <= 0) return 'goal-ok';
  if (diff <= 250) return 'goal-warn';
  return 'goal-over';
}

function getGoalLabel(cons, goal) {
  const diff = (Number(cons) || 0) - Number(goal || state.calorieGoal || 2000);
  if (diff <= 0) return 'Dentro da meta';
  if (diff <= 250) return `+${diff} kcal (amarelo)`;
  return `+${diff} kcal (vermelho)`;
}

function toggleCorpoGoalOverlay() { state.showGoalOverlay = !state.showGoalOverlay; save(); renderCorpo(); }
function toggleCorpoCalendarioMes() {
  const hidden = document.getElementById('corpo-calendario').classList.toggle('hidden');
  document.getElementById('btn-corpo-ver-mes').textContent = hidden ? 'Ver mês' : 'Recolher';
}
function selectCorpoDay(iso) { state.corpoSelectedDate = iso; save(); renderCorpo(); }
function saveCalorieGoal() {
  const val = parseInt(document.getElementById('meta-kcal-input').value, 10);
  if (!val || val <= 0) return;
  state.calorieGoal = val; save(); closeModals(); renderCorpo();
}

function setCorpoRange(r) {
  corpoRange = r;
  document.querySelectorAll('.corpo-range-btn').forEach(b => {
    b.className = b.dataset.range === r
      ? 'corpo-range-btn text-xs px-3 py-1.5 rounded-full rose-gradient-btn font-semibold'
      : 'corpo-range-btn text-xs px-3 py-1.5 rounded-full bg-card border border-cardBorder text-soft';
  });
  renderCorpo();
}

function buildCorpoSeries() {
  const sorted = [...state.corpo].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const firstPeso = sorted.length ? sorted[0].peso : 70;
  const carryForward = (keys, labelFn) => {
    let last = firstPeso;
    return keys.map(k => {
      const matches = sorted.filter(item => (item.date || '').startsWith(k));
      if (matches.length) last = matches[matches.length - 1].peso;
      return { label: labelFn(k), peso: last };
    });
  };
  if (corpoRange === 'semana') {
    const keys = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(NOW); d.setDate(NOW.getDate() - (6 - i));
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    });
    return carryForward(keys, k => new Date(`${k}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 4));
  }
  if (corpoRange === 'ano') {
    const y = NOW.getFullYear();
    return carryForward(Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`), k => new Date(`${k}-01T12:00:00`).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''));
  }
  const y = NOW.getFullYear(), m = NOW.getMonth() + 1;
  let last = firstPeso;
  return [1, 2, 3, 4].map(w => {
    const matches = sorted.filter(item => {
      if (!item.date?.startsWith(`${y}-${String(m).padStart(2, '0')}-`)) return false;
      const d = Number(item.date.slice(8, 10));
      return d > (w - 1) * 7 && d <= w * 7;
    });
    if (matches.length) last = matches[matches.length - 1].peso;
    return { label: `Sem ${w}`, peso: last };
  });
}

function renderCorpo() {
  const sorted = [...state.corpo].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const selectedIso = state.corpoSelectedDate || TODAY_ISO;
  const selectedRecord = sorted.find(c => c.date === selectedIso) || sorted[sorted.length - 1] || { date: selectedIso, peso: 0, cons: 0 };
  const firstPeso = sorted.length ? sorted[0].peso : selectedRecord.peso;
  const pct = firstPeso ? (((selectedRecord.peso - firstPeso) / firstPeso) * 100).toFixed(1) : '0.0';
  const effectiveGoal = getEffectiveGoalForDate(selectedIso, selectedRecord);

  document.getElementById('corpo-peso-destaque').textContent = Number(selectedRecord.peso).toFixed(1).replace('.', ',');
  document.getElementById('corpo-var').textContent = `${pct > 0 ? '+' : ''}${String(pct).replace('.', ',')}%`;
  document.getElementById('corpo-meta-label').textContent = `${state.calorieGoal} kcal`;

  const locked = isMonthLocked(selectedIso.slice(0, 7));
  document.getElementById('corpo-saldo-titulo').textContent = selectedIso === TODAY_ISO
    ? 'Meta de hoje'
    : `Meta de ${new Date(`${selectedIso}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}`;
  document.getElementById('corpo-dia-meta-sub').textContent = `Meta ${locked ? 'travada do mês' : 'vigente'}: ${effectiveGoal} kcal`;
  document.getElementById('corpo-consumidas').textContent = `${selectedRecord.cons || 0} kcal`;
  document.getElementById('corpo-peso-atual').textContent = `${Number(selectedRecord.peso || 0).toFixed(1).replace('.', ',')} kg`;

  const saldoCard = document.getElementById('corpo-saldo-card');
  saldoCard.classList.remove('goal-ok', 'goal-warn', 'goal-over');
  if (selectedRecord.cons > 0) {
    saldoCard.classList.add(getGoalClass(selectedRecord.cons, effectiveGoal));
    document.getElementById('corpo-meta-status').textContent = getGoalLabel(selectedRecord.cons, effectiveGoal);
  } else {
    document.getElementById('corpo-meta-status').textContent = 'Sem registro';
  }
  document.getElementById('btn-corpo-meta-eye').classList.toggle('rose-pill-active', Boolean(state.showGoalOverlay));

  const y = NOW.getFullYear(), m = NOW.getMonth() + 1;
  const daysInMonth = new Date(y, m, 0).getDate();
  const centerDay = Number(selectedIso.slice(8, 10)) || NOW.getDate();
  const start = Math.max(1, Math.min(centerDay - 3, daysInMonth - 6));
  const weekNums = Array.from({ length: 7 }, (_, i) => start + i).filter(n => n <= daysInMonth);

  document.getElementById('corpo-semana').innerHTML = weekNums.map(day => {
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const label = new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short' }).slice(0, 4);
    const rec = sorted.find(c => c.date === iso);
    const colorClass = (state.showGoalOverlay && rec && rec.cons > 0) ? getGoalClass(rec.cons, getEffectiveGoalForDate(iso, rec)) : 'bg-bg border-cardBorder text-soft';
    return `<button type="button" onclick="selectCorpoDay('${iso}')" class="py-1.5 px-1 rounded-xl border flex flex-col items-center gap-0.5 transition ${iso === selectedIso ? 'border-roseGold ring-1 ring-roseGold/50' : ''} ${colorClass}"><span class="text-[10px] text-muted">${label}</span><span class="text-xs font-bold">${day}</span></button>`;
  }).join('');

  document.getElementById('corpo-calendario').innerHTML = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const rec = sorted.find(c => c.date === iso);
    const colorClass = (state.showGoalOverlay && rec && rec.cons > 0) ? getGoalClass(rec.cons, getEffectiveGoalForDate(iso, rec)) : 'bg-bg border-cardBorder text-soft';
    return `<button type="button" onclick="selectCorpoDay('${iso}')" class="py-1.5 rounded-lg border text-[11px] font-medium transition ${iso === selectedIso ? 'border-roseGold ring-1 ring-roseGold/50' : ''} ${colorClass}">${day}</button>`;
  }).join('');

  document.getElementById('corpo-historico').innerHTML = [...sorted].reverse().map(c => `
    <button type="button" onclick="selectCorpoDay('${c.date}')" class="w-full bg-card border ${c.date === selectedIso ? 'border-roseGold/60' : 'border-cardBorder'} rounded-xl px-3.5 py-2.5 flex justify-between text-xs hover:border-roseGold/50 transition">
      <span class="text-soft">${c.data || c.date}</span>
      <span class="font-semibold text-rose-accent">${Number(c.peso).toFixed(1)} kg · ${c.cons || 0} kcal</span>
    </button>
  `).join('');

  const series = buildCorpoSeries();
  const values = series.map(s => s.peso);
  const tickColor = state.theme === 'light' ? '#52525b' : '#a1a1aa';
  const gridColor = state.theme === 'light' ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
  const ctx = document.getElementById('chartCorpo').getContext('2d');
  if (chartCorpoInstance) chartCorpoInstance.destroy();
  const grad = ctx.createLinearGradient(0, 0, 0, 180);
  grad.addColorStop(0, 'rgba(217, 155, 155, 0.35)');
  grad.addColorStop(1, 'rgba(217, 155, 155, 0.0)');

  chartCorpoInstance = new Chart(ctx, {
    type: 'line',
    data: { labels: series.map(s => s.label), datasets: [{ data: values, borderColor: '#d99b9b', backgroundColor: grad, fill: true, tension: 0.2, pointRadius: 3, pointBackgroundColor: '#d48d92' }] },
    options: {
      responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false }, ticks: { color: tickColor, font: { size: 10 } } },
        y: { min: Math.max(0, Math.floor(Math.min(...values) - 5)), max: Math.ceil(Math.max(...values) * 1.2), grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 10 } } }
      }
    }
  });
}

function addCorpo() {
  const date = document.getElementById('c-data').value || TODAY_ISO;
  const peso = parseFloat(document.getElementById('c-peso').value);
  const cons = parseInt(document.getElementById('c-cons').value, 10) || 0;
  if (!peso) return;
  const idx = state.corpo.findIndex(c => c.date === date);
  const entry = {
    date,
    data: date === TODAY_ISO ? 'Hoje' : new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }),
    peso, cons, goal: state.calorieGoal,
    ...(isMonthLocked(date.slice(0, 7)) ? { lockedGoal: idx >= 0 ? (state.corpo[idx].lockedGoal ?? state.calorieGoal) : state.calorieGoal } : {})
  };
  if (idx >= 0) state.corpo[idx] = entry; else state.corpo.push(entry);
  state.corpoSelectedDate = date;
  save(); closeModals(); renderCorpo();
}

/* ESTOQUE & WISHLIST */
function toggleEstoqueFiltro() { document.getElementById('estoque-filtro-menu').classList.toggle('hidden'); updateFiltroUI(); }
function setEstoqueSort(sort) { estoqueSort = sort; updateFiltroUI(); renderEstoque(); }
function setEstoqueCat(cat) { estoqueCatFilter = cat; updateFiltroUI(); renderEstoque(); }
function resetEstoqueFiltros() {
  estoqueSort = 'recente'; estoqueCatFilter = 'todas';
  document.getElementById('estoque-busca').value = '';
  document.getElementById('estoque-cat-filter').value = 'todas';
  updateFiltroUI(); renderEstoque();
}
function updateFiltroUI() {
  document.querySelectorAll('.sort-opt').forEach(btn => {
    btn.className = btn.dataset.sort === estoqueSort
      ? 'sort-opt w-full text-left text-xs px-2.5 py-1.5 rounded-lg rose-pill-active font-medium transition'
      : 'sort-opt w-full text-left text-xs px-2.5 py-1.5 rounded-lg text-soft hover:bg-white/5 transition';
  });
  document.getElementById('filtro-ativo-dot').classList.toggle('hidden', estoqueSort === 'recente' && estoqueCatFilter === 'todas');
}

document.addEventListener('click', e => {
  const menu = document.getElementById('estoque-filtro-menu');
  const btn = document.getElementById('btn-estoque-filtro');
  if (menu && btn && !menu.classList.contains('hidden') && !menu.contains(e.target) && !btn.contains(e.target)) menu.classList.add('hidden');
});

function syncStockToGastos(produto) {
  const existingIdx = state.gastos.findIndex(g => g.origemEstoqueId === produto.id && g.status === 'Pendente');
  if (produto.status === 'esgotado') {
    const payload = { nome: produto.nome, valor: produto.preco, cat: produto.cat || 'produto estético', img: produto.img || null };
    if (existingIdx === -1) {
      state.gastos.unshift({ id: Date.now() + Math.floor(Math.random() * 1000), ...payload, data: TODAY_ISO, status: 'Pendente', isFutureFromStock: true, origemEstoqueId: produto.id });
    } else {
      Object.assign(state.gastos[existingIdx], payload);
    }
  } else if (existingIdx !== -1) {
    state.gastos.splice(existingIdx, 1);
  }
}

function renderEstoque() {
  const aviso = document.getElementById('estoque-fechamento-aviso');
  const lockedMonths = Object.keys(state.closedMonths).sort();
  if (lockedMonths.length) {
    const lastClosed = lockedMonths[lockedMonths.length - 1];
    aviso.classList.remove('hidden');
    aviso.textContent = `Fechamento de mês ativo: ${formatMonthLabel(lastClosed)} travado em ${fmtBRL(state.closedMonths[lastClosed].gastoTotal || 0)}.`;
  } else {
    aviso.classList.add('hidden');
  }

  const catSelect = document.getElementById('estoque-cat-filter');
  const existingCats = [...new Set(['estética facial', 'produto estético', 'manicure', 'cabelo', ...state.produtos.map(p => p.cat || 'produto estético')])];
  catSelect.innerHTML = `<option value="todas">Todas as categorias</option>` + existingCats.map(c => `<option value="${c}" ${c === estoqueCatFilter ? 'selected' : ''}>${c}</option>`).join('');

  const q = (document.getElementById('estoque-busca').value || '').toLowerCase();
  let list = state.produtos.filter(p => p.nome.toLowerCase().includes(q) && (estoqueCatFilter === 'todas' || (p.cat || 'produto estético') === estoqueCatFilter));
  list = [...list].sort((a, b) => ({
    recente: (b.id || 0) - (a.id || 0), antigo: (a.id || 0) - (b.id || 0),
    preco_asc: a.preco - b.preco, preco_desc: b.preco - a.preco, az: a.nome.localeCompare(b.nome, 'pt-BR')
  }[estoqueSort] ?? 0));

  const badge = s => s === 'esgotado' ? 'bg-rose-500/20 text-rose-500' : s === 'acabando' ? 'bg-amber-500/20 text-amber-500' : 'bg-emerald-500/20 text-emerald-500';
  document.getElementById('estoque-lista').innerHTML = list.map(p => `
    <div class="swipe-wrap" data-product-id="${p.id}">
      <div class="swipe-actions">
        <button type="button" onclick="openEditProduto(${p.id})" class="w-20 bg-zinc-800 text-rose-300 text-xs font-semibold flex items-center justify-center">Editar</button>
        <button type="button" onclick="delProduto(${p.id})" class="w-20 bg-rose-600/90 text-white text-xs font-semibold rounded-r-2xl flex items-center justify-center">Apagar</button>
      </div>
      <div class="swipe-card bg-card border border-cardBorder rounded-2xl p-3.5 flex items-center justify-between gap-2.5">
        ${p.img ? `<img src="${p.img}" class="w-10 h-10 rounded-xl object-cover border border-cardBorder shrink-0"/>` : `<div class="w-10 h-10 rounded-xl bg-bg border border-cardBorder flex items-center justify-center text-xs text-muted shrink-0">•</div>`}
        <div class="flex-1 min-w-0">
          <p class="text-sm font-medium truncate">${p.nome}</p>
          <p class="text-xs text-muted">${fmtBRL(p.preco)} · ${p.cat || 'produto estético'}</p>
        </div>
        <button type="button" onclick="event.stopPropagation(); cycleStatus(${p.id})" class="text-[11px] font-medium px-2.5 py-1 rounded-full shrink-0 ${badge(p.status)}">${p.status}</button>
      </div>
    </div>
  `).join('') || `<p class="text-xs text-muted p-4 text-center">Nenhum produto encontrado.</p>`;
  bindSwipeCards('#estoque-lista');

  const prioLabel = { 1: 'Alta', 2: 'Média', 3: 'Baixa' };
  document.getElementById('wishlist-lista').innerHTML = [...state.wishlist].sort((a, b) => a.prio - b.prio).map(w => `
    <div class="p-3.5 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <p class="text-sm font-medium truncate">${w.nome}</p>
        <p class="text-xs text-muted">${fmtBRL(w.preco)} · Prioridade ${prioLabel[w.prio]}</p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" onclick="buyWishlistItem(${w.id})" class="text-[11px] font-semibold px-2.5 py-1 rounded-full rose-gradient-btn">Comprar</button>
        <button type="button" onclick="delWishlist(${w.id})" class="text-muted hover:text-rose-500 text-xs px-1">✕</button>
      </div>
    </div>
  `).join('') || `<p class="text-xs text-muted p-4 text-center">Nenhum item na wishlist.</p>`;
  updateFiltroUI();
}

function openEditProduto(id) {
  const p = state.produtos.find(x => x.id === id);
  if (!p) return;
  document.getElementById('edit-p-id').value = p.id;
  document.getElementById('edit-p-nome').value = p.nome;
  document.getElementById('edit-p-preco').value = p.preco;
  document.getElementById('edit-p-cat').value = p.cat || 'produto estético';
  document.getElementById('edit-p-status').value = p.status || 'em estoque';
  tempImages.editProduto = p.img || null;
  openModal('modal-editar-produto');
}

function saveEditProduto() {
  const id = Number(document.getElementById('edit-p-id').value);
  const p = state.produtos.find(x => x.id === id);
  if (!p) return;
  const nome = document.getElementById('edit-p-nome').value.trim();
  if (!nome) return;
  p.nome = nome;
  p.preco = parseFloat(document.getElementById('edit-p-preco').value) || 0;
  p.cat = document.getElementById('edit-p-cat').value;
  p.status = document.getElementById('edit-p-status').value;
  p.img = tempImages.editProduto;
  tempImages.editProduto = null;
  syncStockToGastos(p);
  save(); closeModals(); renderEstoque(); renderGastos();
}

function cycleStatus(id) {
  const order = ['em estoque', 'acabando', 'esgotado'];
  const p = state.produtos.find(x => x.id === id);
  if (p) { p.status = order[(order.indexOf(p.status) + 1) % order.length]; syncStockToGastos(p); }
  save(); renderEstoque(); renderGastos();
}

function addProduto() {
  const nome = document.getElementById('p-nome').value.trim();
  if (!nome) return;
  const prod = { id: Date.now(), nome, preco: parseFloat(document.getElementById('p-preco').value) || 0, cat: document.getElementById('p-cat').value, status: document.getElementById('p-status').value, img: tempImages.produto };
  state.produtos.push(prod);
  syncStockToGastos(prod);
  document.getElementById('p-nome').value = ''; tempImages.produto = null;
  save(); closeModals(); renderEstoque(); renderGastos();
}

function delProduto(id) {
  state.produtos = state.produtos.filter(p => p.id !== id);
  state.gastos = state.gastos.filter(g => !(g.origemEstoqueId === id && g.status === 'Pendente'));
  save(); closeModals(); renderEstoque(); renderGastos();
}

function addWishlist() {
  const nome = document.getElementById('w-nome').value.trim();
  if (!nome) return;
  state.wishlist.push({ id: Date.now(), nome, preco: parseFloat(document.getElementById('w-preco').value) || 0, prio: parseInt(document.getElementById('w-prio').value, 10), cat: 'produto estético' });
  document.getElementById('w-nome').value = '';
  save(); closeModals(); renderEstoque();
}

function buyWishlistItem(id) {
  const item = state.wishlist.find(w => w.id === id);
  if (!item) return;
  state.produtos.push({ id: Date.now(), nome: item.nome, preco: item.preco, cat: item.cat || 'produto estético', status: 'em estoque', img: null });
  state.wishlist = state.wishlist.filter(w => w.id !== id);
  save(); renderEstoque();
}

function delWishlist(id) { state.wishlist = state.wishlist.filter(w => w.id !== id); save(); renderEstoque(); }

/* GASTOS */
function setGastoChart(type) {
  gastoChartType = type;
  document.getElementById('btn-chart-bar').className = type === 'bar' ? 'text-xs px-4 py-1.5 rounded-full rose-pill-active font-medium' : 'text-xs px-4 py-1.5 rounded-full text-muted';
  document.getElementById('btn-chart-pie').className = type === 'doughnut' ? 'text-xs px-4 py-1.5 rounded-full rose-pill-active font-medium' : 'text-xs px-4 py-1.5 rounded-full text-muted';
  renderGastos();
}

function renderGastos() {
  document.getElementById('gastos-mes-label').textContent = formatMonthLabel(state.gastosMonth);
  const monthGastos = state.gastos.filter(g => (g.data || '').slice(0, 7) === state.gastosMonth);
  const locked = isMonthLocked(state.gastosMonth);
  const aviso = document.getElementById('gastos-fechamento-aviso');
  const pago = monthGastos.filter(g => g.status === 'Pago').reduce((s, g) => s + getEffectiveGastoValor(g), 0);
  const pend = monthGastos.filter(g => g.status === 'Pendente').reduce((s, g) => s + getEffectiveGastoValor(g), 0);

  if (locked) {
    aviso.classList.remove('hidden');
    aviso.textContent = `Mês fechado: soma travada em ${fmtBRL(state.closedMonths[state.gastosMonth]?.gastoTotal ?? (pago + pend))}.`;
  } else {
    aviso.classList.add('hidden');
  }

  document.getElementById('gastos-total').textContent = fmtBRL(pago);
  document.getElementById('gastos-pendente').textContent = fmtBRL(pend);

  document.getElementById('gastos-lista').innerHTML = monthGastos.map(g => {
    const isFuture = g.status === 'Pendente';
    const color = GASTO_COLORS[g.cat] || '#d99b9b';
    const val = getEffectiveGastoValor(g);
    return `
      <div class="swipe-wrap" data-gasto-id="${g.id}">
        <div class="swipe-actions">
          <button type="button" onclick="openEditGasto(${g.id})" class="w-20 bg-zinc-800 text-rose-300 text-xs font-semibold flex items-center justify-center">Editar</button>
          <button type="button" onclick="deleteGasto(${g.id})" class="w-20 bg-rose-600/90 text-white text-xs font-semibold rounded-r-2xl flex items-center justify-center">Apagar</button>
        </div>
        <div class="swipe-card bg-card border ${isFuture ? 'border-dashed' : 'border-cardBorder'} rounded-2xl p-3.5 flex items-center gap-3 ${isFuture ? 'future-hatched-card' : ''}" style="${isFuture ? `border-color:${color}66` : ''}">
          ${g.img ? `<img src="${g.img}" class="w-10 h-10 rounded-xl object-cover border border-cardBorder shrink-0"/>` : ''}
          <div class="flex-1 min-w-0">
            <p class="text-sm font-semibold truncate">${g.nome}</p>
            <p class="text-xs text-muted">${g.data} · <span style="color:${color}">${g.cat}</span>${locked ? ' · Travado' : ''}</p>
          </div>
          <div class="text-right shrink-0">
            <p class="text-sm font-bold">${fmtBRL(val)}</p>
            <button type="button" onclick="event.stopPropagation(); toggleGasto(${g.id})" class="mt-1 text-[10px] font-medium px-2.5 py-0.5 rounded-full ${g.status === 'Pago' ? 'bg-emerald-500/20 text-emerald-500' : 'bg-amber-500/20 text-amber-500'}">${g.status === 'Pago' ? 'Pago' : 'Futuro / Pendente'}</button>
          </div>
        </div>
      </div>
    `;
  }).join('') || `<p class="text-xs text-muted text-center py-6">Nenhum gasto neste mês.</p>`;
  bindSwipeCards('#gastos-lista');

  const cats = [...new Set(monthGastos.map(g => g.cat))];
  const pagoByCat = cats.map(c => monthGastos.filter(g => g.cat === c && g.status === 'Pago').reduce((s, g) => s + getEffectiveGastoValor(g), 0));
  const futByCat = cats.map(c => monthGastos.filter(g => g.cat === c && g.status === 'Pendente').reduce((s, g) => s + getEffectiveGastoValor(g), 0));
  const tickColor = state.theme === 'light' ? '#52525b' : '#a1a1aa';
  const gridColor = state.theme === 'light' ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
  const ctx = document.getElementById('chartGastos').getContext('2d');
  if (chartGastosInstance) chartGastosInstance.destroy();

  if (gastoChartType === 'bar') {
    const solidColors = cats.map(c => GASTO_COLORS[c] || '#d99b9b');
    const hatchedColors = cats.map(c => createHatchedPattern(ctx, GASTO_COLORS[c] || '#d99b9b'));
    chartGastosInstance = new Chart(ctx, {
      type: 'bar',
      data: { labels: cats, datasets: [
        { label: 'Pago', data: pagoByCat, backgroundColor: solidColors, borderRadius: 6 },
        { label: 'Futuro', data: futByCat, backgroundColor: hatchedColors, borderColor: solidColors, borderWidth: 1, borderRadius: 6 }
      ]},
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { x: { stacked: true, grid: { display: false }, ticks: { color: tickColor, font: { size: 10 } } }, y: { stacked: true, grid: { color: gridColor }, ticks: { color: tickColor, font: { size: 10 } } } } }
    });
  } else {
    chartGastosInstance = new Chart(ctx, {
      type: 'doughnut',
      data: { labels: cats, datasets: [{ data: cats.map((_, i) => pagoByCat[i] + futByCat[i]), backgroundColor: cats.map(c => GASTO_COLORS[c] || '#d99b9b'), borderWidth: 0 }] },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: true, labels: { color: tickColor, font: { size: 11 } } } } }
    });
  }
}

function openEditGasto(id) {
  const g = state.gastos.find(x => x.id === id);
  if (!g) return;
  document.getElementById('edit-g-id').value = g.id;
  document.getElementById('edit-g-nome').value = g.nome;
  document.getElementById('edit-g-valor').value = g.valor;
  document.getElementById('edit-g-cat').value = g.cat || 'produto estético';
  document.getElementById('edit-g-data').value = g.data || TODAY_ISO;
  document.getElementById('edit-g-status').value = g.status || 'Pago';
  tempImages.editGasto = g.img || null;
  document.getElementById('btn-remove-gasto-only').classList.toggle('hidden', !g.origemEstoqueId);
  openModal('modal-editar-gasto');
}

function saveEditGasto() {
  const id = Number(document.getElementById('edit-g-id').value);
  const g = state.gastos.find(x => x.id === id);
  if (!g) return;
  const nome = document.getElementById('edit-g-nome').value.trim();
  if (!nome) return;
  g.nome = nome;
  g.valor = parseFloat(document.getElementById('edit-g-valor').value) || 0;
  g.cat = document.getElementById('edit-g-cat').value;
  g.data = document.getElementById('edit-g-data').value || TODAY_ISO;
  g.status = document.getElementById('edit-g-status').value;
  g.img = tempImages.editGasto;
  tempImages.editGasto = null;

  if (g.origemEstoqueId) {
    const prod = state.produtos.find(p => p.id === g.origemEstoqueId);
    if (prod) {
      prod.nome = g.nome; prod.preco = g.valor; prod.cat = g.cat; prod.img = g.img;
      if (g.status === 'Pago') prod.status = 'em estoque';
    }
  }
  save(); closeModals(); renderGastos(); renderEstoque();
}

function removeGastoKeepStock(id) {
  const g = state.gastos.find(x => x.id === id);
  if (!g) return;
  if (g.origemEstoqueId) {
    const prod = state.produtos.find(p => p.id === g.origemEstoqueId);
    if (prod && prod.status === 'esgotado') prod.status = 'acabando';
  }
  state.gastos = state.gastos.filter(x => x.id !== id);
  save(); closeModals(); renderGastos(); renderEstoque();
}

function deleteGasto(id) {
  state.gastos = state.gastos.filter(x => x.id !== id);
  save(); closeModals(); renderGastos(); renderEstoque();
}

function toggleGasto(id) {
  const g = state.gastos.find(x => x.id === id);
  if (!g) return;
  g.status = g.status === 'Pago' ? 'Pendente' : 'Pago';
  if (g.origemEstoqueId && g.status === 'Pago') {
    const prod = state.produtos.find(p => p.id === g.origemEstoqueId);
    if (prod) prod.status = 'em estoque';
  }
  save(); renderGastos(); renderEstoque();
}

function addGasto() {
  const nome = document.getElementById('g-nome').value.trim();
  const valor = parseFloat(document.getElementById('g-valor').value) || 0;
  if (!nome || !valor) return;
  state.gastos.unshift({ id: Date.now(), nome, valor, cat: document.getElementById('g-cat').value, data: document.getElementById('g-data').value || TODAY_ISO, status: document.getElementById('g-status').value, img: tempImages.gasto });
  document.getElementById('g-nome').value = ''; tempImages.gasto = null;
  save(); closeModals(); renderGastos();
}

/* BACKUP JSON */
function exportData() {
  const payload = { app: 'evryday', schemaVersion: 7, exportedAt: new Date().toISOString(), data: state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = `backup-evryday-${TODAY_ISO}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function normalizeImportedState(raw) {
  const candidate = raw && typeof raw === 'object' && raw.data && typeof raw.data === 'object' ? raw.data : raw;
  if (!candidate || typeof candidate !== 'object') throw new Error('JSON inválido');
  return {
    ...JSON.parse(JSON.stringify(DEFAULT_STATE)),
    ...candidate,
    theme: candidate.theme === 'light' ? 'light' : 'dark',
    activeTab: TABS.includes(candidate.activeTab) ? candidate.activeTab : 'inicio',
    profile: { name: typeof candidate.profile?.name === 'string' ? candidate.profile.name : 'Meu Espaço', avatar: typeof candidate.profile?.avatar === 'string' ? candidate.profile.avatar : null },
    closedMonths: candidate.closedMonths && typeof candidate.closedMonths === 'object' ? candidate.closedMonths : {},
    recentImages: Array.isArray(candidate.recentImages) ? candidate.recentImages.slice(0, 8) : [],
    tarefas: Array.isArray(candidate.tarefas) ? candidate.tarefas : [],
    produtos: Array.isArray(candidate.produtos) ? candidate.produtos : [],
    wishlist: Array.isArray(candidate.wishlist) ? candidate.wishlist : [],
    gastos: Array.isArray(candidate.gastos) ? candidate.gastos : [],
    corpo: Array.isArray(candidate.corpo) ? candidate.corpo : []
  };
}

function importData(event) {
  const file = event.target?.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const nextState = normalizeImportedState(JSON.parse(String(e.target?.result || '')));
      if (!confirm('Importar este backup vai substituir os dados atuais deste dispositivo. Continuar?')) return;
      state = nextState; save(); init();
      alert('Backup importado com sucesso.');
    } catch {
      alert('Não foi possível importar o arquivo JSON.');
    } finally {
      event.target.value = '';
    }
  };
  reader.readAsText(file);
}

function init() {
  applyTheme(state.theme);
  lockPastMonthsSnapshots();
  renderProfile();
  renderInicio();
  renderAgenda();
  renderEstoque();
  renderCorpo();
  renderGastos();
  const initialTab = TABS.includes(state.activeTab) ? state.activeTab : 'inicio';
  const idx = TABS.indexOf(initialTab);
  const track = document.getElementById('pages-track');
  if (track) {
    track.style.transition = 'none';
    track.style.transform = `translateX(-${idx * 100}%)`;
    requestAnimationFrame(() => { track.style.transition = ''; });
  }
  document.querySelectorAll('.nav-btn').forEach(b => {
    const isAct = b.dataset.tab === initialTab;
    b.classList.toggle('text-rose-accent', isAct);
    b.classList.toggle('text-muted', !isAct);
  });
  requestAnimationFrame(() => moveNavIndicator(initialTab));
}

init();