import { DEFAULT_CONFIG } from './config.js';
import { DetailingCarScene } from './car3d.js';

const STORAGE_KEYS = {
  CONFIG: 'lmekb_detailing_config_v3',
  BOOKINGS: 'lmekb_detailing_bookings_v2',
  MY_BOOKING_ID: 'lmekb_detailing_my_booking_v2',
  POLISH_UNLOCKED: 'lmekb_detailing_bonus_won_v1'
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function formatMoney(amount) {
  const rounded = Math.max(0, Math.round(amount));
  return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
}

function roundTo50(val) {
  return Math.round(val / 50) * 50;
}

function formatRuDate(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || '';
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

/**
 * Реалистичные сроки работ в соответствии с регламентом студии LMEKB (lmekb.ru)
 */
function formatStudioDuration(hours, isFullBodyPpf = false) {
  if (hours <= 0) return 'Выберите услугу';
  if (isFullBodyPpf || hours >= 28) return '5–7 дней';
  if (hours <= 4.5) return '1–4 часа';
  if (hours <= 16.5) return '1–2 дня';
  return '2–3 дня';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Интерактивный 2D-симулятор полировки капота крупным планом за бонус студии LMEKB
 */
class HoodPolishInteractive {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = canvas.width;
    this.height = canvas.height;
    this.onProgress = options.onProgress || (() => {});
    this.onComplete = options.onComplete || (() => {});

    this.paintHex = options.paintHex || '#262A33';

    this.glossCanvas = document.createElement('canvas');
    this.glossCanvas.width = this.width;
    this.glossCanvas.height = this.height;

    this.matteCanvas = document.createElement('canvas');
    this.matteCanvas.width = this.width;
    this.matteCanvas.height = this.height;

    this.gridCols = 34;
    this.gridRows = 24;
    this.clearedGrid = new Uint8Array(this.gridCols * this.gridRows);
    this.progress = 0;
    this.completed = false;

    this.isPointerDown = false;
    this.pointerPos = { x: this.width * 0.5, y: this.height * 0.54 };
    this.prevPos = null;
    this.padAngle = 0;
    this.hasInteracted = false;
    this.sparkles = [];

    this.buildGlossLayer();
    this.buildMatteSwirlLayer();
    this.bindEvents();
    this.renderFrame();
  }

  setPaintHex(hex) {
    this.paintHex = hex;
    this.buildGlossLayer();
    this.renderFrame();
  }

  buildGlossLayer() {
    const ctx = this.glossCanvas.getContext('2d');
    const w = this.width;
    const h = this.height;

    const baseColor = this.paintHex;
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.36, 30, w * 0.5, h * 0.52, w * 0.72);
    grad.addColorStop(0, this.lightenHex(baseColor, 46));
    grad.addColorStop(0.48, baseColor);
    grad.addColorStop(1, this.lightenHex(baseColor, -24));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 420; i++) {
      const fx = (Math.sin(i * 78.233) * 0.5 + 0.5) * w;
      const fy = (Math.sin(i * 41.167 + 1.7) * 0.5 + 0.5) * h;
      const alpha = 0.06 + (i % 5) * 0.024;
      ctx.fillStyle = `rgba(220, 234, 255, ${alpha})`;
      ctx.fillRect(fx, fy, 1.6, 1.6);
    }

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.04);
    ctx.quadraticCurveTo(w * 0.27, h * 0.52, w * 0.31, h * 0.95);
    ctx.moveTo(w * 0.76, h * 0.04);
    ctx.quadraticCurveTo(w * 0.73, h * 0.52, w * 0.69, h * 0.95);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(w * 0.07, h * 0.06);
    ctx.quadraticCurveTo(w * 0.09, h * 0.54, w * 0.14, h * 0.96);
    ctx.moveTo(w * 0.93, h * 0.06);
    ctx.quadraticCurveTo(w * 0.91, h * 0.54, w * 0.86, h * 0.96);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = 'rgba(230, 245, 255, 0.92)';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = 'rgba(248, 252, 255, 0.94)';
    ctx.lineWidth = 5.5;

    ctx.beginPath();
    ctx.moveTo(w * 0.21, h * 0.12);
    ctx.lineTo(w * 0.26, h * 0.88);
    ctx.moveTo(w * 0.79, h * 0.12);
    ctx.lineTo(w * 0.74, h * 0.88);
    ctx.stroke();

    this.strokeHexagon(ctx, w * 0.5, h * 0.36, 72, 46);
    this.strokeHexagon(ctx, w * 0.5, h * 0.64, 68, 44);

    ctx.shadowColor = 'rgba(251, 192, 45, 0.88)';
    ctx.strokeStyle = 'rgba(251, 192, 45, 0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.10);
    ctx.lineTo(w * 0.5, h * 0.90);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(20, 19, 22, 0.82)';
    ctx.fillRect(16, h - 42, 272, 28);
    ctx.fillStyle = '#86efac';
    ctx.font = '700 12.5px sans-serif';
    ctx.fillText('ПОСЛЕ: ЗЕРКАЛЬНЫЙ ЛАК LMEKB', 26, h - 24);
  }

  strokeHexagon(ctx, cx, cy, rx, ry) {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const ang = (k / 6) * Math.PI * 2 - Math.PI / 6;
      const px = cx + Math.cos(ang) * rx;
      const py = cy + Math.sin(ang) * ry;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  buildMatteSwirlLayer() {
    const ctx = this.matteCanvas.getContext('2d');
    const w = this.width;
    const h = this.height;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    const hazeGrad = ctx.createLinearGradient(0, 0, w, h);
    hazeGrad.addColorStop(0, 'rgba(90, 96, 108, 0.93)');
    hazeGrad.addColorStop(0.5, 'rgba(108, 114, 128, 0.91)');
    hazeGrad.addColorStop(1, 'rgba(80, 86, 98, 0.94)');
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, 0, w, h);

    const dullSpot = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.48, 210);
    dullSpot.addColorStop(0, 'rgba(232, 238, 246, 0.45)');
    dullSpot.addColorStop(0.55, 'rgba(195, 204, 218, 0.18)');
    dullSpot.addColorStop(1, 'rgba(120, 128, 140, 0)');
    ctx.fillStyle = dullSpot;
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    for (let i = 0; i < 290; i++) {
      const r = 18 + ((i * 19) % 270);
      const a0 = (i * 1.37) % (Math.PI * 2);
      const span = 0.26 + (i % 7) * 0.08;
      const cx = w * 0.5 + Math.sin(i * 3.1) * 34;
      const cy = h * 0.48 + Math.cos(i * 2.7) * 26;
      ctx.strokeStyle = `rgba(236, 242, 250, ${0.14 + (i % 4) * 0.055})`;
      ctx.lineWidth = 0.9 + (i % 2) * 0.45;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a0 + span);
      ctx.stroke();
    }

    for (let j = 0; j < 95; j++) {
      const x1 = ((j * 73) % w);
      const y1 = ((j * 53) % h);
      const len = 26 + (j % 5) * 16;
      const ang = ((j * 0.61) % 1.2) - 0.6;
      ctx.strokeStyle = 'rgba(230, 236, 244, 0.22)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(20, 19, 22, 0.82)';
    ctx.fillRect(16, 16, 298, 28);
    ctx.fillStyle = '#fbc02d';
    ctx.font = '700 12.5px sans-serif';
    ctx.fillText('ДО: МАТОВЫЙ НАЛЁТ И ПАУТИНКА РИСОК', 26, 34);
  }

  lightenHex(hex, delta) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + delta));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + delta));
    const b = Math.max(0, Math.min(255, (num & 255) + delta));
    return `rgb(${r}, ${g}, ${b})`;
  }

  reset() {
    this.clearedGrid.fill(0);
    this.progress = 0;
    this.completed = false;
    this.hasInteracted = false;
    this.sparkles = [];
    this.buildMatteSwirlLayer();
    this.onProgress(0);
    this.renderFrame();
  }

  getCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.width / Math.max(rect.width, 1);
    const scaleY = this.height / Math.max(rect.height, 1);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.canvas.setPointerCapture?.(e.pointerId);
      this.isPointerDown = true;
      this.hasInteracted = true;
      const pt = this.getCanvasCoords(e.clientX, e.clientY);
      this.prevPos = pt;
      this.pointerPos = pt;
      this.polishAt(pt.x, pt.y);
      this.renderFrame();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.isPointerDown) return;
      e.preventDefault();
      const pt = this.getCanvasCoords(e.clientX, e.clientY);
      this.strokeBetween(this.prevPos || pt, pt);
      this.prevPos = pt;
      this.pointerPos = pt;
      this.renderFrame();
    });

    const endStroke = () => {
      this.isPointerDown = false;
      this.prevPos = null;
      this.renderFrame();
    };
    this.canvas.addEventListener('pointerup', endStroke);
    this.canvas.addEventListener('pointercancel', endStroke);
  }

  strokeBetween(p0, p1) {
    const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
    const steps = Math.max(1, Math.ceil(dist / 14));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      this.polishAt(p0.x + (p1.x - p0.x) * t, p0.y + (p1.y - p0.y) * t);
    }
  }

  polishAt(x, y) {
    const radius = 64;
    this.padAngle += 0.48;
    const mCtx = this.matteCanvas.getContext('2d');
    mCtx.save();
    mCtx.globalCompositeOperation = 'destination-out';
    const brush = mCtx.createRadialGradient(x, y, radius * 0.25, x, y, radius);
    brush.addColorStop(0, 'rgba(0, 0, 0, 0.98)');
    brush.addColorStop(0.65, 'rgba(0, 0, 0, 0.78)');
    brush.addColorStop(1, 'rgba(0, 0, 0, 0)');
    mCtx.fillStyle = brush;
    mCtx.beginPath();
    mCtx.arc(x, y, radius, 0, Math.PI * 2);
    mCtx.fill();
    mCtx.restore();

    if (this.sparkles.length < 28) {
      this.sparkles.push({
        x: x + (Math.random() - 0.5) * 64,
        y: y + (Math.random() - 0.5) * 64,
        life: 1.0
      });
    }

    const padX = this.width * 0.07;
    const padY = this.height * 0.07;
    const usableW = this.width - padX * 2;
    const usableH = this.height - padY * 2;
    const effectiveR = radius * 0.78;

    let clearedCount = 0;
    const totalCells = this.gridCols * this.gridRows;

    for (let r = 0; r < this.gridRows; r++) {
      const cy = padY + ((r + 0.5) / this.gridRows) * usableH;
      for (let c = 0; c < this.gridCols; c++) {
        const idx = r * this.gridCols + c;
        if (!this.clearedGrid[idx]) {
          const cx = padX + ((c + 0.5) / this.gridCols) * usableW;
          if (Math.hypot(cx - x, cy - y) <= effectiveR) {
            this.clearedGrid[idx] = 1;
          }
        }
        if (this.clearedGrid[idx]) clearedCount++;
      }
    }

    const rawRatio = clearedCount / totalCells;
    const normalized = Math.min(100, Math.round((rawRatio / 0.76) * 100));

    if (normalized !== this.progress) {
      this.progress = normalized;
      this.onProgress(this.progress);
    }

    if (this.progress >= 100 && !this.completed) {
      this.completed = true;
      const mCtxFull = this.matteCanvas.getContext('2d');
      mCtxFull.clearRect(0, 0, this.width, this.height);
      this.onComplete();
    }
  }

  renderFrame() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    ctx.drawImage(this.glossCanvas, 0, 0);
    ctx.drawImage(this.matteCanvas, 0, 0);

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const sp = this.sparkles[i];
      ctx.fillStyle = `rgba(255, 245, 200, ${sp.life * 0.85})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
      sp.life -= 0.12;
      if (sp.life <= 0) this.sparkles.splice(i, 1);
    }

    if (!this.completed) {
      const px = this.pointerPos.x;
      const py = this.pointerPos.y;

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(this.padAngle);

      ctx.strokeStyle = 'rgba(251, 192, 45, 0.94)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(251, 192, 45, 0.15)';
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#141316';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (!this.hasInteracted) {
        ctx.save();
        ctx.fillStyle = 'rgba(20, 19, 22, 0.9)';
        const bw = 274;
        const bh = 36;
        ctx.fillRect(px - bw / 2, py + 64, bw, bh);
        ctx.strokeStyle = 'rgba(251, 192, 45, 0.78)';
        ctx.strokeRect(px - bw / 2, py + 64, bw, bh);
        ctx.fillStyle = '#fff8e1';
        ctx.font = '700 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Проведите пальцем или мышкой', px, py + 86);
        ctx.restore();
      }
    }
  }
}

/* ================= СОСТОЯНИЕ ПРИЛОЖЕНИЯ ================= */

const state = {
  config: loadConfig(),
  selectedZones: new Set(['hood', 'front_bumper', 'fenders', 'headlights', 'mirrors']),
  customZones: [],
  addZoneDrawerOpen: false,
  selectedServices: new Set(['ppf']),
  ppfFinish: 'gloss',
  rareServicesExpanded: false,
  selectedClassId: 'sedan',
  selectedPaintId: 'graphite',
  polishUnlocked: localStorage.getItem(STORAGE_KEYS.POLISH_UNLOCKED) === '1',
  uploadedPhotoDataUrl: null,
  uploadedPhotoName: '',
  bookings: loadBookings(),
  myBookingId: localStorage.getItem(STORAGE_KEYS.MY_BOOKING_ID) || null,
  cabinetUnlocked: false
};

let carScene = null;
let hoodPolisher = null;
let toastTimer = null;

function mergeServicesConfig(savedServices) {
  const defaults = deepClone(DEFAULT_CONFIG.services);
  if (!Array.isArray(savedServices) || !savedServices.length) return defaults;

  const defaultById = new Map(defaults.map((s) => [s.id, s]));
  const merged = savedServices
    .filter((srv) => defaultById.has(srv.id))
    .map((srv) => {
      const def = defaultById.get(srv.id);
      return {
        ...def,
        ...srv,
        popular: typeof srv.popular === 'boolean' ? srv.popular : def.popular !== false
      };
    });

  const existingIds = new Set(merged.map((s) => s.id));
  for (const def of defaults) {
    if (!existingIds.has(def.id)) merged.push(def);
  }
  return merged;
}

function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CONFIG);
    if (!raw) return deepClone(DEFAULT_CONFIG);
    const parsed = JSON.parse(raw);
    return {
      ...deepClone(DEFAULT_CONFIG),
      ...parsed,
      studio: { ...DEFAULT_CONFIG.studio, ...(parsed.studio || {}) },
      legal152FZ: { ...DEFAULT_CONFIG.legal152FZ, ...(parsed.legal152FZ || {}) },
      promo: { ...DEFAULT_CONFIG.promo, ...(parsed.promo || {}) },
      carClasses: parsed.carClasses || deepClone(DEFAULT_CONFIG.carClasses),
      ppfFinishes: parsed.ppfFinishes || deepClone(DEFAULT_CONFIG.ppfFinishes),
      services: mergeServicesConfig(parsed.services),
      zones: parsed.zones || deepClone(DEFAULT_CONFIG.zones),
      extraZonePresets: Array.isArray(parsed.extraZonePresets) && parsed.extraZonePresets.length
        ? parsed.extraZonePresets
        : deepClone(DEFAULT_CONFIG.extraZonePresets)
    };
  } catch {
    return deepClone(DEFAULT_CONFIG);
  }
}

function saveConfig() {
  try {
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(state.config));
  } catch {
    // ignore quota error
  }
}

function loadBookings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BOOKINGS);
    if (!raw) return deepClone(DEFAULT_CONFIG.demoBookings);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : deepClone(DEFAULT_CONFIG.demoBookings);
  } catch {
    return deepClone(DEFAULT_CONFIG.demoBookings);
  }
}

function saveBookings() {
  try {
    localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(state.bookings));
  } catch {
    // ignore quota error
  }
}

function showToast(text) {
  const el = document.getElementById('appToast');
  if (!el) return;
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2900);
}

/**
 * Расчёт сметы по реальному прайсу LMEKB Detailing
 */
function calculateEstimate() {
  const cfg = state.config;
  const carClass = cfg.carClasses.find((c) => c.id === state.selectedClassId) || cfg.carClasses[0];
  const activeServices = cfg.services.filter((s) => state.selectedServices.has(s.id));
  const allZones = [...cfg.zones, ...state.customZones];
  const activeZones = allZones.filter((z) => state.selectedZones.has(z.id));

  const ppfSelected = state.selectedServices.has('ppf');
  const packageServices = activeServices.filter(
    (s) => s.mode === 'fixed_package' || s.mode === 'interior_package'
  );

  const lines = [];
  let subtotal = 0;
  let totalHours = 0;
  let hasCustomEstimateNote = false;

  const finishObj = (cfg.ppfFinishes || []).find((f) => f.id === state.ppfFinish) || {
    id: 'gloss',
    name: 'Глянцевый полиуретан',
    shortLabel: 'Глянец'
  };

  // 1. Зональная / полная оклейка полиуретаном PPF (глянец — по зонам, мат — только весь кузов)
  if (ppfSelected && state.ppfFinish === 'matte') {
    const matteBase = Number(finishObj.fullBodyBasePrice || 215000);
    const matteFullPrice = roundTo50(matteBase * carClass.priceMultiplier);
    lines.push({
      name: 'Полная оклейка кузова в матовый полиуретан',
      price: matteFullPrice
    });
    subtotal += matteFullPrice;
    totalHours += 42.0 * carClass.timeMultiplier;

    // Некузовные и дополнительные детали (диски, глянец салона, свои доп. детали)
    for (const zone of activeZones) {
      if (zone.fullBodyZone) continue;
      if (zone.isFreeText) {
        lines.push({ name: `${zone.name} (доп. деталь)`, price: 0, priceText: 'По осмотру' });
        hasCustomEstimateNote = true;
        continue;
      }
      const extraPrice = roundTo50((zone.basePrice || 0) * carClass.priceMultiplier);
      if (extraPrice > 0) {
        lines.push({ name: zone.specialLineName || zone.name, price: extraPrice });
        subtotal += extraPrice;
        totalHours += (zone.hours || 1.5) * carClass.timeMultiplier;
      }
    }
  } else if (ppfSelected && activeZones.length > 0) {
    const addFinishSuffix = packageServices.length > 0;

    for (const zone of activeZones) {
      if (zone.isFreeText) {
        lines.push({ name: `${zone.name} (доп. деталь)`, price: 0, priceText: 'По осмотру' });
        hasCustomEstimateNote = true;
        continue;
      }

      const zonePrice = roundTo50(zone.basePrice * carClass.priceMultiplier);
      const zoneHrs = (zone.hours || 1.5) * carClass.timeMultiplier;

      if (zonePrice > 0) {
        let lineTitle = zone.specialLineName || zone.name;
        if (!zone.specialLineName && addFinishSuffix) {
          lineTitle = `${zone.name} (глянцевый PPF)`;
        }
        lines.push({ name: lineTitle, price: zonePrice });
        subtotal += zonePrice;
        totalHours += zoneHrs;
      }
    }
  } else if (!ppfSelected && activeZones.length > 0) {
    for (const zone of activeZones) {
      if (zone.isFreeText) {
        lines.push({ name: `${zone.name} (доп. деталь)`, price: 0, priceText: 'По осмотру' });
        hasCustomEstimateNote = true;
      }
    }
  }

  // 2. Пакетные услуги студии (бронь лобового, полировка + керамика, химчистка и доп. услуги)
  for (const pkg of packageServices) {
    const pkgPrice = roundTo50((pkg.packageBasePrice || 0) * carClass.priceMultiplier);
    const pkgHours = (pkg.packageHours || 2.0) * carClass.timeMultiplier;
    const pkgLabel = pkg.id === 'interior_clean'
      ? 'Химчистка салона (+ детейлинг-мойка кузова)'
      : pkg.name;
    lines.push({ name: pkgLabel, price: pkgPrice });
    subtotal += pkgPrice;
    totalHours += pkgHours;
  }

  const fullBodyIds = cfg.zones.filter((z) => z.fullBodyZone).map((z) => z.id);
  const selectedFullBodyCount = fullBodyIds.filter((id) => state.selectedZones.has(id)).length;
  const isFullBodyPpf = ppfSelected && (
    state.ppfFinish === 'matte' || selectedFullBodyCount >= Math.max(7, fullBodyIds.length - 1)
  );

  const durationText = formatStudioDuration(totalHours, isFullBodyPpf);
  const finalTotal = Math.max(0, subtotal);

  const summaryServices = [];
  if (ppfSelected) {
    summaryServices.push(finishObj.name);
  }
  for (const pkg of packageServices) {
    summaryServices.push(pkg.shortName || pkg.name);
  }

  return {
    carClass,
    ppfSelected,
    finishObj,
    activeServices,
    summaryServices,
    activeZones,
    lines,
    subtotal,
    finalTotal,
    totalHours,
    isFullBodyPpf,
    bonusUnlocked: state.polishUnlocked,
    hasCustomEstimateNote,
    durationText
  };
}

function buildTelegramMessageText(booking) {
  const rows = [
    `Здравствуйте! Расчёт из 3D-калькулятора LMEKB (#${booking.id}):`,
    `• Авто: ${booking.carModel} (${booking.carClassName})`,
    `• Услуги: ${(booking.serviceNames || []).join(', ')}`
  ];
  if (booking.zoneNames && booking.zoneNames.length) {
    rows.push(`• Детали: ${booking.zoneNames.join(', ')}`);
  }
  if (booking.bonusApplied) {
    rows.push('• Бонус с сайта: зоны под ручками + защита экрана мультимедиа в подарок');
  }
  rows.push(`• Ориентир по смете: ${formatMoney(booking.totalPrice)} (${booking.durationText})`);
  if (booking.preferredDate) {
    rows.push(`• Желаемая дата: ${formatRuDate(booking.preferredDate)}`);
  }
  rows.push(`• Телефон: ${booking.clientPhone}`);
  if (booking.hasPhoto) {
    rows.push('• Фото кузова: пришлю следующим сообщением');
  }
  if (booking.comment) {
    rows.push(`• Комментарий: ${booking.comment}`);
  }
  return rows.join('\n');
}

function buildTelegramDeepLink(messageText) {
  const rawHandle = (state.config.studio.telegramHandle || '@lm_ekb').replace(/^@/, '').trim() || 'lm_ekb';
  return `https://t.me/${encodeURIComponent(rawHandle)}?text=${encodeURIComponent(messageText)}`;
}

/* ================= РЕНДЕР КЛИЕНТСКОГО ИНТЕРФЕЙСА ================= */

function renderStudioBranding() {
  const { studio, promo } = state.config;
  document.title = `${studio.name} · 3D-расчёт оклейки и детейлинга`;
  document.getElementById('uiStudioName').textContent = studio.name;

  const shortAddr = studio.address.replace(/^г\.\s*Екатеринбург,\s*/i, '');
  const shortHours = (studio.workHours || '10:00–22:00').replace(/^Ежедневно\s*с\s*/i, '').replace(/\s*до\s*/i, '–');
  const addrEl = document.getElementById('uiStudioAddrShort');
  const hrsEl = document.getElementById('uiStudioHoursShort');
  if (addrEl && hrsEl) {
    addrEl.textContent = shortAddr;
    hrsEl.textContent = ` · Ежедневно ${shortHours}`;
  } else {
    document.getElementById('uiStudioMeta').textContent = `${shortAddr} · ${shortHours}`;
  }
  document.getElementById('uiStudioPhoneText').textContent = studio.phone;

  const cleanHref = 'tel:' + studio.phone.replace(/[^\d+]/g, '');
  document.getElementById('uiStudioPhoneLink').setAttribute('href', cleanHref);

  const rawHandle = (studio.telegramHandle || '@lm_ekb').replace(/^@/, '').trim() || 'lm_ekb';
  const tgUrl = `https://t.me/${rawHandle}`;
  const tgLinkEl = document.getElementById('uiStudioTgLink');
  if (tgLinkEl) {
    tgLinkEl.setAttribute('href', tgUrl);
    const labelEl = tgLinkEl.querySelector('.contact-pill-tg-text');
    if (labelEl) labelEl.textContent = `@${rawHandle}`;
  }

  const countEl = document.getElementById('uiBookingsCount');
  if (countEl) countEl.textContent = String(state.bookings.length);

  // Карточка интерактива с подарком студии
  const card = document.getElementById('polishPromoCard');
  const badge = document.getElementById('polishCardBadge');
  const activeCode = document.getElementById('polishActiveCode');
  const title = document.getElementById('polishCardTitle');
  const desc = document.getElementById('polishCardDesc');
  const btnText = document.getElementById('btnOpenPolishText');
  const miniBtn = document.getElementById('btnMobilePolishQuick');

  desc.textContent = promo.cardDesc;

  if (state.polishUnlocked) {
    card.classList.add('is-unlocked');
    badge.textContent = promo.unlockedBadge || 'Бонус закреплён';
    activeCode.hidden = false;
    title.textContent = promo.unlockedTitle;
    btnText.textContent = 'Повторить полировку';
    miniBtn.textContent = '✓ Бонус';
    miniBtn.classList.add('is-won');
  } else {
    card.classList.remove('is-unlocked');
    badge.textContent = promo.cardBadge || 'Интерактив · Подарок студии';
    activeCode.hidden = true;
    title.textContent = promo.buttonTitle;
    btnText.textContent = 'Отполировать капот';
    miniBtn.textContent = 'Бонус';
    miniBtn.classList.remove('is-won');
  }
}

function renderCarClassesAndPaints() {
  const classWrap = document.getElementById('carClassSwitcher');
  classWrap.innerHTML = state.config.carClasses.map((cls) => {
    const active = cls.id === state.selectedClassId ? 'is-active' : '';
    const badgeHtml = cls.badge
      ? `<span class="class-rate-pill">${escapeHtml(cls.badge)}</span>`
      : '';
    return `<button type="button" class="class-btn ${active}" data-class-id="${escapeHtml(cls.id)}" title="${escapeHtml(cls.fullName)}: ${escapeHtml(cls.examples || '')}"><span>${escapeHtml(cls.name)}</span>${badgeHtml}</button>`;
  }).join('');

  classWrap.querySelectorAll('[data-class-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-class-id');
      state.selectedClassId = id;
      const cls = state.config.carClasses.find((c) => c.id === id);
      if (carScene && cls) {
        carScene.setCarClass(id);
      }
      if (cls) {
        const rateNote = cls.priceMultiplier > 1
          ? `${cls.fullName} · ${cls.examples}`
          : `${cls.fullName}: базовый прайс LMEKB`;
        document.getElementById('stageZoneToast').textContent = rateNote;
      }
      renderCarClassesAndPaints();
      renderServices();
      renderEstimate();
    });
  });

  const paintWrap = document.getElementById('paintColorSwitcher');
  paintWrap.innerHTML = state.config.paintColors.map((p) => {
    const active = p.id === state.selectedPaintId ? 'is-active' : '';
    return `<button type="button" class="paint-dot ${active}" style="background:${escapeHtml(p.hex)}" data-paint-id="${escapeHtml(p.id)}" title="Цвет кузова: ${escapeHtml(p.name)}" aria-label="Цвет кузова ${escapeHtml(p.name)}"></button>`;
  }).join('');

  paintWrap.querySelectorAll('[data-paint-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-paint-id');
      const paint = state.config.paintColors.find((p) => p.id === id);
      if (!paint) return;
      state.selectedPaintId = id;
      if (carScene) carScene.setPaintColor(paint.hex);
      if (hoodPolisher) hoodPolisher.setPaintHex(paint.hex);
      renderCarClassesAndPaints();
    });
  });
}

function renderZoneControls() {
  const presetsWrap = document.getElementById('presetButtons');
  presetsWrap.innerHTML = state.config.presets.map((pr) => {
    const isExactMatch = pr.zones.length > 0 &&
      pr.zones.length === state.selectedZones.size &&
      pr.zones.every((z) => state.selectedZones.has(z));
    const activeClass = isExactMatch ? 'is-active' : '';
    return `<button type="button" class="preset-btn ${activeClass}" data-preset-id="${escapeHtml(pr.id)}">${escapeHtml(pr.name)}</button>`;
  }).join('');

  presetsWrap.querySelectorAll('[data-preset-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pr = state.config.presets.find((p) => p.id === btn.getAttribute('data-preset-id'));
      if (!pr) return;

      // Зоны риска и ручной сброс доступны для глянцевой плёнки (матом оклеивается только весь кузов)
      if ((pr.id === 'risk' || pr.id === 'clear') && state.ppfFinish === 'matte') {
        state.ppfFinish = 'gloss';
        if (carScene && typeof carScene.setPpfFinish === 'function') {
          carScene.setPpfFinish('gloss');
        }
        if (pr.id === 'risk') {
          document.getElementById('stageZoneToast').textContent = 'Зоны риска выполняются в глянцевом полиуретане';
        }
      }

      state.selectedZones = new Set(pr.zones);
      if (pr.id === 'clear') {
        state.customZones = [];
      } else {
        if (!state.selectedServices.has('ppf')) {
          state.selectedServices.add('ppf');
        }
        for (const cz of state.customZones) {
          state.selectedZones.add(cz.id);
        }
      }
      if (carScene) carScene.setSelectedZones(state.selectedZones);
      renderServices();
      renderZoneControls();
      renderEstimate();
    });
  });

  const chipsWrap = document.getElementById('zoneChipsContainer');
  const baseChipsHtml = state.config.zones.map((z) => {
    const selected = state.selectedZones.has(z.id) ? 'is-selected' : '';
    return `
      <button type="button" class="zone-chip ${selected}" data-zone-chip="${escapeHtml(z.id)}" aria-pressed="${state.selectedZones.has(z.id)}">
        <span class="zone-chip-dot"></span>
        <span>${escapeHtml(z.name)}</span>
      </button>
    `;
  }).join('');

  const customChipsHtml = state.customZones.map((cz) => {
    const selected = state.selectedZones.has(cz.id) ? 'is-selected' : '';
    return `
      <div class="zone-chip zone-chip-custom ${selected}" data-zone-chip="${escapeHtml(cz.id)}">
        <button type="button" class="zone-custom-main" data-toggle-custom="${escapeHtml(cz.id)}" aria-pressed="${state.selectedZones.has(cz.id)}">
          <span class="zone-chip-dot"></span>
          <span>${escapeHtml(cz.name)}</span>
        </button>
        <button type="button" class="zone-chip-remove" data-remove-custom-zone="${escapeHtml(cz.id)}" aria-label="Удалить деталь ${escapeHtml(cz.name)}">×</button>
      </div>
    `;
  }).join('');

  const addBtnOpenClass = state.addZoneDrawerOpen ? 'is-open' : '';
  const addChipHtml = `
    <button type="button" class="zone-chip zone-chip-add ${addBtnOpenClass}" id="btnToggleAddZone" aria-expanded="${state.addZoneDrawerOpen}">
      <span class="zone-add-plus">+</span>
      <span>Деталь</span>
    </button>
  `;

  chipsWrap.innerHTML = baseChipsHtml + customChipsHtml + addChipHtml;

  chipsWrap.querySelectorAll('button[data-zone-chip]').forEach((chip) => {
    chip.addEventListener('click', () => {
      toggleZone(chip.getAttribute('data-zone-chip'));
    });
  });

  chipsWrap.querySelectorAll('[data-toggle-custom]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleZone(btn.getAttribute('data-toggle-custom'));
    });
  });

  chipsWrap.querySelectorAll('[data-remove-custom-zone]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-remove-custom-zone');
      state.customZones = state.customZones.filter((z) => z.id !== id);
      state.selectedZones.delete(id);
      renderZoneControls();
      renderEstimate();
    });
  });

  document.getElementById('btnToggleAddZone').addEventListener('click', () => {
    state.addZoneDrawerOpen = !state.addZoneDrawerOpen;
    renderZoneControls();
    if (state.addZoneDrawerOpen) {
      document.getElementById('inputCustomZoneName').focus();
    }
  });

  renderCustomZoneDrawer();

  const count = state.selectedZones.size;
  const riskPreset = state.config.presets.find((p) => p.id === 'risk');
  const fullPreset = state.config.presets.find((p) => p.id === 'full_body');
  const isRiskExact = riskPreset && count === riskPreset.zones.length && riskPreset.zones.every((z) => state.selectedZones.has(z));
  const isFullExact = fullPreset && count === fullPreset.zones.length && fullPreset.zones.every((z) => state.selectedZones.has(z));

  const counterEl = document.getElementById('zonesCounterText');
  if (state.selectedServices.has('ppf') && state.ppfFinish === 'matte') {
    counterEl.textContent = 'Матовый полиуретан: оклеивается только весь кузов целиком';
  } else if (count === 0) {
    counterEl.textContent = 'Нажмите на детали 3D-машины или выберите пакет сверху';
  } else if (isRiskExact) {
    counterEl.textContent = 'Выбрано 5 деталей фронтальной части: «Зоны риска»';
  } else if (isFullExact) {
    counterEl.textContent = `Выбраны все ${fullPreset.zones.length} кузовных зон: полная оклейка кузова`;
  } else {
    counterEl.textContent = `Выбрано деталей для расчёта: ${count}`;
  }
}

function addPresetExtraZone(preset) {
  const existing = state.customZones.find((z) => z.id === preset.id);
  if (existing) {
    state.customZones = state.customZones.filter((z) => z.id !== preset.id);
    state.selectedZones.delete(preset.id);
  } else {
    state.customZones.push({
      id: preset.id,
      name: preset.name,
      basePrice: preset.basePrice,
      mattePrice: preset.mattePrice ?? preset.basePrice,
      hours: preset.hours,
      exterior: preset.exterior !== false,
      isCustom: true,
      isFreeText: false
    });
    state.selectedZones.add(preset.id);
    if (!state.selectedServices.has('ppf')) {
      state.selectedServices.add('ppf');
      renderServices();
    }
  }
  renderZoneControls();
  renderEstimate();
}

function renderCustomZoneDrawer() {
  const drawer = document.getElementById('customZoneDrawer');
  drawer.hidden = !state.addZoneDrawerOpen;
  if (!state.addZoneDrawerOpen) return;

  const suggestionsWrap = document.getElementById('extraZoneSuggestions');
  const presets = state.config.extraZonePresets || [];
  suggestionsWrap.innerHTML = presets.map((pr) => {
    const isAdded = state.customZones.some((z) => z.id === pr.id);
    const activeCls = isAdded ? 'is-added' : '';
    const mark = isAdded ? '✓' : '+';
    return `
      <button type="button" class="extra-zone-pill ${activeCls}" data-extra-zone-id="${escapeHtml(pr.id)}">
        <span>${mark} ${escapeHtml(pr.name)}</span>
      </button>
    `;
  }).join('');

  suggestionsWrap.querySelectorAll('[data-extra-zone-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pr = presets.find((p) => p.id === btn.getAttribute('data-extra-zone-id'));
      if (pr) addPresetExtraZone(pr);
    });
  });
}

function setupCustomZoneDrawer() {
  document.getElementById('btnCloseZoneDrawer').addEventListener('click', () => {
    state.addZoneDrawerOpen = false;
    renderZoneControls();
  });

  document.getElementById('customZoneForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('inputCustomZoneName');
    const rawName = input.value.trim().replace(/\s+/g, ' ');
    if (!rawName) {
      input.focus();
      return;
    }

    const lower = rawName.toLowerCase();
    const baseMatch = state.config.zones.find((z) => z.name.toLowerCase() === lower);
    if (baseMatch) {
      state.selectedZones.add(baseMatch.id);
      if (carScene) carScene.setSelectedZones(state.selectedZones);
      input.value = '';
      renderZoneControls();
      renderEstimate();
      showToast(`Деталь «${baseMatch.name}» отмечена в списке`);
      return;
    }

    const presetMatch = (state.config.extraZonePresets || []).find((p) => p.name.toLowerCase() === lower);
    if (presetMatch) {
      if (!state.customZones.some((z) => z.id === presetMatch.id)) {
        addPresetExtraZone(presetMatch);
      } else {
        state.selectedZones.add(presetMatch.id);
        renderZoneControls();
        renderEstimate();
      }
      input.value = '';
      return;
    }

    const customMatch = state.customZones.find((z) => z.name.toLowerCase() === lower);
    if (customMatch) {
      state.selectedZones.add(customMatch.id);
      input.value = '';
      renderZoneControls();
      renderEstimate();
      return;
    }

    const newId = 'custom_' + Date.now();
    state.customZones.push({
      id: newId,
      name: rawName,
      basePrice: 0,
      mattePrice: 0,
      hours: 1.0,
      exterior: true,
      isCustom: true,
      isFreeText: true
    });
    state.selectedZones.add(newId);
    input.value = '';
    renderZoneControls();
    renderEstimate();
    showToast(`Добавлена деталь «${rawName}»`);
  });
}

function toggleZone(zoneId) {
  if (!zoneId) return;
  const allZones = [...state.config.zones, ...state.customZones];
  const zoneObj = allZones.find((z) => z.id === zoneId);

  if (state.selectedServices.has('ppf') && state.ppfFinish === 'matte' && zoneObj && zoneObj.fullBodyZone) {
    const msg = 'Матовой плёнкой оклеивается только весь кузов. Для выбора отдельных зон включите «Глянец»';
    document.getElementById('stageZoneToast').textContent = msg;
    showToast(msg);
    return;
  }

  if (state.selectedZones.has(zoneId)) {
    state.selectedZones.delete(zoneId);
  } else {
    state.selectedZones.add(zoneId);
    if (!state.selectedServices.has('ppf') && zoneId !== 'interior') {
      state.selectedServices.add('ppf');
      renderServices();
    }
  }

  if (carScene) {
    carScene.setSelectedZones(state.selectedZones);
  }

  if (zoneObj) {
    const actionWord = state.selectedZones.has(zoneId) ? 'добавлена в смету' : 'убрана из сметы';
    document.getElementById('stageZoneToast').textContent = `${zoneObj.name}: ${actionWord}`;
  }

  renderZoneControls();
  renderEstimate();
}

function buildPackageServiceRowHtml(srv, priceMultiplier) {
  const selected = state.selectedServices.has(srv.id) ? 'is-selected' : '';
  const price = roundTo50((srv.packageBasePrice || 0) * priceMultiplier);
  const badgeHtml = srv.badgeText
    ? `<span class="service-badge-pill">${escapeHtml(srv.badgeText)}</span>`
    : '';

  return `
    <button type="button" class="service-row-card ${selected}" data-service-id="${escapeHtml(srv.id)}" aria-pressed="${state.selectedServices.has(srv.id)}">
      <div class="service-row-info">
        <div class="service-row-head">
          <span class="service-name">${escapeHtml(srv.name)}</span>
          ${badgeHtml}
        </div>
        <p class="service-desc">${escapeHtml(srv.description)}</p>
      </div>
      <div class="service-row-right">
        <span class="service-price-tag">${formatMoney(price)}</span>
        <span class="service-check">✓</span>
      </div>
    </button>
  `;
}

function bindPackageServiceClicks(container) {
  container.querySelectorAll('[data-service-id]').forEach((card) => {
    card.addEventListener('click', () => {
      const id = card.getAttribute('data-service-id');
      if (state.selectedServices.has(id)) {
        if (state.selectedServices.size === 1) {
          showToast('Оставьте хотя бы одну услугу в расчёте');
          return;
        }
        state.selectedServices.delete(id);
      } else {
        state.selectedServices.add(id);
      }
      renderServices();
      renderEstimate();
    });
  });
}

function renderServices() {
  const carClass = state.config.carClasses.find((c) => c.id === state.selectedClassId) || state.config.carClasses[0];
  const mult = carClass.priceMultiplier;

  const classHintEl = document.getElementById('servicesClassHint');
  if (classHintEl) {
    classHintEl.textContent = mult > 1
      ? `Тариф для крупных внедорожников (${carClass.examples})`
      : 'Цены для седана и кроссовера одинаковые';
  }

  // 1. Флагманская карточка полиуретана с переключателем Глянец / Мат
  const ppfSrv = state.config.services.find((s) => s.id === 'ppf');
  const ppfWrap = document.getElementById('ppfHeroContainer');
  if (ppfSrv && ppfWrap) {
    const ppfSelected = state.selectedServices.has('ppf');
    const finishes = state.config.ppfFinishes || [];

    // Считаем динамическую сумму зон риска и полного кузова из текущих зон config.js
    const riskZones = state.config.zones.filter((z) => z.riskZone);
    const fullZones = state.config.zones.filter((z) => z.fullBodyZone);

    const finishBtnsHtml = finishes.map((fin) => {
      const isMatte = fin.id === 'matte';
      const activeCls = ppfSelected && state.ppfFinish === fin.id ? 'is-active' : '';
      let pricesHtml = '';

      if (isMatte || fin.onlyFullBody) {
        const matteFull = roundTo50((fin.fullBodyBasePrice || 215000) * mult);
        pricesHtml = `
          Только полная оклейка<br>
          Весь кузов <strong>${formatMoney(matteFull)}</strong>
        `;
      } else {
        const riskSum = riskZones.reduce((acc, z) => acc + roundTo50(z.basePrice * mult), 0);
        const fullSum = fullZones.reduce((acc, z) => acc + roundTo50(z.basePrice * mult), 0);
        pricesHtml = `
          Зоны риска <strong>${formatMoney(riskSum)}</strong><br>
          Весь кузов <strong>${formatMoney(fullSum)}</strong>
        `;
      }

      return `
        <button type="button" class="ppf-finish-btn ${activeCls}" data-ppf-finish="${escapeHtml(fin.id)}" aria-pressed="${ppfSelected && state.ppfFinish === fin.id}">
          <div class="ppf-finish-top">
            <span class="ppf-finish-label">${escapeHtml(fin.shortLabel)}</span>
            <span class="ppf-finish-radio"></span>
          </div>
          <span class="ppf-finish-prices">${pricesHtml}</span>
        </button>
      `;
    }).join('');

    ppfWrap.innerHTML = `
      <div class="ppf-hero-card ${ppfSelected ? 'is-selected' : ''}">
        <button type="button" class="ppf-hero-toggle-head" id="btnTogglePpfMain" aria-pressed="${ppfSelected}">
          <div class="ppf-hero-title-wrap">
            <div class="ppf-hero-title-row">
              <span class="ppf-hero-name">${escapeHtml(ppfSrv.name)}</span>
              ${ppfSrv.badgeText ? `<span class="service-badge-pill">${escapeHtml(ppfSrv.badgeText)}</span>` : ''}
            </div>
            <p class="ppf-hero-desc">${escapeHtml(ppfSrv.description)}</p>
          </div>
          <span class="service-check">✓</span>
        </button>
        <div class="ppf-finish-switcher" role="radiogroup" aria-label="Тип полиуретановой плёнки">
          ${finishBtnsHtml}
        </div>
      </div>
    `;

    document.getElementById('btnTogglePpfMain').addEventListener('click', () => {
      if (state.selectedServices.has('ppf')) {
        if (state.selectedServices.size === 1) {
          showToast('Выберите другую услугу перед отключением оклейки полиуретаном');
          return;
        }
        state.selectedServices.delete('ppf');
      } else {
        state.selectedServices.add('ppf');
        if (state.selectedZones.size === 0) {
          const riskPr = state.config.presets.find((p) => p.id === 'risk');
          if (riskPr) {
            state.selectedZones = new Set(riskPr.zones);
            if (carScene) carScene.setSelectedZones(state.selectedZones);
            renderZoneControls();
          }
        }
      }
      renderServices();
      renderEstimate();
    });

    ppfWrap.querySelectorAll('[data-ppf-finish]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const finId = btn.getAttribute('data-ppf-finish');
        state.ppfFinish = finId === 'matte' ? 'matte' : 'gloss';
        state.selectedServices.add('ppf');

        if (state.ppfFinish === 'matte') {
          // Матовым полиуретаном оклеивается только весь кузов целиком
          const fullPr = state.config.presets.find((p) => p.id === 'full_body');
          if (fullPr) {
            const preservedExtras = Array.from(state.selectedZones).filter((zId) => {
              const baseZ = state.config.zones.find((z) => z.id === zId);
              return !baseZ || !baseZ.fullBodyZone;
            });
            state.selectedZones = new Set([...fullPr.zones, ...preservedExtras]);
            if (carScene) carScene.setSelectedZones(state.selectedZones);
          }
        } else if (state.selectedZones.size === 0) {
          const riskPr = state.config.presets.find((p) => p.id === 'risk');
          if (riskPr) {
            state.selectedZones = new Set(riskPr.zones);
            if (carScene) carScene.setSelectedZones(state.selectedZones);
          }
        }

        if (carScene && typeof carScene.setPpfFinish === 'function') {
          carScene.setPpfFinish(state.ppfFinish);
        }
        document.getElementById('stageZoneToast').textContent = state.ppfFinish === 'matte'
          ? 'Матовый полиуретан: полная оклейка всего кузова'
          : 'Выбран глянцевый полиуретан (зеркальный блеск)';
        renderZoneControls();
        renderServices();
        renderEstimate();
      });
    });
  }

  // 2. Видимые популярные пакетные услуги
  const popularPackages = state.config.services.filter((s) => s.id !== 'ppf' && s.popular !== false);
  const rarePackages = state.config.services.filter((s) => s.id !== 'ppf' && s.popular === false);

  const mainWrap = document.getElementById('servicesContainer');
  mainWrap.innerHTML = popularPackages.map((srv) => buildPackageServiceRowHtml(srv, mult)).join('');
  bindPackageServiceClicks(mainWrap);

  // 3. Дополнительные услуги в «Ещё услуги»
  const toggleBtn = document.getElementById('btnToggleRareServices');
  const rareWrap = document.getElementById('rareServicesContainer');
  const toggleLabel = document.getElementById('rareServicesToggleLabel');
  const selectedBadge = document.getElementById('rareServicesSelectedBadge');

  if (!rarePackages.length) {
    toggleBtn.hidden = true;
    rareWrap.hidden = true;
    return;
  }

  toggleBtn.hidden = false;
  toggleBtn.setAttribute('aria-expanded', String(state.rareServicesExpanded));
  toggleBtn.classList.toggle('is-open', state.rareServicesExpanded);
  toggleLabel.textContent = state.rareServicesExpanded
    ? 'Свернуть доп. услуги'
    : `Ещё услуги (${rarePackages.length})`;

  const selectedRareCount = rarePackages.filter((s) => state.selectedServices.has(s.id)).length;
  if (selectedRareCount > 0) {
    selectedBadge.hidden = false;
    selectedBadge.textContent = `выбрано: ${selectedRareCount}`;
  } else {
    selectedBadge.hidden = true;
  }

  rareWrap.hidden = !state.rareServicesExpanded;
  rareWrap.innerHTML = rarePackages.map((srv) => buildPackageServiceRowHtml(srv, mult)).join('');
  bindPackageServiceClicks(rareWrap);
}

function setupRareServicesToggle() {
  document.getElementById('btnToggleRareServices').addEventListener('click', () => {
    state.rareServicesExpanded = !state.rareServicesExpanded;
    renderServices();
  });
}

function renderEstimate() {
  const est = calculateEstimate();

  const srvText = est.summaryServices.join(' + ') || 'Услуга не выбрана';
  document.getElementById('estimateMetaLine').textContent = `${est.carClass.fullName} · ${srvText}`;
  document.getElementById('estimateDurationBadge').textContent = est.durationText;

  const linesWrap = document.getElementById('estimateLinesContainer');
  if (est.lines.length === 0) {
    linesWrap.innerHTML = `<div class="estimate-empty">Выберите детали на 3D-машине или отметьте услугу из списка выше.</div>`;
  } else {
    linesWrap.innerHTML = est.lines.map((line) => {
      const priceStr = line.priceText ? escapeHtml(line.priceText) : formatMoney(line.price);
      const noteCls = line.priceText ? 'is-note' : '';
      return `
        <div class="estimate-item">
          <span class="estimate-item-name">${escapeHtml(line.name)}</span>
          <span class="estimate-item-price ${noteCls}">${priceStr}</span>
        </div>
      `;
    }).join('');
  }

  const bonusRow = document.getElementById('estimateBonusRow');
  const mobileBonusChip = document.getElementById('mobileStickyBonusChip');
  if (est.bonusUnlocked) {
    bonusRow.hidden = false;
    document.getElementById('estimateBonusLabel').textContent =
      state.config.promo.bonusLineTitle || 'Бонус студии: зоны под ручками + экран салона';
    document.getElementById('estimateBonusValue').textContent =
      state.config.promo.bonusValueLabel || 'В подарок (0 ₽)';
    mobileBonusChip.hidden = false;
  } else {
    bonusRow.hidden = true;
    mobileBonusChip.hidden = true;
  }

  const formattedFinal = formatMoney(est.finalTotal);
  document.getElementById('estimateTotalValue').textContent = formattedFinal;

  const baseTimeText = est.totalHours > 0
    ? `Ориентировочный срок в боксе: ${est.durationText}`
    : 'Выберите детали или услугу для расчёта времени';
  document.getElementById('estimateTimeDetail').textContent = est.hasCustomEstimateNote
    ? `${baseTimeText} · своя деталь уточняется по осмотру`
    : baseTimeText;

  document.getElementById('btnSubmitPriceTag').textContent = formattedFinal;
  document.getElementById('mobileStickyTotal').textContent = formattedFinal;

  const zonesMeta = est.ppfSelected ? `${est.activeZones.length} дет. · ` : '';
  document.getElementById('mobileStickyMeta').textContent =
    `${zonesMeta}${est.carClass.name} · ${est.durationText}`;
}

function renderMyBookingTracker() {
  const card = document.getElementById('myBookingCard');
  if (!state.myBookingId) {
    card.hidden = true;
    return;
  }

  const booking = state.bookings.find((b) => b.id === state.myBookingId);
  if (!booking) {
    card.hidden = true;
    return;
  }

  card.hidden = false;
  document.getElementById('myBookingIdText').textContent = `#${booking.id}`;
  document.getElementById('myBookingCarSummary').textContent =
    `${booking.carModel} · ${booking.carClassName} · ${formatMoney(booking.totalPrice)}`;

  const tgText = buildTelegramMessageText(booking);
  const tgUrl = buildTelegramDeepLink(tgText);
  const tgBtn = document.getElementById('btnMyBookingTgLink');
  if (tgBtn) {
    const rawHandle = (state.config.studio.telegramHandle || '@lm_ekb').replace(/^@/, '').trim() || 'lm_ekb';
    tgBtn.setAttribute('href', tgUrl);
    const span = tgBtn.querySelector('span');
    if (span) span.textContent = `Открыть диалог @${rawHandle} со сметой`;
  }
}

function renderPolicy152FZ() {
  const { studio, legal152FZ } = state.config;
  const box = document.getElementById('policyLegalContent');
  box.innerHTML = `
    <p>Редакция от ${escapeHtml(legal152FZ.policyDate)} г.</p>
    <h4>1. Оператор персональных данных</h4>
    <p>
      Обработку данных для предварительного расчёта и записи в детейлинг-бокс ведёт
      <strong>${escapeHtml(legal152FZ.operatorName)}</strong>,
      адрес студии: ${escapeHtml(studio.address)}.
    </p>
    <h4>2. Какие данные передаёт пользователь</h4>
    <p>
      При отправке заявки через 3D-калькулятор пользователь добровольно указывает:
      контактный номер телефона, марку и модель автомобиля, желаемую дату заезда,
      комментарий мастеру и параметры выбранных услуг и зон кузова.
    </p>
    <h4>3. Цели обработки по 152-ФЗ</h4>
    <p>
      Данные используются только для связи мастера-приёмщика с клиентом, уточнения деталей сметы
      и бронирования времени в детейлинг-боксе. Передача данных сторонним рекламным сервисам не ведётся.
    </p>
    <h4>4. Контакты для отзыва согласия</h4>
    <p>
      Пользователь может в любой момент уточнить или отозвать согласие через
      <strong>${escapeHtml(legal152FZ.contactChannel)}</strong>.
    </p>
  `;
}

/* ================= МАСКА ТЕЛЕФОНА И ОТПРАВКА В TELEGRAM ================= */

function formatRussianPhone(rawValue) {
  let digits = rawValue.replace(/\D/g, '');
  if (!digits) return '';
  if (digits[0] === '8') digits = '7' + digits.slice(1);
  else if (digits[0] === '9') digits = '7' + digits;
  else if (digits[0] !== '7') digits = '7' + digits;

  digits = digits.slice(0, 11);
  let out = '+7';
  if (digits.length > 1) out += ' (' + digits.slice(1, 4);
  if (digits.length >= 4) out += ') ' + digits.slice(4, 7);
  if (digits.length >= 7) out += '-' + digits.slice(7, 9);
  if (digits.length >= 9) out += '-' + digits.slice(9, 11);
  return out;
}

function setupBookingForm() {
  const phoneInput = document.getElementById('inputClientPhone');
  const dateInput = document.getElementById('inputVisitDate');
  const photoInput = document.getElementById('inputCarPhoto');
  const previewBar = document.getElementById('photoPreviewBar');
  const previewImg = document.getElementById('photoPreviewImg');
  const previewName = document.getElementById('photoPreviewName');
  const removePhotoBtn = document.getElementById('btnRemovePhoto');
  const form = document.getElementById('bookingForm');
  const errBox = document.getElementById('bookingFormError');

  const tomorrow = new Date(Date.now() + 86400000);
  const yyyy = tomorrow.getFullYear();
  const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
  const dd = String(tomorrow.getDate()).padStart(2, '0');
  dateInput.value = `${yyyy}-${mm}-${dd}`;
  dateInput.min = `${yyyy}-${mm}-${dd}`;

  phoneInput.addEventListener('focus', () => {
    if (!phoneInput.value.trim()) phoneInput.value = '+7 (';
  });

  phoneInput.addEventListener('input', () => {
    phoneInput.value = formatRussianPhone(phoneInput.value);
  });

  photoInput.addEventListener('change', () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 380;
        const scale = Math.min(1, maxW / Math.max(img.width, 1));
        const cw = Math.max(1, Math.round(img.width * scale));
        const ch = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement('canvas');
        c.width = cw;
        c.height = ch;
        c.getContext('2d').drawImage(img, 0, 0, cw, ch);
        const compressed = c.toDataURL('image/jpeg', 0.82);

        state.uploadedPhotoDataUrl = compressed;
        state.uploadedPhotoName = file.name;
        previewImg.src = compressed;
        previewName.textContent = file.name;
        previewBar.hidden = false;
        document.getElementById('photoUploadText').textContent = 'Заменить фото';
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

  removePhotoBtn.addEventListener('click', () => {
    state.uploadedPhotoDataUrl = null;
    state.uploadedPhotoName = '';
    photoInput.value = '';
    previewBar.hidden = true;
    document.getElementById('photoUploadText').textContent = 'Прикрепить фото кузова';
  });

  document.getElementById('btnCopyEstimateText').addEventListener('click', async () => {
    const booking = state.bookings.find((b) => b.id === state.myBookingId);
    if (!booking) return;
    const text = buildTelegramMessageText(booking);
    try {
      await navigator.clipboard.writeText(text);
      showToast('Текст сметы скопирован в буфер обмена');
    } catch {
      showToast('Откройте диалог по кнопке выше, смета уже в ссылке');
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    errBox.hidden = true;

    const phoneDigits = phoneInput.value.replace(/\D/g, '');
    const carModel = document.getElementById('inputCarModel').value.trim();
    const visitDate = dateInput.value;
    const comment = document.getElementById('inputComment').value.trim();
    const consent = document.getElementById('inputConsent152').checked;
    const est = calculateEstimate();

    if (est.lines.length === 0) {
      errBox.textContent = 'Выберите хотя бы одну деталь на 3D-машине или пакетную услугу.';
      errBox.hidden = false;
      return;
    }
    if (phoneDigits.length < 11) {
      errBox.textContent = 'Введите полный номер телефона в формате +7 (900) 000-00-00.';
      errBox.hidden = false;
      phoneInput.focus();
      return;
    }
    if (!carModel) {
      errBox.textContent = 'Укажите марку и модель вашего автомобиля.';
      errBox.hidden = false;
      document.getElementById('inputCarModel').focus();
      return;
    }
    if (!consent) {
      errBox.textContent = 'Подтвердите согласие на обработку персональных данных по 152-ФЗ.';
      errBox.hidden = false;
      return;
    }

    const nextNum = 1043 + state.bookings.length;
    const zoneList = est.ppfSelected
      ? (est.isFullBodyPpf ? [`Весь кузов (${est.activeZones.length} зон)`] : est.activeZones.map((z) => z.name))
      : [];

    const newBooking = {
      id: `LM-${nextNum}`,
      createdAt: 'Только что',
      clientPhone: phoneInput.value,
      carModel,
      carClassId: est.carClass.id,
      carClassName: est.carClass.name,
      serviceNames: est.summaryServices,
      zoneNames: zoneList,
      bonusApplied: est.bonusUnlocked,
      totalPrice: est.finalTotal,
      durationText: est.durationText,
      preferredDate: visitDate,
      comment,
      hasPhoto: Boolean(state.uploadedPhotoDataUrl),
      status: 'new',
      photoDataUrl: state.uploadedPhotoDataUrl
    };

    state.bookings.unshift(newBooking);
    state.myBookingId = newBooking.id;
    saveBookings();
    try {
      localStorage.setItem(STORAGE_KEYS.MY_BOOKING_ID, newBooking.id);
    } catch {
      // ignore
    }

    const tgMessage = buildTelegramMessageText(newBooking);
    const tgLink = buildTelegramDeepLink(tgMessage);

    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(tgMessage).catch(() => {});
    }

    // Уведомляем родительский сайт при работе в виджете (?embed=1)
    if (window.parent && window.parent !== window) {
      try {
        window.parent.postMessage({
          type: 'lmekb:booking_created',
          bookingId: newBooking.id,
          totalPrice: newBooking.totalPrice,
          carModel: newBooking.carModel,
          telegramUrl: tgLink
        }, '*');
      } catch {
        // ignore cross-origin restrictions
      }
    }

    renderStudioBranding();
    renderMyBookingTracker();
    renderOwnerCabinet();

    window.open(tgLink, '_blank', 'noopener');
    showToast(`Расчёт #${newBooking.id} готов! Открываем Telegram для отправки мастеру.`);
    document.getElementById('myBookingCard').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

/* ================= ОПЦИОНАЛЬНАЯ ПАНЕЛЬ ТАРИФОВ (?admin=1) ================= */

function openOwnerCabinetDirect() {
  state.cabinetUnlocked = true;
  document.getElementById('pinModal').hidden = true;
  document.getElementById('clientWorkspace').hidden = true;
  document.getElementById('mobileStickyBar').hidden = true;
  document.getElementById('ownerCabinetView').hidden = false;
  renderOwnerCabinet();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function closeOwnerCabinet() {
  document.getElementById('ownerCabinetView').hidden = true;
  document.getElementById('clientWorkspace').hidden = false;
  document.getElementById('mobileStickyBar').hidden = window.innerWidth >= 1024;
  if (carScene) carScene.handleResize();
}

function renderOwnerCabinet() {
  const cab = document.getElementById('ownerCabinetView');
  if (!cab || cab.hidden) return;

  const totalCount = state.bookings.length;
  const inBoxCount = state.bookings.filter((b) => b.status === 'in_box' || b.status === 'confirmed').length;
  const totalRevenue = state.bookings.reduce((acc, b) => acc + Number(b.totalPrice || 0), 0);

  document.getElementById('cabinetStatsStrip').innerHTML = `
    <div class="stat-tile">
      <span class="stat-tile-label">Всего расчётов</span>
      <strong class="stat-tile-value">${totalCount}</strong>
    </div>
    <div class="stat-tile">
      <span class="stat-tile-label">В работе / бронь</span>
      <strong class="stat-tile-value">${inBoxCount}</strong>
    </div>
    <div class="stat-tile">
      <span class="stat-tile-label">Сумма расчётов</span>
      <strong class="stat-tile-value">${formatMoney(totalRevenue)}</strong>
    </div>
  `;

  const ordersWrap = document.getElementById('ownerOrdersContainer');
  ordersWrap.innerHTML = state.bookings.map((b) => {
    const bonusHtml = b.bonusApplied
      ? `<span class="order-promo-chip">+ Бонус LMEKB</span>`
      : '';
    const photoHtml = b.photoDataUrl
      ? `<div class="order-photo-wrap"><img class="order-photo-thumb" src="${escapeHtml(b.photoDataUrl)}" alt="Фото авто ${escapeHtml(b.carModel)}"></div>`
      : '';

    return `
      <article class="order-card">
        <div class="order-card-top">
          <div class="order-id-line">
            <span class="order-code">#${escapeHtml(b.id)}</span>
            <span class="order-date-meta">${escapeHtml(b.createdAt)} · заезд: ${escapeHtml(formatRuDate(b.preferredDate))}</span>
          </div>
          <div class="order-price-block">
            <span class="order-price-val">${formatMoney(b.totalPrice)}</span>
            ${bonusHtml}
          </div>
        </div>
        <div class="order-main-body">
          ${photoHtml}
          <div class="order-details-col">
            <div class="order-car-title">${escapeHtml(b.carModel)} · ${escapeHtml(b.carClassName)}</div>
            <a class="order-client-phone" href="tel:${escapeHtml(b.clientPhone.replace(/[^\d+]/g, ''))}">${escapeHtml(b.clientPhone)}</a>
            <div class="order-tags-line"><strong>Услуги:</strong> ${escapeHtml((b.serviceNames || []).join(', '))}</div>
            ${b.zoneNames && b.zoneNames.length ? `<div class="order-tags-line"><strong>Детали:</strong> ${escapeHtml(b.zoneNames.join(', '))}</div>` : ''}
            ${b.comment ? `<div class="order-comment-note">Комментарий: ${escapeHtml(b.comment)}</div>` : ''}
          </div>
        </div>
      </article>
    `;
  }).join('');

  const { studio } = state.config;
  document.getElementById('cfgStudioName').value = studio.name;
  document.getElementById('cfgStudioPhone').value = studio.phone;
  document.getElementById('cfgStudioAddress').value = studio.address;
  document.getElementById('cfgStudioTelegram').value = studio.telegramHandle || '@lm_ekb';
  document.getElementById('cfgOwnerPin').value = studio.ownerPin;

  const clsContainer = document.getElementById('cfgClassesContainer');
  clsContainer.innerHTML = state.config.carClasses.map((cls, idx) => `
    <label class="field">
      <span class="field-label">${escapeHtml(cls.name)} (× коэф.)</span>
      <input type="number" step="0.05" min="0.5" max="3" value="${cls.priceMultiplier}" data-cfg-class-idx="${idx}">
    </label>
  `).join('');

  clsContainer.querySelectorAll('[data-cfg-class-idx]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.getAttribute('data-cfg-class-idx'));
      const val = parseFloat(inp.value);
      if (!Number.isNaN(val) && val > 0) {
        state.config.carClasses[idx].priceMultiplier = val;
        applyOwnerConfigChange();
      }
    });
  });

  const srvContainer = document.getElementById('cfgServicesContainer');
  srvContainer.innerHTML = state.config.services
    .map((srv, idx) => ({ srv, idx }))
    .filter(({ srv }) => srv.mode === 'fixed_package' || srv.mode === 'interior_package')
    .map(({ srv, idx }) => `
      <label class="field">
        <span class="field-label">${escapeHtml(srv.shortName)} (₽)</span>
        <input type="number" step="500" min="0" value="${srv.packageBasePrice}" data-cfg-srv-idx="${idx}">
      </label>
    `).join('');

  srvContainer.querySelectorAll('[data-cfg-srv-idx]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.getAttribute('data-cfg-srv-idx'));
      const val = parseInt(inp.value, 10);
      if (!Number.isNaN(val) && val >= 0) {
        state.config.services[idx].packageBasePrice = val;
        applyOwnerConfigChange();
      }
    });
  });

  const zonesContainer = document.getElementById('cfgZonesContainer');
  zonesContainer.innerHTML = state.config.zones.map((z, idx) => `
    <label class="field">
      <span class="field-label">${escapeHtml(z.name)} (₽)</span>
      <input type="number" step="500" min="0" value="${z.basePrice}" data-cfg-zone-idx="${idx}">
    </label>
  `).join('');

  zonesContainer.querySelectorAll('[data-cfg-zone-idx]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const idx = Number(inp.getAttribute('data-cfg-zone-idx'));
      const val = parseInt(inp.value, 10);
      if (!Number.isNaN(val) && val >= 0) {
        state.config.zones[idx].basePrice = val;
        applyOwnerConfigChange();
      }
    });
  });
}

function applyOwnerConfigChange() {
  saveConfig();
  renderStudioBranding();
  renderServices();
  renderPolicy152FZ();
  renderEstimate();
}

function setupOwnerCabinetListeners() {
  const btnOpen = document.getElementById('btnOpenCabinet');
  if (!btnOpen) return;

  btnOpen.addEventListener('click', () => {
    if (!document.getElementById('ownerCabinetView').hidden) {
      closeOwnerCabinet();
      return;
    }
    if (state.cabinetUnlocked) {
      openOwnerCabinetDirect();
    } else {
      document.getElementById('pinErrorMsg').hidden = true;
      document.getElementById('inputOwnerPin').value = state.config.studio.ownerPin || '0000';
      document.getElementById('pinModal').hidden = false;
    }
  });

  document.getElementById('btnClosePinModal').addEventListener('click', () => {
    document.getElementById('pinModal').hidden = true;
  });

  document.getElementById('pinForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const entered = document.getElementById('inputOwnerPin').value.trim();
    const expected = String(state.config.studio.ownerPin || '0000');
    if (entered === expected) {
      openOwnerCabinetDirect();
    } else {
      document.getElementById('pinErrorMsg').hidden = false;
    }
  });

  document.getElementById('btnCloseCabinet').addEventListener('click', closeOwnerCabinet);

  const bindTextCfg = (id, setter) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('input', (e) => {
      setter(e.target.value);
      applyOwnerConfigChange();
    });
  };

  bindTextCfg('cfgStudioName', (v) => { state.config.studio.name = v; });
  bindTextCfg('cfgStudioPhone', (v) => { state.config.studio.phone = v; });
  bindTextCfg('cfgStudioAddress', (v) => { state.config.studio.address = v; });
  bindTextCfg('cfgStudioTelegram', (v) => { state.config.studio.telegramHandle = v || '@lm_ekb'; });
  bindTextCfg('cfgOwnerPin', (v) => { state.config.studio.ownerPin = v || '0000'; });

  document.getElementById('btnExportConfig').addEventListener('click', () => {
    const exportedContent =
      `/**\n * КОНФИГУРАЦИЯ СТУДИИ: ${state.config.studio.name}\n */\n\n` +
      `export const DEFAULT_CONFIG = ${JSON.stringify(state.config, null, 2)};\n`;

    const blob = new Blob([exportedContent], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'config.js';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Файл config.js сформирован и скачан');
  });

  document.getElementById('btnResetConfig').addEventListener('click', () => {
    state.config = deepClone(DEFAULT_CONFIG);
    localStorage.removeItem(STORAGE_KEYS.CONFIG);
    renderStudioBranding();
    renderCarClassesAndPaints();
    renderZoneControls();
    renderServices();
    renderEstimate();
    renderPolicy152FZ();
    renderOwnerCabinet();
    showToast('Тарифы сброшены к заводскому прайсу LMEKB');
  });
}

/* ================= МОДАЛЬНЫЕ ОКНА И ПОЛИРОВКА КАПОТА ================= */

function setupModalsAndPolish() {
  const polishModal = document.getElementById('polishModal');
  const policyModal = document.getElementById('policyModal');

  const updatePolishUi = (pct) => {
    document.getElementById('polishPercentText').textContent = `${pct}%`;
    document.getElementById('polishProgressFill').style.width = `${pct}%`;
    const rewardStatus = document.getElementById('polishRewardStatus');
    if (pct >= 100 || state.polishUnlocked) {
      rewardStatus.classList.add('is-won');
      rewardStatus.textContent = 'Блеск 100%! Бесплатная оклейка зон под ручками и экрана салона закреплена в смете';
    } else {
      rewardStatus.classList.remove('is-won');
      rewardStatus.textContent = 'Доведите блеск до 100%, чтобы закрепить подарок студии в смете';
    }
  };

  const openPolishModal = () => {
    polishModal.hidden = false;
    if (!hoodPolisher) {
      const paint = state.config.paintColors.find((p) => p.id === state.selectedPaintId);
      hoodPolisher = new HoodPolishInteractive(document.getElementById('polishHoodCanvas'), {
        paintHex: paint ? paint.hex : '#262A33',
        onProgress: (pct) => updatePolishUi(pct),
        onComplete: () => {
          state.polishUnlocked = true;
          try {
            localStorage.setItem(STORAGE_KEYS.POLISH_UNLOCKED, '1');
          } catch {
            // ignore
          }
          updatePolishUi(100);
          renderStudioBranding();
          renderEstimate();
          showToast('Бонус LMEKB добавлен: зоны под ручками + защита экрана мультимедиа в подарок!');
        }
      });
    } else {
      hoodPolisher.renderFrame();
    }
    updatePolishUi(hoodPolisher.progress);
  };

  document.getElementById('btnOpenPolishModal').addEventListener('click', openPolishModal);
  document.getElementById('btnMobilePolishQuick').addEventListener('click', openPolishModal);

  document.getElementById('btnClosePolishModal').addEventListener('click', () => {
    polishModal.hidden = true;
  });
  document.getElementById('btnApplyPolishClose').addEventListener('click', () => {
    polishModal.hidden = true;
  });
  document.getElementById('btnResetPolish').addEventListener('click', () => {
    state.polishUnlocked = false;
    localStorage.removeItem(STORAGE_KEYS.POLISH_UNLOCKED);
    if (hoodPolisher) hoodPolisher.reset();
    updatePolishUi(0);
    renderStudioBranding();
    renderEstimate();
  });

  document.getElementById('btnOpenPolicyModal').addEventListener('click', () => {
    renderPolicy152FZ();
    policyModal.hidden = false;
  });
  document.getElementById('btnClosePolicyModal').addEventListener('click', () => {
    policyModal.hidden = true;
  });
  document.getElementById('btnAcceptPolicy').addEventListener('click', () => {
    document.getElementById('inputConsent152').checked = true;
    policyModal.hidden = true;
  });

  for (const modal of [polishModal, policyModal, document.getElementById('pinModal')]) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.hidden = true;
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      polishModal.hidden = true;
      policyModal.hidden = true;
      document.getElementById('pinModal').hidden = true;
    }
  });

  document.getElementById('btnMobileScrollBook').addEventListener('click', () => {
    document.getElementById('bookingSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

/* ================= ИНИЦИАЛИЗАЦИЯ 3D И PWA ================= */

function initThreeScene() {
  const container = document.getElementById('carCanvasContainer');
  const initialPaint = state.config.paintColors.find((p) => p.id === state.selectedPaintId);

  carScene = new DetailingCarScene(container, {
    initialZones: Array.from(state.selectedZones),
    initialPaintHex: initialPaint ? initialPaint.hex : '#262A33',
    initialPpfFinish: state.ppfFinish,
    initialClassId: state.selectedClassId,
    onZoneToggle: (zoneId) => {
      toggleZone(zoneId);
    },
    onZoneHover: (zoneId) => {
      const toast = document.getElementById('stageZoneToast');
      if (!zoneId) {
        toast.textContent = 'Вращайте авто и нажимайте на детали кузова';
        return;
      }
      const zObj = state.config.zones.find((z) => z.id === zoneId);
      if (zObj) {
        const mark = state.selectedZones.has(zoneId) ? 'в расчёте' : 'нажмите для выбора';
        toast.textContent = `${zObj.name} · ${mark}`;
      }
    }
  });

  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-cam]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      const camPreset = btn.getAttribute('data-cam');
      carScene.setCameraPreset(camPreset);

      if (camPreset === 'interior') {
        document.getElementById('stageZoneToast').textContent = 'Режим салона: крыша скрыта для обзора интерьера';
      } else {
        document.getElementById('stageZoneToast').textContent = 'Вращайте авто и нажимайте на детали кузова';
      }
    });
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
}

function bootstrap() {
  renderStudioBranding();
  renderCarClassesAndPaints();
  renderZoneControls();
  setupCustomZoneDrawer();
  renderServices();
  setupRareServicesToggle();
  renderEstimate();
  renderPolicy152FZ();
  renderMyBookingTracker();
  setupBookingForm();
  setupModalsAndPolish();
  setupOwnerCabinetListeners();
  initThreeScene();
  registerServiceWorker();
}

bootstrap();
