  /* Единый стандарт плавности анимаций GymTrack (автоматически применяется ко всем JS/WAAPI анимациям) */
  const GT_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
  const GT_DUR = 450;
  // номер версии берётся из адреса app.js?v=…, тот же, что на заставке
  const APP_VER = document.currentScript?.src.split("?v=")[1] || "25.2";
  const GT_DUR_FAST = 300;

(() => {
  "use strict";

  /* =====================================================================
     GymTrack — дневник тренировок. Без сборки и зависимостей.
     Все данные хранятся в localStorage браузера (у каждого свой дневник).
     ===================================================================== */

  // Тот же ключ, что и в первой версии: сохранённые данные не потеряются.
  const STORAGE_KEY = "gymtreker_v1";
  const tabsNow = () => ["home", "progress", state.activeWorkout && "workout", state.settings.kbju !== false && "food", "profile"].filter(Boolean);
  const TAB_TITLES = { workout: "Тренировка", home: "Главная", programs: "Упражнения", progress: "Аналитика", records: "Рекорды", insights: "Подробная аналитика", profile: "Профиль", history: "История тренировок", session: "Тренировка за день", pick: "Выбор упражнения", food: "КБЖУ", foods: "Продукты", body: "Изменения тела", muscles: "Схема мышц" };
  const SCREENS = ["home", "programs", "workout", "progress", "profile", "history", "session", "records", "pick", "food", "foods", "body", "muscles", "insights"]; // history — отдельный экран, без своей вкладки
  const GROUPS = ["Грудь", "Спина", "Ноги", "Плечи", "Бицепс", "Трицепс", "Предплечье", "Пресс"];

  const MAX_GOALS = 10;
  const GOAL_TYPES = {
    workouts_week: { label: "Тренировок в неделю", title: "Тренировок в неделю", unit: "шт", target: 3 },
    workouts_month: { label: "Тренировок в месяц", title: "Тренировок в месяц", unit: "шт", target: 12 },
    tonnage_month: { label: "Тоннаж за месяц", title: "Тоннаж за месяц", unit: "кг", target: 50000 },
    e1rm: { label: "1ПМ в упражнении", title: "Рекорд 1ПМ", unit: "кг", target: 100 },
    bodyweight: { label: "Вес тела", title: "Вес тела", unit: "кг", target: 80 },
    custom: { label: "Своя цель (вручную)", title: "Моя цель", unit: "", target: 10 }
  };

  const RENAMED = {"Жим лежа гантелями 30": "Жим гантелей на наклонной скамье 30°", "Жим гантелями 80*": "Жим гантелей на наклонной скамье 80°", "Сгибания с гантелями сидя 60": "Сгибания с гантелями на наклонной скамье 60°"};

  const RAW_EXERCISES = [
    ["Подтягивания", "Спина", "bodyweight"],
    ["Горизонтальная тяга (узкий)", "Спина", "weight"],
    ["Горизонтальная тяга (средний)", "Спина", "weight"],
    ["Горизонтальная тяга (широкий)", "Спина", "weight"],
    ["Вертикальная тяга (узкий)", "Спина", "weight"],
    ["Вертикальная тяга (средний)", "Спина", "weight"],
    ["Вертикальная тяга (широкий)", "Спина", "weight"],
    ["Гиперэкстензия", "Спина", "bodyweight"],
    ["Шраги с гантелями", "Спина", "weight"],
    ["Вертикальная тяга в хаммере", "Спина", "weight"],
    ["Горизонтальная тяга в хаммере", "Спина", "weight"],
    ["Жим гантелей на наклонной скамье 30°", "Грудь", "weight"],
    ["Жим штанги лежа", "Грудь", "weight"],
    ["Жим гантелей лежа", "Грудь", "weight"],
    ["Бабочка", "Грудь", "weight"],
    ["Разводка гантелей", "Грудь", "weight"],
    ["Махи гантелями в стороны", "Плечи", "weight"],
    ["Махи в блоке", "Плечи", "weight"],
    ["Обратная бабочка", "Плечи", "weight"],
    ["Жим гантелей сидя над головой", "Плечи", "weight"],
    ["Армейский жим", "Плечи", "weight"],
    ["Жим над головой в тренажере", "Плечи", "weight"],
    ["Сгибания с гантелями дроп-сет", "Бицепс", "weight"],
    ["Сгибания с гантелями на наклонной скамье 60°", "Бицепс", "weight"],
    ["Сгибания на скамье Скотта", "Бицепс", "weight"],
    ["Сгибания со штангой обратным хватом", "Бицепс", "weight"],
    ["Сгибания с W грифом", "Бицепс", "weight"],
    ["Разгибания в блоке", "Трицепс", "weight"],
    ["Разгибания из-за головы", "Трицепс", "weight"],
    ["Скручивания кисти со штангой (сидя)", "Предплечье", "weight"],
    ["Скручивания кисти со штангой (стоя)", "Предплечье", "weight"],
    ["Присед в гакке", "Ноги", "weight"],
    ["Жим ногами", "Ноги", "weight"],
    ["Сгибания ног лежа", "Ноги", "weight"],
    ["Сгибания ног сидя", "Ноги", "weight"],
    ["Разгибания ног сидя", "Ноги", "weight"],
    ["Подъем на носки", "Ноги", "bodyweight"],
    ["Махи перед собой", "Плечи", "weight"],
    ["Жим гантелей на наклонной скамье 80°", "Плечи", "weight"],
    ["Сгибания с EZ грифом обратным хватом", "Бицепс", "weight"],
    ["Сгибания с EZ грифом", "Бицепс", "weight"],
    ["Планка", "Пресс", "time"],
    ["Боковая планка", "Пресс", "time"],
    ["Косые скручивания", "Пресс", "bodyweight"]
  ];

  /* ---------------------------- Утилиты ---------------------------- */

  const $ = (id) => document.getElementById(id);
  const nf = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });
  const fmt = (n) => nf.format(Math.round((Number(n) || 0) * 10) / 10);
  const nf2 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
  const fmtW = (n) => nf2.format(Number(n) || 0); // вес снаряда: до 2 знаков (2,25 кг)
  const uid = (p) => p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function esc(s) {
    return String(s ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function parseNum(v) {
    const n = Number(String(v ?? "").replace(",", ".").trim());
    return Number.isFinite(n) ? n : 0;
  }

  function todayISO() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function dateLabel(iso) {
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    const opts = { day: "numeric", month: "short" };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
    return d.toLocaleDateString("ru-RU", opts).replace(" г.", "");
  }

  function shortDate(iso) {
    const d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso;
    return String(d.getDate()).padStart(2, "0") + "." + String(d.getMonth() + 1).padStart(2, "0");
  }

  /* ----------------------- Коэффициенты и формулы ----------------------- */

  // Коэффициент тоннажа (как в дневнике): гантели считаются за две руки и т. д.
  function inferCoeff(name, type) {
    const n = name.toLowerCase();
    if (type === "bodyweight" && n.includes("подтягиван")) return 1.0;
    if (n.includes("гантел") || n.includes("поочеред") || n.includes("махи гантел") || n.includes("сгибания с гантел")) return 2.0;
    if (n.includes("жим ногами")) return 0.7;
    if (n.includes("гакк")) return 0.75;
    if (n.includes("бабочк")) return 0.8;
    if (n.includes("блок") || n.includes("хаммер") || n.includes("тренажер") || n.includes("разгибания ног") || n.includes("сгибания ног") || n.includes("носки")) return 0.85;
    return 1.0;
  }

  // Рабочий вес подхода: для упражнений с собственным весом добавляется вес тела.
  const setLoad = (s) => (Number(s.bw) || 0) + (Number(s.weight) || 0);
  // Тоннаж подхода = вес × повторы × коэффициент.
  const setTonnage = (s) => setLoad(s) * (Number(s.reps) || 0) * (Number(s.coeff) || 1);
  // 1ПМ по формуле Эпли.
  function setE1RM(s) {
    const load = setLoad(s);
    const r = Number(s.reps) || 0;
    if (load <= 0 || r <= 0) return 0;
    return r === 1 ? load : load * (1 + r / 30);
  }
  const itemTonnage = (it) => it.sets.reduce((a, s) => a + setTonnage(s), 0);
  const itemBestE1RM = (it) => it.sets.reduce((a, s) => Math.max(a, setE1RM(s)), 0);

  /* ------------------------------ Состояние ------------------------------ */

  function defaultState() {
    const seen = new Set();
    const exercises = [];
    for (const [name, muscle, type] of RAW_EXERCISES) {
      const key = name.trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      exercises.push({ id: "ex_" + exercises.length, name, muscle, type, coeff: inferCoeff(name, type) });
    }
    exercises.sort((a, b) => a.name.localeCompare(b.name, "ru"));
    return {
      profile: { weight: 80 },
      activeWorkout: null,
      history: [],
      programs: [
        { id: "p1", name: "Верх", exercises: [] },
        { id: "p2", name: "Низ", exercises: [] }
      ],
      goals: [{ id: "g1", title: "Тренировок в месяц", type: "workouts_month", target: 12, start: 0, current: 0, unit: "шт" }],
      exercises,
      libVersion: 4,
      bodyLog: [],
      settings: { theme: "system", themeV: 2, animations: true, liquidGlass: true }
    };
  }

  function normalizeGoals(list) {
    return list
      .filter((g) => g && typeof g === "object")
      .slice(0, MAX_GOALS)
      .map((g) => {
        // цель из первой версии (g1) — это «тренировок в месяц»
        const type = GOAL_TYPES[g.type] ? g.type : g.id === "g1" ? "workouts_month" : "custom";
        const meta = GOAL_TYPES[type];
        return {
          id: String(g.id || uid("g")),
          title: String(g.title || meta.title).slice(0, 40),
          type,
          target: Number(g.target) > 0 ? Number(g.target) : meta.target,
          start: Number(g.start) || 0,
          current: Number(g.current) || 0,
          unit: type === "custom" ? String(g.unit ?? "").slice(0, 12) : meta.unit,
          exId: g.exId || null
        };
      });
  }

  // Приводит данные (из localStorage или импорта) к актуальному виду.
  // Чистка импортируемых данных: без разметки, в служебных полях без кавычек
function safeData(v, key) {
  if (typeof v === "string") return /^(id|exId|date|type|pick)$/.test(key) ? v.replace(/[<>"'`&]/g, "") : v.replace(/[<>]/g, "");
  if (Array.isArray(v)) return v.map((x) => safeData(x, key));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k.replace(/[<>"'`]/g, ""), safeData(x, k)]));
  return v;
}

function normalize(parsed) {
    const base = defaultState();
    const p = parsed && typeof parsed === "object" ? safeData(parsed) : {};
    const arr = (a) => (Array.isArray(a) ? a.filter((x) => x && typeof x === "object") : []);
    const nums = (o, keys) => { const q = { ...o }; keys.forEach((k) => { if (k in q) q[k] = Number(q[k]) || 0; }); return q; };
    const cleanItem = (it) => ({ ...it, sets: arr(it.sets).map((x) => nums(x, ["weight", "reps", "sec", "bw", "coeff", "at"])), ...(it.draftSets ? { draftSets: arr(it.draftSets) } : {}) });
    const out = {
      profile: { ...base.profile, ...(p.profile || {}) },
      activeWorkout: p.activeWorkout && Array.isArray(p.activeWorkout.items) ? { ...p.activeWorkout, items: arr(p.activeWorkout.items).map(cleanItem) } : null,
      history: Array.isArray(p.history)
        ? p.history
            .filter((h) => h && typeof h.date === "string")
            .map((h) => ({ id: String(h.id || uid("h")), ...nums(h, ["durationMin", "setsCount", "tonnage", "startedAt"]), items: Array.isArray(h.items) ? arr(h.items).filter((it) => Array.isArray(it.sets)).map(cleanItem) : undefined }))
        : [],
      programs: Array.isArray(p.programs) ? arr(p.programs) : base.programs,
      goals: Array.isArray(p.goals) ? normalizeGoals(p.goals) : base.goals,
      exercises: arr(p.exercises).length ? arr(p.exercises).map((e) => {
        const q = { ...e, id: String(e.id || uid("ex")), name: String(e.name || "").trim() || "Без названия", coeff: Number(e.coeff) || 1 };
        if (Array.isArray(q.shares)) q.shares = q.shares.filter(Array.isArray); else delete q.shares;
        return q;
      }) : base.exercises,
      bodyLog: arr(p.bodyLog).filter((b) => typeof b.date === "string" && ["weight", "waist", "chest", "biceps"].includes(b.type) && Number(b.value) > 0).map((b) => ({ id: String(b.id || uid("b")), date: b.date, type: b.type, value: Number(b.value) }))
    };
    out.settings = { ...base.settings, ...(p.settings || {}) };
    // с v17.9 по умолчанию «Системная»: прежнее значение по умолчанию переносим один раз
    if (p.settings && !p.settings.themeV && p.settings.theme === "ios") out.settings.theme = "system";
    out.settings.themeV = 2;
    
    delete out.settings.timer;
    out.libVersion = 4;
    out.lastExport = Number(p.lastExport) || 0;
    delete out.profile.height;
    delete out.profile.birthYear;
    if (!(p.libVersion >= 3)) {
      const rename = (x) => { if (x && RENAMED[x.name]) x.name = RENAMED[x.name]; };
      out.exercises.forEach(rename);
      out.history.forEach((h) => (h.items || []).forEach(rename));
      (out.activeWorkout?.items || []).forEach(rename);
    }
    if (!(p.libVersion >= 2) && !out.exercises.some((e) => typeof e.name === "string" && e.name.toLowerCase() === "планка")) {
      out.exercises.push({ id: "ex_plank", name: "Планка", muscle: "Пресс", type: "time", coeff: 1 });
    }
    if (!(p.libVersion >= 4)) {
      out.exercises.forEach((e) => { if (e.name === "Жим гантелей на наклонной скамье 80°" && e.muscle === "Грудь") e.muscle = "Плечи"; });
      [["ex_side_plank", "Боковая планка", "time"], ["ex_oblique", "Косые скручивания", "bodyweight"]].forEach(([id, name, type]) => {
        if (!out.exercises.some((e) => e.id === id || e.name.toLowerCase() === name.toLowerCase())) out.exercises.push({ id, name, muscle: "Пресс", type, coeff: 1 });
      });
    }
    out.programs.forEach((pr) => { if (!Array.isArray(pr.exercises)) pr.exercises = []; });
    // Старый формат: в упражнениях истории нет exId — находим по названию, иначе добавляем в библиотеку
    const bodyW = Number(out.profile.weight) || 0;
    out.history.forEach((h) => (h.items || []).forEach((it, n) => {
      if (it.exId) return;
      let ex = out.exercises.find((e) => e.name === it.name);
      if (!ex) {
        ex = { id: `ex_old_${out.exercises.length}_${n}`, name: it.name, muscle: it.muscle, type: "weight", coeff: it.coeff || 1 };
        out.exercises = [...out.exercises, ex];
      }
      it.exId = ex.id;
      it.type = ex.type || "weight";
      it.sets.forEach((q) => {
        q.coeff = it.coeff || 1;
        // раньше в подтягиваниях и т. п. в «весе» записывался вес тела
        if (it.type === "bodyweight" && !q.bw && q.weight >= bodyW * 0.6 && bodyW) { q.bw = q.weight; q.weight = 0; }
      });
    }));
    migrate1828(out);
    return out;
  }

  // v18.28: дубликат махов, старые повторы в махах гантелями, мышцы для отведения кисти.
  // Отметки лежат в самих записях, поэтому повторный запуск и импорт копии ничего не меняют дважды.
  function migrate1828(data) {
    const byName = (n) => data.exercises.find((e) => e.name.toLowerCase() === n.toLowerCase());
    const dup = byName("Махи в стороны в блоке");
    if (dup) {
      const main = byName("Махи в блоке");
      const lists = [...data.history.map((h) => h.items || []), data.activeWorkout?.items || []];
      if (!main) dup.name = "Махи в блоке";
      lists.forEach((l) => l.forEach((it) => { if (it.exId === dup.id) { it.name = "Махи в блоке"; if (main) it.exId = main.id; } }));
      if (main) {
        data.programs.forEach((p) => {
          p.exercises = [...new Set(p.exercises.map((id) => (id === dup.id ? main.id : id)))];
          if (p.plan?.[dup.id]) { p.plan[main.id] ||= p.plan[dup.id]; delete p.plan[dup.id]; }
        });
        data.goals.forEach((g) => { if (g.exId === dup.id) g.exId = main.id; });
        data.exercises = data.exercises.filter((e) => e !== dup);
      }
    }
    data.history.forEach((h) => {
      if (h.date >= "2026-12-26") return;
      let changed = false;
      (h.items || []).forEach((it) => {
        if (it.name !== "Махи гантелями в стороны" || it.dbHalf) return;
        it.sets.forEach((x) => { if (x.reps > 0 && x.reps % 2 === 0) { x.reps /= 2; changed = true; } });
        it.dbHalf = true;
      });
      if (changed) h.tonnage = Math.round(h.items.reduce((a, it) => a + itemTonnage(it), 0));
    });
    const wrist = byName("Отведение кисти в стороны в блоке");
    if (wrist && !wrist.musclesSet) {
      if (!wrist.shares?.length) wrist.shares = [["df", 1]];
      wrist.musclesSet = true;
    }
  }

  let state = defaultState();

  // Состояние интерфейса (в память не сохраняется)
  const ui = {
    tab: "home",
    back: {},
    scroll: {},
    search: "",
    muscle: "all",
    openHist: null,
    progEx: null,
    exMode: "max",
    metric: "score",
    editProg: null,
    editEx: null,
    editGoal: null,
    goalForm: null,
    drafts: {}
  };

  const CHECKPOINT_KEY = STORAGE_KEY + "_checkpoint";
  const BROKEN_KEY = STORAGE_KEY + "_broken";
  const SCHEMA = 2;
  let locked = false; // пока данные повреждены, поверх них ничего не пишем

  function checksum(str) { // FNV-1a
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 0x01000193);
    return h >>> 0;
  }
  const pack = (data) => JSON.stringify({ schema: SCHEMA, sum: checksum(JSON.stringify(data)), data });

  // Возвращает данные или бросает ошибку. Старый формат (без оболочки) тоже читается.
  function unpack(raw) {
    const box = JSON.parse(raw);
    let data = box;
    if (box && box.schema !== undefined) {
      if (box.schema > SCHEMA) throw Object.assign(new Error("данные от более новой версии"), { gt: 102 });
      if (checksum(JSON.stringify(box.data)) !== box.sum) throw Object.assign(new Error("не сошлась контрольная сумма"), { gt: 103 });
      data = box.data;
    }
    if (!data || typeof data !== "object" || !Array.isArray(data.history)) throw Object.assign(new Error("нарушена структура"), { gt: 104 });
    return data;
  }

  const readCheckpoint = () => {
    try { return unpack(localStorage.getItem(CHECKPOINT_KEY)); } catch (_) { return null; }
  };

  function loadState() {
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        if (readCheckpoint()) throw Object.assign(new Error("основная запись пропала"), { gt: 105 });
        return;
      }
      state = normalize(unpack(raw));
      if (!readCheckpoint()) saveCheckpoint();
    } catch (e) {
      locked = true;
      try { if (raw) localStorage.setItem(BROKEN_KEY, raw); } catch (_) { /* оригинал остаётся на месте */ }
      $("errorBanner").innerHTML = `<div class="error-box">Ошибка ${e.gt || 101}: данные повреждены, ${esc(e.message)}. Пока вы не выберете действие, изменения не сохраняются.
        ${readCheckpoint() ? `<button class="btn mt-s" data-action="restore">Восстановить из контрольной точки</button>` : ""}
        <button class="btn secondary mt-s" data-action="fresh">Начать с чистого дневника</button></div>`;
    }
  }

  function syncWeight() {
    const last = (state.bodyLog || []).filter((b) => b.type === "weight").reduce((a, b) => (!a || b.date >= a.date ? b : a), null);
    if (last) state.profile.weight = last.value;
  }
  function saveState() {
    histCache = null;
    if (locked) return false;
    try {
      localStorage.setItem(STORAGE_KEY, pack(state));
      return true;
    } catch (e) {
      showError("Ошибка 110: Не удалось сохранить данные: " + e.message);
      return false;
    }
  }

  function saveCheckpoint() {
    if (locked) return;
    try {
      localStorage.setItem(CHECKPOINT_KEY, pack(state));
    } catch (e) {
      showError("Ошибка 111: Не удалось создать контрольную точку: " + e.message);
    }
  }

  function restoreCheckpoint() {
    const data = readCheckpoint();
    if (!data) { flash("Ошибка 112: Контрольная точка недоступна"); return; }
    state = normalize(data);
    locked = false;
    saveState();
    try { unpack(localStorage.getItem(STORAGE_KEY)); } catch (e) { showError("Ошибка 113: Восстановление не прошло проверку: " + e.message); return; }
    $("errorBanner").innerHTML = "";
    render();
    flash("Данные восстановлены");
  }

  function showError(msg) {
    const el = $("errorBanner");
    if (!el || (locked && el.innerHTML)) return;
    el.innerHTML = `<div class="error-box">${esc(msg)}<button class="btn secondary mt-s" data-action="export">Экспорт в JSON</button><button class="btn secondary mt-s" data-action="reset">Сбросить локальные данные</button></div>`;
  }

  /* ------------------------- Уведомление / Отмена ------------------------- */

  let toastTimer = null;
  let toastAction = null;
  let toastAnim = null;
  const toastStill = () => state.settings.animations === false || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const toastAway = { opacity: 0, transform: "translateY(28px) scale(0.92)" };
  const toastHere = { opacity: 1, transform: "none" };

  function toast(text, actionLabel, fn, ms) {
    if (!fn && toastAction) { $("toastText").textContent = text; $("toast").classList.remove("undo"); return; } // «Отменить» живёт все 5 секунд
    clearTimeout(toastTimer);
    toastAction = fn || null;
    // Уведомление с отменой — только кнопка с кольцом таймера (зелёный → жёлтый → красный)
    const time = ms || (fn ? 5000 : 2500);
    $("toast").classList.toggle("undo", !!fn);
    $("toastText").textContent = text;
    const btn = $("toastBtn");
    btn.hidden = !fn;
    $("toastLbl").textContent = actionLabel || "";
    if (fn) {
      btn.setAttribute("aria-label", `${actionLabel}: ${text}`);
      // WAAPI: отсчёт виден и при выключенных анимациях интерфейса
      $("toastRing").getAnimations().forEach((x) => x.cancel());
      $("toastRing").animate([
        { strokeDashoffset: 0, stroke: "var(--up)" },
        { strokeDashoffset: 44, stroke: "#ffd60a" },
        { strokeDashoffset: 88, stroke: "#ff453a" },
      ], { duration: time, fill: "forwards" });
    }
    const box = $("toast"), fresh = box.hidden || !!toastAnim;
    const host = document.querySelector("dialog.ai-chat[open]") || document.body;
    if (box.parentNode !== host) host.append(box);
    toastAnim?.cancel();
    toastAnim = null;
    box.style.pointerEvents = "";
    box.hidden = false;
    if (fresh && !toastStill()) box.animate([toastAway, toastHere], { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    toastTimer = setTimeout(hideToast, time);
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastAction = null;
    const box = $("toast");
    if (box.hidden || toastAnim) return;
    if (toastStill()) { box.hidden = true; return; }
    box.style.pointerEvents = "none";
    toastAnim = box.animate([toastHere, toastAway], { duration: 260, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" });
    toastAnim.onfinish = () => { box.hidden = true; box.style.pointerEvents = ""; toastAnim.cancel(); toastAnim = null; };
  }

  function flash(text) { toast(text); }

  // Уведомление можно смахнуть в любую сторону; действие «Отменить» при этом не выполняется
  let toastSwipe = null;
  const toastBox = $("toast");
  toastBox.style.touchAction = "none";
  toastBox.addEventListener("pointerdown", (e) => {
    if ((e.target.closest("button") && !toastBox.classList.contains("undo")) || toastAnim) return;
    toastSwipe = { x: e.clientX, y: e.clientY };
    if (!e.target.closest("button")) toastBox.setPointerCapture(e.pointerId);
  });
  toastBox.addEventListener("pointermove", (e) => {
    // захват только после сдвига: обычное нажатие на «Отменить» остаётся нажатием
    if (toastSwipe && Math.hypot(e.clientX - toastSwipe.x, e.clientY - toastSwipe.y) > 8 && !toastBox.hasPointerCapture(e.pointerId)) toastBox.setPointerCapture(e.pointerId);
    if (toastSwipe) toastBox.style.translate = `${e.clientX - toastSwipe.x}px ${e.clientY - toastSwipe.y}px`;
  });
  const endToastSwipe = (e) => {
    if (!toastSwipe) return;
    const dx = e.clientX - toastSwipe.x, dy = e.clientY - toastSwipe.y, d = Math.hypot(dx, dy), from = toastBox.style.translate || "0px 0px";
    toastSwipe = null;
    toastBox.style.translate = "";
    if (toastBox.hidden || toastAnim) return;
    if (e.type === "pointercancel" || d < 40) { if (!toastStill()) toastBox.animate([{ translate: from }, { translate: "0px 0px" }], { duration: 200, easing: "ease-out" }); return; }
    clearTimeout(toastTimer);
    toastAction = null;
    if (toastStill()) { toastBox.hidden = true; return; }
    toastBox.style.pointerEvents = "none";
    toastAnim = toastBox.animate([{ translate: from, opacity: 1 }, { translate: `${(dx / d) * 500}px ${(dy / d) * 500}px`, opacity: 0 }], { duration: 240, easing: "ease-in", fill: "forwards" });
    toastAnim.onfinish = () => { toastBox.hidden = true; toastBox.style.pointerEvents = ""; toastAnim.cancel(); toastAnim = null; };
  };
  toastBox.addEventListener("pointerup", endToastSwipe);
  toastBox.addEventListener("pointercancel", endToastSwipe);

  $("toastBtn").addEventListener("click", () => {
    const fn = toastAction;
    hideToast();
    if (fn) { fn(); saveState(); render(); }
  });

  /* ------------------- Подтверждение (вместо confirm) ------------------- */

  let askFn = null;

  function ask(text, okLabel, fn) {
    askFn = fn;
    $("modalText").textContent = text;
    $("modalYes").textContent = okLabel || "Да";
    $("modal").hidden = false;
    $("modalYes").focus();
  }

  function closeAsk() {
    $("modal").hidden = true;
    askFn = null;
  }

  $("modalNo").addEventListener("click", closeAsk);
  $("modalYes").addEventListener("click", () => {
    const fn = askFn;
    closeAsk();
    if (fn) fn();
  });
  $("modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeAsk(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("modal").hidden) closeAsk(); });

  /* --------------------------- Выборки / расчёты --------------------------- */

  let histCache = null;
  const sortedHistory = () =>
    (histCache ||= state.history.slice().sort((a, b) => b.date.localeCompare(a.date) || (b.startedAt || 0) - (a.startedAt || 0))).slice();

  const exById = (id) => state.exercises.find((e) => e.id === id);
  const typeOf = (it) => it.type || exById(it.exId)?.type || "weight";

  // Подходы прошлой тренировки с этим упражнением
  function lastSession(exId) {
    for (const h of sortedHistory()) {
      const it = (h.items || []).find((x) => x.exId === exId && x.sets && x.sets.length);
      if (it) return { date: h.date, sets: it.sets };
    }
    return null;
  }

  function monthKey(iso) { return iso.slice(0, 7); }

  function monthStats() {
    const key = monthKey(todayISO());
    const list = state.history.filter((h) => monthKey(h.date) === key);
    return { count: list.length, tonnage: list.reduce((a, h) => a + (h.tonnage || 0), 0) };
  }

  // Ряд «лучший 1ПМ по тренировкам» для упражнения (от старых к новым)
  function e1rmSeries(exId) {
    const pts = [];
    for (const h of sortedHistory().reverse()) {
      const it = (h.items || []).find((x) => x.exId === exId && x.sets && x.sets.length);
      if (!it) continue;
      const v = itemBestE1RM(it);
      if (v > 0) pts.push({ date: h.date, value: v });
    }
    return pts;
  }

  function trackedExercises() {
    const map = new Map();
    for (const h of sortedHistory()) {
      for (const it of h.items || []) {
        if (it.sets && it.sets.length && !map.has(it.exId)) map.set(it.exId, it.name);
      }
    }
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }

  /* -------------------------------- Цели -------------------------------- */

  function isoFromTs(ts) {
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function weekStartISO() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // неделя начинается с понедельника
    return isoFromTs(d.getTime());
  }

  // Подход одной строкой: «80×10» или «+10×8» / «свой вес×8» для упражнений со своим весом
  function setShort(s, isBody) {
    if (s.sec) return s.sec + " с" + (s.weight > 0 ? " +" + fmtW(s.weight) + " кг" : "");
    if (isBody) return (s.weight > 0 ? "+" + fmtW(s.weight) : "свой вес") + "×" + s.reps;
    return fmtW(s.weight) + "×" + s.reps;
  }

  function firstExerciseId() {
    const t = trackedExercises().find((x) => exById(x.id)?.type !== "time");
    return t ? t.id : (state.exercises[0] && state.exercises[0].id) || null;
  }

  function goalCurrent(g) {
    switch (g.type) {
      case "workouts_week": {
        const from = weekStartISO();
        return state.history.filter((h) => h.date >= from).length;
      }
      case "workouts_month": return monthStats().count;
      case "tonnage_month": return monthStats().tonnage;
      case "e1rm": return e1rmSeries(g.exId).reduce((a, pt) => Math.max(a, pt.value), 0);
      case "bodyweight": return Number(state.profile.weight) || 0;
      default: return Number(g.current) || 0;
    }
  }

  function goalPct(g, cur) {
    const start = Number(g.start) || 0;
    const span = g.target - start;
    if (span === 0) return cur === g.target ? 100 : 0;
    return Math.max(0, Math.min(100, ((cur - start) / span) * 100));
  }

  const goalUnit = (g) => (g.type === "custom" ? g.unit : GOAL_TYPES[g.type].unit);

  function goalSubtitle(g) {
    if (g.type === "e1rm") {
      const ex = exById(g.exId);
      return "1ПМ: " + (ex ? ex.name : "упражнение удалено");
    }
    return GOAL_TYPES[g.type].label;
  }

  function goalValueText(g, cur) {
    const u = goalUnit(g);
    const base = g.type === "bodyweight" ? `${fmt(cur)} → ${fmt(g.target)}` : `${fmt(cur)} / ${fmt(g.target)}`;
    return u ? `${base} ${u}` : base;
  }

  function progressBar(g, pct, done) {
    return `<div class="progress-bar${done ? " done" : ""}" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct)}" aria-label="${esc(g.title)}"><span style="width:${pct.toFixed(1)}%"></span></div>`;
  }

  // Короткая строка цели для главного экрана
  function goalSummary(g) {
    const cur = goalCurrent(g);
    const pct = goalPct(g, cur);
    const done = pct >= 100;
    return `<div class="goal-sum">
      <div class="row-between" style="align-items:baseline">
        <strong>${esc(g.title)}</strong>
        <span class="${done ? "trend-up" : "muted"} small" style="white-space:nowrap">${done ? "✓ " : ""}${goalValueText(g, cur)}</span>
      </div>
      ${progressBar(g, pct, done)}
    </div>`;
  }

  function goalRow(g) {
    if (ui.editGoal === g.id) return `<div class="goal-row" data-id="${esc(g.id)}">${renderGoalForm()}</div>`;
    const cur = goalCurrent(g);
    const pct = goalPct(g, cur);
    const done = pct >= 100;
    return `<div class="goal-row" data-id="${esc(g.id)}">
      <div class="goal-head">
        <button class="drag-handle" type="button" data-drag aria-label="Перетащить цель, чтобы изменить порядок">≡</button>
        <div class="goal-main">
          <strong>${esc(g.title)}</strong>
          <div class="label small" style="margin:2px 0 0">${esc(goalSubtitle(g))}</div>
        </div>
        <button class="icon-btn" data-action="goal-edit" data-id="${esc(g.id)}" aria-label="Изменить цель">✎</button>
      </div>
      <div class="row-between" style="align-items:baseline;margin-top:8px">
        <span class="${done ? "trend-up" : ""}" style="font-weight:700">${done ? "✓ " : ""}${goalValueText(g, cur)}</span>
        <span class="muted small">${Math.round(pct)}%</span>
      </div>
      ${progressBar(g, pct, done)}
      ${g.type === "custom" ? `<div class="goal-cur"><label class="small muted" for="gc_${esc(g.id)}">Сейчас${g.unit ? ", " + esc(g.unit) : ""}:</label>
        <input id="gc_${esc(g.id)}" type="text" inputmode="decimal" step="any" value="${esc(g.current)}" data-goalcur="${esc(g.id)}" /></div>` : ""}
    </div>`;
  }

  // Форма цели разворачивается и сворачивается, плавно сдвигая соседние блоки
  const GOAL_EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
  const BUTTON_H = 48; // высота строки с кнопкой «+ Новая цель», которую сменяет форма
  let goalBusy = false, editRowH = BUTTON_H;
  const motionOff = () => state.settings.animations === false || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const formRow = () => document.querySelector("#goalsCard [data-gf]")?.closest(".goal-row");
  const goalRowEl = (id) => document.querySelector(`#goalList .goal-row[data-id="${CSS.escape(id)}"]`);

  function grow(el, from, to, fromOpacity, toOpacity, duration, fill = "none") {
    const pad = (h) => Math.min(12, h / 2) + "px";
    const frame = (h, opacity) => ({ height: h + "px", paddingTop: pad(h), paddingBottom: pad(h), opacity, overflow: "hidden" });
    return el.animate([frame(from, fromOpacity), frame(to, toOpacity)], { duration, easing: GOAL_EASE, fill });
  }

  function showGoalForm(id) {
    if (goalBusy) return;
    if (motionOff()) { openGoalForm(id); return; }
    editRowH = id === "new" ? BUTTON_H : goalRowEl(id)?.offsetHeight || BUTTON_H;
    openGoalForm(id);
    const row = formRow();
    if (!row) return;
    grow(row, editRowH, row.offsetHeight, 0, 1, 600);
  }

  // Сначала сворачивает форму, потом применяет изменение
  function hideGoalForm(change, remove) {
    if (goalBusy) return;
    const row = formRow();
    if (!row || motionOff()) { change(); return; }
    const id = ui.editGoal;
    const to = remove ? 0 : editRowH;
    goalBusy = true;
    const closing = grow(row, row.offsetHeight, to, 1, 0, 420, "forwards");
    closing.finished.then(() => {
      const before = $("goalsCard")?.offsetHeight;
      change();
      if (row.isConnected) { closing.cancel(); return; } // форма не прошла проверку
      if (!$("goalsCard")) return; // пока форма закрывалась, открыли другую вкладку
      const next = id === "new" ? null : goalRowEl(id);
      if (next) grow(next, to, next.offsetHeight, 0, 1, 360);
      else {
        const card = $("goalsCard");
        card.animate([{ height: before + "px", overflow: "hidden" }, { height: card.offsetHeight + "px", overflow: "hidden" }], { duration: GT_DUR, easing: GT_EASE });
      }
    }).finally(() => { goalBusy = false; });
  }

  function renderGoals() {
    const creating = ui.editGoal === "new";
    const full = state.goals.length >= MAX_GOALS;
    return `<section class="card" id="goalsCard">
      <button class="collapse-header${ui.goalsOpen ? " open" : ""}" type="button" data-action="collapse" data-goals="1"><span class="set-title">Цели</span><span class="chevron">${chev("right")}</span></button>
      <div class="collapse-wrap${ui.goalsOpen ? " open" : ""}"><div class="collapse-inner">
        <div id="goalList">${state.goals.map(goalRow).join("")}</div>
        ${!state.goals.length && !creating ? `<p class="empty">Целей пока нет. Добавьте первую.</p>` : ""}
        ${creating ? `<div class="goal-row"${state.goals.length ? ` style="border-top:1px solid var(--line)"` : ""}>${renderGoalForm()}</div>` : ""}
        ${!creating && !full ? `<button type="button" class="btn" style="margin-top:12px" data-action="goal-new">+ Новая цель</button>` : ""}
        ${full ? `<p class="label small" style="margin:8px 0 0">Достигнут лимит: ${MAX_GOALS} целей.</p>` : ""}
      </div></div>
      </div></div>
      </section>`;
  }

  function defaultGoalForm(type) {
    const m = GOAL_TYPES[type];
    return {
      type,
      title: m.title,
      target: m.target,
      unit: m.unit,
      start: type === "bodyweight" ? Number(state.profile.weight) || 80 : 0,
      current: 0,
      exId: firstExerciseId()
    };
  }

  function openGoalForm(id) {
    if (id === "new") {
      ui.goalForm = defaultGoalForm("workouts_month");
    } else {
      const g = state.goals.find((x) => x.id === id);
      if (!g) return;
      ui.goalForm = { type: g.type, title: g.title, target: g.target, unit: g.unit, start: g.start, current: g.current, exId: g.exId || firstExerciseId() };
    }
    ui.editGoal = id;
    ui.goalsOpen = true;
    render();
    const el = $("gfTitle");
    if (el) setTimeout(() => el.isConnected && el.scrollIntoView({ block: "center", behavior: motionOff() ? "auto" : "smooth" }), 620);
  }

  function renderGoalForm() {
    const f = ui.goalForm;
    if (!f) return "";
    const isNew = ui.editGoal === "new";
    const unit = f.type === "custom" ? f.unit || "" : GOAL_TYPES[f.type].unit;
    const u = unit ? `, ${esc(unit)}` : "";
    const typeOpts = Object.entries(GOAL_TYPES)
      .map(([k, v]) => `<option value="${k}" ${f.type === k ? "selected" : ""}>${v.label}</option>`)
      .join("");
    const exOpts = state.exercises
      .filter((e) => e.type !== "time")
      .sort((a, b) => a.name.localeCompare(b.name, "ru"))
      .map((e) => `<option value="${esc(e.id)}" ${f.exId === e.id ? "selected" : ""}>${esc(e.name)}</option>`)
      .join("");
    return `<div class="goal-form">
      <label class="field-label" for="gfTitle">Название</label>
      <input id="gfTitle" type="text" maxlength="40" value="${esc(f.title)}" data-gf="title" />
      <label class="field-label" for="gfType">Что отслеживаем</label>
      <select id="gfType" data-gf="type">${typeOpts}</select>
      ${f.type === "e1rm" ? `<label class="field-label" for="gfEx">Упражнение</label><select id="gfEx" data-gf="exId">${exOpts}</select>` : ""}
      ${f.type === "custom" ? `<label class="field-label" for="gfUnit">Единица измерения</label><input id="gfUnit" type="text" maxlength="12" placeholder="кг, раз, км" value="${esc(f.unit)}" data-gf="unit" />` : ""}
      ${f.type === "bodyweight" || f.type === "custom" ? `<label class="field-label" for="gfStart">Начальное значение${u}</label><input id="gfStart" type="text" inputmode="decimal" step="any" value="${esc(f.start)}" data-gf="start" />` : ""}
      ${f.type === "custom" ? `<label class="field-label" for="gfCur">Сейчас${u}</label><input id="gfCur" type="text" inputmode="decimal" step="any" value="${esc(f.current)}" data-gf="current" />` : ""}
      <label class="field-label" for="gfTarget">Цель${u}</label>
      <input id="gfTarget" type="text" inputmode="decimal" step="any" value="${esc(f.target)}" data-gf="target" />
      ${f.type === "bodyweight" ? `<p class="label small">Текущий вес берётся из профиля — обновляйте его там.</p>` : ""}
      ${f.type === "e1rm" ? `<p class="label small">Считается по лучшему 1ПМ за всё время.</p>` : ""}
      <div class="row-2" style="gap:8px">
        <button class="btn" data-action="goal-save">Сохранить</button>
        <button class="btn secondary" data-action="goal-cancel">Отмена</button>
      </div>
      ${!isNew ? `<button class="btn danger mt-s" data-action="goal-delete" data-id="${esc(ui.editGoal)}">Удалить цель</button>` : ""}
    </div>`;
  }

  function saveGoal() {
    const f = ui.goalForm;
    if (!f) return;
    const meta = GOAL_TYPES[f.type];
    const manual = f.type === "bodyweight" || f.type === "custom";
    const target = parseNum(f.target);
    const start = manual ? parseNum(f.start) : 0;
    if (!(target > 0)) { flash("Укажите цель — число больше нуля"); return; }
    if (f.type === "e1rm" && !exById(f.exId)) { flash("Выберите упражнение"); return; }
    if (manual && start === target) { flash("Начальное значение и цель не должны совпадать"); return; }
    const isNew = ui.editGoal === "new";
    if (isNew && state.goals.length >= MAX_GOALS) { flash("Максимум целей: " + MAX_GOALS); return; }
    const goal = {
      id: isNew ? uid("g") : ui.editGoal,
      title: String(f.title || "").trim().slice(0, 40) || meta.title,
      type: f.type,
      target,
      start,
      current: f.type === "custom" ? parseNum(f.current) : 0,
      unit: f.type === "custom" ? String(f.unit || "").trim().slice(0, 12) : meta.unit,
      exId: f.type === "e1rm" ? f.exId : null
    };
    if (isNew) state.goals.push(goal);
    else {
      const idx = state.goals.findIndex((g) => g.id === goal.id);
      if (idx >= 0) state.goals[idx] = goal; else state.goals.push(goal);
    }
    ui.editGoal = null;
    ui.goalForm = null;
    saveState();
    render();
    flash("Цель сохранена");
  }

  // Перетаскивание целей за значок ≡ (мышь и палец)
  function startGoalDrag(e, handle) {
    const list = $("goalList");
    const row = handle.closest(".goal-row");
    if (!list || !row) return;
    const rows = Array.from(list.querySelectorAll(":scope > .goal-row"));
    const k = rows.indexOf(row);
    if (k < 0 || rows.length < 2) return;
    e.preventDefault();
    try { handle.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }

    const mids = rows.map((r) => { const b = r.getBoundingClientRect(); return b.top + window.scrollY + b.height / 2; });
    const slot = row.offsetHeight;
    const startPageY = e.clientY + window.scrollY;
    let clientY = e.clientY;
    let active = true;
    let n = k;
    row.classList.add("dragging");
    rows.forEach((r) => { if (r !== row) r.classList.add("shifting"); });

    const update = () => {
      const dy = clientY + window.scrollY - startPageY;
      row.style.transform = `translateY(${dy}px)`;
      const center = mids[k] + dy;
      n = 0;
      rows.forEach((r, j) => { if (j !== k && mids[j] < center) n++; });
      rows.forEach((r, j) => {
        if (j === k) return;
        let shift = 0;
        if (k < n && j > k && j <= n) shift = -slot;
        if (k > n && j >= n && j < k) shift = slot;
        r.style.transform = shift ? `translateY(${shift}px)` : "";
      });
    };
    const loop = () => {
      if (!active) return;
      if (clientY < 110) window.scrollBy(0, -10);
      else if (clientY > window.innerHeight - 150) window.scrollBy(0, 10);
      update();
      requestAnimationFrame(loop);
    };
    const onMove = (ev) => { if (ev.pointerId === e.pointerId) clientY = ev.clientY; };
    const finish = (ev) => {
      if (ev && ev.pointerId !== e.pointerId) return;
      active = false;
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", finish);
      handle.removeEventListener("pointercancel", finish);
      if (n !== k) {
        const [g] = state.goals.splice(k, 1);
        state.goals.splice(n, 0, g);
        saveState();
      }
      render();
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", finish);
    handle.addEventListener("pointercancel", finish);
    requestAnimationFrame(loop);
  }

  /* ------------------------------- Графики ------------------------------- */

  function lineChart(points, label = "График") {
    if (!points.length) return "";
    const W = 340, H = 160, padL = 34, padR = 12, padT = 16, padB = 24;
    const vals = points.map((p) => p.value);
    let min = Math.min(...vals), max = Math.max(...vals);
    if (min === max) { min -= 1; max += 1; }
    const span = max - min;
    min -= span * 0.1; max += span * 0.1;
    const x = (i) => (points.length === 1 ? (padL + W - padR) / 2 : padL + ((W - padL - padR) * i) / (points.length - 1));
    const y = (v) => padT + (H - padT - padB) * (1 - (v - min) / (max - min));
    let svg = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">`;
    [min, (min + max) / 2, max].forEach((v) => {
      svg += `<line class="grid" x1="${padL}" x2="${W - padR}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/>`;
      svg += `<text x="${padL - 6}" y="${(y(v) + 3).toFixed(1)}" text-anchor="end">${Math.round(v)}</text>`;
    });
    if (points.length > 1) {
      svg += `<polyline class="line" points="${points.map((p, i) => x(i).toFixed(1) + "," + y(p.value).toFixed(1)).join(" ")}"/>`;
    }
    points.forEach((p, i) => {
      const tip = `${fmt(p.value)} · ${p.label || shortDate(p.date)}`;
      svg += `<circle class="dot" data-tip="${esc(tip)}" cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="3.5"/>`;
    });
    svg += `<text x="${padL}" y="${H - 6}">${points[0].label || shortDate(points[0].date)}</text>`;
    if (points.length > 1) svg += `<text x="${W - padR}" y="${H - 6}" text-anchor="end">${points[points.length - 1].label || shortDate(points[points.length - 1].date)}</text>`;
    return svg + "</svg>";
  }

  /* ----------------------------- Тренировка ----------------------------- */

  const blankRows = () => [0, 1, 2].map(() => ({ w: "", r: "" }));
  const elapsedSec = (aw) => Math.max(0, Math.floor(((aw.pausedAt || Date.now()) - aw.startedAt - (aw.pausedTotal || 0)) / 1000));
  const clock = (s) => (s >= 3600 ? Math.floor(s / 3600) + ":" : "") + [Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
  const startTime = (ts) => new Date(ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  function dumbbellHint(it) {
    const n = it.name.toLowerCase();
    if (!n.includes("гантел") || Number(it.coeff) !== 2) return "";
    return n.includes("сгибания") ? "вес 1 гантели · повт. на руку" : "вес 1 гантели";
  }

  function makeItem(ex) {
    return { draftSets: blankRows(), exId: ex.id, name: ex.name, muscle: ex.muscle, type: ex.type, coeff: ex.coeff, sets: [] };
  }

  function startWorkout(programId) {
    if (state.activeWorkout) { flash("Сначала завершите текущую тренировку"); return; }
    const prog = state.programs.find((p) => p.id === programId);
    const items = (prog ? prog.exercises : []).map((id) => exById(id)).filter(Boolean).map((ex, n) => ({ ...makeItem(ex), collapsed: n > 0, draftSets: Array.from({ length: Math.min(20, Math.max(1, parseInt(planOf(prog, ex.id).s, 10) || 3)) }, () => ({ w: "", r: "" })) }));
    state.activeWorkout = { id: uid("w"), title: prog ? prog.name : "Свободная тренировка", startedAt: Date.now(), lastSetAt: null, items };
    for (let n = 0; n < items.length - 1; n++) {
      const p = planOf(prog, items[n].exId);
      if (!p.ss) continue;
      items[n].ss = items[n + 1].exId;
      items[n].collapsed = items[n + 1].collapsed = n > 0;
      items[n + 1].draftSets = ssRows(items[n].draftSets.length);
      n++;
    }
    ui.drafts = {};
    ui.oneHand = false;
    ui.oneId = null;
    ui.tab = "workout";
    saveState();
    screenShift(1, () => { render(); window.scrollTo(0, 0); });
  }

  // цель: +1 повтор первому и самым слабым подходам; все по 12+ → +2,5 кг и по 8
  function goalSets(it) {
    const t = typeOf(it), s = (lastSession(it.exId)?.sets || []).filter((x) => t === "time" ? x.sec : x.reps > 0);
    if (!s.length) return [];
    if (t === "time") return s.map((x) => ({ w: x.weight || "", r: x.sec + 5 }));
    if (t === "weight" && s.every((x) => x.reps >= 12)) return s.map((x) => ({ w: x.weight + 2.5, r: 8 }));
    const min = Math.min(...s.map((x) => x.reps));
    return s.map((x, n) => ({ w: x.weight || "", r: (n === 0 || x.reps === min) && (t !== "weight" || x.reps < 12) ? x.reps + 1 : x.reps }));
  }

  const lastSet = (it) => it.sets[it.sets.length - 1] || lastSession(it.exId)?.sets[0];

  function autoFinish() {
    const aw = state.activeWorkout;
    if (aw && !locked && isoFromTs(aw.startedAt) < todayISO() && Date.now() - (aw.lastSetAt || aw.startedAt) > 2 * 3600000) finishWorkout(true);
  }
  setInterval(autoFinish, 30000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) autoFinish(); else if (!locked) saveCheckpoint(); });

  function addSet(i, k = 0) {
    const aw = state.activeWorkout;
    const it = aw && aw.items[i];
    if (!it) return;
    const d = (it.draftSets || [])[k] || { w: "", r: "" };
    const w = parseNum(d.w);
    const r = Math.floor(parseNum(d.r));
    const isBody = typeOf(it) === "bodyweight";
    const isTime = typeOf(it) === "time";
    if (w < 0) { flash("Вес не может быть отрицательным"); return; }
    if (!(r > 0)) { flash(isTime ? "Укажите время в секундах" : "Укажите количество повторов"); return; }
    if (!isBody && !isTime && !(w > 0)) { flash("Укажите вес"); return; }
    it.sets.push({ at: Date.now(), weight: w, reps: isTime ? 0 : r, ...(isTime ? { sec: r } : {}), coeff: it.coeff, bw: isBody ? Number(state.profile.weight) || 0 : 0 });
    aw.lastSetAt = Date.now();
    aw.lastPaused = aw.pausedTotal || 0; // паузы до последнего подхода
    it.draftSets?.splice(k, 1);
    saveState();
    render();
  }

  function deleteSet(i, j) {
    const it = state.activeWorkout && state.activeWorkout.items[i];
    if (!it || !it.sets[j]) return;
    const [removed] = it.sets.splice(j, 1);
    delete ui.drafts[i];
    const empty = { w: "", r: "" };
    (it.draftSets ||= []).unshift(empty);
    saveState();
    render();
    if (ui.oneHand) { hideToast(); return; }
    toast("Подход очищен", "Отменить", () => {
      const k = it.draftSets.indexOf(empty);
      if (k >= 0) it.draftSets.splice(k, 1);
      it.sets.splice(j, 0, removed);
    });
  }

  function removeItem(i) {
    const aw = state.activeWorkout;
    if (!aw || !aw.items[i]) return;
    const [removed] = aw.items.splice(i, 1);
    ui.drafts = {};
    saveState();
    render();
    toast("Упражнение убрано", "Отменить", () => aw.items.splice(i, 0, removed));
  }

  function addExerciseToWorkout(exId) {
    const ex = exById(exId);
    const aw = state.activeWorkout;
    if (!ex || !aw) return;
    if (aw.items.some((it) => it.exId === exId)) { flash("Это упражнение уже в тренировке"); return; }
    aw.items.push(makeItem(ex));
    ui.tab = "workout";
    saveState();
    render();
    window.scrollTo(0, workoutY());
  }

  // Автозачёт: сохраняет все строки, где заполнены и вес, и повторы
  function creditDrafts() {
    (state.activeWorkout?.items || []).forEach((it, i) => {
      const free = typeOf(it) === "bodyweight" || typeOf(it) === "time";
      const ready = (d) => Math.floor(parseNum(d.r)) > 0 && (parseNum(d.w) > 0 || (free && !(parseNum(d.w) < 0)));
      let k;
      while ((k = (it.draftSets || []).findIndex(ready)) >= 0) addSet(i, k);
    });
  }

  const EASE = GT_EASE;

  // Переход между экранами: 1 — вперёд (в тренировку), -1 — назад (на главную)
  function screenShift(dir, change) {
    if (still()) { change(); return; }
    const view = $("view");
    const r = view.getBoundingClientRect();
    const ghost = view.cloneNode(true);
    ghost.removeAttribute("id");
    ghost.querySelectorAll("[id], [data-key]").forEach((n) => { n.removeAttribute("id"); n.removeAttribute("data-key"); });
    ghost.querySelectorAll(".running").forEach((n) => n.classList.remove("running"));
    ghost.inert = true;
    ghost.classList.remove("view-enter");
    Object.assign(ghost.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", margin: 0, pointerEvents: "none", zIndex: 4 });
    change();
    view.classList.remove("view-enter");
    document.body.appendChild(ghost);
    ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateX(${-36 * dir}px)` }], { duration: 300, easing: GT_EASE, fill: "forwards" })
      .finished.finally(() => ghost.remove());
    view.animate([{ opacity: 0, transform: `scale(1.08)` }, { opacity: 1, transform: "none" }], { duration: 480, delay: 90, easing: GT_EASE, fill: "backwards" });
  }

  // Виджет на главной в состоянии «идёт тренировка»
  let pickerTimer = 0;
  function holdPicker() {
    clearTimeout(pickerTimer);
    const wrap = $("view").querySelector("[data-picker] .collapse-wrap");
    if (!wrap || ui.progOpen === false || ui.tab !== "home" || still()) return null;
    wrap.style.transition = "none";
    wrap.classList.remove("open");
    void wrap.offsetHeight;
    wrap.style.transition = "";
    return wrap;
  }
  function revealPicker(delay) {
    const wrap = holdPicker();
    if (!wrap) return;
    pickerTimer = setTimeout(() => {
      wrap.classList.add("open");
      wrap.querySelectorAll("button").forEach((b, i) => b.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 450, delay: 200 + i * 140, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "backwards" }));
    }, delay);
  }
  function revealHome() {
    const hero = $("view").firstElementChild;
    if (!hero || ui.tab !== "home" || still()) return;
    hero.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 650, delay: 150, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "backwards" });
    revealPicker(700);
  }

  function activeWidget() {
    const t = document.createElement("template");
    t.innerHTML = renderHome().trim();
    return t.content.firstElementChild;
  }

  // Плавная смена виджета: активная тренировка -> кнопка начала новой
  function morphWidget(old, oldHeight, delay) {
    const cards = [...$("view").children];
    const [hero, programs, ...rest] = cards;
    if (!hero) return;
    const opts = { duration: 520, delay, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "backwards" };
    const newHeight = hero.offsetHeight;
    const shift = oldHeight - (newHeight + (programs ? programs.offsetHeight + 12 : 0));
    const green = document.documentElement.dataset.lv === "denim" ? "rgba(59, 91, 140, 0.45)" : "rgba(48, 209, 88, 0.45)";
    hero.animate([{ height: oldHeight + "px", overflow: "hidden", borderColor: green }, { height: newHeight + "px", overflow: "hidden", borderColor: getComputedStyle(hero).borderTopColor }], opts);
    [...hero.children].forEach((c) => c.animate([{ opacity: 0 }, { opacity: 1 }], { ...opts, delay: delay + 220 }));
    const layer = document.createElement("div");
    layer.inert = true;
    layer.innerHTML = old.innerHTML;
    layer.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    Object.assign(layer.style, { position: "absolute", left: 0, right: 0, top: 0, padding: "14px", pointerEvents: "none" });
    hero.style.position = "relative";
    hero.appendChild(layer);
    layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay, easing: "cubic-bezier(0.32, 0.72, 0, 1)", fill: "both" }).finished.finally(() => layer.remove());
    programs?.animate([{ opacity: 0, transform: `translateY(${oldHeight - newHeight}px)`, clipPath: "inset(0 0 100% 0)" }, { opacity: 1, transform: "none", clipPath: "inset(0 0 0% 0)" }], opts);
    rest.forEach((c) => c.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], opts));
  }

  // После завершения плавно переходим на главный экран
  function leaveWorkout(widget) {
    const fromWorkout = ui.tab === "workout" || ui.tab === "pick";
    if (!fromWorkout && ui.tab !== "home") { render(); return; }
    const oldHeight = fromWorkout || still() ? 0 : $("view").firstElementChild?.offsetHeight;
    if (fromWorkout) screenShift(-1, () => setTab("home"));
    else render();
    if (still() || !widget) return;
    // высоту виджета, которого ещё не было на экране, измеряем невидимой копией
    let height = oldHeight;
    if (!height) {
      $("view").appendChild(widget);
      height = widget.offsetHeight;
      widget.remove();
    }
    revealPicker(fromWorkout ? 900 : 520); // выбор программы сворачиваем до замера высот
    morphWidget(widget, height, fromWorkout ? 380 : 0);
  }

  function finishWorkout(auto) {
    hideToast();
    const cur = state.activeWorkout;
    const prevAt = cur && (cur.lastSetAt || cur.startedAt), prevPaused = cur?.lastPaused, t0 = Date.now();
    creditDrafts();
    // при автозавершении дозаписанные строки не удлиняют тренировку
    if (auto && cur) cur.items.forEach((it) => it.sets.forEach((x) => { if (x.at >= t0) x.at = prevAt; }));
    const aw = state.activeWorkout;
    if (!aw) return;
    const widget = activeWidget();
    const items = aw.items.filter((it) => it.sets.length);
    if (!items.length) {
      // Подходов нет — просто закрываем тренировку (её можно вернуть кнопкой)
      state.activeWorkout = null;
      ui.drafts = {};
      saveState();
      leaveWorkout(widget);
      if (auto) return;
      toast("Тренировка закрыта — подходов не было", "Вернуть", () => { if (!state.activeWorkout) state.activeWorkout = aw; });
      return;
    }
    const lastAt = Math.max(0, ...items.flatMap((it) => it.sets.map((x) => x.at || 0))) || aw.lastSetAt || aw.startedAt;
    const end = auto ? lastAt : aw.pausedAt || Date.now();
    const tonnage = items.reduce((a, it) => a + itemTonnage(it), 0);
    state.history.unshift({
      id: aw.id,
      title: aw.title,
      date: isoFromTs(aw.startedAt), // дата начала: тренировка после полуночи не «уезжает» на другой день
      startedAt: aw.startedAt,
      durationMin: Math.max(1, Math.round((end - aw.startedAt - ((auto ? prevPaused : undefined) ?? aw.pausedTotal ?? 0)) / 60000)),
      setsCount: items.reduce((a, it) => a + it.sets.length, 0),
      tonnage: Math.round(tonnage),
      items: items.map(({ exId, name, muscle, type, coeff, sets }) => ({ exId, name, muscle, type: type || exById(exId)?.type || "weight", coeff, sets }))
    });
    state.activeWorkout = null;
    ui.drafts = {};
    saveState();
    saveCheckpoint();
    leaveWorkout(widget);
    flash(auto ? "Тренировка завершена автоматически после 00:00" : "Тренировка сохранена");
  }

  function cancelWorkout() {
    const aw = state.activeWorkout;
    if (!aw) return;
    const hasData = state.activeWorkout.items.some((it) => it.sets.length || (it.draftSets || []).some((d) => d.w || d.r));
    const discard = () => {
      const widget = activeWidget();
      state.activeWorkout = null;
      ui.drafts = {};
      saveState();
      leaveWorkout(widget);
    };
    if (!hasData) return discard();
    if (!aw.items.some((it) => it.sets.length)) discard();
    else ask("Отменить тренировку? Введённые подходы будут потеряны.", "Отменить тренировку", discard);
  }

  /* ------------------------------ Экран: Главная ------------------------------ */

  // Единая стрелка для навигации и раскрытия
  function chev(dir) {
    const turn = { right: 0, down: 90, left: 180 }[dir] || 0;
    return `<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" style="vertical-align:-.12em;transform:rotate(${turn}deg)"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  // выполнено: есть подходы и не осталось незаписанных строк
  const exDone = (it) => it.sets.length > 0 && !it.draftSets?.length;

  // v18.33: суперсет по кругам (ss — id второго упражнения пары)
  const ssRows = (n) => Array.from({ length: n }, () => ({ w: "", r: "" }));
  function renderSuper(a, b, i, j) {
    const pair = [[a, i, "1"], [b, j, "2"]];
    const names = `${esc(a.name)} + ${esc(b.name)}`;
    const head = `<div class="ex-actions"><button class="icon-btn" data-action="remove-item" data-i="${i}" aria-label="Убрать первое упражнение">×</button><button class="icon-btn" data-action="fold" data-i="${i}" aria-expanded="${!a.collapsed}" aria-label="Свернуть или развернуть">${chev(a.collapsed ? "right" : "down")}</button></div>`;
    const n = Math.max(...pair.map(([x]) => x.sets.length + (x.draftSets ||= []).length));
    let body = "";
    for (let c = 0; c < n; c++) {
      body += `<div class="mt-s"><strong>Круг ${c + 1}</strong>`;
      for (const [x, xi, tag] of pair) {
        const t = typeOf(x), set = x.sets[c], k = c - x.sets.length, d = x.draftSets[k];
        if (set) body += `<div class="set-row" data-key="set-${set.at}"><span class="set-n">${tag}</span><span>${setShort(set, t === "bodyweight")}</span><span></span><button class="icon-btn" data-action="del-set" data-i="${xi}" data-j="${c}" aria-label="Очистить подход">×</button></div>`;
        else if (d) body += `<div class="set-row-edit" data-key="draft-${rowKey(d)}"><span class="set-n">${tag}</span><input type="text" inputmode="decimal" placeholder="${t === "weight" ? "кг" : "+ кг"}" value="${esc(d.w)}" data-draft="w" data-i="${xi}" data-k="${k}" aria-label="Вес, ${esc(x.name)}" /><input type="text" inputmode="numeric" placeholder="${t === "time" ? "сек" : "повт."}" value="${esc(d.r)}" data-draft="r" data-i="${xi}" data-k="${k}" aria-label="Повторы, ${esc(x.name)}" /><button class="icon-btn" data-action="del-draft" data-i="${xi}" data-k="${k}" aria-label="Очистить или убрать строку">×</button></div>`;
      }
      body += `</div>`;
    }
    const [next, ni] = a.sets.length <= b.sets.length ? pair[0] : pair[1];
    const last = lastSet(next);
    const top = `<div class="row-between"><div style="min-width:0"><strong>${exDone(a) && exDone(b) ? "✓ " : ""}${names}</strong><div class="label small" style="margin:4px 0 0">1 — ${esc(a.name)}, 2 — ${esc(b.name)}</div></div>${head}</div>`;
    return `<section class="card" data-key="ex-${esc(a.exId)}"${a.collapsed ? ' data-folded="1"' : ""}>${top}${a.collapsed ? "" : `${body}<div class="set-actions mt-s"><button class="btn secondary sm" data-action="add-round" data-i="${i}" data-j="${j}">+ Круг</button>${last ? `<button class="btn secondary sm" data-action="repeat" data-i="${ni}">Повторить ${esc(setShort(last, typeOf(next) === "bodyweight"))}</button>` : ""}</div>`}</section>`;
  }

  function nextEx(i) {
const l = state.activeWorkout.items, head = (x) => !l.some((y) => y !== x && y.ss === x.exId);
const order = [...l.keys()].slice(i + 1).concat([...l.keys()].slice(0, i));
const n = order.find((k) => head(l[k]) && !exDone(l[k]));
return n === undefined ? -1 : n;
}
function renderItem(it, i) {
    const all = state.activeWorkout.items;
    if (all.some((x) => x !== it && x.ss === it.exId)) return "";
    const mate = it.ss ? all.findIndex((x) => x.exId === it.ss) : -1;
    if (mate >= 0) return renderSuper(it, all[mate], i, mate);
    const isBody = typeOf(it) === "bodyweight";
    const isTime = typeOf(it) === "time";
    const fold = `<button class="icon-btn" data-action="fold" data-i="${i}" aria-expanded="${!it.collapsed}" aria-label="${it.collapsed ? "Развернуть" : "Свернуть"}">${chev(it.collapsed ? "right" : "down")}</button>`;
    const del = `<button class="icon-btn" data-action="remove-item" data-i="${i}" aria-label="Убрать упражнение">×</button>`;
    if (it.collapsed) return `<section class="card" data-key="ex-${esc(it.exId)}" data-folded="1"><div class="row-between" style="align-items:center"><strong>${exDone(it) ? "✓ " : ""}${esc(it.name)}</strong><div class="ex-actions">${del}${fold}</div></div></section>`;
    const prev = lastSession(it.exId);
    const hint = dumbbellHint(it);
    it.draftSets ||= blankRows();
    const goals = goalSets(it);
    const rows = it.draftSets.map((d, k) => `<div class="set-row-edit" data-key="draft-${rowKey(d)}"><span class="set-n">${it.sets.length + k + 1}</span>
      <input type="text" inputmode="decimal" placeholder="${esc((isBody || isTime ? "+ кг" : "кг") + (goals[it.sets.length + k]?.w ? ` ${goals[it.sets.length + k].w}` : ""))}" value="${esc(d.w)}" data-draft="w" data-i="${i}" data-k="${k}" aria-label="Вес, кг" />
      <input type="text" inputmode="numeric" placeholder="${esc((isTime ? "сек" : "повт.") + (goals[it.sets.length + k]?.r ? ` ${goals[it.sets.length + k].r}` : ""))}" value="${esc(d.r)}" data-draft="r" data-i="${i}" data-k="${k}" aria-label="${isTime ? "Секунды" : "Повторы"}" />
      <button class="icon-btn" data-action="del-draft" data-i="${i}" data-k="${k}" aria-label="Очистить или убрать строку">×</button></div>`).join("");
    const best = itemBestE1RM(it);
    const setsHtml = it.sets
      .map((s, j) => {
        const wTxt = isBody ? (s.weight > 0 ? `+${fmtW(s.weight)} кг` : "свой вес") : `${fmtW(s.weight)} кг`;
        return `<div class="set-row" data-key="set-${s.at || j}">
          <span class="set-n">${j + 1}</span>
          <span>${isTime ? setShort(s) : `${wTxt} × ${s.reps}`}</span>
          <span class="set-e1">${isTime ? "" : `1ПМ ${fmt(setE1RM(s))}`}</span>
          <button class="icon-btn" data-action="del-set" data-i="${i}" data-j="${j}" aria-label="Очистить подход ${j + 1}">×</button>
        </div>`;
      })
      .join("");
    const prevTxt = goals.length ? "" : prev
      ? `(${dateLabel(prev.date)}) ${prev.sets.map((s) => setShort(s, isBody)).join(", ")}`
      : "Раньше не выполнялось";
    return `<section class="card" data-key="ex-${esc(it.exId)}">
      <div class="row-between">
        <div style="min-width:0">
          <strong>${esc(it.name)}</strong>${hint ? `<span class="pill">${hint}</span>` : ""}
          <div class="label small" style="margin:4px 0 0">${esc(prevTxt)}</div>
        </div>
        <div class="ex-actions">${del}${fold}</div>
      </div>
      ${setsHtml ? `<div class="mt-s">${setsHtml}</div>` : ""}
      ${best > 0 ? `<div class="label small" style="margin:4px 0 0">Лучший 1ПМ сейчас: ${fmt(best)} кг</div>` : ""}
      <div class="mt-s">${rows}</div>
      <div class="set-actions mt-s">
        <button class="btn secondary sm" data-action="add-draft" data-i="${i}">+ Подход</button>
        ${exDone(it) && nextEx(i) >= 0 ? `<button class="btn secondary sm" data-action="next-ex" data-i="${i}">Следующее →</button>` : lastSet(it) ? `<button class="btn secondary sm" data-action="repeat" data-i="${i}">Повторить ${esc(setShort(lastSet(it), isBody))}</button>` : ""}
      </div>
    </section>`;
  }

  /* ------------------- Режим «в одной руке» ------------------- */
  const WH = 62;
  const oneItem = () => { const l = state.activeWorkout?.items || []; return l.find((it) => it.exId === ui.oneId) || l.find((it) => !it.collapsed) || l[0]; };
  const wheelRows = (k, vals) => vals.map((v) => `<div data-v="${v}">${k === "w" ? fmtW(v) : v}</div>`).join("");
  const oneSwitch = () => `<button class="oh-sw" data-action="one" role="switch" aria-checked="${!!ui.oneHand}">в одной руке<i></i></button>`;
  function wheelVals(v, step, max) {
    const out = [];
    for (let x = +(v % step).toFixed(2); x <= Math.max(max, v + step * 20); x = +(x + step).toFixed(2)) out.push(x);
    return out;
  }
  const repStep = (it) => (typeOf(it) === "time" ? 5 : 1);
  function renderOne() {
    const it = oneItem();
    if (ui.one?.exId !== it.exId) {
      const d = it.draftSets?.[0] || {}, s = lastSet(it) || {};
      ui.one = { exId: it.exId, w: parseNum(d.w) > 0 ? parseNum(d.w) : s.weight || 0, r: Math.floor(parseNum(d.r)) > 0 ? Math.floor(parseNum(d.r)) : (typeOf(it) === "time" ? s.sec : s.reps) || 0 };
    }
    const isBody = typeOf(it) === "bodyweight", isTime = typeOf(it) === "time", hint = dumbbellHint(it);
    const wheel = (k, label, vals) => `<div class="oh-glass oh-col"><div class="label">${label}</div><div class="oh-wheel" data-wheel="${k}" tabindex="0" aria-label="${label}">${wheelRows(k, vals)}</div></div>`;
    const sets = it.sets.length ? `<div class="oh-done"><div class="oh-line">${it.sets.map((s) => `<span>${esc(setShort(s, isBody))}</span>`).join(", ")}</div><button type="button" class="icon-btn" data-action="one-undo" aria-label="Удалить последний подход">×</button></div>` : "";
    const chip = (k, d) => `<button class="btn secondary" data-action="one-step" data-k="${k}" data-d="${d}" aria-label="${k === "r" ? (isTime ? "Секунды" : "Повторы") : "Вес"} ${d > 0 ? "+" : "−"}${fmtW(Math.abs(d))}">${d > 0 ? "+" : "−"}${fmtW(Math.abs(d))}</button>`;
    const list = state.activeWorkout.items, n = list.indexOf(it), prev = lastSession(it.exId), rep = lastSet(it), i = n;
    const nav = (d, dir, label) => `<button class="oh-nav" data-action="one-nav" data-d="${d}" aria-label="${label}" ${list[n + d] ? "" : "disabled"}>${chev(dir)}</button>`;
    const sw = state.settings.stepW || 0.5, sr = isTime ? 5 : state.settings.stepR || 1;
    const opt = (k, list, cur) => `<div class="oh-chips" role="group" aria-label="${k === "stepW" ? "Шаг веса" : "Шаг повторений"}">${list.map((v) => `<button class="btn ${v === cur ? "" : "secondary"}" data-action="one-cfg-set" data-k="${k}" data-d="${v}" aria-pressed="${v === cur}">${fmtW(v)}${k === "stepW" ? " кг" : " повт."}</button>`).join("")}</div>`;
    const cfg = `<button type="button" class="oh-cfg" data-action="one-cfg" aria-expanded="${!!ui.oneCfg}" aria-label="Настроить шаг кнопок">${ui.oneCfg ? "Готово" : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h10M18 8h2M4 16h2M10 16h10"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/></svg>${fmtW(sw)} кг · ${sr} ${isTime ? "с" : "повт."}`}</button>${ui.oneCfg ? opt("stepW", [0.5, 1, 1.25, 2.5, 5], sw) + (isTime ? "" : opt("stepR", [1, 2, 5], sr)) : ""}`;
    return `<div class="oh">
      <div class="oh-glass oh-head">
        <div class="oh-title">${nav(-1, "left", "Предыдущее упражнение")}<div><strong>${esc(it.name)}</strong>${hint ? `<span class="pill">${hint}</span>` : ""}</div>${nav(1, "right", "Следующее упражнение")}</div>
        <div class="oh-row"><span class="muted">Подход ${it.sets.length + 1} · упр. ${n + 1}/${list.length}</span>${oneSwitch()}</div>
        ${prev ? `<div class="oh-prev">(${esc(dateLabel(prev.date))}) ${esc(prev.sets.map((s) => setShort(s, isBody)).join(", "))}</div>` : ""}</div>
      <div class="oh-glass">${sets || `<div class="oh-set muted">Пока нет подходов</div>`}</div>
      <div class="oh-wheels">${wheel("w", isBody || isTime ? "+ вес, кг" : "вес, кг", wheelVals(ui.one.w, 1, 300))}${wheel("r", isTime ? "секунды" : "повторения", wheelVals(ui.one.r, repStep(it), isTime ? 600 : 100))}</div>
      <div class="oh-chips">${chip("w", -sw)}${chip("w", sw)}${chip("r", -sr)}${chip("r", sr)}</div>
      <div class="oh-chips"><button class="btn secondary" data-action="repeat" data-i="${i}" aria-label="Повторить прошлый подход" ${rep ? "" : "disabled"}>↻ повторить подход</button><button class="btn secondary" data-action="repeat-prev" data-i="${i}" aria-label="Повторить подход прошлой тренировки" ${prev ? "" : "disabled"}>↻ прошлая тренировка</button></div>
      ${cfg}
    </div>`;
  }
  function wheelSet(el, v) {
    const rows = [...el.children], n = rows.findIndex((c) => Number(c.dataset.v) === v);
    if (n >= 0) el.scrollTop = n * WH;
  }
  function mountOne() {
    $("view").querySelectorAll("[data-wheel]").forEach((el) => {
      const k = el.dataset.wheel;
      const mark = () => {
        const c = el.children[Math.max(0, Math.min(el.children.length - 1, Math.round(el.scrollTop / WH)))];
        el.querySelector(".sel")?.classList.remove("sel");
        c.classList.add("sel");
        if (ui.one[k] !== Number(c.dataset.v) && el.gtReady) buzz();
        ui.one[k] = Number(c.dataset.v);
      };
      el.gtMark = mark;
      wheelSet(el, ui.one[k]);
      mark();
      el.gtReady = true;
      let scrolledAt = 0; // касание, которое останавливает прокрутку, подход не записывает
      el.addEventListener("scroll", () => { scrolledAt = Date.now(); mark(); }, { passive: true });
      el.addEventListener("click", (e) => {
        const r = el.getBoundingClientRect();
        if ((e.target.closest(".sel") || Math.abs(e.clientY - (r.top + r.height / 2)) <= WH / 2) && Date.now() - scrolledAt > 250) oneSave();
      });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") oneSave(); });
    });
  }
  function toggleOne() {
    if (!oneItem()) { flash("Сначала добавьте упражнение"); return; }
    const view = $("view");
    const swap = () => { if (ui.oneHand) { oneItem().collapsed = false; saveState(); } ui.oneId = null; ui.oneHand = !ui.oneHand; ui.one = null; drawnTab = ""; render(); window.scrollTo(0, 0); };
    if (still()) { swap(); return; }
    view.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(0.95)" }], { duration: 180, easing: GT_EASE, fill: "forwards" })
      .finished.then((a) => { swap(); a.cancel(); view.animate([{ opacity: 0, transform: "scale(1.05)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: GT_EASE }); });
  }
  function oneSave() {
    const it = oneItem(), i = state.activeWorkout.items.indexOf(it);
    const d = { w: ui.one.w > 0 ? String(ui.one.w) : "", r: ui.one.r > 0 ? String(ui.one.r) : "" };
    const before = it.sets.length;
    it.draftSets ||= [];
    if (it.draftSets[0]) Object.assign(it.draftSets[0], d); else it.draftSets.push(d);
    addSet(i, 0);

  }

  function renderActive(aw) {
    if (!aw) return "";
    const p = !!aw.pausedAt;
    const circle = (action, cls, path, label) => `<div class="circle-wrap"><button class="circle-btn ${cls}" data-action="${action}" aria-label="${label}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></button></div>`;
    return `<section class="card active-workout${p ? "" : " running"}" data-key="hero">
        <div class="row-between" style="align-items:center"><div class="workout-hero-top">Начало в ${startTime(aw.startedAt)}</div><span class="pill">${esc(aw.title)}</span></div>
        <div class="workout-hero-row mt-s"><div class="workout-timer-big" id="workoutTimer">${clock(elapsedSec(aw))}</div>
          <div class="circle-controls">${circle("pause", "pause" + (p ? " is-paused" : ""), p ? "M8 5v14l11-7z" : "M7 5h4v14H7zM13 5h4v14h-4z", p ? "Продолжить" : "Пауза")}${circle("finish", "finish", "M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z", "Завершить")}</div></div>
        <div class="mt-s" style="padding-top:10px;border-top:1px solid var(--line)"><div class="oh-row"><strong>Выполнено упражнений ${aw.items.filter(exDone).length} из ${aw.items.length}</strong>${oneSwitch()}</div></div>
      </section>
      ${aw.items.map(renderItem).join("") || `<section class="card" data-key="empty"><p class="empty">Добавьте первое упражнение.</p></section>`}
      ${aw.items.length && aw.items.every(exDone) ? `<button class="btn mt-s" data-key="finish" data-action="finish">Завершить тренировку</button>` : ""}
      <button class="btn secondary mt-s" data-key="add" data-action="goto" data-tab="pick">+ Упражнение</button>
      <button class="btn danger mt-s" data-key="cancel" data-action="cancel-workout">Отменить тренировку</button>`;
  }

  function pickItems() {
    const used = new Set((state.activeWorkout?.items || []).map((it) => it.exId));
    return filteredExercises().map((e) => `<div class="ex-item">
        <div><strong>${esc(e.name)}</strong> <span class="pill pill-sm">${esc(e.muscle)}</span></div>
        ${used.has(e.id) ? `<span class="pill">добавлено</span>` : `<button class="btn secondary sm" data-action="add-to-workout" data-id="${esc(e.id)}">Выбрать</button>`}
      </div>`).join("") || `<p class="empty">Ничего не найдено</p>`;
  }

  function renderPick() {
    return `<button class="btn secondary sm" data-action="goto" data-tab="workout" style="margin-bottom:12px">${chev("left")} Назад</button>
      <section class="card">
        <div class="search-box"><input type="search" id="pickSearch" placeholder="Поиск по названию" value="${esc(ui.search)}" aria-label="Поиск упражнения" /><button type="button" class="search-x" aria-label="Очистить поиск">×</button></div>
        <select id="pickMuscle" aria-label="Группа мышц">
          <option value="all">Все группы мышц</option>
          ${GROUPS.map((g) => `<option ${ui.muscle === g ? "selected" : ""}>${g}</option>`).join("")}
        </select>
        <div id="pickList">${pickItems()}</div>
      </section>`;
  }

  function renderHome() {
    const aw = state.activeWorkout;
    const last = sortedHistory()[0];

    const startCard = aw
      ? `<section class="card active-workout${aw.pausedAt ? "" : " running"}"><div class="home-workout-start">Начало в ${startTime(aw.startedAt)}</div>
          <div class="row-between" style="align-items:center"><div class="home-workout-timer" id="homeWorkoutTimer">${clock(elapsedSec(aw))}</div><span class="pill">${esc(aw.title)}${aw.pausedAt ? " · пауза" : ""}</span></div>
          <div class="row-2 mt" style="gap:8px"><button class="btn" data-action="goto" data-tab="workout">Продолжить</button><button class="btn danger" data-action="finish">Завершить</button></div></section>`
      : `<section class="card"><div class="label">Быстрый старт</div><button class="btn" data-action="start">Начать тренировку</button></section>`;

    const open = !aw && ui.progOpen !== false ? " open" : "";
    const picker = `<section class="card" data-picker><button class="collapse-header${open}" type="button" data-action="collapse"><span class="set-title">Выбрать программу</span><span class="chevron">${chev("right")}</span></button>
      <div class="collapse-wrap${open}"><div class="collapse-inner">
        <div class="row-2" style="gap:8px;padding-top:12px">${state.programs.slice(0, 4).map((p) => `<button class="btn secondary" style="min-width:0;overflow-wrap:anywhere;font-size:14px;line-height:1.2" data-action="start" data-id="${esc(p.id)}">${esc(p.name)}</button>`).join("") || `<p class="empty">Программ пока нет</p>`}</div>
        <button type="button" data-action="goto" data-tab="programs" class="muted small" style="display:block;width:100%;background:none;border:0;padding:12px 0 2px;font:inherit;font-size:13px">Все программы ${chev("right")}</button>
      </div></div></section>`;

    const top = state.goals.slice(0, 3);
    const goalsCard = `<section class="card tappable" data-action="all-goals"><div class="row-between"><div class="label">Цели</div><span class="muted small">все ${chev("right")}</span></div>${top.map(goalSummary).join("") || `<p class="empty">Добавьте первую цель</p>`}</section>`;

    return `${goalsCard}
      <div class="row-2">
        <section class="card tappable" data-action="goto" data-tab="history"><div class="label">Последняя тренировка</div><strong>${last ? dateLabel(last.date) : "Пока нет"}</strong><div class="muted small">${last ? esc(last.title) : ""}</div></section>
        <section class="card"><div class="label">Тренировок за месяц</div><div class="value">${monthStats().count}</div></section>
      </div>
      ${startCard}${picker}`;
  }

  // Недели подряд хотя бы с одной тренировкой; пустая текущая неделя серию не обрывает
  function weekStreak() {
    const weekOf = (iso) => {
      const [y, m, d] = iso.split("-").map(Number);
      return Math.floor((Date.UTC(y, m - 1, d) / 864e5 + 3) / 7);
    };
    const weeks = new Set(state.history.map((h) => weekOf(h.date)));
    let w = weekOf(todayISO());
    if (!weeks.has(w)) w--;
    let n = 0;
    while (weeks.has(w - n)) n++;
    return n;
  }

  /* ----------------------------- Экран: Программы ----------------------------- */

  function pvTok(s) { return String(s).toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9]+/g, " ").trim().split(" ").filter(Boolean); }
  function pvFind(list, query) {
    const q = pvTok(query); if (!q.length) return list;
    const scored = list.map((e) => {
      const n = pvTok(`${e.name} ${e.tags || ""}`);
      return [e, q.filter((w) => /^\d+$/.test(w) ? n.includes(w) : n.some((x) => x.startsWith(w.length >= 4 ? w.slice(0, Math.max(3, w.length - 2)) : w))).length];
    });
    const full = scored.filter((x) => x[1] === q.length);
    if (full.length) return full.map((x) => x[0]);
    const nums = q.filter((w) => /^\d+$/.test(w)), best = Math.max(0, ...scored.map((x) => x[1]));
    return best && best * 2 >= q.length ? scored.filter(([e, c]) => c === best && nums.every((w) => pvTok(e.name).includes(w))).map((x) => x[0]) : [];
  }
  function filteredExercises() {
    const q = ui.search.trim().toLowerCase();
    return pvFind(state.exercises.filter((e) => ui.muscle === "all" || e.muscle === ui.muscle), q)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  }

  function exerciseEditor(e) {
    return `<div class="ex-item" style="display:block">
      ${sharesEditor(e.shares || defShares(e.name) || [])}
      <label class="field-label" for="edName">Название</label>
      <input id="edName" type="text" value="${esc(e.name)}" />
      <label class="field-label" for="edTags">Теги для поиска</label>
      <input id="edTags" type="text" value="${esc(e.tags || "")}" placeholder="наклон верх груди" />
      <label class="field-label" for="edMuscle">Группа мышц</label>
      <select id="edMuscle">${GROUPS.map((g) => `<option ${g === e.muscle ? "selected" : ""}>${g}</option>`).join("")}</select>
      <label class="field-label" for="edType">Тип</label>
      <select id="edType">
        <option value="weight" ${e.type === "weight" ? "selected" : ""}>С отягощением</option>
        <option value="bodyweight" ${e.type === "bodyweight" ? "selected" : ""}>Со своим весом</option>
        <option value="time" ${e.type === "time" ? "selected" : ""}>На время</option>
      </select>
      <label class="field-label" for="edCoeff">Коэффициент тоннажа</label>
      <input id="edCoeff" type="text" inputmode="decimal" step="0.05" min="0.1" value="${esc(e.coeff)}" />
      <div class="row-2" style="gap:8px">
        <button class="btn" data-action="ex-save" data-id="${esc(e.id)}">Сохранить</button>
        <button class="btn secondary" data-action="ex-cancel">Отмена</button>
      </div>
      <button class="btn danger mt-s" data-action="ex-delete" data-id="${esc(e.id)}">Удалить упражнение</button>
    </div>`;
  }

  function libraryItems() {
    const list = filteredExercises();
    const prog = ui.editProg && state.programs.find((p) => p.id === ui.editProg);
    if (!list.length) return `<p class="empty">Ничего не найдено</p>`;
    return list
      .map((e) => {
        let btn = "";
        if (prog) {
          btn = prog.exercises.includes(e.id)
            ? `<span class="pill">в программе</span>`
            : `<button class="btn secondary sm" data-action="prog-add-ex" data-id="${esc(e.id)}">Добавить</button>`;
        } else if (state.activeWorkout) {
          btn = `<button class="btn secondary sm" data-action="add-to-workout" data-id="${esc(e.id)}">В трен.</button>`;
        }
        if (ui.editEx === e.id) return exerciseEditor(e);
        return `<div class="ex-item">
          <details style="flex:1;min-width:0"><summary style="cursor:pointer;display:flex;justify-content:space-between;gap:8px;min-height:44px;align-items:center"><strong>${esc(e.name)}</strong><span class="chevron">${chev("right")}</span></summary>
            ${muscleText(e) ? `<div class="muted small mt-s">${muscleText(e)}</div>` : ""}<div class="mt-s ex-meta"><span class="pill pill-sm">${esc(e.muscle)}</span> <span class="pill pill-sm">кф ×${fmtW(e.coeff)}</span> <button class="btn secondary sm" data-action="ex-edit" data-id="${esc(e.id)}">Изм.</button></div></details>
          ${btn ? `<div class="ex-actions">${btn}</div>` : ""}
        </div>`;
      })
      .join("");
  }

  function renderLibrary() {
    const list = filteredExercises();
    return `<details class="new-box">
      <summary class="btn new-ex">+ Новое упражнение</summary>
      <label class="field-label" for="newExName">Название</label>
      <input id="newExName" type="text" placeholder="Например, Тяга Т-грифа" />
      <label class="field-label" for="newExMuscle">Группа мышц</label>
      <select id="newExMuscle">${GROUPS.map((g) => `<option>${g}</option>`).join("")}</select>
      <label class="field-label" for="newExType">Тип</label>
      <select id="newExType"><option value="weight">С отягощением</option><option value="bodyweight">Со своим весом</option><option value="time">На время</option></select>
      <label class="field-label" for="newExCoeff">Коэффициент тоннажа</label>
      <input id="newExCoeff" type="text" inputmode="decimal" step="0.05" min="0.1" value="" placeholder="авто" />
      ${sharesEditor([])}
      <button class="btn" data-action="add-custom-ex">Сохранить упражнение</button>
    </details>
    <section class="card">
      <div class="label">Упражнения (<span id="libCount">${list.length}</span>)</div>
      <div class="search-box"><input type="search" id="libSearch" placeholder="Поиск по названию" value="${esc(ui.search)}" aria-label="Поиск упражнения" /><button type="button" class="search-x" aria-label="Очистить поиск">×</button></div>
      <select id="libMuscle" aria-label="Группа мышц">
        <option value="all">Все группы мышц</option>
        ${GROUPS.map((g) => `<option value="${g}" ${ui.muscle === g ? "selected" : ""}>${g}</option>`).join("")}
      </select>
      <div id="libList">${libraryItems()}</div>
    </section>`;
  }

  function renderProgramEditor(prog) {
    const exs = prog.exercises.map((id) => exById(id)).filter(Boolean);
    return `<section class="card">
      <div class="row-between" style="align-items:center;margin-bottom:12px">
        <div class="label" style="margin:0">Редактирование программы</div>
        <button class="btn secondary sm" data-action="prog-done">Готово</button>
      </div>
      <input id="progName" type="text" value="${esc(prog.name)}" aria-label="Название программы" />
      ${exs.length ? exs.map((e, k) => `<div class="ex-item">
          <div><strong>${esc(e.name)}</strong> <span class="pill pill-sm">${esc(e.muscle)}</span></div>
          <div class="ex-actions">
            <button class="icon-btn" data-action="prog-del-ex" data-id="${esc(e.id)}" aria-label="Убрать из программы">×</button>
          </div>
        </div>`).join("") : `<p class="empty">Пока пусто — добавьте упражнения из библиотеки ниже.</p>`}
    </section>`;
  }

  function renderPrograms() {
    const editing = ui.editProg && state.programs.find((p) => p.id === ui.editProg);
    if (ui.editProg && !editing) ui.editProg = null;

    let listOpen = false;
    try { listOpen = localStorage.getItem("gymtrack-programs-open") === "1"; } catch (_) {}
    const o = listOpen ? " open" : "";

    const top = editing
      ? renderProgramEditor(editing)
      : `<section class="card">
          <button class="collapse-header${o}" type="button" data-action="collapse" data-progs="1"><span class="set-title">Программы</span><span class="chevron">${chev("right")}</span></button>
          <div class="collapse-wrap${o}"><div class="collapse-inner"><div style="padding-top:12px">
          ${state.programs.length ? state.programs.map((p) => `<div class="ex-item">
              <div><strong>${esc(p.name)}</strong> <span class="pill pill-sm" style="font-size:11px;font-weight:500;opacity:.75">${p.exercises.length} упр.</span></div>
              <div class="ex-actions">
                <button class="btn sm" data-action="start" data-id="${esc(p.id)}">Старт</button>
                <button class="btn secondary sm" data-action="prog-edit" data-id="${esc(p.id)}">Изм.</button>
                <button class="icon-btn" data-action="prog-delete" data-id="${esc(p.id)}" aria-label="Удалить программу">×</button>
              </div>
            </div>`).join("") : `<p class="empty">Программ пока нет.</p>`}
          <div class="add-set mt" style="grid-template-columns:1fr auto">
            <input id="newProgName" type="text" placeholder="Название новой программы" aria-label="Название новой программы" />
            <button class="btn sm" style="width:auto;height:44px;padding:0 16px;font-size:15px" data-action="prog-create">Создать</button>
          </div>
          </div></div></div>
        </section>`;
    return top + renderLibrary();
  }

  /* ------------------------- Аналитика и рекорды ------------------------- */

  const maxLoad = (it) => it.sets.reduce((a, s) => Math.max(a, setLoad(s)), 0);
  const chronological = () => sortedHistory().reverse();
  const workoutItems = (h) => (h.items || []).filter((it) => it.sets.length);
  const allSets = (h) => workoutItems(h).flatMap((it) => it.sets);

  // Максимальный вес упражнения по тренировкам, где оно было
  function maxWeightSeries(exId) {
    const pts = [];
    for (const h of chronological()) {
      const it = workoutItems(h).find((x) => x.exId === exId);
      if (!it) continue;
      const v = typeOf(it) === "time" ? Math.max(...it.sets.map((s) => s.sec || 0)) : maxLoad(it);
      if (v > 0) pts.push({ date: h.date, value: v });
    }
    return pts.slice(-20);
  }

  // Оценка: каждое упражнение сравнивается со средним по 3 прошлым разам.
  // 50% — тоннаж, 50% — максимальный вес. 100 = обычный уровень.
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const median = (a) => { const x = [...a].sort((p, q) => p - q), n = x.length >> 1; return x.length % 2 ? x[n] : (x[n - 1] + x[n]) / 2; };
  let scoreWhy = [];

  // Оценка 0–10: каждое упражнение сравнивается с последними 10 тренировками, где оно было
  function scoreSeries() {
    const past = new Map(), counts = [];
    scoreWhy = [];
    return chronological().map((h) => {
      const list = [], why = [], detail = [];
      for (const it of workoutItems(h)) {
        const all = past.get(it.exId) || [], prev = all.slice(-10), isTime = typeOf(it) === "time";
        const sets = it.sets.map((q) => ({ load: setLoad(q), reps: Number(q.reps) || 0, sec: q.sec || 0, e1: setE1RM(q) }));
        past.set(it.exId, [...all, sets]);
        // Много повторов (обычно больше 12): сила — лучший подход «вес × повторы», а не расчётный максимум
        const high = !isTime && median([...prev, sets].flat().map((q) => q.reps)) > 12;
        const best = (x) => Math.max(0, ...x.map((q) => (isTime ? q.sec : high ? q.load * q.reps : q.e1)));
        const vol = (x) => x.reduce((a, q) => a + (isTime ? q.sec : q.load * q.reps), 0);
        const cur = best(sets), v = vol(sets);
        if (!(cur > 0)) continue;
        let score = 6.5;
        if (prev.length) {
          const base = median(prev.map(best)), baseV = median(prev.map(vol));
          const ds = base ? (cur - base) / base : 0, dv = baseV ? (v - baseV) / baseV : 0;
          const strength = clamp(ds * 25, -3.5, 2.5);
          let volume = clamp(Math.min(dv, 0.25) * 4, -1.5, 1);
          if (ds <= 0) volume = Math.min(volume, 0);
          const top = Math.max(...all.map(best));
          const pr = cur > top + 1e-9 ? 1 : cur >= top - 1e-9 ? 0.5 : 0;
          const line = [...prev.slice(-4).map(best), cur];
          let trend = 0;
          if (line.length >= 3) {
            const mx = (line.length - 1) / 2, my = line.reduce((a, y) => a + y, 0) / line.length;
            const slope = line.reduce((a, y, i) => a + (i - mx) * (y - my), 0) / line.reduce((a, _, i) => a + (i - mx) ** 2, 0);
            trend = my ? clamp((slope / my) * 50, -1.5, 1.5) : 0;
          }
          score = clamp(6.5 + strength + volume + pr + trend, 0, 10);
          if (ds <= 0) score = Math.min(score, 7.4);
          const last = prev[prev.length - 1], top1 = (x) => Math.max(0, ...x.map((q) => (isTime ? q.sec : q.load))), rp = (x) => x.reduce((s, q) => s + q.reps, 0), diff = [];
        for (const [name, was, now, unit] of [["рабочий вес", top1(last), top1(sets), isTime ? " с" : " кг"], ["повторы за упражнение", rp(last), rp(sets), ""], ["число подходов", last.length, sets.length, ""]])
          if (was !== now && !(isTime && unit === "")) diff.push(`${name} ${now < was ? "меньше" : "больше"}: было ${Math.round(was * 10) / 10}${unit}, стало ${Math.round(now * 10) / 10}${unit}`);
        detail.push({ score, text: `${score < 6.5 ? "Минус" : "Плюс"} — ${it.name}: ${diff.join("; ") || "как в прошлый раз"}` });
        if (pr === 1) why.push([2, `Новый рекорд: ${it.name}`]);
          if (Math.abs(ds) >= 0.01) why.push([Math.abs(strength), `${it.name}: ${ds > 0 ? "+" : ""}${Math.round(ds * 100)}%`]);
          else if (dv > 0.05) why.push([0.5, `${it.name}: объём вырос без роста силы, влияние ограничено`]);
        }
        list.push({ score, v: isTime ? 0 : v, known: prev.length > 0 });
      }
      if (!list.length) return null;
      // Вес упражнения — доля тоннажа, но не больше 1,6 средней доли
      const total = list.reduce((a, e) => a + e.v, 0), cap = 1.6 / list.length;
      const u = list.map((e) => (total && e.v ? Math.min(e.v / total, cap) : 1 / list.length));
      let score = list.reduce((a, e, i) => a + e.score * u[i], 0) / u.reduce((a, x) => a + x, 0);
      const usual = counts.length ? median(counts.slice(-10)) : 0;
      if (list.length < usual * 0.6) { score *= Math.max(0.9, list.length / usual); why.push([1, "Упражнений заметно меньше обычного"]); }
      counts.push(list.length);
      scoreWhy = list.some((e) => e.known) ? why.sort((a, b) => b[0] - a[0]).slice(0, 4).map((w) => w[1]) : ["Недостаточно истории для сравнения"];
      return { date: h.date, value: Math.round(clamp(score, 0, 10) * 10) / 10, why: scoreWhy, detail };
    }).filter(Boolean);
  }

  const sumReps = (h) => allSets(h).reduce((a, s) => a + (Number(s.reps) || 0), 0);
  const perWorkout = (fn) => () => chronological().map((h) => ({ date: h.date, value: fn(h) })).filter((p) => p.value > 0);

  const METRICS = {
    score: { label: "Оценка тренировки", short: "Оценка", unit: "баллов", series: scoreSeries },
    tonnage: { label: "Суммарный тоннаж", short: "Тоннаж", unit: "кг", series: perWorkout((h) => h.tonnage || 0) },
    avgw: { label: "Средний вес на повтор", short: "Ср. вес", unit: "кг", series: perWorkout((h) => {
      const reps = sumReps(h);
      return reps ? allSets(h).reduce((a, s) => a + setLoad(s) * (Number(s.reps) || 0), 0) / reps : 0;
    }) }
  };

  // Блок «значение + изменение + график»
  function trendBlock(pts, unit, label) {
    if (!pts.length) return `<p class="empty">Данных пока нет</p>`;
    const cur = pts[pts.length - 1], prv = pts[pts.length - 2];
    let trend = `<span class="muted">—</span>`;
    if (prv) {
      const diff = cur.value - prv.value;
      const cls = diff > 0.05 ? "trend-up" : diff < -0.05 ? "trend-down" : "trend-flat";
      const arrow = diff > 0.05 ? "▲" : diff < -0.05 ? "▼" : "■";
      trend = `<span class="${cls} chart-trend" style="font-weight:700">${arrow} ${diff > 0 ? "+" : ""}${fmt(diff)}</span>`;
    }
    return `<div class="row-between">
        <div><div class="label">Последняя</div><div class="value">${fmt(cur.value)} <span class="muted small">${unit}</span></div></div>
        <div style="text-align:right"><div class="label">К прошлой</div>${trend}</div>
      </div>
      ${lineChart(pts, label)}`;
  }

  function renderRecords() {
    const back = `<button class="btn secondary sm" data-action="goto" data-tab="progress" style="margin-bottom:12px">${chev("left")} Назад</button>`;
    const rec = new Map();
    for (const h of chronological()) {
      for (const it of workoutItems(h)) {
        const r = rec.get(it.exId) || { name: exById(it.exId)?.name || it.name, ton: null, one: null, est: null, hold: null };
        for (const s of it.sets) {
          const put = (key, v) => { if (v > 0 && (!r[key] || v > r[key].v)) r[key] = { v, date: h.date, set: setShort(s, typeOf(it) === "bodyweight") }; };
          put("ton", setTonnage(s));
          if (Number(s.reps) === 1) put("one", setLoad(s));
          put("est", setE1RM(s));
          put("hold", s.sec || 0);
        }
        rec.set(it.exId, r);
      }
    }
    if (!rec.size) return back + `<section class="card"><p class="empty">Завершите тренировку — здесь появятся личные рекорды.</p></section>`;
    const row = (title, x, unit = "кг") => `<div class="row-between mt-s">
        <div>${title}<div class="label small" style="margin:0">${esc(x.set)}, ${dateLabel(x.date)}</div></div>
        <strong class="trend-up" style="white-space:nowrap">${fmt(x.v)} ${unit}</strong>
      </div>`;
    const search = `<section class="card"><div class="search-box"><input type="search" id="recSearch" placeholder="Поиск упражнения по названию" value="${esc(ui.recSearch || "")}" style="margin:0" /><button type="button" class="search-x" aria-label="Очистить поиск">×</button></div></section>`;
    return back + search + [...rec.values()].sort((a, b) => a.name.localeCompare(b.name, "ru")).map((r) => `<section class="card" data-rec="${esc(r.name.toLowerCase())}">
        <strong>${esc(r.name)}</strong>
        ${r.ton ? row("Тоннаж за подход", r.ton) : ""}
        ${r.one ? row("Вес на раз", r.one) : ""}
        ${r.est ? row("Расчётный 1ПМ", r.est) : ""}
        ${r.hold ? row("Удержание", r.hold, "с") : ""}
      </section>`).join("");
  }

  /* ----------------------------- Экран: Прогресс ----------------------------- */

  const since30 = () => isoFromTs(Date.now() - 29 * 864e5);

  function muscleBlock() {
    const sum = {};
    for (const h of state.history.filter((x) => monthKey(x.date) === monthKey(todayISO()))) {
      for (const it of workoutItems(h)) {
        for (const [m, v] of Object.entries(loadOf(it).groups)) sum[m] = (sum[m] || 0) + itemTonnage(it) * v;
      }
    }
    const rows = Object.entries(sum).filter((r) => r[1] > 0).sort((a, b) => b[1] - a[1]);
    return `<section class="card"><div class="label">Тоннаж по группам мышц за месяц</div>${rows.map(([m, v]) => `<div class="row-between mt-s"><span>${esc(m)}</span><strong>${fmt(Math.round(v))} кг</strong></div><div class="progress-bar" style="margin-top:5px"><span style="width:${Math.max(3, (v / rows[0][1]) * 100)}%"></span></div>`).join("") || `<p class="empty">Данных пока нет</p>`}</section>`;
  }

  function exTrend() {
    const isTime = exById(ui.progEx)?.type === "time", oneRM = ui.exMode === "e1rm" && !isTime;
    return trendBlock(oneRM ? e1rmSeries(ui.progEx).slice(-20) : maxWeightSeries(ui.progEx), isTime ? "с" : "кг", oneRM ? "Расчётный 1ПМ в упражнении" : "Лучший результат в упражнении");
  }

  function metricBody() {
    const m = METRICS[ui.metric];
    const from = ui.metric === "tonnage" ? monthKey(todayISO()) + "-01" : since30();
    const pts = m.series().filter((p) => p.date >= from);
    return trendBlock(pts, m.unit, m.label) +
      (ui.metric === "score" && scoreWhy.length ? `<p class="small mt-s">${scoreWhy.map(esc).join("<br>")}</p>` : "");
  }

  // Переключатель «жидкое стекло»: капля переезжает, DOM самого переключателя не пересоздаётся
  // Общий для обоих переключателей: метрики тренировок и режима веса в упражнении
  function animateSegSwap(boxId, renderFn, seg) {
    const body = $(boxId);
    if (!body) return;
    const from = body.offsetHeight;
    body.getAnimations().forEach((a) => a.cancel());
    body.innerHTML = renderFn();
    if (still()) return;
    body.animate([{ height: from + "px", overflow: "hidden", clipPath: "inset(0 0 100% 0)" }, { height: body.offsetHeight + "px", overflow: "hidden", clipPath: "inset(0 0 0% 0)" }], { duration: 520, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    const pill = seg?.querySelector(".seg-pill");
    if (pill) pill.animate([{ transform: "scale(1)" }, { transform: "scale(1.14, 0.9)", offset: 0.4 }, { transform: "scale(1)" }], { duration: 420, easing: GT_EASE });
    drawCharts($(boxId));
  }

  function setSegMode(seg, mode) {
    if (!seg || !mode) return;
    const segKind = seg.dataset.seg;
    if (segKind === "food" || segKind === "lib") return kSetTab(seg, mode);
    const buttons = [...seg.querySelectorAll("button")];
    const idx = buttons.findIndex((b) => (b.dataset.mode || b.dataset.side || b.dataset.type) === mode);
    if (idx < 0) return;
    seg.style.setProperty("--p", idx);
    buttons.forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.mode || b.dataset.side || b.dataset.type) === mode)));
    if (segKind === "muscle") {
      const prev = ui.muscleSide || "front";
      const changed = prev !== mode;
      ui.muscleSide = mode;
      if (!changed) return;
      const body = $("muscleBody");
      if (!body) return;
      const dir = mode === "back" ? 1 : -1;
      body.innerHTML = muscleBodyInner();
      const pill = seg?.querySelector(".seg-pill");
      if (!still()) {
        const stage = body.querySelector(".muscle-stage");
        if (stage) stage.animate([{ opacity: 0.15, transform: `translateX(${dir * 16}px)` }, { opacity: 1, transform: "none" }], { duration: GT_DUR, easing: GT_EASE });
        if (pill) pill.animate([{ transform: "scale(1)" }, { transform: "scale(1.12, 0.92)", offset: 0.4 }, { transform: "scale(1)" }], { duration: GT_DUR_FAST, easing: GT_EASE });
      }
      return;
    }
    if (segKind === "mmode") {
      if ((ui.muscleMode || "rec") === mode) return;
      ui.muscleMode = mode;
      const body = $("muscleBody"), data = muscleRecoveryData();
      if (!body) return;
      body.innerHTML = muscleBodyInner();
      $("view").querySelectorAll("[data-muscle-pick]").forEach((r) => { r.querySelector(".m-val").outerHTML = rowValue(data, r.dataset.musclePick); });
      swapMuscleDetail(data, ui.selMuscle, 1);
      if (!still()) body.querySelector(".muscle-stage").animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: GT_DUR, easing: GT_EASE });
      return;
    }
    if (segKind === "body") {
      const changed = (ui.bodyType || "weight") !== mode;
      ui.bodyType = mode;
      if (!changed) return;
      animateSegSwap("bodyContent", bodyLogInner, seg);
      return;
    }
    const isMetric = !!seg.querySelector('[data-action="metric"]');
    const key = isMetric ? "metric" : "exMode", box = isMetric ? "metricBody" : "exTrend";
    const changed = ui[key] !== mode;
    ui[key] = mode;
    if (!changed) return;
    animateSegSwap(box, () => (isMetric ? metricBody() : exTrend()), seg);
  }

  let segDrag = null;
  const segPos = (e) => {
    const r = segDrag.seg.getBoundingClientRect(), n = segDrag.seg.querySelectorAll("button").length, w = (r.width - 8) / n;
    return Math.min(n - 1, Math.max(0, (e.clientX - r.left - 4) / w - 0.5));
  };
  document.addEventListener("pointerdown", (e) => {
    const seg = e.target.closest(".seg");
    if (!seg || segDrag || e.button > 0) return;
    segDrag = { seg, id: e.pointerId, x: e.clientX };
    seg.setPointerCapture(e.pointerId);
    seg.classList.add("pressed");
    seg.style.setProperty("--p", segPos(e));
  });
  document.addEventListener("pointermove", (e) => {
    if (!segDrag || e.pointerId !== segDrag.id) return;
    if (Math.abs(e.clientX - segDrag.x) > 4) segDrag.seg.classList.add("dragging");
    segDrag.seg.style.setProperty("--p", segPos(e));
  });
  const segEnd = (e) => {
    if (!segDrag || e.pointerId !== segDrag.id) return;
    const { seg } = segDrag;
    const buttons = seg.querySelectorAll("button");
    const targetBtn = (e.type === "pointercancel" ? seg.querySelector('[aria-pressed="true"]') : buttons[Math.round(segPos(e))]) || buttons[0];
    const mode = targetBtn?.dataset.mode || targetBtn?.dataset.side || targetBtn?.dataset.type;
    segDrag = null;
    seg.classList.remove("pressed", "dragging");
    setSegMode(seg, mode);
  };
  document.addEventListener("pointerup", segEnd);
  document.addEventListener("pointercancel", segEnd);

  // ── раздел «Подробная аналитика» ──
  const AN_PERIODS = [[28, "4 нед."], [84, "12 нед."], [365, "Год"], [0, "Всё"]];
  function renderInsights() {
    const span = ui.anP ?? 84, today = paceDay(todayISO());
    const all = sortedHistory(), age = (h) => today - paceDay(h.date);
    const list = all.filter((h) => !span || age(h) < span), prev = span ? all.filter((h) => age(h) >= span && age(h) < span * 2) : [];
    const back = `<button class="btn secondary sm" data-action="goto" data-tab="progress" style="margin-bottom:12px">${chev("left")} Назад</button>`;
    const seg = `<div class="seg" role="group" aria-label="Период" style="--n:4;--p:${AN_PERIODS.findIndex((p) => p[0] === span)}"><i class="seg-pill"></i>${AN_PERIODS.map(([d, n]) => `<button type="button" data-action="an-p" data-mode="${d}" aria-pressed="${d === span}">${n}</button>`).join("")}</div>`;
    if (!list.length) return back + seg + `<section class="card"><p class="empty">За этот период тренировок нет. Выберите период больше или завершите тренировку.</p></section>`;
    const sum = (l) => l.reduce((a, h) => { for (const it of h.items || []) { a.sets += it.sets.length; a.t += itemTonnage(it); } a.min += Number(h.durationMin) || 0; a.n++; return a; }, { n: 0, sets: 0, t: 0, min: 0 });
    const a = sum(list), b = sum(prev);
    const delta = (x, y) => (b.n && y ? `${x >= y ? "+" : "−"}${Math.round(Math.abs(x - y) / y * 100)}% к прошлому` : "");
    const card = (title, body) => `<section class="card"><div class="label">${title}</div>${body}</section>`;

    const total = Math.max(1, Math.ceil(Math.min(span || Infinity, age(all[all.length - 1]) + 1) / 7));
    const full = Math.ceil((span || total * 7) / 7), step = Math.max(1, Math.ceil(full / 14)), cols = Math.ceil(full / step);
    const vals = Array.from({ length: cols }, (_, i) => sum(all.filter((h) => Math.floor(age(h) / 7 / step) === cols - 1 - i)).t);
    const maxW = Math.max(1, ...vals), used = vals.filter((v) => v > 0), avg = used.reduce((x, y) => x + y, 0) / (used.length || 1);
    const unit = step > 1 ? `по ${step} нед.` : "по неделям";
    const tonCard = () => card(`Тоннаж ${unit}, кг`, lineChart(vals.map((v, i) => ({ value: Math.round(v), date: new Date(Date.now() - (cols - 1 - i) * step * 6048e5).toISOString().slice(0, 10) })), "Тоннаж") + `<p class="pc-note">В среднем ${fmt(Math.round(avg))} кг.</p>`);
    // мышцы, повторы, дни недели, упражнения
    const groups = {}, reps = [0, 0, 0], days = Array(7).fill(0), tons = {};
    for (const h of list) {
      days[(new Date(h.date.slice(0, 10) + "T12:00").getDay() + 6) % 7]++;
      for (const it of h.items || []) {
        const g = exById(it.exId)?.muscle || it.muscle || "Другое";
        groups[g] = (groups[g] || 0) + it.sets.length;
        const name = exById(it.exId)?.name || it.name;
        tons[name] = (tons[name] || 0) + itemTonnage(it);
        for (const x of it.sets) if (x.reps > 0 && !x.sec) reps[x.reps <= 5 ? 0 : x.reps <= 12 ? 1 : 2]++;
      }
    }
    const bars = (rows) => { const max = Math.max(1, ...rows.map((r) => r[1])); return rows.map(([n, v, text]) => `<div class="pc-bar an-row"><span><span>${esc(n)}</span><b>${text}</b></span><i style="width:${v / max * 100}%"></i></div>`).join(""); };
    const repAll = reps.reduce((x, y) => x + y, 0) || 1;

    const g = Object.entries(groups).filter((x) => x[1] > 0).sort((x, y) => y[1] - x[1]);
    const muscleCard = () => card("Подходы в неделю по мышцам", bars(g.map(([n, v]) => [n, v, `${fmtW(Math.round(v / total * 10) / 10)}`])) + `<p class="pc-note">Частый ориентир — 10–20 подходов на группу в неделю.</p>`);
    const dow = (new Date().getDay() + 6) % 7, count = {};
    for (const h of all) count[age(h)] = (count[age(h)] || 0) + sum([h]).t;
    const heatMax = Math.max(1, ...Object.values(count));
    const heatCard = () => card("Календарь за 12 недель", `<div class="an-heat">${Array.from({ length: 84 }, (_, i) => { const d = 77 + dow - i; return `<i class="${d < 0 ? "off" : d in count ? "on" : ""}" style="${d in count ? `opacity:${.35 + .65 * count[d] / heatMax}` : ""}"></i>`; }).join("")}</div><p class="pc-note">Чем ярче клетка, тем больше тоннаж за день.</p>`);
    const DAYS = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
    const daysCard = () => card("Тренировки по дням недели", lineChart(days.map((v, i) => ({ value: v, label: DAYS[i] })), "Дни недели"));
    const RN = ["Сила, 1–5", "Масса, 6–12", "Выносливость, 13+"];
    const repsCard = () => card("Диапазоны повторов", bars(RN.map((n, i) => [n, reps[i], `${Math.round(reps[i] / repAll * 100)}%`])));
    const topCard = () => card("Упражнения по тоннажу", bars(Object.entries(tons).filter((x) => x[1] > 0).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([n, v]) => [n, v, `${fmt(Math.round(v))} кг`])));
    const pace = paceAll().slice(0, 6);
    const paceCard = () => (pace.length ? card("Темп расчётного максимума", pace.map((x) => `<div class="row-between an-row small"><span>${esc(x.ex.name)}</span><b>${paceSign(x.d.e.slope)} кг/нед</b></div>`).join("") + `<p class="pc-note">По последним тренировкам, не зависит от периода.</p>`) : "");
    const freqCard = () => `<section class="card"><div class="h2">${fmtW(Math.round(a.n / total * 10) / 10)} тренировки в неделю</div><div class="muted small">Чаще всего — ${DAYS[days.indexOf(Math.max(...days))]}. Средняя длительность ${Math.round(a.min / a.n)} мин.</div></section>`;
    const kpi = `<div class="pc-grid an-kpi">${paceTile("Тренировок", a.n, delta(a.n, b.n))}${paceTile("Тоннаж, кг", fmt(Math.round(a.t)), delta(a.t, b.t))}${paceTile("Подходов", a.sets, delta(a.sets, b.sets))}${paceTile("Средняя длительность", `${Math.round(a.min / a.n)} мин`, delta(a.min / a.n, b.min / (b.n || 1)))}</div>`;
    const pick = (action, list2, cur) => `<div class="seg" role="group" style="--n:${list2.length};--p:${cur};margin-top:8px"><i class="seg-pill"></i>${list2.map((n, i) => `<button type="button" data-action="${action}" data-mode="${i}" aria-pressed="${i === cur}">${n}</button>`).join("")}</div>`;
    const t = ui.anT || 0;
    return back + seg + pick("an-t", ["Объём", "Мышцы", "Регулярность"], t) + [kpi + tonCard() + topCard(), muscleCard() + repsCard() + paceCard(), freqCard() + heatCard() + daysCard()][t];
  }

  function renderProgress() {
    const ms = monthStats();
    const tracked = trackedExercises();
    const bench = tracked.length && state.exercises.find((e) => e.name.toLowerCase().replace(/ё/g, "е") === "жим штанги лежа");
    const options = bench ? [{ id: bench.id, name: bench.name }, ...tracked.filter((t) => t.id !== bench.id)] : tracked;
    if (options.length && !options.some((t) => t.id === ui.progEx)) ui.progEx = options[0].id;
    const isTimeEx = exById(ui.progEx)?.type === "time";
    const oneRM = ui.exMode === "e1rm" && !isTimeEx;
    const modeBtn = (mode, text) => `<button type="button" data-action="ex-mode" data-mode="${mode}" aria-pressed="${(mode === "e1rm") === oneRM}">${text}</button>`;
    const modeSwitch = isTimeEx ? "" : `<div class="seg" role="group" aria-label="Показатель" style="--p:${oneRM ? 1 : 0}"><i class="seg-pill"></i>${modeBtn("max", "Макс. вес")}${modeBtn("e1rm", "Макс. на 1ПМ")}</div>`;
    const exBlock = tracked.length
      ? `<select id="progEx" aria-label="Упражнение">
          ${options.map((t) => `<option value="${esc(t.id)}" ${t.id === ui.progEx ? "selected" : ""}>${esc(t.name)}</option>`).join("")}
        </select>
        ${modeSwitch}
        <div id="exTrend">${exTrend()}</div>`
      : `<p class="empty">Выполните тренировку — здесь появится максимальный вес по упражнениям.</p>`;

    const last = sortedHistory()[0];
    const withRecords = tracked.length;
    const widget = (tab, title, more, text) => `<section class="card tappable" data-action="goto" data-tab="${tab}">
        <div class="row-between"><div class="h2">${title}</div><span class="muted small">${more} ${chev("right")}</span></div>
        <div class="muted small">${text}</div>
      </section>`;

    return `${widget("insights", "Подробная аналитика", "открыть", "Объём, мышцы, регулярность и темп роста")}
      <section class="card">
        <div class="label">Диаграмма по тренировкам</div>
        <div class="seg" role="group" aria-label="Метрика" style="--n:${Object.keys(METRICS).length};--p:${Object.keys(METRICS).indexOf(ui.metric)}"><i class="seg-pill"></i>${Object.entries(METRICS).map(([k, v]) => `<button type="button" data-action="metric" data-mode="${k}" aria-pressed="${k === ui.metric}" aria-label="${v.label}">${v.short}</button>`).join("")}</div>
        <div id="metricBody">${metricBody()}</div>
      </section>
      <div class="row-2">
        <section class="card"><div class="label">Серия тренировок</div><div class="value">${weekStreak()} <span class="muted small">нед.</span></div></section>
        <section class="card tappable" data-action="tonnage" role="button" tabindex="0"><div class="row-between"><div class="label">Тоннаж за месяц</div><span class="muted small">${chev("right")}</span></div><div class="value">${fmt(ms.tonnage)} <span class="muted small">кг</span></div></section>
      </div>
      <section class="card">
        <div class="label">Максимальный вес в упражнении</div>
        ${exBlock}
      </section>
      ${renderGoals()}
      ${widget("muscles", "Схема мышц", "карта", "Восстановление и нагрузка по группам мышц")}
      ${widget("body", "Изменения тела", "график", state.bodyLog?.length ? `Записей: ${state.bodyLog.length} · вес ${fmtW(state.profile.weight)} кг` : `Текущий вес: ${fmtW(state.profile.weight)} кг`)}
      ${widget("records", "Рекорды", "все", withRecords ? `Упражнений с рекордами: ${withRecords}` : "Рекордов пока нет")}
      ${widget("history", "История тренировок", "вся", last ? `${dateLabel(last.date)}, ${esc(last.title)}` : "Пока нет завершённых тренировок")}`;
  }

  /* ----------------------- Экран: История тренировок ----------------------- */

  function editForm(d) {
    const field = (i, j, key, val, label) => `<input type="text" inputmode="decimal" value="${esc(val)}" data-hs="${i},${j},${key}" aria-label="${label}" style="margin:0" />`;
    const pick = (i, label) => `<select class="mt-s" data-hx="${i}" aria-label="${label}"><option value="">${label}</option>${state.exercises.filter((e) => !(d.items || []).some((it) => it.exId === e.id)).map((e) => `<option value="${esc(e.id)}">${esc(e.name)}</option>`).join("")}</select>`;
    return `<div class="hist-detail">
      <input type="date" value="${esc(d.date)}" data-hs="date" aria-label="Дата" />
      ${(d.items || []).map((it, i) => `<div class="hist-ex"><strong>${esc(it.name)}</strong>${pick(i, "Заменить упражнение…")}
        ${it.sets.map((x, j) => `<div class="add-set" style="grid-template-columns:1fr 1fr 34px">
          ${field(i, j, "weight", x.weight, "Вес, кг")}${field(i, j, x.sec ? "sec" : "reps", x.sec || x.reps, x.sec ? "Секунды" : "Повторы")}
          <button class="icon-btn" data-action="hist-del-set" data-i="${i}" data-j="${j}" aria-label="Удалить подход">×</button></div>`).join("")}
        <button class="btn secondary sm mt-s" data-action="hist-add-set" data-i="${i}">+ Подход</button></div>`).join("")}
      ${pick(-1, "+ Добавить упражнение…")}
      <div class="row-2 mt-s" style="gap:8px"><button class="btn" data-action="hist-save">Сохранить</button><button class="btn secondary" data-action="hist-cancel">Отмена</button></div>
    </div>`;
  }

  document.addEventListener("change", (e) => {
    const i = Number(e.target.dataset?.hx), ex = e.target.dataset?.hx && ui.draft && exById(e.target.value);
    if (!ex) return;
    const items = (ui.draft.items ||= []), old = items[i], next = makeItem(ex), type = typeOf(next);
    next.sets = old && typeOf(old) === type ? old.sets.map((x) => ({ ...x, coeff: next.coeff, pr: false })) : [{ weight: 0, reps: type === "time" ? 0 : 1, ...(type === "time" ? { sec: 1 } : {}), coeff: next.coeff, bw: type === "bodyweight" ? Number(state.profile.weight) || 0 : 0 }];
    if (!old) items.push(next);
    else { items[i] = next; if (old.ss) next.ss = old.ss; items.forEach((v) => { if (v.ss === old.exId) v.ss = next.exId; }); }
    render();
  });

  function saveHistory() {
    const d = ui.draft;
    const items = (d.items || []).filter((it) => it.sets.length);
    const sets = items.flatMap((it) => it.sets);
    if (!sets.length) { flash("Нет подходов — удалите тренировку целиком"); return; }
    if (!d.date || sets.some((x) => x.weight < 0 || !((x.sec || x.reps) > 0))) { flash("Проверьте дату, вес и повторы"); return; }
    if (items.some((it) => typeOf(it) === "weight" && it.sets.some((x) => !(x.weight > 0)))) { flash("Укажите вес"); return; }
    d.items = items;
    d.setsCount = sets.length;
    d.tonnage = Math.round(d.items.reduce((a, it) => a + itemTonnage(it), 0));
    state.history[state.history.findIndex((h) => h.id === d.id)] = d;
    ui.draft = null;
    const ok = saveState();
    saveCheckpoint();
    render();
    if (ok) flash("Изменения сохранены");
  }

  function calendarBlock() {
    const month = ui.calMonth || (sortedHistory()[0]?.date || todayISO()).slice(0, 7);
    const [y, m] = month.split("-").map(Number);
    const marked = new Set(state.history.map((h) => h.date));
    const days = new Date(y, m, 0).getDate(), skip = (new Date(y, m - 1, 1).getDay() + 6) % 7;
    const arrow = (d, label, sign) => `<button class="btn secondary sm" style="width:44px" data-action="cal-nav" data-month="${new Date(Date.UTC(y, m - 1 + d, 1)).toISOString().slice(0, 7)}" aria-label="${label}">${sign}</button>`;
    let cells = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((d) => `<span class="muted small">${d}</span>`).join("") + "<span></span>".repeat(skip);
    for (let d = 1; d <= days; d++) {
      const iso = `${month}-${String(d).padStart(2, "0")}`;
      const look = ui.histDate === iso ? "background:var(--up);color:var(--bg);font-weight:700" : marked.has(iso) ? "box-shadow:inset 0 0 0 2px var(--up);font-weight:700" : "opacity:.55";
      cells += `<button data-action="cal-day" data-date="${iso}" aria-pressed="${ui.histDate === iso}" style="height:38px;border:0;border-radius:10px;background:none;color:inherit;font:inherit"><i class="dn" style="${look}">${d}</i></button>`;
    }
    const title = new Date(y, m - 1, 1).toLocaleDateString("ru-RU", { month: "long", year: "numeric" });
    return `<div class="row-between" style="align-items:center">${arrow(-1, "Предыдущий месяц", chev("left"))}<strong>${title}</strong>${arrow(1, "Следующий месяц", chev("right"))}</div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;margin-top:10px">${cells}</div>
      ${ui.histDate ? `<button class="btn secondary sm mt-s" data-action="clear-date">Показать все</button>` : ""}`;
  }

  function renderHistory() {
    const exNames = [...new Set(sortedHistory().flatMap((h) => (h.items || []).map((it) => it.name)))].sort((a, b) => a.localeCompare(b, "ru"));
if (!exNames.includes(ui.histEx)) ui.histEx = "";
const exOf = (h) => (h.items || []).filter((it) => it.name === ui.histEx);
const hist = sortedHistory().filter((h) => (!ui.histDate || h.date === ui.histDate) && (!ui.histEx || exOf(h).length));
    const histHtml = hist.length
      ? hist.map((h) => {
          return `<div class="ex-item" style="display:block">
            <div class="row-between" style="align-items:center;cursor:pointer" data-action="ses-open" data-id="${esc(h.id)}">
              <div><strong>${dateLabel(h.date)}, ${esc(h.title)}</strong>
                <div>${h.durationMin ? `${h.durationMin} мин` : "не указано"}</div>
                <div class="label" style="margin:2px 0 0">упражнений: ${(h.items || []).length}, подходов: ${h.setsCount}</div>${ui.histEx ? `<div class="hist-sets">${esc(exOf(h).flatMap((it) => it.sets.map((x) => setShort(x, typeOf(it) === "bodyweight"))).join(", "))}</div>` : ""}</div>
              <div class="trend-up" style="font-weight:700;white-space:nowrap">${h.tonnage ? fmt(h.tonnage) + " кг" : (h.items || []).reduce((a, it) => a + it.sets.reduce((b, x) => b + (x.sec || 0), 0), 0) + " с"}</div>
            </div>
            </div>`;
        }).join("")
      : `<p class="empty">${ui.histDate ? "За эту дату тренировок нет" : "Записей пока нет"}</p>`;

    return `<button class="btn secondary sm" data-action="goto" data-tab="${parentTab()}" style="margin-bottom:12px">${chev("left")} Назад</button>
      <section class="card" data-cal>${calendarBlock()}</section>
      <section class="card"><div class="set-title">История тренировок</div><select data-hist-ex aria-label="Фильтр по упражнению"><option value="">Все упражнения</option>${exNames.map((n) => `<option value="${esc(n)}" ${n === ui.histEx ? "selected" : ""}>${esc(n)}</option>`).join("")}</select>${histHtml}</section>`;
  }

  /* Сводка тренировки: устроена как КБЖУ (лента дней, главная карточка, плитки, блоки) */
  function renderSession() {
    const all = sortedHistory();
    const day = ui.draft?.date || ui.sesDay || all[0]?.date || todayISO();
    const [y, m] = day.split("-").map(Number), marked = new Set(all.map((h) => h.date));
    const strip = Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
      const iso = `${day.slice(0, 7)}-${String(i + 1).padStart(2, "0")}`;
      const look = iso === day ? "background:var(--up);color:var(--bg)" : marked.has(iso) ? "box-shadow:inset 0 0 0 2px var(--up)" : "";
      return `<button type="button" data-action="ses-day" data-date="${iso}"><span class="muted k-wd">${new Date(y, m - 1, i + 1).toLocaleDateString("ru-RU", { weekday: "short" })}</span><i class="dn" style="${look}">${i + 1}</i></button>`;
    }).join("");
    const body = all.filter((h) => h.date === day).map((h) => {
      const items = h.items || [], sec = items.reduce((a, it) => a + it.sets.reduce((t, x) => t + (x.sec || 0), 0), 0);
      const tiles = [[h.durationMin || "—", "Минуты"], [items.length, "Упражнения"], [h.setsCount, "Подходы"]].map(([v, n]) => `<section class="card"><div class="value" style="color:var(--up)">${v}</div><div class="muted small">${n}</div></section>`).join("");
      const head = `<section class="card"><div class="value">${h.tonnage ? fmt(h.tonnage) + " кг" : sec + " с"}</div><div class="muted small">${esc(h.title)}, ${dateLabel(h.date)}</div></section><div class="k-tiles">${tiles}</div>`;
      if (ui.draft?.id === h.id) return head + `<section class="card">${editForm(ui.draft)}</section>`;
      return head + (items.map((it) => `<section class="card"><strong>${esc(it.name)}</strong><div class="hist-sets">${esc(it.sets.map((s) => setShort(s, typeOf(it) === "bodyweight")).join(", "))}</div></section>`).join("") || `<section class="card"><p class="empty">Подробностей нет — запись создана в старой версии.</p></section>`)
        + `<button class="btn secondary mt-s" data-action="hist-edit" data-id="${esc(h.id)}">Изменить</button><button class="btn secondary mt-s" data-action="del-hist" data-id="${esc(h.id)}">Удалить тренировку</button>`;
    }).join("");
    return `<button class="btn secondary sm" data-action="ses-back" style="margin-bottom:12px">${chev("left")} Назад</button>
      <div class="k-days" id="sesDays">${strip}</div>${body || `<section class="card"><p class="empty">В этот день тренировки не было</p></section>`}`;
  }

/* ----------------------- Экран: Схема мышц (восстановление) ----------------------- */

  /* Ориентировочный срок полного восстановления (дни) при 5–9 подходах */
  /* v16: подразделы мышц и доли нагрузки (1 — основная, 0.5 и 0.25 — вторичные) */
  const SUBS = {};
  "Грудь:cu=верх,cm=середина и низ;Спина:lat=широчайшие,tu=верх трапеций,mb=середина спины,lb=поясница;Плечи:df=передняя дельта,ds=средняя дельта,dr=задняя дельта;Бицепс:bi=бицепс,br=брахиалис;Трицепс:tl=длинная головка,ts=боковая и медиальная;Предплечье:ff=сгибатели,fe=разгибатели;Пресс:ab=прямые,ob=косые;Ноги:q=квадрицепс,h=задняя поверхность,gl=ягодицы,ad=приводящие,ca=икры".split(";").forEach((r) => { const [g, list] = r.split(":"); list.split(",").forEach((x) => { const [k, n] = x.split("="); SUBS[k] = { g, n }; }); });
  const EX_MUSCLES = {};
  "Подтягивания|lat bi50 mb50 dr25;Горизонтальная тяга (узкий)|lat mb50 bi50;Горизонтальная тяга (средний)|mb lat bi50 dr25;Горизонтальная тяга (широкий)|mb dr50 lat50 bi25;Вертикальная тяга (узкий),Вертикальная тяга (средний)|lat bi50 mb25;Вертикальная тяга (широкий)|lat mb50 bi25;Вертикальная тяга в хаммере|lat bi50 mb25;Горизонтальная тяга в хаммере|mb lat bi50 dr25;Гиперэкстензия|lb gl50 h50;Шраги с гантелями|tu ff25;Жим гантелей на наклонной скамье 30°|cu df50 ts50;Жим гантелей на наклонной скамье 80°|df cu50 ts50;Жим штанги лежа,Жим гантелей лежа|cm df50 ts50;Бабочка,Разводка гантелей|cm df25;Махи гантелями в стороны,Махи в блоке|ds tu25;Махи перед собой|df cu25;Обратная бабочка|dr mb50;Жим гантелей сидя над головой,Армейский жим,Жим над головой в тренажере|df ds50 ts50 tl25;Сгибания с гантелями дроп-сет,Сгибания с W грифом,Сгибания с EZ грифом|bi br50 ff25;Сгибания с гантелями на наклонной скамье 60°,Сгибания на скамье Скотта|bi br50;Сгибания со штангой обратным хватом,Сгибания с EZ грифом обратным хватом|br fe bi50;Разгибания в блоке|ts tl50;Разгибания из-за головы|tl ts50;Скручивания кисти со штангой (сидя),Скручивания кисти со штангой (стоя)|ff;Присед в гакке|q gl50 ad50;Жим ногами|q gl50 ad50 h25;Сгибания ног лежа,Сгибания ног сидя|h ca25;Разгибания ног сидя|q;Подъем на носки|ca;Планка|ab ob50;Боковая планка|ob ab50;Косые скручивания|ob ab50".split(";").forEach((r) => { const [names, list] = r.split("|"); const m = list.split(" ").map((t) => { const [, k, p] = t.match(/^([a-z]+)(\d*)$/); return [k, p ? p / 100 : 1]; }); names.split(",").forEach((n) => (EX_MUSCLES[n.toLowerCase()] = m)); });
  const defShares = (name) => EX_MUSCLES[String(name || "").toLowerCase()];
  const exShares = (it) => { const e = exById(it.exId); return e?.shares?.length ? e.shares.filter(([k]) => SUBS[k]) : defShares(e?.name || it.name); };
  /* Доли по группам и подразделам; свои упражнения считаются целиком в выбранную группу */
  function loadOf(it) {
    const list = exShares(it), groups = {};
    if (!list) { const g = it.muscle || exById(it.exId)?.muscle || "Другое"; return { groups: { [g]: 1 }, subs: Object.keys(SUBS).filter((k) => SUBS[k].g === g).map((k) => [k, 1]) }; }
    for (const [k, v] of list) groups[SUBS[k].g] = Math.max(groups[SUBS[k].g] || 0, v);
    return { groups, subs: list };
  }
  const muscleText = (e) => (e.shares || defShares(e.name) || []).filter(([k, v]) => SUBS[k] && v > 0).map(([k, v]) => `${SUBS[k].n} ${Math.round(v * 100)}%`).join(", ");
  const shareKey = (l) => (l || []).map(([k, v]) => `${k}:${Math.round(v * 100)}`).sort().join();
  const shareSummaryText = (list) => (list || []).filter(([k, v]) => SUBS[k] && v > 0).map(([k, v]) => `${SUBS[k].n} ${Math.round(v * 100)}%`).join(", ") || "не задано";
  const readShares = (root) => [...(root ? root.querySelectorAll("[data-share]") : [])]
    .map((el) => [el.dataset.share, Math.max(0, Math.min(100, Number(String(el.value || "").replace(",", ".")) || 0)) / 100])
    .filter((r) => r[1] > 0);
  function closeAllSelects(except) {
    document.querySelectorAll(".gt-sel.open, .share-details.open").forEach((el) => {
      if (el === except) return;
      el.classList.remove("open");
      const h = el.querySelector(".gt-sel-head, .share-head");
      if (h) h.setAttribute("aria-expanded", "false");
    });
  }

  function enhanceSelects(root = document) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll("select").forEach((sel) => {
      if (sel.dataset.gtEnhanced === "1" || sel.closest(".gt-sel")) return;
      sel.dataset.gtEnhanced = "1";
      const opts = [...sel.options];
      if (!opts.length) return;
      let labelText = sel.getAttribute("aria-label") || "";
      const prevLbl = sel.id ? root.querySelector(`label[for="${CSS.escape(sel.id)}"]`) || document.querySelector(`label[for="${CSS.escape(sel.id)}"]`) : null;
      if (prevLbl) {
        if (!labelText) labelText = prevLbl.textContent.trim();
        prevLbl.classList.add("gt-sel-lbl-hidden");
      }
      if (!labelText) labelText = "Выбор";
      const curOpt = opts[sel.selectedIndex] || opts[0];
      const curText = curOpt ? curOpt.textContent.trim() : "—";

      const wrap = document.createElement("div");
      wrap.className = "gt-sel";
      wrap.innerHTML = `<button type="button" class="gt-sel-head" aria-expanded="false"><span class="gt-sel-lbl">${esc(labelText)}</span><span class="gt-sel-right"><span class="gt-sel-val">${esc(curText)}</span><span class="gt-sel-chev">${chev("right")}</span></span></button><div class="gt-sel-panel"><div class="gt-sel-inner"><div class="gt-sel-list" role="listbox">${opts.map((o) => {
        const active = o.value === sel.value;
        return `<button type="button" class="gt-sel-opt${active ? " active" : ""}" role="option" aria-selected="${active}" data-val="${esc(o.value)}"><span>${esc(o.textContent.trim())}</span><span class="gt-sel-check" aria-hidden="true">✓</span></button>`;
      }).join("")}</div></div></div>`;

      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
      sel.classList.add("gt-sel-native");

      const head = wrap.querySelector(".gt-sel-head");
      const valEl = wrap.querySelector(".gt-sel-val");
      head.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const willOpen = !wrap.classList.contains("open");
        closeAllSelects(wrap);
        wrap.classList.toggle("open", willOpen);
        head.setAttribute("aria-expanded", String(willOpen));
      });
      wrap.querySelectorAll(".gt-sel-opt").forEach((btn) => {
        btn.addEventListener("click", (ev) => {
          ev.stopPropagation();
          const v = btn.dataset.val;
          const changed = sel.value !== v;
          sel.value = v;
          const nextTxt = btn.firstElementChild.textContent.trim();
          valEl.textContent = nextTxt;
          valEl.classList.remove("swap");
          void valEl.offsetWidth;
          valEl.classList.add("swap");
          wrap.querySelectorAll(".gt-sel-opt").forEach((b) => {
            const on = b === btn;
            b.classList.toggle("active", on);
            b.setAttribute("aria-selected", String(on));
          });
          wrap.classList.remove("open");
          head.setAttribute("aria-expanded", "false");
          if (!changed) return;
          const apply = () => sel.dispatchEvent(new Event("change", { bubbles: true }));
          if (sel.id === "stTheme" && !still()) setTimeout(apply, 420); else apply();
        });
      });
    });
  }

  const updateShareSummary = (details) => {
    if (!details) return;
    const sumEl = details.querySelector(".share-summary-val");
    if (sumEl) {
      const next = shareSummaryText(readShares(details));
      if (sumEl.textContent !== next) {
        sumEl.textContent = next;
        sumEl.classList.remove("swap");
        void sumEl.offsetWidth;
        sumEl.classList.add("swap");
      }
    }
  };
  function sharesEditor(curList) {
    const map = {};
    (curList || []).forEach(([k, v]) => { if (SUBS[k] && v > 0) map[k] = Math.round(v * 100); });
    const byGroup = {};
    Object.entries(SUBS).forEach(([k, x]) => { (byGroup[x.g] ||= []).push([k, x.n]); });
    const body = Object.entries(byGroup).map(([g, items]) => `<div class="share-group"><div class="share-group-title">${esc(g)}</div>${items.map(([k, n]) => {
      const val = map[k] || "";
      return `<label class="share-row${val ? " active" : ""}"><span class="share-name">${esc(n)}</span><span class="share-in-wrap"><input class="share-in" type="number" min="0" max="100" step="5" inputmode="numeric" placeholder="0" data-share="${k}" value="${val}" /><span class="share-pct">%</span></span></label>`;
    }).join("")}</div>`).join("");
    return `<div class="share-details"><button type="button" class="share-head" data-action="share-toggle" aria-expanded="false"><span class="share-title">Работа мышц (%)</span><span class="share-right"><span class="share-summary-val">${esc(shareSummaryText(curList))}</span><span class="share-chev">${chev("right")}</span></span></button><div class="share-panel"><div class="share-inner"><div class="share-body"><div class="share-toolbar"><span class="muted small">Укажите 0–100% (пусто — не участвует)</span><button type="button" class="btn secondary sm" style="width:auto;padding:4px 10px;min-height:30px;font-size:12px" data-action="shares-clear">Очистить</button></div>${body}</div></div></div></div>`;
  }

  const RECOVERY_DAYS = { "Грудь": 3, "Спина": 3, "Ноги": 3, "Плечи": 2, "Бицепс": 2, "Трицепс": 2, "Предплечье": 1.5, "Пресс": 1.5 };
  const volumeFactor = (sets) => (sets >= 10 ? 4 / 3 : sets >= 5 ? 1 : 0.75);

  function muscleRecoveryData() {
    const now = new Date(todayISO() + "T12:00:00").getTime();
    const monthPrefix = monthKey(todayISO());
    const out = {};
    for (const g of GROUPS) {
      out[g] = { name: g, lastDate: "", sets: 0, full: 0, days: 999, pct: 100, color: "var(--up)", status: "Готова к нагрузке", tonnage: 0 };
    }
    for (const h of state.history) {
      const hTs = new Date(h.date + "T12:00:00").getTime();
      const diffDays = Math.max(0, Math.round((now - hTs) / 864e5));
      for (const it of workoutItems(h)) {
        const load = loadOf(it), month = h.date.startsWith(monthPrefix);
        for (const [m, share] of Object.entries(load.groups)) {
          if (!out[m]) continue;
          // доли 25% идут в тоннаж, но не сбрасывают восстановление
          if (share >= 0.5) {
            if (diffDays < out[m].days) { out[m].days = diffDays; out[m].lastDate = h.date; out[m].sets = 0; }
            if (diffDays === out[m].days) out[m].sets += it.sets.length * share;
          }
          if (month) out[m].tonnage += itemTonnage(it) * share;
        }
        if (month) for (const [k, v] of load.subs) {
          const sub = ((out[SUBS[k].g].subs ||= {})[k] ||= { sets: 0, tonnage: 0 });
          sub.sets += it.sets.length * v; sub.tonnage += itemTonnage(it) * v;
        }
        for (const [k, v] of load.subs) {
          if (v < 0.5) continue;
          const sub = ((out[SUBS[k].g].subs ||= {})[k] ||= { sets: 0, tonnage: 0 });
          if (!(sub.days <= diffDays)) { sub.days = diffDays; sub.last = 0; }
          if (diffDays === sub.days) sub.last += it.sets.length * v;
        }
      }
    }
    for (const g of GROUPS) {
      const d = out[g];
      if (!d.lastDate) {
        d.pct = 100; d.color = "#6f9975"; d.status = "Не нагружалась";
      } else {
        d.full = RECOVERY_DAYS[g] * volumeFactor(d.sets);
        d.pct = Math.min(100, Math.round(15 + 85 * d.days / d.full));
        d.color = d.pct < 50 ? "#d97268" : d.pct < 100 ? "#d9a452" : "#6f9975";
        d.status = d.pct < 50 ? "Восстанавливается" : d.pct < 100 ? "Почти готова" : "Готова к нагрузке";
      }
    }
    return out;
  }

  const MANNEQUIN_FRONT = "data:image/webp;base64,UklGRh6gAABXRUJQVlA4WAoAAAAQAAAAHQIAnwUAQUxQSAg+AAAB70cmDGH6V+eOiAx1ppY4DNu2DWPp/6/rpN0uiIgJSCXm0lwzT6rZC9yoHykYxyjkVM7MgGqWNuoRapYA6gNwiAo4Q1FldtwBZlZAgxU8IeOUhKWA5FSQKJFuZ6+iAlqwHlQroIjKUtwSFdR0/ptk4TjJnHEBJDxWozfyQ12IXCo11YrXQAsF2NYWt82W2R6HwSAIKmgOMycKc6IpM3OrdcZauczcmjZQkpkLYTaUTB0zhpk5fxmtndn3tuCI/suCbLttm330UHbad8ACEBcuY2n6/7eNG7mckXG9pRDuNhQNRHBpa0T3IrjylroWnaPfwfqf9l9t6h7TQ43bKRm6LdwblM1gCS6jWbrbYOqprQczfgM8pS7+v98XXzAtov8eIEmyJEmSLHKI8qr+txdUhBuziKiqqJZbgj9s294pzbZtUux3vGMQTcECYwggxGDvoBJBdESxIo4F0zuXxltmMDKDyVUwvSEYNKJXpDgU8XKJQbz0MmDHAbwYhgiWgII99svr90+aM+dRzpO5W0T/JdDWmrfNU1anOUt31h/XQkgC5Eg+ksFRrf77Pwpe+pDQQYN/lQaFhui9PAi08496+c8bS3bvK6/4VSrft7tk459fjvJv19bHt1vYuLlLP9l2/KbmQrp5fNsnS+MiR4X1s/hQzjRDTsjd9v1Zza10znEkf0N2vHOGiWxWu9NTKVqwKj1Ou5Vm7e2utErR4lWZ5rK3Z5j/ktgy4aUqi13Sld5XDrVeeLHqE5d2IfdVg/By1cXNuZZVXZb+8koDVfxMMKWunRNXJ7RR5z1zLuFT8DPFQjtV+GQvMl0yx3NeaKmOfrjgWib1erJQaK1K3X15/DsXfHhUaK9OqyNJ1NddKrRZqRMpNFI9LbRamZMJNDFVaLiyptAnzhTCwNjuPCaE1jf63gyMbXKxphkYW0yJpnkubu2MpZrmubgFmio1jcxtMmGN9puuaoRSJluttQEpdo1WSh3N1TkkX/ykUUsrQ4jS++O7Gr30RhBPXmvSCLI/ypclA4o0kqn6gctY2l+mifjmRpIuzf1Go5q+GEuRRWfIIt5sR5Be6zW6VC0iiLGRMCKRn4u/fbI0ytQtoUd8A2lEbHtydE/XaFNmZ+cURTtxhIscSRp10qzU6JpJnkpu3vUtJo9wUiNkN308JmYMrqBP1QxmjDpCHyEzY6KDAVQ/Ysw9xwCrbcRI1BigZDQx0jhgv4OYjqGyOUAoxJysuJ0FUiy0+PQvIFD0m40It8RQWjZPYWDYWMaviwsMJK3GkiRRYiANmgp2gYEsbCj4IxCM2w2FfgGCPGoomMVSA2+43KCVLDcI0uUGYbbcoD1ebhDl//ef/wnXmaBg0mkmdKcomHabCb0ZCma9hpKfOUfBPG4q+ZkoKAfNhNUaG+kZSvQv5oPsvox4qYUPDtzDSN/IeRojKTOCDl1W3eAE8UoQG54/rrHCvmcsXJj1D42ZdOj1AVQc2snT2EnnPwgmwtKr/CDOvdKBhztvf6VxlCoX0cB/O0uIVy6joY1lD0+kBNBwT4jveWKtjYdzFXliS7CxYXuosSE/rDVa/+ZohdsazMud2T0LvRaG7uOJbDMvPcJ4FnpL9i3mCZmYnug8DFYamHhSWCTiQqsYB0coTDyB7xaGOEjF4KNNDFExgQkGht7dTsX9MPU2fsjrJjFRVn5I8KVCbD0/Mjg2xvzBTt1uNsZouepeeBzsO537IzM4JTIM3cfM+3Y29MjmhTQrO+PJ8TjYsx59jBNKp/Hhkc844Z02jAxk6ygffDtLIkTHlBtccEq5mpO+P9ZxgdpHIqVHur/yQCovjyA/dr3r3g0uCZbS+cyaZvp1qyZLzNQTy48TJ3cqO09k+wZtCy3XzuBn8oAsNwlT7GDo6Tnz6XJCvlIiqF5qIUtyP4kh/YvI9kJ3p8RRWaiS0Zskc5uIEiWRZBhR7cXK6SzpkU2TdKvEUplp4iZq0iyqKVIzhyc9MkkqDFgknmoxxSJihaqZsyjkyIss7u8UUTKaKsZWcnxpo8p4O0HPF6kS9C05npao0i2LXJ1Mtib9JYkaH7RjawKKqmhR/1fmJ8BQeCJ91V9iq+IbKNHgIGzOCLNobymaRQtaW8Z2tLaU7QhtKdNrAxVWBEic1ZKzNNhzq0SaICLVrbJsEmuVSoMYiTaLLvJhXDTvgxevnsybMZV8GDXP+0MTFEXyZsh+rpypYHq4KPlhrf5r9d//OSgIZ+5sZ8+GLvywg56NejRjKj0bdfAmOfmov0v8Yx4/0zKIf8zj7D4tgvjHPN53B2teoNIRv4e0rEICtpBxs/VhziTScT1+7UjGhJdqdNLLPnx5eI1GiPJ5fJlXS8vPDrruwR20WSNF481spcBgouYEtKcvWXfuryRoiBJTYkoJGrF1I1OxhJSQdB5rHlOZlZBMG268mqbMSoimkuhQgrQ3lmpk05nsh4PZEWymHRSa47kP9WBGn4Sca+Q9QVox4xJW9Fu84TQLPpU+ZaOkVXZkYg4XHlYc89wcyIaesWl7bmp8pKblDioOB/rMz6jVmEkNqsOfjQQNObrDRIKGTN0JYOEVW3dW3BKg/PeYS7ttyQa9yt/jMDlsSj62oL2I3gMcW1DFPvIJSNjQqLGaGlT6yEdvSLa55CcDi0c+ajyusDbXnPTl88hHzccVltUjHx/Flcaynxp+lt22JXLOqLR9dR1XWM/Ena6zMn71cTwUd8LX1Gg/Jw/FnQHLdmnAqcl6x+1HLSuCHsS6Jusdd4xds/e2JjIxLblVZU1ExiW3Ux5RtNLfeiHJVPXZ9I6qRc9fj/7qaB21BKsUnSY703cLfa0bWeHqdJhzi1oidLhsquRh+NC3G4U+13fGdirElDxN2qnSHKxAzX7s1CSeruUkKE7N3xBzpSb3dFppav4GvpgruNmPRu366KcmF4iOm2uDdn18Y63idZjrzvWJCXhQFXgwIMaU49RUI9Vv/+i1ib7S54Eno177eLtTU5N0qzrfGivzB/pOfPWjbf+8rSlNcubI+gxw6GFIya++palQctgk/PSnFmXeU0NVeZ4u06NjvcFsa9JUKzl/OTruqwr1b9Xl6Fh69X97sVD/lpfrfwMSNjCgg6gP1/+qZWsfDF2f5TXlt0c5nog7naZ//mu34TwTd0JTf6Usop535j8mj7NrQk3TibWxHeVwdk2oa6q0BNfB6ZpQ2XQj6wb4p2tCddMTd4A/XRPqm56JkZ+uCYjr2J3AT9cEyhvsAxSB8wb6C+kN8hfWG+AvtDe4X3hvYL8Q36B+GRjbZDjeyDilGBP1u/ENoykdG6nbzfYgTQdbX1VAX1nB3OmRuE/rNZCmoW9BqQC/KmN5U0/8UMBfGY9zptj85FH8nZjPGHMKBQG1vg9f9WU8ggFnnmPrIz5zngKabQhXjxULDtz9C091N7vECRaqKdmbI5bW0UBrWN6ZofOXZbkgouxGhoLV1cQELSeInVI/EP4JWMJzu9x5nAvaN/2YsTj/W0GGJl5kcaNyBB31V39OWj99V/Dh/OuchF2miRBayWA26KwKRtxawUfViBJKaH8L5WOALzhx5VUu+nhJJ4WW7cMDt+xmhWMaF2GEoqWsTJxSNxip7U6eto8VWIAjMwB7GTE0EwO4BDNyfOn3FJVGDWcsEyPOQswfZkI+a1j8YZOHHA4DC6NkZFz8YVngAYqEVXwTAAFFOjPd8gABRbI74dvxgEUqRBMq8IBFokw3HsQDFmlUKYIftRNJj58SQS4spH3ushBUlraEDA6L9O38VDxgkdyfbTVFNDPhEHFzZF1XuuEl58g2P7qDCceRPVSHOb5HOkkOjyTKokaS1BHtxPCylwWE6qvVPT2yICSxcPMOK6JJUSBJxpXTpHkxScbyRMsg2dfDiGKeVEVTZPBXyJHhMCREFBIlsyvJ88uEKMW+JEfHukGRBssNsnC5wbi93CCP/u8//xNu3F52xJUsIWPSlhvxrO3xciMWPsyWG3k0QbrcyMFrJcuN/F1vuNzI/V8xDapuSHOrzq5nUTP5o8ZUr6zJjQpTZ+31HpQMUmetOY/nDFJnbX3vzZpSUIneE6JG0mkDA8n2glvAkd0hVAnL50iJ3rNBtpdngzSdZ4NEzwbn4jwb1EV5NrCH6ejKWTgSrvNoyGjro3UejfKdS4t0no2y4VRd202vpN52MDRGcORsAt3BOyWpNvSiOvCvLGmIbwNZGV2/x0nd0cCTagPNc++dqEohaaA4U7bqyRsoTs/gX8kbKG40DP7VJbiS48uAgeJGwpDF7ZVk0az0DRQ3EoYsbk6CTg0ee47Z1XTRkqnZv8bXuwGkTogrwjQnkH02T2eXUH224XB2iclDGW1tdzIuVVRxpiqaZuPKhkMPD34qa7K6tbHMSK6pgxMyuoQ19nFtKzOS6+rApiiCtrJQ7tKBpOHwE+4OxjAYDr8siCszmW7ojIuWFks2c3YGUXk1Z/DW0kKl+UvjoqVl2LfM0SxEXsAGzLW00GjCzsBoaVEEd2WmKb+nagQgJOX3xsHoYWRBnrJgkvJ7w2DUUuZs9pQPomtGjhHQoXbwVmND6HZjQ1h+q/9a/ff//uPpoLFsc3r65rJGzwS7V88K7dm5c8/QWat3ex648un4+3W/SfeP//Syp4GP7tGnccBHqGiC07EsHH5PMycLMJ1vNg1wOpatL7vwgpY4g8gg/gY4HcvCIBd6Ht6IyJkGsNOx3Fn4RfYXhTvRGGcDZnv05jHUGrq731s0pJel15BFz6y5CM4YPYKKeHTixS5EcfnTCb/zuncY8lwtOON7SWWxhXZ/JPh6se0j1diMDcjYiqeFdpg1dG33Om73U05DM66o8XY8LbSjrKF7cokLJ6gtDGMSQ95xuUFZQzfdhdcY5YstKmPPXLcsRC20YxyLrtyVHEFggSLYQoj910XiQxyL7oe3lMUWGZse+6Hm3ipC768+yTVvUqKVwKRHK/psah4BHIuuOvFhF8/K42wlsIQQvYjr1Ca+sejqXnd5eFZev6wCVlSij/djEcPT72+kuB5yywGFKmOBaWQtezJ8Cxo5oTsxZHutVWGstx1agUaGj06/P/uCW8Ea+0ZhbKj034FHhg9Ov891L5D8z59TF/tLu2fjkeFj0+9vuuneVGCBwthum8aHDF+2iLzH3djkJSuM3cdvMWLfhWgDak07N5nqUBebsWc34bHvAtkMthyx7lsFqi72poeh0SV+82b3SA58Wfeo+xbFqovVx4Hf8mbfhQWL2+tKY42w1e3jTdZ8RPLLp+L2um+OulibbmbN9fgZ9WR+XkzqYqn+1FrOfESyIildWCiCqU5l8XLBZxNp64F1XMPURorAf5u6eMjx1i3S1gOr0D8qhorg/jR1sVN/TDlpH5FUaKc7/MUM7FAru+gxbR/6nC0fkQKwCMeyu4vpxn2XnKkR8p3ywiWufERKaKbkfvKDkn43s4eQZlvKEHlbAWnZaXff0IlJsxuUJToeD/wFkY9IkJad1jhdlMAvV8qNhQgSjcXW4vG2AtKy0/YKU9M3qYvfNT0zEHlbgWjFeht7yMhBB22W3PxGhryt8MlCqA6lHuoD9vHk/I589ON4VqxXNVlgcQGnqAsFSmhmR07rvZaggw8z6vlEXxhhgI0dOa2hmuCPiV++dDGLFJazI6dNIfkr1uJEZvqCloDfFDSlwngOz+VkaL/C1Ce9jYycllq21hagMk462GoDfJiR0ybTFAte/UqNqyyKAn6TOSkV1upjRDsHQ8wksX1zaMhpyWXstwfKyURQnYlPJo2EnJacUPCT9lIyL1Zp0mSME5GclhGnwJcpjWnCpur3GNsRnYHZfBTttMwT3xR8vaosVZ82l08wnb3dbDgF7owWzjbGKZFrLfSyFA8N8Ww4BX48QjhbGP8JrUWi4lo0RIU88E6Bk+2vZmO/PikHiv+CrTZw4RR482yA18pcjebtxpUThkmAncKFU+C3XhZfm/zZ+mTW08xWPWzRDmUHDL1dgOgdYDKyDn21UIpax6sAOqFBiNqS6XHnaAQwgFgTHiaIDqx4mXp8IpEABtBq/ufOqxCd3/GybIE05AEMoKlzfAFCWmxpWfKEVzbyAAbQrK9wbq6MHMhROwiYvgR7gxQk6zpdWqgwcQwybpZ7xsCTTeTj+9Wb1ab3p32ZCiYenAJfrS6GQox87ctU2NKXhfHO+/gBZTEyxKqfmktdDNT75InyuvT+9P/5MEO594PuHVVhHusnqxsH7v28pSy8cb1+dgYx4N7P+fnKwv6GC1A61Uk9v3ZymlK+QVnHi3p+rX5yG+ZhzcKASWO1UTp1fNqgcoySHvJSjiNh6mJymwWwpK+6afQlpN8GqwsjH8By4Ix+dyXjP9WFog9gKYFDT70za1IZYw4NgGVIJi3tUR3njTIBwHcME0anOrVHhDmiZAKA7xhTaxFq1GqPJj08EgZa4ll9NtF3qnNaHQMjc9eZ8LIc1sRb5OtqmDkY1b/ulJflsIYdoE7XTHx5NTmZCap3gkheX+FD+7W8CchMUF7QrcCHch2wdiqQmaDoUD2N3/hWdCj3EDbBNH1kazS72wGRDnQ/F7r9x1u/hCNYYWpoznr6uxAx7erWOA6E/YyUancrnsbvsAPofi5085UXCKZOK1LpFyjnsW4FbIXquLxv9YeTlgPVClhrvOqEjmXkqw9FX1jVCpgjUnVCx1L09aexjHzNCtjR0crjqoPR/+O+6GtWwA4Ok1DoWPT7G2biPxdWbEJI5QkdS9JyITOQrqWpz8dWgKE8oWNJAxcSJelamjPqGeAwOw3PsJCupWnV6HPJE+ws8mrRRcK1NPU2xChKL9rTLoCwClslBgc64N5nxv8bU0lY0mJCqzgBsNekxv87iE/SorfJjAeGAnDPB/VKOUAQCm70np+FQyNAGkur2ceOEwmbriTQhLDhFPUJkeXTlwMgaan17GsmqM/Z//CHzwEgDdTmltdEKFCwi46eo58sVFuXomiYF/qT0l9F/gCQresVZvpfckuO/jo0BgSiwrD2WP+36wGb9FdtJARUhWFRrv+t3pCv9dcPU+g3aTftahV4MnogNC1wp2cA6DsjLEXQKg7HQDQtcD89D6DvTLYUoTcTJ09jlDDDuwD6zmRLEeK5emurR4Y+Rz1Bv5qRre7niXpbfFEjROnDmcnW5rHqQ2ouexmj5PKm1RGtzeOP1EeV9MjS63k8pt80gqnqLwb15biGFYE0j8cWorV5jP5A73HlIM3x4KKLJHUHvKH+JJGxeq3Yl3xzbmmg8gI+24zSagkoCybfFGQWqhT/4n1QWi0B+0LJNyM7bqs0DmSYVktA+SDy+s55pNF0rJoJ00QZVAxmUbMkyvUX1AnLB8mgcimgSLAK3ScDDt6Iq+AyGVAxAVe+xTJgeziuumbKgLxuuNIlyYAEX2BF2yWALAGr+1r+qZyBLF18A/t4TNDqtYF9nBK0dAnN4HHYvQSnmdYNsIHHZvUSoGZpOBk8VgkpZcEwRg4qhL5ZmEP2K1R0qPU21kky12Ori3T3SySFdZxYTdt8EtQ4j9GDvlGYkQ6VGrUY77X0oG9Qatw5pRrj9fgGctA3RjdRrcZ4vdcGctA3ZPl9ZtG/wPOEZmqQN4L70W/kTCqkx07UIG9A+9NlqjUIqMnUIG/Gclilag0grMFBDPKOO0Q75fxRw0G9DOQZl/eeab5BtdClEIO8wzBTTijX0PQaqmlB3tmgibXKNTS93mtpQd5RqTC71D8QmJyWFOQ9pBt5WNZSOFh34UhB3rvCEZKmeTGwq4GUIO+Z5dhKTdYxLIDdUIK8V6fRTklTYwDe8EqlHbHcZSw62A2vpFsRi/DZpgfesIoLsgifHQbgDR2oO1aYcFbmcasE3jBKbHvMIny2BQB7V8wn9UtAy+G4OQHaM2s2Uf29msOxuo3TZoCNSxocupvDMYpF9CZzieqPWw7Ha71BiaknAoItcDkcVxtACdxOBARb5FJtTQGl/SdEIO2+ukntRuP7D0SA32oj1VY1k9POPE0Dzc8zqrBL43tEOQ00L3xfBi+N7yc20UDxs5+KXhrfy6+RQPGzbTV6aXwPzeeOBoeGUm3F7OySWf9gDtUfv1RbHQbo+ROIAIpbdaEAmCF+l1XX8aP32ZKKYIb4T+fgR+/znBoIM8RPOI0evU3+cGOYIX7v9ehR+2xNB2Juw6EVW7liRQCIqaM7DOAxeMGO2sbkOJFY+QjgG+RobWqQyYPE8qMF3/BEFI4LKtcRA7/hiMrpCLyPot+6vTbgRulbfJ94JJdbaMJZhnB7Pz9MJJdbaGAhP1TP9n5+mFAut9AUfkgye1vINiiXW+icM+zghHJpRNZFgTNoNzdU2qFMtuPiQvhzpjidG9KsWC74GQuC+ZPjAjO4wExpOc8PnJACxChtWaGCZibOr7ayQmx7NFNaNsPj/w0n1C/BIaVlIDs98fw5tOhsG52MZybOgQVoUdlyPp94QDNxTkaLynYVmrMBzcR5qoMNogBNabl8EIqgdGJF5WEqCd6KaEpkVqyobLFne8woM+qZwK2NZLoYxS+fB2pms0Jn4YEUCy2MrSwQLSFq0hHBODsH7FwIqWlXBEE7OWBrJKSJuM16IuiWxQEfdgQjETcsu0Rm5oBlmCbiVg6kbEULfapnaSURN07P04NvLn1SLFpJxI3U8/SwCiUqt2/HsnqeHub+qJ39Dq0k+cPqeXoYtk87JaO1kogbq+fpoWe2RDRuwIzh9Tw9rJSIws3b8Ya8nqeH6XPlyBr5H1/C63l68BsJROFb+iAl9jw9WIEolAPCjNgdpt0uVaNoZnU3EMtWIY3OROG2D0U5sWzsV4s0m7ZkND/WjleLNJt2tY0f/rPVBsJJs2lVP354u9UGwkmzaWWJHytGWiCcrXaL3NClzjqbx8JUvRQLutSptOVAmE2rSOjSp9JaWT8f9zs4cvC0pJ9B3rD6g8ijoeskOMmz0pZrVfRFdSRrtQ3aBJ+nXZUfKThGVEeyVD9oE3ye9VRug+HQk/TWw4xtBJ8Buc4KTTJhUoTbPFX5hkBSkicBZyc/J1chUoSLC5WbiekGd+HTeWcgUoQblBo3ItSaCsonQZwe0wwshCf7blVu6eGcGkzUz8BDYBGaDJo/Unnsmtz4rqm9VDQZtH6hUWWxpqPCpseU28CSQTOuVBY2xt0HtLtsk+qQZNC8oUqVxYnNSkBUF9Sa6m51J40qi8kD8KfjzDN7kQTuJkidqSw1NS86iUzwuP22Iwn6T5hpVFlkhFc9lFc2koAhtceuBGay5kWn8oIjDUmwoaLc1fb5sDUvOo1iRaLQQGXhwB6OSClGhzkWOsWvGrEmAglhiBTqdFjFJom6LN6aCe6h8HDdKhiv87Awu8jgyuHgXBweRX6M13lYuECOjEKikZaIpxIQxus8LLpeJEga8PjgPkxSFoBbWhZdEvkOEilcro8av3ySMj0xoQMi/woSCX7FCDV++SQVC/kngopEEoGk9K8pTo1fPkm7V2Ww5CwSKZw3VHeVN6EC4tWL0udrNGH7M+pO5u6NB9FxdFMECafFhu0PS8a25QXVkcEBOb0E/beIDdsfHqHYlgCVk8GpsuDvT7qKKGx/ttrPCBI0Mjh02/Bniq06n4qpsmRpOBYZHLht+EPzBO8iUVW0XvMwkob4sG3D9/lQdJVyVI001M7D0Ygntm341/3XWdHNUeBq4GVzkPMCwPB+Mm/5PHBceFM2uBqHOi53gK7fQdHRKe8HKrlf5RDfDBayhuVKFmNTlaJkfBhIKe3Ur38CEAlja3ZwbxyshLZkiOPPAjYI8XdNI49WNhtWQssQLXA5jqhSDQR8jVL+LRJUQkvRYwXYa8F1tQYDwkYp03sriIQW2ygpgLW3AQTCRilPJSiIhBbbCEtAqb8fAQJjo5TZfcF6vyWJW1DFaMYWIDA2Snl6oXr0fotuZEegmvkCAmX2ZX0v5ej9loNRYQkshAJl9qXRiKT3Wy5rDy1uRkm/0LTYn/aY2eMp2SNTgwJn9qUhHlNvMCRO48FQAwbS7Mtab0S9wZA4jQeLBgbS7Eu1AaY3GJr4fiBE07NwYM2+pChGbzD0w9lvcMCBNfuyVY+nNxgOBxAyaXBgzb44DHh6g6FwACHfHEDQZl9MoKebPJ/JNLFOfsjxheyPgs9kGitkB5poccYCzup1FCXTkOks4+AwvIIxK2A/WHwm0xgckMfdeLHp4abHNz6TaUygx93uo+bffIjYg8DadwvocTfiIhcziMoRUQ4Pmc4yUhGT3w9C5YhTh8esQVLgj5fGODQqR5xMmI5MZxkn4xAX5v/lASwqR5xMmI5OZxlpD+ClyB9S5YjJonbj7dDfO3g5OFqsyhGvGFuhv3fwUhPRNsCqQX/vIGZCmwB/GzQT8PLG9cxCZwwd3rheLvsbTYAH0uAHzkgw1zUB/IvgtSPlMusxC50xdJh05CYvzO9sAkTUYP4fdqeuI+ukJNFwN+mxCQgQnLywIyWJhrtJj409hpl4rqcXgr0ZshPAiD1XYsQhzHvHQamnF4LxHNsJYESeKzH0AOa9o1XUkdxBCe4EMH6EO1di6H7Ee0d/pKibwRbeCWDEkytB5zhyHosuPniowiKY6E4A47XPwM6VGFOJeO9oFIXl9gt4f0e1P/ghnFwJOseRO6IjkBO/4iKYyD5SqAM48bZmOseRx66SHIF8fE1NJLyCk3xwBE+uhMhK0Vjzu0Eq4IQ57m9gjoQvBwAv5op9BVaKRpvfDbOKT5jjN/ccTgckSAHKGPEcc67E4mYEJ4zkW3e6jED+6B+dMMdzbvneR846txBmACXQ3gxyroR3hru7Edj8bpRXo0ecqRxhtUbCSxQmu1PIuRLRVe7vRgQdWrnjmWvPWI4Y+UrjBiSaGp0J5NiBJAG7EUGHVs748MEzlyOKPmTyCOJLIygLKmI3IubQyhlJUIEcYXgFKAt67iUI6WIWOuNIFXLE0KMWADPT856CkC6O264oB1XIEYnPPIMrRJwpf6vhaI8r0COqmFDq3iq3CDczfe9IEOliFrpSP2a9KgY6ziOiEbGLeL89iHQxDVwpp9NuFYOkn9qkFZCiv8a5MNLFpOXKdZl0qphgQRHTCogq19YnYaSLQ8+VY5tHVUzOohzQCogqlxWoisohZ/UH86iSCBFLKxCqXBcXwXzJ37zzDDZ/yAX3ffAvaPi8Y3ahoN5F4KbFzQt/7IJP/exf0PBpp1uWC0o+IPzuC+6adFwxWEyLvmZVxUUZuz0DXASw40mfLLcR0xr4uq6qzji7C+JyF4HstNbY6C5iwvO7zU/VMba6kCV2Ecg+a32yID41KS5oPKs6FleyxC7ifn/XcJv9Q8SEBfrwSEXFgcpij3YV97u7htscHCYmpNh1UYrOtDpB553ckP1ud5UPuKkcIyaHdWGBADoTRjGLyhIPO+h2JKIAN85JguIW+I6QOsiE0jVT1HfYmEp3IxEFubm4SFDcAjf0EFEHmVD6Fro4AXIK1hywBQBHMHG1ICMzdg0WUQeZUAK+ddEoW8FaR8nQEUws7i8mE1ceJqIOMqH4/01UHf7V4JGICiwEmHZw407d48dlgIg2ZQjl0Y33MgbbCDG379n04O0B5YW4enT7+7vTn1Y+IKJNGUr/bT/dQ5N1rKu82ALfV+3cJvGz29wjf7r8u38zVISBY5QyavO/f5cve7talyIPQT/Xw753q+1/V4UoEb8ziWndzQ4TY+AYp+7fmvKbv915FLtqd1/Hldfd6yMfQ6RHSqe7Gn7KFz7aVnX+1qUDfx4qpJdTUtF1HffmFzsOVlbsyFo5pbOr5s671zW1CUekR3a4HDqeTk89u+D1F6O6ienlFCSYa3D/R9Do8OGBLsu5Oi4pF9PLNfTxSOkC8Jn1LkhBUj8LgA5OrkLSQ35fd60KOWYOASbMGGPWk/+hJmfF07//tdwXg0Bpj0FSLwuADkj4+rT7jr5isg2ipfCd2OAOYEQ5SOpjMvyPD5n1ToEAI0vysZ3zij9se2/yg3KjJibD33nKOxv3nKJ5ziveLoiVGzUxGf55xdfonvOK/1rzsEJT9N3Q6wvS57yizV+hWRg3jPo76XNe8e8DpUY9LCxr1kmBjnpitGjo8GhJMG5DJGk54a27SPeI+q2iXNKRBFkIUQxKAyesQRsw7xRRuX9JkAYQheQsdEGPzeL8N+ojfOzpqtBMDpCwf1is7gGav6cTS6cUrSn1j3yGZnKAhP1G85LnauE346uEfdQopLNQdsuLzAF6KHjeo7XwDy84L8zO/kfF02HVNSRz4zNugesIuH8bsh6mTiwGMYU8XQjXzO3cBrc4fv+fseksuHqYuvP+YzDOS6YLuXs0njscGl/rr8HRaPH6RXn182d0MCnQYhfimcmzrAEqDjj3KBx/B21c9itXBeCeuJ82hLgJ8ICez/wevjdsbMQ/9UgFrDjoPjctHd0DeDDgpU+CiSvBOR4Mp9aDL5Ji98/Mg573wJEHEh8GE5MGsqUx+Z0N/bAZds4Uh5iEADEH3TkJYktl4kzzWV4DOt+SI09giufYY+HjG8hMumudXnP7liIpejPoeTTd0wlN2G2d3j7jtgX8cqI7xdgMK6C29m8im+zfHv3jVXdtSWadcRtizb2KwcJJorUkivl/cMHNkmfWycIzeH2Q81CmW0LZTQiXUzK/le799t/swzlpUEv4ulO0U2lCeXaNd5ztlrz2SATnJK1aor8bpVOlxnb0JkuuJqNgUJqu7TEW0LSvUBJDcaL1Or2AMogtaAoz5Dy53eUd9GSSS5HarnDKILa+K0ixgOQ8qyucRHIZYzuzooMbKEhCQGy5WyuB/h+09CrR2brr8fnr712X/KTFrVIkDUkIeK3+84bQGZJHdqb/6n3P5muql/Ug3iIVYoshDXR0s/a6MkuIkZxXL2te6yRcBpBAYecM67lCR7fkGN0Zhqy98bvfMYRpuct/3PpNATNewx9hp92yH++lXkQqxRT/5pfoXyD+uwZnvIbFju6xv9z4jUVKFGeZy4l/vfPLf/izYBhXn2HGa2yX2NEFf/Yrqfo/lgeRnOIx3iur+g7oCMsfwVw/4FYBBZibpbR670dUX7vUD42dNqYLlIvxMHOmN/bRo+syZvo4L44nD1iUWbFrx5Eg14lHFmVWrP8s5/RmKLNivV3O6U5hZsUazulMYGbF9gvKiXKYWbF+o2aPFZDnb/SUAxF5/ibPPBaR52/yzHoi8vycgzMr9sBJzsH553r9BOfgrEwbpJyDszJtK+EcnJVpvSHnAK1Ma5o8Bmh05bhNOEUfaHRlFtYp7THSyrSWxLsrCOQcTYs0ujJp1Qmo1AtXCwWJCz7vriCY1At3i4zZPMXnHeUCkXrhcoFCUU743RXEiICMc1Ore3TeXUFgqhfP+u5ONit5n7j8MNWLXU/KT18VnRSYLdJ3mAZD7FzdMiiBvsPsFzBi58jO0Rz51f30hRE7R3aOppXz01dFJ0Hq7hTpphQfPI0iboDrHM1iq8oWavNNlCNQaJG2X3zc5pvja0hbt56FfPOsj9RvSAO+2fWQ+g1J669wHZVmoPoNQ69uCTOsXrxFudcLlCDF6sUbW1V77YxpJVi9+HF21V47Y7whhlbnu1JalHg9bTiEdZsEumWpoFZJ5Z3zwrrFCmYF1CoB23Wzh8+rPMJS/bRKwHbszQiKsFTVaWr8qmNYr00t1LVKZJx2sF6bLryo3Ksb0KCEem0aVafcqxvQnXOo16YjDzOwugEpokorVmtlB+xR7tUN6Lp9qE3w99um3Ksb0MY+nPhQgf0HqfEaQHH9G1g338FMmKpoOXPLO+o37gKmSpvhLWdu1czQQ5qP3rxYJ2c2p2A7b5xClqIgSXP5MbDHDWV+C93TMljSnHMU7NZshR+le0oXyzp97g9Yt3XMfxtRzsyUNpc/jXVL2Dp8RJQGiS8NJztgt5NuQSNNfjDIfKaFx7oVfX0yaVIbJfNZWh7sNhYaymmqHI2UN5un0G6B44qrJPWj+sqbKEe7x4nBuRRZrZM3q3tws1JebKHHiZkSx0/gZqX0L6bH1n4ynxuih3izUt5V69WsxeDNSllyReUqZzoJ1mC3Vsr0UypXOdNJsAa7rUrGnCRYOVPXS2GX+PPUKIzQd45Wbkkk6GCYvhtt55Y1ir2Ma9l2MotXtmIv41p+WcyiL1HtZVzLzCwhu1V76YqaVscrA79X7WVcyy+PV4YeUO5lXMvCK6OPKvfSbmNsZZWoOuVe2m3G2VnFeF65l3aboJ2skqTeC4RptyxOeShdwZd2GzOn9CtU8IU6K6aOUUJ2KviiNdZ3i7q8STZLCJRJXR6OliBgcKjK03YuxIDeRq49a5g6y1YUvsdLWMm1Zw1To/2wIwhm1FNT84JZFnoZDF9rt/OpqXmhnHFENQ7fi7EsfKp5DdmvXloDePc218AsVqBIMJhYS0vw6Rjl0hrAu6fKIx8lpWNw0K+E1i8KlKztC8RX8fh1pCrTw+RjJL5bHSaRqkwPk5cx/74UPOuh5MIDSLjwJ5pGHEbJ7+tIg4N49nEnHZT8MqKCjz+qaMZgKHn84hUqHl/6ExsYNj4Q1Y+Rwdt03F/Adshg+E//mIFMTZAoGqGQDW5+EyLtsdq/UaUZyNRUg/vZmZF+Bx0672GIrO7pOY+MfDyMIgDWK3v/DkLoFwjn33Leo7zfQvX8EcT5txwh/haqZyGWpb3/z7zfQvW2S4RladdfY0++d5vghrAs7blHQVSEqOk5xED8dvCZ39OYQeNiwkcQvx1c+iSNGTQuJnyE8dvBYXUZNFxHxFsRo8KrqH/JycNgHPwvnmupf0m5SjuPBdCbaal/SblKO+sJoDvVoLKw8rAQZ0jamdCmsoh4p4lwhqRRTpvKgvCdZh4hxK7QQm/GAOWAF7pThLTHvN8vdDoThIQZ7/canihXMDNjgAt/mHaJJwsBLvwhj4gnDQDOZCULiSdpAXSh0oB4hh5AFypp1RvgEiAPIXShhh4vhBnGmRlb1rw/gFepP71IigtFmveH7yr1jw+IcaFI8/7wXaUeu0qMC6XB+6M8ZnFHjgulwftjPGaxHMhxoTR4f4zHLM5jOWqQAu+P8pjFWU8OCrw/ymMWTx5AyKTD+x1X6cS6HOQ7w5zHLKaBHJ+Bd7pThL5amPFOZ4LQVwtS+XAeO2AE+QzMg9BX84bMA9FXM40UK8pnIB6Ivpo/Ih6MvpptoMx6snwG3sHoq8Vz3sHoq/VmzZM8kuUzLDfoTJYbRHnzZNxebpCFzRCMOfXtcfMkacnKM26eDD1ZecZ8MsLyjHGHMafeJx53IHPqZTpZcXnGZCq3xeUZww7l5wupQqb9DXkjOnPp+Jq8EZ259Kwvb0RnLu168kZ05pIROKIzlYq+wBGdUQez+qhMJSuyKiORTh8UWZURdDjnO6CADud8Bxz7efTweTLXSMYjI3TGf5jDOdaKn4o5oOtukmn0NbHjUAB+B+7OBOi6m8zJgN+9vztFuu6maMB7/ujNkK67aeFObfYaxPfYDl+BeouWLQfsjAuDdOzQjh9qs7dCuseU+rngppcs02hPp2yPR/cQ2LEViz7ZY1l+cI9gTElg97C+YtB+Dqo6NTo6A67H0Lay6/dn4lM9/r4zll2/P/dWeSG4jN25G9aq1uV/A79nd96XjXUi5NQmLww9wO6cUeuL8clFzIy7w+/MDWtSahn+JCfSMP1w+2RLtLtTPwM9eptKy/AtWM/IeW6fXPR5dnesPHsrbXhxdzg+stTnq7MM38yzhpcVpZV0LLs7x8ZSYMkVVbaw0LeY5yVMIPY0xrgksezuVI4hwSmMMY1i2d2pncjzO7Mey+5O02yeNXDnMcvuzs2XCdAnB2UJD805NEkEiLSjrC1Bcw7NKgI8f0WZa0tYNZbfJN5V5doS+nwN48NE3qhxCc+Meg3j05h+eLHrcfLHLMtZ+mxBusQ9EPLHNq5b4bAgXeIe+MDgoNWTFHfW5exvoEZ6tiPPZcPRTgKz5DYLnUpiWhYeXqXEPh3HOJDaNsY1C8vIH3P91Y12qnDbMl0z0fYWROOvKLCU1q8YbU9jND6QAktpV/dgr1XCH4ld8zPHY1gOPQU1tIhaL7iABg0izjow/K01nvagBaYB6Hfxi/dvZyPiCPXarFoJx7drfqts6zYgzkvJElI9V9E4K/LmtEWvDtcvlM3mVN582OjV4Yy2meBinKWl4aPnHorcYYwzPN31GO7XSTlQkhkmPGoR2tkRtUoyw8iNWjx4WvTKzpToQ9xGLVrgq8Kzkl+wLY7XkGVgv2LlNsfrTxt68l8xelVaA3wlq0b4WhgpXvdiGsB+xYo+xWvmzELcuw1gKF5vax6pibOktZpumOFeuXuUS3+nxvA6n2c9PXGWrFbT7UxwdwwhLhhec3x3Kr3bELg7wTFuU9wxCyvdeeB3JZ3xHHaXQ/wRxZ1wGJSwO6TSLyjuooXF3V0ZI78DHxx3CGfooe6aUTnguLtASQt2x50sx51JSgPY3boa+TQ4w5jVrI19lR0HAjSE1nEbd5fQDA3OsHR3WHaH4dh1h8MMN1ZF8+kYcIY1ILuzgey6w1GuAdxdUcxCEsDsohkdDXNkmGkX9x5F5REJQHbRWgnPYHbRgpRnMLtoYdYUWVipCkBjZOQLfb0aI0V/ucHCLDkYessNktZygzRYbpCFyw3G7eUGefR//2nlwbjd6KA4u7s9Bg7FlSHCDDgUV5UJUuQwXJGqlTCDoaASJnIYroS5Yohh5HNQgZsXLAnV+4FDcfX+FUtLHs085oDtEngOHsWjBm0VGrROzNryyQMs70pI0sKsLZ9YZ3lXQoYeZm05DVjelRADWltOWiTvSkjRB60tDz0WZoUCWus0StwdhlVaK/bVUuHuMKzSnj4oVltW4e4wrNK+eRNobdmyvGttr1yN+dU6fZCJGfRJ32UYzK/WmzexvGttRvCrxfK+6pz3MOZrjvMe5mJfdQiZTZrhQmUhZCZ69xXyVRaClZbTB0HvTvjI52Km4qCvOR5SobKwG5f2ytWYdyf89EEu2CowX3Nc8qQGlYWFuDTQ1xxf16CykBuXVheDG3sZASkLuXFpW/ripn0sASkLuXFpJvyjsYtbysKvSusw4B+NXdRSFoJVWpue6SWc07LS+wbADXAIsGGuucuvSuugMGLNyZqGO24n3O4v/KZeBJjq0FDH/IXb/YW/8SYNf3Jxt57L7f7C76HhoYRVjWMNdOnzEnm/PQlinUocp6SPSdThGuYQaawxB2vdTH51uFwqC/GPCav8nl8dzqQjgsGBU37Prw7nMFBBvxWn/J4QHQ73HV4oRY2jI7Fdwj7OQ4ZqtN7+UBu16Iylg/datJ5CsRG1iPuulBTfgNXLMGqjFk06Qvisx+qhHBtRi8Dvhk2Lf8Tp3SC1UYs2Pa3ih1yEnlEyotIiP4BQS2+3saJfVT+DGGEH2liR88rXE8PrKyWOuhnyk221QoUj9rZdAo8Xjm9FJqFlRaUFPuJOpAOZhJYVlRb4iDujjyKT0LKr0h4cRtBhMmQSWnZV2v1DCDpbh0xCy65KWz6IHIMrkElo2VVp94Xy/cZQ3JHZsmCCIUOTpdDyotLiHq3rul/JUmjpVWkzu7J9cjVajrvInMT2ydVYDijuQHVVNNsnV+M85obeDPbxf9yc1vOo6qAvOZoX831yNU673LB+Ava9CvCco4RUDME1bnkq4ydXYxZyQyvBfTN7u/xpOsbcFzpuOfAbYdyOpDH3yXV47OFURURy6smw6/AcG0tVRCTH+2PX4flnBFURkRzvj12H5+Q0mnSnYrw/dhweOR/TxyxrlliGfiXpAbt1VFEuJkuCXofn5EyqiMmSoNfh2TOcJu2xmCwJeh2eTx+iSZgRkSWBrQ8mPy4gWzRFU5aE9iN0UxhAtmiKpiwJ7UfoJpXxoimzQtDjCO6QUEOTQqv8CN04J/FdNDXyGWL9Ndghof5IgELLEOcexR0SaklSaLUfoZuKwWwXTRVbHHHpk7BDQuO5e4WWo8dh2CGhvZkQhZag4AHUIaHdqawxCpkpaoc6JDTKZcWyMlPUDrXQGWYc/yKtZ+04aqEzSDn+RVqP/yxqobOVyDoYzqQWtbOwU8T++MAKTQ8DW+g0cu5in/SkWqEWOvtiPtUViE212t9Q/nq5LUVF1MPCFjqt+1JU9Kq0z/rahy6RUYqK2VSrXU+7uixjoR3MploZ2OryiXWmOHASdUjo2nEZxYaITbUa+erVZTnFhkgtamdxq8tDjylaCWy1wshJoeG0qN08BqAuu02hodfhmfVgq8sjnyv6BewC1tZpCg2/Ds+kg0Bddunu8Ovw5BECddnlZCy5cnhQ05sxMRlL2S0pdQ3abIk8YovNUxJAWg9zb5Utohw1US4jwYrVsmXjNgKY0O/xtOA4CxHgUL8nWMNPAwQ41O8J1vCTFgIc6vcEa/hDDwHu9HuGNXyzggBH+j1hDwv6fUN77C5Lgi8NH/P7htB9sLUkyM2WsBj0IdhaElxlS2B+36Avga0lwVW2BOb3DV7ZsLUkuMqWAP2+IQ22lgRX2RKgJ76QCFu6w1W2BOhmgMe1QJXuEObwgI7diXaClO5Q9jCgiTgOVbrDmMNTl7+xK5zhjzAT1wJRukPaw2ImEap0hzOHBzJpUKU7nDk8iPHKhjJPijOHBzH6EnkO2QCCjCXEhOyWZw0rBBlLiAndp85EOWIGlbdpgBzPOm4vN8jC5QZpwDKTDmaSFstMu5gZeiwz62HGrLDMPIZM0aeZcoBBOYTUOaK37pBF7Dos7ArPjHwIjqUsdY5Ye+8wySlLnSPQ1x2AI6XeuJ5pHj4Pb5Tl/gbTvHI1ggjttswb+zgOanc0mX+41chBzTCu/21iVQskbUuy3CFWaRHd8iiuNVq5Sovkdmlx7e/IVVqQtFrMUAdapcU6qtzPNDuD+G35N2kxjX0c/VbDuY5nBau0GFejlTCXg4dVtzjv4Xodiw70yH95fuSlLFzn/jvRLchLWbiuG+JEtyAvZWG65hDUsLyT7/eb53plYMPyTt5uB55rHYINyzt5mz94rpMK5Q/SRPL2wvBcYxmICwuoW2ZZn/4f7JkdvUPcqtM69f9Qzwor+zHaFuHS7P8N2ANG+Sja1iTXqf+HejZ6zhjSzgrx7P9F1QFC/g3H9ewWXgR8h/TDPLvDFo3bv9JKqMYvD4536MpZ6hfMM3dumU/XtkKqMWlg2MfR/zlieHSHLulw7Ayi/TuY5ai0x3PhyOpG+/id5ai0J/IBy9KIW9DNclTawxs4LoeP5wueo9LSAC1KRjyDbgUwiXBfYeWZHTxHpcW1MPzboTMhOiot2snwkWWUEx2VFnEcLFeqG6Kj0qLrwSRamMm2wGUe1MMnD2BmQz+4LNNYfsOz/9f+E43thzmeT3Lgdo3pp7Gs4cfUw0nDtcOyhp8M6KccZkQMWAJskD4OYibLhpWEZkj/KDGz51adgazt10a1v8PyL6/kjI08B4KgOyX5l2ZzPlnAQWQAveJn1R/j/eL4murVgrt9wni/2N9QvY5tx0947bn1gcUuFo6fsNpDyjtVdzjB9RPC+8ViR3N3JBh+6r0ewQIZBLuzGssDEbL4FILFdQh2V0aabwFI/y0oFuYi2B1d8fSFx/0oXlu0xy6H3Q2a4/IV6JhxkMqCoIRqs9K+XQKOgVvILCZMsDY67rPx2Nwt5N27mBYiJ9Dd71zRDxlzqzUUvHE9cs64rwXmFOdNaIIaixxRugDeH+HIDo1gHW1ToOpewpEdHc07V03tFPcSjux4BO9olWpSzhO1TUPDyWnMo31nUBDC8oktP4TgNnbSFq4cBGdpiLj6HFUZLe9Xd0AyvZoEal1AtXwH1eluqBrSljlVGibskbTLhlVU2hKIbImc29yHtl4JGmlLkLJeyaT9+DLVz94KXFw1d1TVK5m0z/uQrUZzTMP10BJlYHopstGBGCWLq9/J8iUdFeHPDg0VhRPlcfU7WWVWgSc8aCzl69JsCWa+c0L2hE1zpP+P9ltxVCaXdUyB6ap5USs9MeOiXC4BpYekX1PKi1rp+d8ie1EncvATHphSqZAXtdIJuMar+W7uvC46BlLHGZmnFPGiVrrDCwdxjTTNB4PZqJy+xKaEl4bPj79dpaHiwycZ+YwO/fCS+t1C1zQh2+/z0lvokx8q393wDf9GtyBM85KGFyre7dk8hAvCNDPplValu4XlSu/aTTK4WOUuS6ODsyR47SZpwXgNfylT9UQJXrtJxjWp2/U/5pwqGb7K3od9r2zXDpoB2VK8dpPsma1s1x2byy/L8dpNciXKQTicxiqczDoAFmkOW+Zn3STYqUeGLIcAt28ORiqjJNivfr00hwDXhJF/L5MfVm6u3STRbpfwRw9Kr8rMRxhZ9zAkaLdL+PNOCjZOpP96m6vPcIqSjUnrbIQz2cNe0HYU0G6X8NFY+eGddhsbV833s/UZXouOc6tkaADGM1/eQkYmY62/zfsBGadS5TgZIISkNaEie5SOLx5DtqlZ1lOWmqzLa/Bw9vMRvNU9PYzqz2scfkREM0UYEq5te6Mvc2KDJESjady0/Oc/8rwtO4WCHUsH8ldckXoCC7fT5HoRQ95zdSuCUp0PWTSlpMdLhT8hucDBlW2j/r7Wf4IPfcy7vlzWCFmKoeGLEx/I1x7pR4wZR2AlLh/rGQ1c3oetwM86sm7xYzoJJ+8Jb2YcgLtMkPp6EKv753cvAX7sAxlvRsj7NV/cLXx54WUZXhly6z8GW3TUC5eHy36Q4UPeLITY4RewW21g0NcgnC98Uwk6mAp5/uOtuw/VnhNqNQ7DdUrG5QsXqxwp+fSFEGUwaqz30yMmxi39pKT2jrwu+r4iCwQe4tSWfPKH2WP9O6mH5Wv+k974pKTyVOv5ZueB7Ru//HLzrgaJXDCCRbpaY7lh1+Yvv9xYst9xpvXKjVuX60u/eCv6qXY6ZUkd/MNj4+fPmTzSv3unzj2fiV1pu1dR4Q+MX2yGha1zQR7XZFsZ+0zPzp26Pzk8amZ8wkuvJEwd0EWnVumpRRlVv6fXnD6Pc5FDkHnvPeQGVRmLntIpYPKOTsos2rVnV1FmUnR35nuPD1+2tqhsX3lF+b6y4p8/id46VUxdffsP6O8rBY2sh3yDQwcNHhQa/PMn0cOR/t9/2iZIVlA4IPBhAAAQwgOdASoeAqAFPmEukkakP6ioKHQ6k/AMCWlu/sAuX+zXvnfBUxxBUZ8uIJHm39u0fvHKiOadh//Jf2j90/KP9m/1H+P/k/mUzIP57/jdZt/4XMz6VniU3Lf9f/wP9Z+TnvL/Zcfrwn//nSv/Z77/n9/jeXd5L/if/v/l+U/tD/z/2vri49/Quzdlk65fajXU+letzQ/+g//+o59if9vFt//9gvxL/9ef10QJ0b/68BEp8cM4vh8gQXw/B+6TQQYUgKTbMy6q+ytAUm2Zmo+3WTh//nmp3TV5aJLN2YE8K/RyLPxmZqPu2O2zHjMzUfdsgz2IBSVuiWfULzcmXaLYIhUq68q8IULm5HfNtHIEmWrK/K0BSbZmaerSCz8Zmaj7tHM8LibXv6LggWbZ9Qqg6Sd6yybrNSltBmd4fiAMueDbNybimssg0EGFICk2NZqPu2QaCC4F5XunLSt8K9FmWydTm/z8NuDEvjhUYGkys+OQSQzHWwYUgKTbMzUSzi+HyBBd4zRifbk8u53zZIkecrwXHQ6EMzT7K0BSbZmaiWqUgKTbMzUd3hER910BsCW6IVyUytFPcn1Ko8P3srQFJtmZaUGX+Offdsg0EGFHC04JbXS4zivq+nXZpSj0PvKyn/SHit41H3bINA+4NZqPu2QaCC0rC52feQ00lVSovkYxIyuT+rTMQHTU9qOo6aCDCkBSacpKQsz2K4+f/eOrt+BQvUbJk4LjBoegBjYjVDPQ8A0rlQt3tXyToZmaj7tkF7Kredvb0jYLTT3AyffmKIYefE53tvJUqZDUQCFpCxoKHwpQcTBs+eVDEeiPRHoEbyPkCC+HwpTF0EP5pRFluOoATqqNRAlUIG2thnuq9Pom7x6I9EeiPRHojx8h+JSRmZqPu2QaB8b7aMrfyyDWmghsPU/1BcqqwYTbeffp7rSwN/6kPulSI+dFH3bINBBhLe7LINBBhSApM35fde/T7Ij7Uoi3ec2D8CeV/Zc/pg+hvBiXwjCdHKZWrcHGGZmo+7ZBoH1NuQIL4fH335+YQUD5UHwfEur2YtNuZfGcN0B6Fu/fDYOyZdBwtyYJFBbMoLJ+eDul2jm3KRT7QMjmeoD90mfoP9U9QH7oPwGVXpII/GsgI8+pJXBaFiH0qPLBYWCGNXqxADQzEXJvtcA3u6GhLhdnUvrsLkaFiTDVpqP6iBgl1sTrsvgqPyhvHoAcO/N31/xnbtnzyoUqsdxHlICkCuMSIetfBA2O+/ubgvyVMPtsbufcoTZV4TzvRSAvXeWp90h05Xqwkp5NMrdnbGG0row/qe6dHkBSMhWZlRpj4LeFawLLQPxml1PmvXQNslMxAmSpVLgLo3Og3lavLBPI/dnEjCPJ60Cr+dse9DKbhBn3a/+7uemukYX9ME19ZlQtSpf04lQgCVvW4D1bjeNV8IZYtNZ69JYUH50a5b5ZECmJPmGk+BL2SNYei+IoXPXtQYUXtPKm6t3DhXF7ENs69G35jJ1M/UP61pzaQDEWNN/85Ckn8Jvzg8T70uJ855EFN7tzoCm9/lxh8dCnwI9TTf/QTuhPxwwGt3Omo8KWDggHaGtjStgLmrUtokgQsmsToqwx6pgmr/bOe9WYvaGQr/+eKdVEY/W7ilDwQZsWpA2cdhsZD4KGaF0aJAwMKF3qAj+DpYj8sfo7a6QPwn+hO8IHRV491DhaUlEcoJ5aAY32zFS5Bv2eIvxcVG2FZm8NfCOCplW4/NqM7UvB9JtnnOZB+VnxrBVIflTHqcWcajJZ9A6OPeq+Lm06fvVX9QPN5w5ftvjzv//eLq/sy5IEZCSVvQGQnHFc/V7d2P/gcfjtL8Natedic5hbfyik6c0d1f5K8YumMzweJ3ZmEcdHaT1wqq/UWgByeaIOMfpw5X3XG07MrkJVnQDFIDj+xVLULrJoAr9SoIngqg5tx0cWWXJdDFyFEu/R9TF3AoF52DUv4/Z4pZpk+LzFBpHLFtQXo145P3lXtrLn54GuT/5O0CseDgGrvFTqyntREum72ohmM+JY8U9108Xc5ATCLYAgbVMmbpihTirKLRgjA0v5LwqtuvnUuPvaCM8cze0FbIOJxgL/sWdFf+LqAE3ygNOXnWS0ttNnmCkSNgaSEf3vj2hKCOmc8Mj06Wkoy/kSELlitGNWsfGQu+wfwzI3e2J/fZuiyXAT6DHOd543Ii0FO+I5Bhh4tn/ccd9gQJJnR20UNZCELhFHWTsek6Qr2FltQscg/HGadwv50sg5V/gGVrDTxyN4PHwErCVjwgoR1r9qeUXeyceayvxwIGSnj9lqC8bzNDMVc0wHzV/jecupAplVrxST5oU61XTorxgCdBpjhzJvwMCgsepRFzXp78f9pn+4dpT/ASaWhsX/ah5FXZzEyXhunEXYxpTdpwFPuseegn6WHBJSEJ0c+LyRPsq8uF8HzmF/ZPM1IjLctRtcrq+Q+/EG14Y6A5IXrORCW4If37qqSJx72XMoUh3Uq1duj/zNDryb9W1kz4nzhc8OGNP7o1slM4tLUaFY712vg/+xAkrRs9fOQzgYgVK62JhD739ifzHrUAp+lSECLsTjpK2D3PirJX3LKLtsWMrgDsX5Gq0JFsdfaGzF9tO1rRgVAyvYZm/9ph8vhyr9uPzWealkD88FGPNeMehj17/U8px/M04gQeCQo9t/Qp9RyORaynRnSLoO5VjMokiB4z8Hik7ZpRFdhmGeMG/l7pcmegq6Tg4vE0YjXweE7AXVUhiP0ubA6NICHNb7/qxOCwKT2DguJRF6KQCB8wvumia6ylq9QWpso0xn78LmJxrASk6qnlfG5PYFhQdfartoYc1PpRaf7Ykfk3TN7RU4KM0TqkFGOrNqEiDNk5ns+11ZMkya3wHQfJ9qJBRCLbLjX8CF6Tn7AzkWCdgDIRVi9K0q7FOn2G0Rdp4kmVif5gLERBg3lvGH/9kDFcOcJVGQbgxEP85DfLK6p6mpEycDGCbF0+8IB5lyCGFeew1JOOJXBM6o+6DBNYhJbM437fOEzJzvMzsgDLTWgjeQX0M6NbjYzmCjEa2/qDqjrNYrU7oFmN/GEX7tzCaoixaibUyk8DITCccbJo5e8MXKTvrN2r9mpAfXDlLoURzFM/6qZ3m4aozg0ZAfnO2W9N2PC8U+sE2mHnVFYuJkk4PGk1zRDwV2a5SlpUMh8+2njBe1WoT5uIUOuoub+HadJpm7YLQY6lNzXV//PqIhx3mrTvTA3SiaCvbNzFTd4vDz/0KiebNRr6+jaMLejKGgwP0XPTfpeu5SaecI3Nead7EugVLwL8jJw+i9ZKBZc44Rqb5eSmOBDlcLp8fZ0ZXwEadi5xYqoIt8zo9LfOALe1uBz8RK4h4FPfT8333R3DtNLMGWizGip0BNO5D7JRzHtR/wh+ENSPEuWGAdvDCI7Czl4V1JkaSUq4burcz8BK/sesn7X0FShePN+u4DfAg8zZoIuQci4Rj3RtiENGG7cJXwTr56Qb2O2/DlS2ewLFnqa98bNdwy3H8umkrW80eIZAH6VXeE7biMQp1qBrhHHMWCfq6FZ1m7XnqsQGAnkYtaogy0PNyN6M01hTKktA9NaPTAURsZ9rR2hmWM1ME9FGE+kpo71E4tiCd4ghQVFTZlKztTJxsjof4/fLDkkjESvlDvkwgvr/ZoPkvPXdYU/KfwP86YtYmXpF4QTlSd6lfkmh5oc9py3AJ0EtKp9m32lpwBv93dMxoGKKPywI2T/BqCG6XIQ4syTpzlgPjsZsD5jIsRM3f1nqAEjUgLp7x8yFGZ9ob+IAlihMJVUGUMi/7NFBwmXR/ONQhYXPHLzOStjy4atve6JgG1+mmKyS6eirezCV2pk4gOtxInn5cNwMhMWokX7q7VuCVuDpubX5Fh/GUfmac5NvBj42GT49Y30xkrlFYB8dUgk4yghGQdKc4m4kUnXkiSyDH1WQB2gVrl7zcnKhypYdfEAUSu2A3LclhW5HUauLIhwbNNdwEyAmoOhk74uF4y6AcVMk93lrFOTUNmehP+R/fKfWNU42uQ7nxnKFzukUl3OlSyYj3PCF3HCarUNsVD7/3esCO7D/jbqZbIanOSnZ6q1ZxcbZYeal9tUT99hf0R9MutIdZjlm5pkiQzAHjKQaPs/4bZtd4X4vRf23nErdAHghu/XlFy0F1Vz7A7xEbpW/zzh4DbO2KM/CxfsgzuPIvl5rklF94M9Zo0KqDN5LA7fyH1WC0EloZpW1nImXPdOVXZt4NLVVArHoiXNUzrf0MCgKWoxUb9H8vyjO2U6Tw5vAunXOjh9oDmxJQnscKnaQ5bJsGfaN8v5PNPRWKhhqjkro2DtggDu4VG6Opl+ROHJdKg19QDnbcU5vsWh5ncCTE1Uhgc/MjlRMWxxdH11Fgg5RVdXpA59I0PVPGBLjOgAMH8kWLHf4rv+aoigsuzmXMkw5B4aD2ao/QoQ4Mm6lNoggZt/XhP6hfECNsCS0vTZ5Lxo0CbP1ZIF39S3jlDw7zJGCxSe0aTd4abhxSevwcOPofdQbZtgVTTJ/7+nwkOK+GZ4KlALny3fYdhyYueCfWLKVuJ5Tw+eSp+lAc2EMTesvf9ReIwUYKEKsF4JqrJGc9kJifc6U/4PB8KLt6zBl4id4ibmqIUjhp4RTo/owCE9dpDcxWeAemiCmy6pjrz+4QABkUL+o8fE8XBO5K+fUK69uvK5z88LYd/J06IOWvpq6/uRjvubt94AXH0YOmA3jYlG0ZJgtjKdorbnR3OKSynv/AMNLu5cxs/l4Ri2gVDwM81BwE0RPcun5wFexi9FEzlwRi1pVVs2NEwP3JIsNgVe106lJKG2+ipZeGXgVNgYFMuvg4+tQkQa76bAPPEbPPjBc6qJmWw9VIQIeyT8xaBIK7s7ODVVeaprUNj0Idhbouyn6N55EtQaMoPObjxAH0o1P/BBhw0Gnl9Z3nPibkY1ajutr+XM8mVF3emN3TvYbl0jsCOH3+GrePUYHbbo1Q7/ALPZebqo9i8TjARCS99plFqpoowDLGY3mSXmiWyiy4KHZIC1xe/t6tyQoGe34J1iqdZEq2SwNJ6bXu49YztdtjqMiiDWvKKOVegCpikGFSf0FNr4Sy9oe99B4kVThHqX0nb4nq4vjPCEy9OtPrSjpuqtdXn7kAD/ZV5fFc+BdzWDAurY/Lgm0FHei80HT7Za5FPu/+1Tb17btID5y1cdntH+TgzdUj8IBT77mG/WwNn6oV/eM3WCBA5lha2c+XciMTy2a6U8984oVvXVBMXZRrZrRTpRn+SHpG0XSwDevE1QBy3BUNzx5nLmL17vrf4XJ1YYr9BQhLiREigq9Sc1AJZIHZ9PZII4st+dr3vMaTcJtKG7clRAT8uldosKMqUzrE44RZwMgYi9IollbbGuoy+4VV3EbLcUw0ekmRokbwsrtQqBsZNRQusoJ1JLza83jwgIe2y01cCT+jfx1XN+sPZq9egKQMz9dBtpjLqGqzsy19EFyTLbyMyQBLY2ZbVyz5XSLN1qfefrz0b2wQNxh9vAjJFHLV2j+/dPX589pBuKhEHCqKEOZvi9hYu1vbLS9sLESSLqDI/Onlch97FzKVWLGAznW/+eSxyqNoZ+387LWqtqbdEnTEsvmsuGE8uJlESy7Ijj+n1ax5Hs+uwBHzZSZv5mUAZ1qVlFIRKGXLjhJyQfdJsyxQ6+HM0Zopj49eeL72OWJylwXvwTBar0/6j2mNd3MB6zdu9azYIqlSXAcwEVY4r15uUOhHW1+9J91BVwQ/Y2H1Dc+Y2rhMw7/Ae1P8rB7MYqdQ0rhT7pFX82/j0mWJW625eLqZrhm+g/QpBxlX5iXkikQENtBhNhF7JgapB4NT0Fsw9HuDle7Fy5djhQFwj8KCCGnqFn5pouj487w3Vjz7p5OSZg2ic5mfR2JXIwP6BlMYfeuKGBH2L8Xxo8cPtmSsvWTxdlEO1Iza4bvKsXuWpDOc+OKPC2IhvFou6voTBWktfj0Hhz06I84dY9nRfEZIonO1EMUN/Yyy3Yiap8pskUiVoGPr0Gsydj0KvlqF69KBEp8Eprup982Tpv2cpgZQxksGR0RAoiUa6VWAqQa/lgGUG7YJm1Ky9/RfXmNAcKhL50qlUNEtNwn+94Au0RXlpdfgmtpCQ56flwCXGsTSgYLJ3rKWndiwPAs19/zByDoS1Sd6ZM2Jl7rKfEHXgowM5blxjBfJBY/zBgI4AynfK+R+4Y0jSguaeO4Pn26U7/p7HhZumcsGJ88tp3lDTiTedUHxA3ihe4l6U8Bz5ONzrk0rVROAiIqS9L1+Z0eCsonkEg+nPtLKkiam8hLj+9INqYBj8hUb63NfEGXY0Mu6z/ZwJ6tMYdCGQA+5v7v9Fqj5MwrJJukYZDXhGjIXpJs7mbFs5DmXMpT/imdbBCME1PzaJvWkhpmxOmNbx1ioWMX0gp44ARF9dT7NgCGE17Z9ub9seFJPg4kTPFMb9sVTCR/uuUr+DREWz0gq6wk3i/tgclJYfnJFXBiTU7EAq2T4HAuHTma15Mpyj7hEaRtpmWy83KGmNxXD65IhlCPmDwoMvFd9pNipFjvv0UWpgSJtlkLUD6H70baofH3V5HVoeNNO2if430mmXDAFyadymbDg+1iYD9+KsdPMdgmu1U4M4KnmParW3YnY7Joe63jAegaVibumNzq9wX9bbyezp9IkaERtz/EUQYwmRzKqSBCW+V60JtJsMjbQbHLa9wVYHrebIxzM4MXfIxPXUQxyPMiB+W5LNyDkSJruWwhQ3piT8i9AcMXv7JrOwrm0qwtEJPxPaYVOaM3Psq4sBzBCbINdqv5TbBgIsRLpZyIFI1odEityRDkJkaR7+8SH9GWPg5pbJZ3ieKLxqNE8ITb+3/n52PfV6DWhDyp3Vqh9AK6rO6qkS8g557rPe4O/C3YsX6t5KOZpvKwLnjx9pNFLSBgnDgnmIDEOtx5GAp/oMZx65y/qhITI1yi3tZHRd64nhEx8jARqzxqNrDvoajxbYWRTCqv7ts0Kg6AVc76+7OkK0Jj775I+D4kebwPXocogvMk3N4xbGpaPwuRBu8YSBv7DnwEur/l7UafhB0ba77nUxBjTeGjA5l/WHf4mkDWZxVCqoYvBsPRF19jSqa6RLB5hcj+JMgLjmK4b26kTePkNBLDxNQuY8sfBEXM+Uz2t8B70HGpB6jAbXtFdRGGkH9yNpZIAjpno+FUNhDWFbyz6TjhYNRMKJYmHzSMvLV8S8Zhy7cncelYv4SJ9e8o/nbKk4Uz6uaxwELBtomS5zLiqVTCzwT5kVaneect1tAKQH5jiJlw1Amx7UZTeuvBGFuIFg2Fup5YjWRD0j7tjoEGTMS+HW6d1d7kx0l14F9IdU9o/5HUHJAirJOajPRbvKvF/lh5Rja4APftBrYfhP82PZGiZNLLMBA+XhdSQgJr79dsg0B6KQFJpknliIS2se2/Dq/gy39RfgDHSv9JlFUzaw7+LhgblCPiSFtZpIUh6a/PQfwRmmbUi+uB0pJiL+hJypvKCaxssemZMcJZEfztkGIw9LOTbMzTtpi13q65xA5biFriOIqVXqf7nhB6WPbFtkZPMli/5/oxFprxnuVYpL23JLiAKjDc3Qlvk8HQy4nQs6SpSB692wTY0EGE4qnmmgKTbLb34i7kMzQZ5jL7bAafj/gpfNcLirmzx/o5m+ePDAYroi2lqH6ayLDI5TSlbMmbcOzkjkWFbqkdROGCipYWRV8RmZqPuom0EGFHV1Xsj26FiPI69imWp4VMJmHrIX7JeJ3x74Zjzt0QjpL4npuzoXkcR6eGZ4g10ilsPgZUUzrOxnkDAWvWytAUgVtTPvu2QZ84dey8VW9WL3tZlJJKnQRyXZrbx/EvCcoZIJPIazpn0bixGwioqdJcfWzsYkQNaYO35xzg6M4obADkhQH7pLddiVsGFp0+j5QBksbSOJoONqk+X0PCuu6T7a8Gg5StwrLbGDt4KwHIGcjbnDy1PbnJkAt9Ec5ldylLiYGSSCRKfoW3nsHXGHZWgKTS72wYUgKMus7pN7mx1o+asl1NPImP5miiaRBCQ2LQ5H6P19TaZPVv7hIf6imEliYMWrxCQAPbYB/aicBU5v4I2B5gzq4K4eytAUm0eD/4GAwLp+sJzq961SNO9oni90Bs/qGB7Zb2J8QPlE5yFvCJsMbx8/QJJT220m7zl5aMVLgBraH0DBQAOo+7ZBmYtLPxmZcEB+o1rD+W9vg6H/hgYTtCVZ41U19sUOVwGf9V0wk2xwhOsxYYbY/nQeqBs66OE6LltBY/HCgALanrWWJpVOyQ0NXe5mV0qO38gwYUgGjkg9q8PenrYp8JshheXf80shjw0lOmDoCWIfWs1myMg5R/f69g7XJ5kLRE4yrvOT7WSmG7gbi/WKug6rMsg0EEGL6PSaEuZN78s4dMpCOAx/QvSfUN2/M4rOJKYyZ4D9irDx1noCoipyDxKq1ua0AzEUNsCkCX5wV/O2QZ/MAAdVSkBSbXnRw8kvXN1XOapmCFr+C3tJavN91X8utdGssmfztjlkO4RGaMfoYahjz9RkCAUcMZRdGaarkWNll2WuHr+FEbvhBoIMJQvhGqtNgcRkXwANWOKYnCu6hJTgDxya9kdaAzPchidk5QpKp8nVcvmoOBVKe/xp7tWP2SwEjigwpAUbyxBgwpALubUtxCf4hSUsY/dzq45h2IRqd8Kaw+Apwg0D33XH5am3B7zY91NOjCIyKqYUsbuauPz+34L12yDPxuhR92yC4DlfBJ/crqp74Q3bRhGazDXupsp/SPSPuxBnomYDIPm4euSlDf4TdTNdSCe2aiKWwdI+7ZAdzQFJtmO1ioaVMcTI2idbOV3gxLjZQPYbkENkGGinHw3EPewrOgCfJD/ZNvQ+bb0Ooh6+tgwpAUjszNR92nEy2VA2Kx0B8nHkULJu2L/A8p0QN5GDCkA/tQj8O0UhW3YmwDFlqjucjU9KTi2g3gePfKZqPu18IMGFIBgzRuZiGUwedGqXqVHdDqPADZKYZDnyQeppSd0mK3C6zNonT+7nuVwh0K7qNS8D/SXt2jlICk2yUKPu2QXRaxDWOoFb/cwgLRSRleiEmx+otMRoMKKjMRRIGW29eZwqt5RYhF8PSsI9UQFJtmW/fdsg0AZfonmb9OGxm7NoRCNgAd/Vz/VxRBQ3srQCTmUwHF2AteU4jtJKRqULNKAHQZYOLPU7ZBoIMAaWfjMzO+9S++puAhwJ1YM8tmLRcp3mepAnyTbMg+U/iKoliwBPOrxU6fkBSApNsy377tkGgaGTahgE5oC64QfkYxmVQG6CorGGT4pAUhMSU8NnoZubKqqno4x6CMCs6ot4BSFH3bIMo2l5Fn4zGH+PnXKFjZIxxKPkzQo+7Y9wulc0h7yCw2SOhw/U08U6rFoRwzlKCzM1H3aaJ6RKTouAnldUGcV8JHZUZlceMzNRENAPIZIWc5erJS8HmWmUiINBBhL/fvu2QaB8KzdZgoo7a/h7UKycOv60GFICi3jVbkOLdsXDugKTbMh92kfdsgz61wr8VkKTsPdIJbPf9a/nad/NgzSz8ZkOwt6n5/iM26p3VqbZVO1wQFJtmZZeETT9FICk2zFfCM+il/JNnmCByml+XodK5Ru67ZBn1lCPes4tFPso7NWBN2j5H//+e2adEPX8KJGkyxiOhZ+MzNOzPd8noyB9e8Wj61CGdP0xzwlv2HWiEycnUaVWs0IZrxU6rq7rAVR18idTwK3aXQSCDBhSAo3liDBhSAoq9xeJgr9hHoH+eCILSgpdHEMNw/xno273U6Xl//HJgW9mj4ux83N5/jce5xK0p5bCqw0xAoIo1mo+7ZAdzQFJtmQ59TZd3sZEo+s1Ux1xlvnIvnWND5/n71/AFSflew0G6d8LXIZJklylmpz/RJB++pn4zM1GDCDBhR9FiJsQpKuqLUA0Jff4C16lFr9pA6RMv2cMKQFIay1wbT+0LiS1AFGnnQLc+wBDOtyL6i6F0XsaP3SaCBZoCk2uNrOVtDvQs48vvlmyPBAhjd1LeUh/U8tQlvS7gZOgpayztkGgZdwlVwYcbK78PJG5NEy08wg6GAV36FnixrhmLoAYvjMzUTZZBoHjYl3kcbK2Y9c9pBzGYErfOwqu+0W20Ee8sPdaWUzUfdsecc4NF5ZhSAF4KFe2JfcgoesgAAUpwUwLwS0QY/gNr48ZmXVX2VoCi6ylXtw+qI9EeiPRGr/xv1ZW5Wu6Wdw+qI9EeccAAP7h34MyJmqLtbZNTu9kYCfEQS4ndJSM+btAktxOSLur0kRh98nOhekrf4R1y0+7m5DUO4pXcW9Oh0Kh3e9uUC8QhbddTCnNWieIVHupMU/3rWs6CV+BgNlIGAezeBW3DrMvEYLZI0jLh4oyVzh8tg+laHwHK2A7TOx/V5qu+l3VHvk5jNzGWEYXtDKEMbWjlhvKRClcMhIVABUuNYorF2BQedm1Ur6QiUdENNlpJ0dXG2JoNAhg5/yG9ZGWqwsPe0eh5huofTNnmpJQ1oR8vvbZbT8gvt4moXPH/NnALahflHBC/EnJpgAPRYZYIt82z2M+0CMdGOm2ZOrFUkUs0MJFxZTxVAL9bIpAqr7fAnhC+c6+uSDMiSbwyQqCJapvaAeGZT3vF5sDk6IADtEn7zWeHJrYI6Hft+4Ro2EgjO7dM5rc0+kXVJkaw874tNZ8kMZkjAJmv53jJRbSA/GDmVy2JJM9FW0vbI/3MV91gfEbOhmupvawEDR4uB2LcLaLt3AmgER2OQIb+XyE45D1BWqSv+VzGtJvVf9GNnAFyWOiRlecvsbuy6r4j9MeFjNweMKD+jLeiDqNiJN8pBgnU9qhAEOug19QJldBr6gTK6DX1AmV0GwABiQcq29TTFvLxVeCKu9DxAw6pE4Al6Jm6sea5MdUMMVYkVO244Qgfx1Yhi5DN693uqUvsjGNd1XuPXcNDf3zZMYAzMr4YWEwnVhbzaFaKB/DIW0A94XZa4OoB/qumbMJsTaQ8YtSKBZrTEhXN9ryAAmjuNaRz7khaQXGJpJZ6AX3oBfegF96A+CzgSLgxm9yRYslviO2Xg5kXeL3giyNWWTtmhV+lJ8LGBXYNHogbBBg45Sg8wBTbtHlpW2cwfzythy58O7j/iYbW6O5nHHXZamUqXHzkhb4Xqo9+QaTTxxSmIj9nNIPNNZAQndP4k7vFPv4eOdFsutwBKoBvCwc50XMBw1zvOsgfLjQUkOdiL2oU4ABR1xpo5uKRkczBsp4Cis8/DHnBjqRIbDWAy+V5h44zoj4BoaDpuDBfdH04BuxxbxsJ+bY98mjiHkYPxsmJi+J9lDCQho7Nfq67+IhEbpRoGLv6Y0r/4K4VlQpIHfFed8I8jHvclQmHmjRJIq9j7qLj9f4hrVGn5r9USIA411gA1c28b/V6Snva1A9xVLFFqzU/r1e6M5Vz/RxnGTeXVyxJgRGk5dKDpInGqYQB35cZiI8MyzGev5f0auZ/efqVcCqHnbsvJPi8xG5lPX4Yw4d0C1Ulpl6pfJsOTjCUiMooHxx6Tals/tp9RYj7SYQ7IlPLtxiQSxXU+MmApkRYFgsG6VmLtk3NzMuaRICEk5m2e6oQhwd32TaydIx/tcISgw6Dd4KiR5NfaL460d/FfLfVUtGl9Cw8/C2vCSWmS52Pm9tVyd66Df78qHHOpOhI+xU89qyHylz0df4G6a2DwXLDXxi0yLw1RCemjC8rwFj+xRLyRAn9QNQRef/d3g7Hm5eodcRnDSXqKi3bhmyMww5Fz9PLDJBPXIFDI332d3v+wBhT59ZHNb5+T3rvH6sfIhrqhFpSzqCLRYsWLFiYFqTEgfk9WpDl9dKSKY6CWLImpdP4JrxnJcwOmSEyFqfD6RLw8k8/mdpuOwVaTLTO55bezqaR1UWYnZwGUx0uzTZaVFyIVjljd16j+TYOl7Tt9PObL4phjD2z0EyETVWpn/wm3hNPdW76M+R/ddXmSZEvvL4a6vlOBgTngfhKNu0Ga5r5eo+JqG/GxtxccZjqKLWL8Dck5eptriXAT39jGUsR8qnHQYkesjEtfYYgxgnYjhCXPuBDISnbHfFl0heTvtCkS5pZxaEs/V1GtUYPV0r02ltPWsbkD9rWp9zEr6/bQ8c9RGYqCKW5Fgz+mXak81t1Tk6Sk1n5HJXr6cOzSFjte/QnW+RaqKsYVhNnlF+DzOrl98FIgp6+xkreVulHcUwZUZbF8F7WIPcC2jYTJXvGBLSdTUWWa1yR/Q6Rhz7/Bt3WA1hUYzgmtZ8PDjdrrra+NcCrm9zK3qI+4SBJv5iX/rd4sWgNeRO6q0RKKUuge25ycjj0a7/dvdJUOlYcbeImf1QUIdqjTnAU6PQYBko7ddrii9OyJ8NJ8yrdvbiUSTeg2kCPoeC7bSUtqkBIWk0ozpj17JYh1jMemn/po8YflUtAQMqUzUaJglH5CdjXEqqUbZMCSNlzVfQ/kxoNc5qq96VNqDu99NgmzPMaLiXNOmtQQQURGK7S6xRAqMe6N7kZ9zF5Bor2Eb/2WdGOztV3fj7lSzDpHFtWb9RAcFSuLkDA04MtIdND1jb8J29LS4emOOJyoRbnBxK2XH+JsN4tOheoeOggGrdrN4i/9VPaaveHhnuA9FjCI1usZ/9Kba4uzqrtoxbSOtj/6ozBPF+AosP/WR/+b2+WnKMAuc/NyVmZ/7wO/uea7Wf27dwXh4LenlKoOB0+Pqz7kK21zUvtECNO5/UZLbKVo6+Fc2VEjn1CTEH12YMUZi74QIwAzaPscRbWXUuFvD6RsC3TU8vwBH2haOvsxIJOBWn1QYUjYdCwjniHJ5FnmJk9BYczwyLdz8PPJ395+zIMNCvTxpB7arUwJsMnOf5Yihb8fqTYFsb0PtPaqmLrSX90acoTEvhUkclDmkez2uNs+5sE8ijrrHbGuLQmuPZBR9vn45E0ZShAyvlxm6lQRoDs3iipJ7TWkrBR6AQayANjNYa5zq7Jpa2aIct0rinH1IsWqp2B4xRNRrYprsN1OCYAKfvoeXXTZwISOdeQs9hzEGgbwjPofIesofQ/g/jWikvSJ96MDWmn8J1Jc2mxt49npft7kIzr1ODA+avBe/VbIA0FzOxtMX/r+TsFJif6CAf7ruh4v2OJwmzzzuMkgRPlozIjsr56Yl5kJqJtW3V6GjLPBtf26+7g7FHhywElBMw5aMnGE9WVhE1Hkmes75eK1K7XK7thbQKxg0xd5ySRVhr5kwuvuVaeCeLrLWofvWRRHTpyrDucSZOfOlLyfqBliQJApYfW0zSCSR/gICpulmJCELBEF5SmQvTC5qY9/IgwWUOJOjKnbctggq/cMgXGcUslrsyrjZ0ufwusv4doOS3O4RUk5OVSXU6bN5hNuowGHXUlaX8M/be6OFR+vzwAEeTioInra4xCIBDUggy4cgVZfIGZokbt1J+0arWHlSPFMGT9WIOUH016omG9bUsN1LUYt2V74SZHNu0Q5KKuVNtmHGUwM6IKMsLjsJkXhzkA9TNuJ38OOdpSOkBRKYkK4X99+2+ZQxNo084hC1O8iD06i8TdTRCtwqxh4t/q2kvMXncpwxQomLWEfYOjTjUuO5HzG8wT9khCcjmOmgrLMIAX4opbZtpJJnmyOq8gzc+bRhgXo6rFodmpXH6EjUrSxwX2Sepi/KDSyT4MBn2K+HMy2ALXb5RJGxdJvpp1yOlvcfYV5b5YC+vn0nz6iutQMw83fcZHe8pQpSzF7AdGn6v6+TYGMpnT0/eJIcheCi0Yn/ex8yeczrwtS5bdPvUYRXZfNVaMwUAhFboPzcwUSAtU6es1GAHXEuFAoqu+frJwDzuEQTJ2nJV/I2VuJ8kt/0yCF4yaJh9f/JrDGDQKtylgWhppkh/xhr01ZIqkv438u7i058/60NQ8z29wZTXUn9ULr+IpfkuWujAsuiBDa80BfH/aShRuJt5bcN0mpD+RoaCB1g3G/ogw9+2HexKKQs/0U+BGpJiYVGO6nlwNdJGG5+n0QiDnXQmpmk3PywzibRHJe7mt6I+Ue5/kjeErXJjvYyiA+SFroc1Tiv9xaYieAL4nVDYAuXYyyHe7ngZe1RwWqmnWrEfPv77H3EpB8xRWqjmudqJJUN9q255YRB7qpezBpm2EWYo59o8k3M+gnKcSa3I+MqEER0TsDDv8uKLH+4RM4Itxnmpobctf/rqgXGhJPgliXHJcTqL2Sr7jZH47nYRNRTW0/wncHcJvMgIwupfpMcEU0ExRtPyMwucHQzdgRJFFTESxTJxkuIm5/GEW8Y+u0E/PxF+VQLszRifMDjH9tGq1X4GRU/9IfUqgP5EpSrcahNTcZkWlyI9gDDvGXdZIHZnxAtmMS+spyN5k5M87pUanY0aYN8tikpwNFX6dFs+gVx+sWfO9HVh9j9YrcIkIZpO4hE78Kz2H4aBy+6k6h6yxKwDL8LsWlTRZJflVSMlqQ984/uujB+WbSX+6N6sVM2J1FMZOIJVt50mgzUmCJzNsycgpbh6Wur0s9hRJ2l9R3QhASwaL7+lFAQrRCjMi1KXd6n+zasVjWhdKDNSJpIiNn9wfWw1Lhui9ktbm41Gx2GGD919rQR1oDFbkM9niJSwHJhPxIb/CXYSHcMlRhpepQlR2Gdxb+FWzltftnswW6zVMZMRTNNo3wcniRg9QxmCr32T9krgrt+Jb2KuEteL/MllvookGhBnmxPEnvIs+czVBu3ezv6nXn7ki3DfoQKHwYvJUfdx0PgEL5MwyscaP0SHKJ0Q1G6dhHIDfEWtCRxgtxBEXbJy3LhAQsPmruDqBUDmZ2kPm/DF4GJ1P6X8I7tBMJIGoBqFm+MnZYrXgKHX6P/1covfubGqhf69gvUpNS2QZqWzEF2QXfUCd68PLn9RE/GmD4V8+saIiBX4/Zruu0lUY0a1Q9Aq4LcR6z0ZX77Nbg/QDAlolP74frQEDpfBNkeHwe1fm46mciCpqLvpFR1Kxmp8T68049geArYVAmnVI11aHdnZ6xdLIOPuuhk6SBFbYNXlQDVfCvIrgP5kZ+8BJdN+KT+HzZet0HYxj+3fu5Ag1ezhMYv5YYCuKIxQkA0M0aTZmCrz5qKPTOHPXU0q9z+qMoMinNAHJmUw9/bDK+wDOw7htMA/BOqbhER5EFcA7f7OsfaIxArjSSMSdoXy5d7iXg2ErG/JttWsYXf3Pd/FAwZBKMfyyqmZt7YzFGnasRR9FQfVBTSGdCIJLlSBYLphFYM/ok8aRNkG+MBnJvfLVv9zAz6fgBuThggzpsruRU4KUd8bClpx7i6Jql4i6hxRn7ERdCkrkrSOVmXv6m5SvVzb7tZHjFAkT6Ll1ODIhPDPGaWCnfL04/h2TvtmUqE05zRTcee8cKOkHMWlJNG26DKmzkmJljB+ilSmAddl5gqff9GSbv7TzokI2Zx/RZquoEOMmOR3bBG1tIxb/I8Iz5ur/zspbs+WnixrTs9OewBqvqueB5QRk3oZWDY3nvMxLzLRvUB5l/bnHOGmvFYceHUonw987U6BZm6qkufK6pzMXxAinGawACSJFFuHz4vFE4EW6RjBqV11/2mNdBggrJXE2BI/JknANplBYt7cZK7yxUkLtTye68I831oCfsLiFA3k+V2vyMTrWrHjinqpc2OqJN+JEuLKeFp6N31vvoViefdwuzaPtSlGALY8CMHE3nQeBBJJJFHOGX4XSURFe5QgesjNOWpwrblPZZoGJJReX3b/+ONQysqhDJxSXQlowr0ONofS0UMSKAseSocQHXdc7VvZjp+HNCtzitQRTVYC4KEHHgsBqL2MU7SqFgONctdvhE3zpbwLXVNcDGnwtrpRrJ6VmKCljsYHrbITR3ObiuNZIdFgGjxFSz/u1nkJzNigRK6p+weW6ea6BmajQa6aUT6DYt1UhdG++IONVIa9nF/dz+KTU4/WNNp8A5La/zxI7KRZiZ96nPUcRL02O3NSPSL+daUOUelSDUe58a3oZE7u85z1OjolLa4WAqfBmY8y5gYJVVpm1qc40uneD1Ju9t8HnfshWbWMXhE3Dg1phf/JanN9hQnJppKOps2JOunAtadfi/08W05elH6WsCKJaFwkNjLca3ppm6g9ZEBYcCOC0lxsKzLfHzWa6t6zIg/q8DQYy6WbORgTyHsbZV3YTnM3FtwkwmBXnZ6sFtEhkcov4Bi/hd+/lW3agfrxIdLrde8v4VTuIHRsu/YE1OuWtfaze4Lh/Qkit3oBDT9ovLYDyx7/HzY+fsA9NsvQ0xjWrHwZMHCqJ6UtLCYVlV8OgMgWiq4JqGMAtN7xuOah3crBFlmuIYB2MsdAhFo77iv/IMIdp6Ewvn4DRMw6wKG01ovhY5Ab49/YwK6ac0RLk8Y/TBgN6MJf2qvnWeyOmopEPZaeVM/2/IwfErdNNzG27ZxBwFSNwRgSZ/tzDrj1BDWx9qsk5top3ELv/OjrPH0iULxighQ1uBFRgjTLPUwXsPrz07NYp2kOGYZzh6S+P/sEMSXeYnvke76KwBXqufDqzrk9+Zivp/6LRExpKRcIL32vSODO21Wd9643Tcq21zVhCFpYdXC/S9pkZHtrk/szbhJvEXn3vi2GZI1G86bFvOfhh7xEMJsvZiGUFFa+/YkNuFfQ5qWWdjwVjXUHURUmN+ZzqaPHtaBCGtl2U7TUGTRohEHVveoINMt32q/GDAEtyyfP1bLtgA19wRIknmfPtR5QS5Ci4TCq0gcjnMVLQKgfWDYWtFnMJmPOturVROjSQ7RDtuaWKzcH/l2d2Pfb2/YjG1ilEwO4NxCNy/TVdQ5MShSSYSXSIgwpwpaNSowJOr5fLLLBgd/NHJQ3z5sspCFFPOFo0ZITG6SAK2wG6LintF+lBAAb+b9F1bRZ5e3XdEZCoefHoVHBRIYwACdh+7+fMq6pbM2Tav4TEsDEvajZqjZw3EC/4i/nbpc7XmguinmFaXynKKDjsGGjTprE4vecPpCQQ/PtdyhKzuS8LLZFSQiu4xOW8ozlGjV5G4dNkc2WSk+X3aP3hJOYsger84iiXLIv9WqTJccfL95b/H3W/0jKgrUwAPJm2BTLmhRdEQ2sDw9oILcS/riKlrAxeGOhZHBQdYL55VcHGp/wfVN/bqeS4tz1lYxf0tdIsI/zLoN88Cm4MR2zzT5Yp6YQ7O3P11wj/jFfoBRpQ3U3VxFVttlaUs+2zIhW84SpktW19YdPtKQDNxEXoh3Q7WiWiyOVY8jPmya8NsTUDupGMVyyowGPDkwl66iqUTkWaOf6FnRvRqbb/09uBoh6HczdO9MfvdHeUducfryJsG+1HD6PbgMqjKRvWzE7rRqAnmPko39ZPER5r98PxTseJq4YvH/IZNQCY1mqyS/Vt3M6999mkWhx0QuBcndwYgDdC3rX0/+zGK63arHS4wej643m0wdqxPaD+26k4/9c38gJE3Bu4zbzb9gEwL2YsGlrrCvEmuWIvVcYZi9iKf9fBY0vl2g89rqIJqSpCYzSbevkdhZ3JrnoibjEknBWp3oXPMmvO68GpY5jZEkxY5DLSKZzt+vtRzS1u3fzDxBHrAMwWorS3qxqQWba8tXCHRmzUC+M+BY3XrJ5VPaZV7BOiBMe572POM1334wxWpcuA6mPYtPdk2d1DO5103Ad7bpH1piVRl6ZqqtEPMzNQCq0jHzPxdFqrkgtVctj3nqanua//jhCGbL9WD+viqu+KOB28xekoxXVk3h09sV1shruN6pLTjuiemfHk/SRbnnY7IwduelHyLnLkq+qs2mbQ6QQbCHT/F3yWnRy6YEAWRu+0PPV5b3xlXWFJCRXo4X830/0b+QqqiK2vrK5Ps99JUqtnS0kG1t96qdH7dcCp1rsGi8RiHfttMcpDjIjbdzqhcISgUHTQcR35QI+0nyA+33BVsW+NkyZAgYzwqTVxVBQoN+//AtADmhjM7fxRHSr442nuL9RIyaNptRHdXbM/w0BE50CD24eExmqajPcKR0kZbeDbmFaM0sCMXQBxucRgReaDNftyQ2j17F3S3KzTG/JuYCl2HXiwYyQDPjrfBm57sv1hL0Be5FqmNQKkwDbxBiUv8/tuSJqlMu4vC7pOaeGBka3PA+T5hzwHecMQgTJDNWTzTM6h1+C1IuozWP4cte9Hmzkhug5Eb56sXjgc1+XJU+iAaJ7V7oGoaAm+Kkf6Nc0OWAp2Q9y91sYgwQYUyipSvD3ddDMzuiAgkktdWqsdWCMzRJIaavf7ULn7cDvWV0tyAb51a4zy3AyhWf9/Q1VZ83Yq6zx6L2xO0OOOft+rttmug1+WzmntzVvgE41uyDlg9cp1O1bGLf0MktQl5dIzToZAyqyqSE+QtADC5HuSBt+xCSUzPeSAH2OGzHSuQuVDa5tP5v/U7MscTUidnMHSn4MM/o5KvMGFAiHX+Yna9TLV+IXNAR2gXK89M93rFBd2LRkVW9MJ6GikOvkZGn30kSepaMHxNkQnGFUYY/VyCu8+5oF4/a7h6BkjmdWrqTg/Dleos+dRZfbhH5h7nB8CJ8kpZGziP0uyv6UIcufp6RSegAP7gWf27svAwVghIg/1EaVDG3HDuAYdYmZLU08jQed/yRlmjutHst/sWJrj6I/VIhPYb1tryScmqXwzl4mAS8gbBW+QFPS7hT9ygJLeaRlwkNO8UjRq5QX5KMb9AFxGHS6pjZvYKeTJjvR1d3XOrwtttEpDvNPmGvg02sJQ+wG0TUE63IQImHpeNOf6jorBNzNGsQuWk/82XS22JZPrsEoIzD47M4o59aYT04kQx/eOksVEN8j4wFeADsllJhAfuwIzA3QHsbzeKzJw6bKsIG+5wqnIymBO66ePnNvpQrsdqovpoDKjIrFgScLXOrI11aHLd9LyDUuEfTOoYbT/iT0Ghx6D3/ZwYoartiFY36Ljk41E6Kbmj4khyCJ1CvN/s19SgsPscZeo+sgf0A7YoWpwwB//0yENct/yhkqteIwg9ulENh3rc8NNE3jd7/sZAA6CF2aeQRhouttst+5rerQHP0LMeAycEqywecgHv5WyX9uoc0dNkC8k5f1ZfJnU5GPn23vs7WIkEs0P6iLOOHl1eQgabtdiYY0MsTwEqqTsqaNnYBDJ0k/4vFhBXqrw29OMarPMBmqwIUX9zPX5tPVNV8j/cnw1eaa+Iw9HhRz1S3OQB77fXWOCoaMG/5F+8lg7XYtxyULocXKlQz+7gxbfaXfNYttfrTOC2tzUEK+e6zfpyqr/I3Cw+7TUZHogeQvReJ9lYF4yXKiHJR0miGfKy8uMxD5R5c9wKzKNW921j20ArEI2SPjnUI8j82ecMqHYdwEpsl1QONu3Om3zz9Kf03cxQJHC4bHh5eDs+DlwN4D2hHfwHp9aK/q5bfmGBJbs4QcdpkPWuACpSyIxT1/i3+HW1XtdeFbdbupV/a5goqq0MUWu2P/bwGV/dJ9uXyaOlRlJcZHtMI2PbDm+achJVu66iDGZqEppK4XrKAN3i9RgDGeqfNYNqDnveKjLO4yc5A8GDaV5NqsfdNmtc4gD19l2Vr8cpENmmcdpbmoAF8FhpQllLJfP/EawXMqj9XojPOyh+XCQXFgalgvZzAbYhO7WUQF2EzWF4slbEfpHMOmllzWLYrGemv3Dktp1CTi2EFX7gCW+vo0YcZEd6mSk5Y6sqY5kqtz0Indf8e7HUobb85es749QRk79wrmDFZ5TX/HnEh5cfeWgUSDRoZNX+qktss09QaY3NA3CIZLUuFNUgIhz+rM2pJAOEWWJ8+wglPjas/s6AzrZGNkepMJOHgOJc5zL5ynDtCiW2PuprWCQT7wHAUAOeZxYadtiKVBnIrsBY1Knygw66UFgq9xRn1bW7HFx5KckmgGuuuzQypgHwR2/wA2HVYjNXM529fuWSyVkVbL7eSCHkpYqyz86QnArAR91gTAwfJIoZV/Tiy3uVw+bINLocaDped9q3TGW3jIXvyMiZYWrAZpGYvXlpOGIwaIZpszOJVXJn3TgHsxwwA4zVAuszpu6pUuB8E4hceEgHIBJLdJUoNGDeJ8KUMH9KzPFaNXtPLV7PC+BlA5XajeJNepvOCvWHPtrHMrq86tmtaV+HGKRRKz4/4UpUZb8iAYCOKKjqoqLY13kMAWH2jYRsULFfndkgIenxavG78BjbpdB/uwmZKbePQnD5FVX0F72YybVeC6v5pc0GLdzT08QL4nmWrXHKR4VyuYlNg5a8QesbdPQ4H3w7/L8UN3cGSK/EuAmM9pwOy1bApIK4m/syniZ9+pXS8afcn6/Yi4IRoaOWniabrzosVXMgt60evKAB0teraXgmYKcdZe3w+roUqdPm1YJ/5btfvbdWrYw0aehpQDimwdmPBVuUD9CHIiBPhKVzi4ACGA6TacSbkiK+7bn+lzx7fmguIuo4IPkceB1/tcGFAcxDtjLlnKRtBZ+kRyKJCk2dAVkyqUqGxjhRVMk+myRz4tFuOpixvEVsAankZjZX+yWgv8z3MqSlDPI+JBgwb+sm52DDE0GQZbyq/GTD23avYzz5Of0YV2isyCWEYJPJ9oqzVtFf0vt8PWO31tXqmBE/HUGzrOaz1SbZ3y5/aJyrEOvugAOf4w6fFXxediIEO05im84KKPyc739jmc/FlFxe9Xrr7GGkuAzkc5/O7C7YHoH6hcFnQNG+SFI9ijE3/FDFk2mpzaU3unBlv+O0vcT2kRXk7MxfUB5f849y+fHwhHM5cUHOSl243RZvgByo1pACnIpcfyGdr2oWejaHVA3WZRYnZfN5DLSm0ztyp5rb4UDihGHtjocVxrfh4CJl1R2smYfl9MZWtcc0I1VbbMztGCp68DnNy5MF1xcDtCBKx0O/+C6zlXSG1f+fYIb2Oyr5QWbMUx1dLUJD8Z9kNnBfV1zT7dPJc2BmVk7tieytw5frZMl0UrZ+64Djj8SjNCPqOvcXUUm6XL6md0Uokeae3g/D7elcbk9SOexVlVPNDbN/K/K4Bz52kmeQvZPn0r35JTntBe6LvIKgSRO/FElS2sNwTmTgtzQ4jwrvmmL1h0q4ELbQo/H35U2oW3HOE+CgE89ChGV5Wx1KlV0EydCmi8SzWXSFPNxxtcBrjeNtpgDXqSCG8qmbi3a2DkSccGxQNnc5gYq2K0y/Dau8ATkJzOQkzZkn3TkDbUpZFFc4AJI3IvDtcM9bzBBttuuQsgWvWDG++210aZzffNOCIcBE+vT4CjFrMkjljT0Qn4539W6egGSJngGwBmyPDKHu9q/fT36HD+FmqFQqnJKey0tJGjAIk6Q+JIiLicQKmRSw6kpdsOfjkXoZcDCZGtLrIMLK4RFl9t/Vx5tsAU2MxncnTDvgfQdUBx71TvkK9w+C0pOzTZ1Jr6wfc6FjBISPuYm1UWXc7eC/+0N1gWB1cdNpGiV2uedid62LIeEaoPIrZUzfeYVECPBA7OylzPSlcPQbc+s13FNRDytodNB4aYD9310oj1G5xedVPfZArqZb5CC8VeRH8zZN7kd+FVXReUR8O7kzMYcoCPP6RrIPspKMCIiAbTdeWrY63oivvVJ+H4dZr9lPdlRqilJKpFQ70UfGLCDJvKWyPr5hdhyNSYMOeb6pxp/uyjqawk2Dbvr6ahiOCRN1uBsPWSdNu1c82q9xHL537CDN8znBNBW0Yzfz+ovmnu+H0cwtsR9NoLSuI5RzUVlE+sF0+Q9G5BCs878OqCT7z6F3NNascd2bnU0ZLYb6GfpQNoWCouvBH6yEl2WroWbK9SQC+Vr5Wl+OvRdhB4Tf9izfq2zqhgYHL1a7zhIgAd4mD/IBG1P/tj/gPR8xFr/OQ8aTQdKaF/5BNjGv9EBAJVK++eabztSvO6fG/ZofZNVtrxjWztzxoS1jfdMPYwFZDxIMoZovSeoVlnLekWeqoOkEyBBX3vGdNjVK5hOfQ/Fpj70krVoWqrABKlRla3D+jfzrtef61livToB7ggBBlp82qjliokR9gin4Z+JOouSlDNks01DU24YFH+GtKcs0rSycAbrwxFL1JUZ5FFh9q8fmho650Dfs8clbrpBAk6aH2LXrAvKkNGzzhgp+VSQi9MSHFpfvOcs1jsexCIG+FUexAtajIakk16pNYkv7zUlmj5uzGTlsX5NYDhVGZ/81s6E9iSN35mzHBKePlSMv1v3HO5C0Bs0fVeAdKDkudiSKy39JwfwdPOZunzad6rhHi8kmBVE8SgZW7NQQ55alC5UaIiTnq6Emi11BySRviYEa8abKbFmVsB/qC4TunWF4QT1GBE1NN/4Q3XDcJ4gK9tk4JUA18+EkkZo/DBbN5gSpcFvvlpuxXt9TAHXpHPlwV1PKzGIo0hazspl11KdtoN4CUAYIgxKApvJvlI6VutIBvCCb21fXwVEOiX6ZcLnw1hufgIhQ9UWPS2D4V1AUbsF2ehGUHINWUbJnobUKUhUiybqU4OXVRaNPrPYCHp7XiuNfCIG0CFZXBI+2XAdt8NxzFedIMhfBirmG8NDNGnUK88rYNc+/B7ZO1aXgsIRFN3Di2KANfnm5oCgdjNHTI4UrJx8Q/Oek0WrnT2dF+lOfb6G9LYYB81c0Ktm3jmJTIcAerxNy+EjS1qpco4y1QBbN85CE5k1bBLZ7gO3i7SNCaJ4/HqJ/ksDO/cEhsOiXCdzPK8CL7YHG6VjG/Z43wq3ulyU9UaZKZBLvJ2964vIvn5MUEeiJsuDvFW0UDy0LJ7zpFgcc8oqrOVy9JaOmKyeEyMO0sENODMkZDuX9LT+h4cMkphJHxaOzne3MmMQ1xD58Tkk9bM/80ZcHfGUY0Nkyo6O1xakAa4zjboWkdX7nBtgVdPeBAH/MYM71Q60G9RTlmGs2dZGWdEl+1H8p7S0IyKZAhNnG+mq7qQp9mwrs8rqxTFp/fybycKfw/JC4bBj8a6tZiaQSr15oJacC02lX76VAry5Ups+gaNq5dKt6KzXwWC88RT0iNv4JocV4pLAKp1PvG43Wpylbg1YvpyYmdz/qxS3UQTtJdzF4Z5FcbTuFiieN4wrFNhsRuVOhEV7XewM6HwjLA/kLNBFf0h464Cm8jIhNEzpODbMY3W/0dVphxks7zdOWshIVmgJvEczwQ4WD/9HdyN2JEYLiFxjgBzMI3z7Ct6HrkVtR0qARp548lMmVnHmZ7z2NgnB59SzYHzQxDMN86rBvMQLW/M0cMGH6b1wkBmd3r++gjZeDCICvGLOOtXYucwgKOsZ6Mo3HdD+IOhzTpRwFPAUwrGkNtPTKc+eG170R5k3gFUNeHCABRkyT/EYCaWbg3vRdXUgF2wicPRNenWxMSKTRrj/Ul6t6ND6P/AfzUAKLFphN0AULO2TRBUNK3BWryD1R150I3gXu1B5uBiIUwXkBbt4MD3DrEiYta/j7x0tcIImrqJPC5OF98lnROhJD569ozGOajM7+zDtWHYXcliTyd6fdk1gqkmNaBb43MjqOXMRfNLa3g6OpPTDKtTHQGdBc6+skx1UD+cousR1AResHJ/FjO+EsHJkYJD2Ss8kDiIOEJmpOsH6GNgxVXxAVhrN0XXCN+hzRE28gWsGJdABnaYdGqPDB32VC/uUxLvuBdCuINo3Zxwjz/P5jDxfEK206CRtnhi2q/fgEe6aWpgJIsSrafwd7EbfEgDQUT7L1zIVWX02Kyse+uVq07Gnx+4F1HPFgKK2CLW530pZV8zFDDLG0EPYbUOgvM3nJxY++ijvtCq/Curuyz1Pl9XZhxDMz0wRMiHIn4LhZxoM8N+tUboP/oEx6cTQpgYPgdW9hggOEGM2VAZQDnjgnKnC2IBQ+rq2V87utCk9Wn2BymO5O1z9v0cIp58HRqd0rE0nDxiXGl3HDOWkkNiqychu9PsA/t6KHGUptgSKVnLY7vjQMC2vUO+Pn4zGeY+DGlo7KHC/kGYlKjp8IIf3vFaQua3hE51M0oyaQCRO0gAZfYv40CQ3n3eAjuZQ5eini+GXwjl41pEVDkhkJ5QTSk2Uwc02P4SD2cRLqNvHN9U6pTJqLqA5Pk/HNltgfaweTRNbv9lWSDrwwE6chzTl8dRk6DhjV0SvJK8+gvZxmPpf9F4LxXm/Ov6WytOExkIV/87Zsj4Mm0Z/qNx5JxW6f3zabec3uZlkh1T7Tre2WcPh5MoMtEDs/w68155HIv20lVjD09nwkJDbEHcxjbPbU9kr2QBV1oOAwrPnkznJHHLQhgXrGDw1NuUxqqKU49TJs7XNgacz4kvA0uf21IseSxP6pAApJ24thAvkQOeSJWs2NVZ7Sqy///gXA1Y8o2cFSfcN5kbK6GJXil6LTq8EEoajW12bcOl46mGsIQCeRWXEHCyGHHtvRrAqkEKHiMKWNiyBpC/Cbp6G2EL+TSmbXukr8+XHr3anTjvXZH8JWKHMd7Jk5OuC78sZqigRbQNWuAFc4YjA3qskfLOoRM/pkAMI+cptXDFGUO/ylXCzr26u7QRkvqlgMYyrpIzXbps1OnXB5auOjDHb1EO5mIp3LqRu8K2q30FQCWOrb2UMYiAh+8/iUN5LMrQ++a3/FAv63eSjYb5VcwUTn37Dts/xXgKt0Z6hxoUs+jvf0XQHxmG10qr2Kzj25A7aahyqhTvV+7J6HYFbHTy1+5Y6Kd3RaMmKgBgU0P3zpfASvyia8LkYULaNrypYjvo6aevzAkrb0HXXAykkdOVP5c4kWc19wbqlAddjI9HXlMyTGosknA8vBQSzG2VjLzdYjvKP6AzVP4nMJZBDhzIxMXrhTsqXD/bwOkPo1p2IDxw6ckcAidkoIL1Xfuevj9AUTCflrAdMaByYP3I0GYgFY0JdVw992QqlP/+p0Ol47VeuTW9UEZ/nrPlAM08g6PuQ9h+rifZcoZhTJQWUWWwHNlEjgOv0jMVLCKcR8e3xgFKF2TZpH7zGCNItLsAQbgBrwtLTdI8uOIi0jzpt2w+iAOsUKo9b6/1mgNupn6DXRpjm36E4S9joIh5JbVRsNppv/iXUtNsG44WptUHhxM+8fh+zMW9Q6JdfBEAShGEZUDc9IAvSujWxEuzDk2A1Jg90o99nhbf3Clf5nuMGDzpm7m3JCW32lEqN08RJeXpHM8KYZvGPElyYDnv5BmGyVIv7jwB37FarJvM45DMHJyDGKhD0f8UkvaWtG3xSMAUx9Z9up6FQ76V8Yth+2gYayBgntVvBgkuZh/oIUm8RHts97CXPNz4GK68c8vIQn7fa+5y2A2OQu2buAzriV2OjIRpT71e0tqTFRGNHd5OAyHMYdOeXrHiNvPwvntIN/rSqsdX5ecW5nX1iRaEszih+RMheg9RONjpmDRK2oaAFOnmTjNf1u/nr2G+CO+/u5zxLAuKX+AILIdZ9ib2o4+jslq1IJJgiQQGn+hk2r7Iog+7VkTJBprpTtpv/wPZySQnUA8rhgdg7c/BcoaVSHLPp+kn1HG39nmPpMZqkN4MKrdmyTQAO7I1U76Jf/jktnWTnMcZAz1rk0/Hq14Jprr8aj+STsX8Z+Qw6KBzkhF/uvKx2poHqbhtxjmETAVnGB+f/bjKPff1VcOFMJW57QYBs0zGtlI+6WUjZ1vgTxot3r+V90rcIl4dpg/uZjUj7Cxx5XvjZdzJGRemUMqJSV76MONJDDcoyTjk1VJJKpUTiLLvUqdfVe0T6EDb7vHFkWXv17UyN9fOl6e8nwH4mawHzTYD/hV4eueQfHRNbaSHWRprGQsmOBuuZ8ESG5DednRSxiN/T6bzU0ho/QbDTvXYZTJZflnyxUZpRVl/yd7i08YGWGqL6VQu7RKv7yBwvjc7STzCdPDAuhZEfYmedlR30nGOuf4Jm82Sxg9Fn96VV42yIFqJRVK4JVbSn64QVRiC/x9be60fCnJ0oU3K/VJtYC9NSk12QmQex6jIClm6n0E9pD1sMmAiRRyfemo0b5JkfjlIQOMtRXG6ljlj56sPNyncWL/thVL/qKjnqaFO7Oxy/MYWYRVK24qWPOQr0C50sE3Nm6oFc+K4EHbq+6kRIOcKA7xi6asRPsMmuxonrj2pDYd116hdBPu5FTfd7cIN8FHjYvDDbWrgBx5KOcXHZbWIUUMFMMEhmwQokPJF4KCRaCuBmvnViMnNY+qwx5VaJ9GWx09UI/DPIbRCNh2L+6QIhrcZGverNbtp00V4WgZ79bqgF27NfGC9fde1mDkq0px+P1tUyVacIVBM5sdkIYMyS/Wy2uszwuXSy66PIRYb9qopQ0LoeXauyDOwONAzQSa3UFFptb0n17dekoyYBhR9EkgDnRYgHgv4hOHSYGiYQF/hel+Njdqcozy9G60GVbn1K/lcFolK8YBpCSSWR2oVlrn02dVLxxmKMq53v7G6KG0fNTG20Nc0llJyBRLyYuBHV6MjoRimF16Vlm8hOkkycMuyN3D00KByMy3JV2E6X0GggNTvfBQkp7xWX4+GtXWgL+axPgiQ3UBLkjzInIB4xevaCBzzl+A/AngFW1rOE6vhcBnwqVa4F7XQOvW+FQsW+noTs7BehfjInJjlYb9nXyJMcroZ18A+yDtemkUpGDcPdwxwth+nOcnb1GtxVseY25NX4QnZOD5fM3RJgajvlynAsyQCoOSaloC8K5MUnPpjAv/Ev/7lFsKXbtPk9coi0+yy7F7s7uRIidaeZKt4jO6HsUmBw4jIxDgqlQJR25UKUSdikdlJDzUXA1RGJga6kRX2j1gYsjQEq1Y1suZK+7JT0UvB/8aI5qN3+AqtHiduuSq2SGTM1QcXSbubeVJ59mEazhnToW57/CZs7m3urLARJm7GeFdevcQGPW2nxs4VvXI4IA15HxZ1jJX8IumguO+f8VeBNHOCSom6OqbrUCsARqYAoV6luUOcUKQnbj06sEqF88EKX7iYAp094bKTqHMwgKFECPb0KbHkYwIN7OsX3oWDAkH+qj5KclF1BJz3/lhib46JqTwG0Hbv5QgGBFTtNnbwhH+ED/G0KGe4wCcLtY5PhjFDZPgF6JqriHZXMfg2fm6ZwpHRoDUufFOZblbRC7gPSoZALztDM3kUD8gGlUnSDn0lloAg6JZlI4Q7X5q+EmEdE7wkyU/Fujbp0KOK65EvsH72RLOq309iZbTHOPrgDdH5td1n7E5mjAKvYPgOYKg8emWGLyxL4Jp5tp4Zn/UEXEoU3TGc5AqnOiNY70P8al2Du9/Yz+s6glEJqbostLswa8IQPMqqVVOsY6+nSCM9WgVUEjj5IYVm9gr987qomDKLePlq5RW7XybCVvDpnRhC5e0fmlTWJ04dMaUrs7t8bNBdR7TWD6oc7+XNBf4FjKO07pb8R8CnUpRD60rqWBNRj5DjAFklwmb8VwypjF0GYrmryAdbExjXsM/NhCOmzcHSVy7WghG0zsPTVbAidUAJZ+wrzyRZQI625ClmdlxMpQEHxKt5bjnBSHoyXHI0NJnhOj+huZkinqm6d7m3uZl+mrIqQ0Z2TuQLnI2APWnu9i/YUWYgyu2dEu+bf1MAcyzAifhyKnUBo00kVfEZoKUHNgy+vefBwllILNiU6+Bd2ypv2clzYndbVEGz9igJW5IQ1eUE9rroJKyCqfzWwk+heYHY1gRFgvDVOx1EzZ//M/V7nGDM28eKZ3zB7t9tzCBh+l3yPFvbjWSJfVPSaYfJFf5bEv4k/0ov+0Gxmo/WCHXj8o6k56mvcxSx3LSdrUjsxS9vvNIjgLo2cjMXCnXUWQyaAS0UWAGTAa6X2dhoEYAY/+Y39ddgufi3Lb667tPkd3gnDpMKoZZRzsPCDh0FSN2R1NAiUiyj3glQXbl18FitBDa00aelWuWdlFI+dOzL84JUZm/ZGkWNMCF+WJNpmC3C0tbDCDo8nWsuwzVvcqrUUyu39a7PGIhmxLlNszf2GoWjGplhguds2Qwu0VP86/LnEYVtRmfNZkhbLG6fOG3UTo/zU1/2jxKjDQc0EBBVaT13dvT5cfLj5Ct/j/lN5g5BMndDfQYT9Z0r0EpK2gN2w4JtTZKkzmqCLcTfz+9Gg2eB9CodskTwV98uBQhGe7LRsfTXUyqC9VyMp/fTTn4alqEy8Ztwy8DbXrKknYhRw0Nj9ODeR4VmCaEA5slfnvPElQqPf6EMz4d19xHvrAhDp55nZA6odUERLg+3Kuq/3uC6wG98owvSqTX6HrqJqjCfpvJviWcdF4MY9kBXmAZKinuNO5WhTFG8+CCnniKbxveqCMrTAJdGyCM2Xd9uoDXGJNU3qJY/bf72yXzaiqs5hz3Ti8FMFP4+acd+7V67IjL3cLMWNTv3QfjzLRyl1Tq/YTgIv0KT/iFe2slEvPeqotLOn1y7IF+s81Zip8PpMk1G7MN9+NhbAD4JAbwhEZVvz3LrK4DRHwSBCwjUgjSVWVYUkHL4qjwCvYkrDM4cmL5H6oy7Vpr26ZbaxGC8XMv04uWir9vPfor9CmiPw7ZAhYKwR3LA4e16GzqDTpLeM8faYf3DG3rbDn9wJHJoXitNv0oXlFjLMOdUJyiAfT5DKJm4xfC02Srkto+dB17o3whJi5jzqWLLYmHrmMet1E/39v/vwyDL+jWMoRufZpq0/XcgDRg6OvY5oCo4qqaR9LFuayg6SE7j4UKOlEPFLMhTah6RfLp8C9jU091AlmL4yXXnvqDwLrVs6ze4YM3ybE0VdfvHACJZnRpJp1k+PTUQvL5xuGlPfGk58up93VwgYWwht4gA451kCHaC7keutFKI7EvZklr0MmG+tdBFc5S5OXAf/Tn8t9e9Q6jbse0KtSnc1xtip3E/5EBy6b+97QmjUo7IR2i+XHy4+XwEbyEk1WHBmeG1UvtoobpYDwomMRSa4kxk9KVqONPCM8fmWBXyk9fSpR1QPRQpm3JTurOMrdVGOUL0W2J41JhZyd2SVQ028gGCrWtoMRHQ38bSrWCNxyGdyqu4kFQWDUq1iv1q36JEWw/YM0RpQ1jdmwSAE+3+nVicqqSOd71xQBJZ88oFjc0Z8BJ6ivFnf1aAPa6wv8QfQNqEyUN+u5W0E78Jv4RoU82XryC3MfTkwjZVyl2DBcAzn6ykYilfhVmDjndbOGEOhy9oKa8joCqk9BXUNvZhxAdF52K8ObJuCmFqvVuAugXLDSFTmjrtcSdSK/fGoPuCwCAKIqLC2GBH7y62lVye6sneL2H4IDjWZIQwYJkGaQX0Vz2UO4i4Yc6drVrp7bkMvEPtMSsYgo9dIbQguRnlb2sGTDPFnNqnUFAvpMjcf5Qfj3ebd0LBzQo8wWifDWMx0OTEGD3SQqojXGRMUAH7M0btgRU81KD4VBdIHiLm8rnggJZIeA1h6LxXxofY32Ca5rNmY+5TV010llZAt9O+CSH08vFgbIA6PyAXcgbpF0DuiTgnEDriyRv7NlE5MPKvRD6jd56JZ4QcNATaKbbKkGLRaVlprSKApO914BIIG6Gi5pb6uhwfchbDUKWmOZegh4VBEH41pDQ8TM9/A5HLUn3MXXjNF1sLrA3ABpiQWeIZpRBYjI5Hkx6SZ1b9hUG/PhVHPt0hiO6j7C275EdBZ5TE6xfZ5PKXc6sdzAowb3AV2TOJ+BTFM8uUgI0WZ/e4L8FcO82FGGwSVnU3aj07Oj6fT5bXBFgZD5/vr0bWhVc/ib0DD7sQrcUVPf9GE2HkQT4gxAG9JVFnUNf4FrL6hI/ioZugbkTPJmxNd/0CXkDiQGKVoCCUGi74FlqNLt08j4VqOkNLklxtw9Rl/UKSa6gDtczdxCAyWIuJjKFL/DB/oM0Ag1JY2KiQNPWoHU8HGcpZuS6Ln0F1tW+O16uxUZTs5a/rirE8HkgFFClwx7varutIu66+KiP2RUbze0xTIzord60ENysK10PtxUSCO/898XkR6mkSyGRUc/Vb0KqGck1WlqhrIEeY1zpMWczn+D0adpe50+Ejj5cfLHhRi6bEZv7yHcxInoiIXer3vLE9hrMPSz5KfDGoAYGP4VgScs/3/KZFuUDLbjuMg3jJg6JAgGb+73bkrYHTeh9XaUYIKxYAAFtkKi/JqsYJzwQK0eJGHKV2S5s5bX7d7ZkXOXexTtgHQb+3La0nd22jIjOAln7Rb5+9HuputL/H3zarVg7CyhQUvdBGcUiybl9u2fpn+qiETx78BroncVr3X1re9eqsR0KZeBsYybbWgZJhS1g6TWcQR/Js5LlfhGAbd/z4OvPqvSKqUrqWzxzVOk5Jj1sQuCK2bhxpDWtGHw2dXxCfuyHUhbddQg+ccGZN/RpGtW9/7ElXa6jt5Eh/r9S2dg2EJv+0MHpvj1TtJFQfKZJWd89cGBYgTQ0xM3de4uo6xMCU+c7nt2FYg+qmYrHDgVQlW9gQjCdYEj/rSo/OD9lrHb29JGRMVm28Vn1V3oR1pCx0ZqqoWmmAdrS3aGkasf3Hrvh4KdNwZIqshlWCHhqb0aI7O+BZbnE5cDylcrnzuIAlrznBCRx6I1+jjvZnCKT4izAWOGynmE7G4XfpA1LghtIWIl1ysrjr+C9e3pQAdn2YLrmLhKztky4caMKR8IBAJlbLF3RK9c0ZUscN0PrpJsNHHjUCJqJUa9eQiZFG+1ykaa5BqcGerL0jdxsB37x5MytZtFwcphXMwhqqNmLZiSGMrX3b0sBonsipG29EJ8HtWGE2VOmwKRzNA6qDUAROBmSEpAqf7B1fQM0AMmARXq3lHcUNq+642HQ3WEF+T1IqDA0t3+YslMYOeX5ntatxhB2PMth/zNa1es0WMEufR1178NjtBbaEZJaxlEkHt7PytlSerB4yXhDmH6IXBzoH6sJd5kVR6+18Jcs5rplYUGGLEVAAAfn2q8U0MXPLj5cfLj4NAgPcu3kP6C7lt4k7LlaRMIqN+AgbZCJxynjyLTH5phbMh2vyOG0ka5ZHQBGOM4Otl2Czrpxw/EINQ+HUb4UnqmpRL9Un3FOppxmR0z9gR9Ve6Ul7QSa9y09iwLoOybMEiCxhVGc100WlO9ZQ3ZxQVLoFIv4rWuX9p38VvoU5BGp3eOaI4050BYdVDP7RWGEJg1FaQqceQFmrXUnVC92UKM4ygibuN9zBrETJFv4erfuRJjUa5wZQtXU4zPMIVrg0b9SJmzGXhXkTym/xLPgg7ZTYPOunLur/uZIzMBcQxt1ANP6WYHe58Pe8yKgpViCEWbitacU8Ng5qK8kf6OYVlyawPGUE1qZmCqPpjZDUIPcpqnv58wb0MO7ke+fTUybNmzYievGrqmFfHoLDUB2znnIEJmzCussdVzI3SxvmWvTWVXMA7i/kVsjDC28ro22x9yE7Plm2C5ih4gzRi3ajC31lTUScQMhxISfHoAPE9IHLkKo9JbU3R3tnS9OO7aA29N63gN+ALgvsNRJMEu99sADvUQbrBoQxKYuUQDILNRODIa5VmQ1YyCcVEqxhe5dVVaZelMue84pE6snCYhXOuP1Rl+o+LQN4zFw2J9qUEfAqekWJ+nTJuw5zze/3DjP4boQ4cKDGQ4iAmlafoYLAEnURUiouxSiQENjvkF2bIYvjvpc2m6Uc0dR/bUzzyzUCjJcwkO4mJU8/SW10DmXMVMMaXrVZZsOKK+QSq4Rm0oUdneYiJavX10oyc9S03OwfauVf+ut4GJmzX641ZEm0CoeJ1VvHtKhNYZzIvKBiTFg8kHnNAYC83MocePPnFdArXca4FpXA1GJMw00ad7X+GJvbybqsIpO5WSejch2/mqaOBHlqlToL6wHfQaWrEKK71w3qx+2lrcc6UnUTQrmszrYBJiGwGbOw5SrbVh2Os5HWIEIvYOZCFsCFNCRx1RLUquHUGU1FbZblrz5XsLXQQkl1U5C3LotgHtAVcvKh9CkjHoWmusEcb8O4tO29GwCVVUUWHL51eW0Nir7f9WCKOe7QWBkO74JW2RhjRy1WJMUd/2vPPG+baMHzDAd/k9oT3UBRJKAEboJcJZHBQVj5IhpMNkOjeouPwOqTvxRLNBjPv7HUgRlj/B2VGuSPFPXodcBZtnWDJBmJTAKk6KbkYLhh9BjMM8C142JPeEkQ0M1Uo14y+bqj1DBEdy7vgvqGmxR+tysakul+7L9B2VyDLxOY+VybUxhDtrlGwegJtk8jCZbSEWWI8VW86S7Hr7sgGn4Zy6CGTzmnvCl2DGutQ4q6GSj48vV1TRCPQT2HPDmLADmDSLvyNRPyR0OlQcS1YsujJ7uRXKhJPAGdynzy1STyE2mG3wr/cwUPYFmJVazPkS2Aur77qd8yIqQN1l++8FErW9ZKJOMNBvaZawiRFr9ap2lqxTIdwW4twSi8y7IN21M3sgPc8WSCcUvXLWIM+3xMNPAbHZclfqgv1aBrNpJOepOePS+dU3hSNRpTb1AR+rSIeiQVwdbkWxNKH74q58zJdkD+eW6b45uMOn4KAZod7wHkP4iL+GN2gt668OvqJvcuv2foIqu0Mh7BMQFQyGwOQv2ye0Yu3yfLTIfCSzSncdxhMeo+Uok4m0o7uPxRSiW1EvGo+tHWet3oqiV18xssZdIYqbfMUnyxYB3E6vFmRsc7i0xzLxmcB2ApoxclkmGINR75HfI74vMDvQ8z5Pd78/dQJYVsXHE/isWKz6FFnTXIepUR6WNY4nb17zSuj1CZClnoxvXBn5p8KcKYPkOlWXm+OjAZ4AO5GBaceaa1tuH3svtEPHdAdv4sbakWSqp7VQW+M+lJeLBe98v+w8DZamOrjZEPygJL+VVRC/YiTRhujzoSrADZ8k50LJBoKjxkInWTZSVQO4+ueqp9klQL3m+VB2GBfCMDLYZC1HHID6bjryUnHzwDEZkzjmmRnrNSYTigZBzgSsze6HmJxKwiT+067Ppf/aE+3lFgF00yfIZM+25rbCJHXStRkv5/LODhyDJZ+cw3Z7ESPBGhaG45X32WRy+oiRkQVm74WgrJ3INCTC4djhmnQJaeBFrbKR0FZ41ZC4+dBmVCaunbqAziGmScJHHyi5XvE3gndo13tNlpYuSnsj6hQxvTZmTUa5LguB3YQCvP6rLTvWM0rjdfO+WrrKJfsONbsBRH9rJPq3LgXw3XuLiAZIgrcQB9XbGtFj27eU7gnH1dZrIW5DRcz47GsBUkHZJWONTjJOTE6myxN5xRmcOJ8+izRqcfXzCthFD7ni/X2Vf+4L5vSEi5a41e+TWbrxAf1oC6F9C/x41urs5pHmMa4gcuUzKPDyhLuh1ITkBh6q7IdgoBM5r9ohRa9l6NA/Q+fkOq6bdqjvEiEKDCvT79qh5r8hWHpsNQY73c6XB0qm8uOyrod2eb1kyO0PoZlC1EgMfNU/SXaZwrrg0vI1TbOK3bZ578oTm4qTewFy8jYoVxApZfqFFm8D8zv8TZ7mTLUVUDCSYCBpP6uT5COdZ0scT5JH3yASZ34tggDlR3q58mcfsyI96SlWM0EIl/fPnwAAAA";
  const MANNEQUIN_BACK = "data:image/webp;base64,UklGRkyYAABXRUJQVlA4WAoAAAAQAAAAGwIAnwUAQUxQSCU8AAAB/wc3AACCTVTb1mTbtm3btm3btm3btm3bfSMiop/dW9FW/P+M5fv2ESeSxYLsKN/J85KEhmu+jrs1XQ6W8AL/OqPbQt2UsF5WiSdIqru977lY5P77XUrPBC00ko/qLRm+IeAmtrleoqdaS4mLLShyyy6np/GHk99nyIefq4HSInOJ5dWdftMVaWF5DTXlzybONtzO28l2dWmXNYVtZ2nV1snbLtz2K8UqBXVtWc9XyJct0+VykvI17/Uhg7O89/oyLOndJsFG3Pf92g5oFZeADVYhH94XQyLfMpnztE2XzFjge722BIGSaLfQ08fGVpSTp5yNv/ywbJo9j0itMIwCPch2+WsXnKmHkHa/e5Mlkjn7QR+orncu+CRoSxFHbttIEizn0pjq/z+4tqS6e84R/Z8AJXp7x5IUJR4oCpiI9Q34myJGOE9MNl/IoyjwRBE5tpYj6vo1W7mxQJpWoIpH6f/iPZzBDrAD3V2FpFMo0n/ABwgI6jiCQ9p1AEdE5Aiwu4tpCqgdcLOaI2kQeUYYiDVYwgIiggJsoMaD+aC5sbQ7AD6GNNc1+qfxMhxwZ7URkpTFR9wH6CN+rmP6Gu0Akto1auSx+G6aXQeQ5DJpqSEpYidiiU7ekixvzCeokOOgbSRJSqr4o+75bo9AREwAy/LjJN7zp7l73Lul97nn3pdsAyx6rGizpUUV90nU5q472l5oGwNHaOJpQDBbBRRPwbJiCgUyF9vFB/UBcHarLtxDksCRS7be5632CPJRPfBlkpywVh62rQbs/10prb3f2oyIIoM4wqYFaRFB0HAIaCIYTlCxRCFYzhUNR43p7fTk5qRY0nuvRtGrxFgSSa50zvEAFkBDjAULOKDSRBzZYAkOa997/xFm9l5r7bXm3yJiAnxR26babbRt95xzhYaXy61mS7IUTuzmbqvlDaf7YWZ+ni3aYmZm3mR+tpiZmSGg5vYjg5JHTmLLI8+aDq5VdV27ct13zXnXaoqICfAsa9vjNtK2Xed538BAXcisaqBAttAVUCnUaic223fPfc/NY3bAboAd+/mzEX5s21JPROHB49W+mxGFIiQ8HvHcAqPAKiQwJvK67rwyHxcRE2Dp2T+3tZvff3w5gAz4D9HCsQxdl0hO75Xpydmm955VkGV2+RpZ1lX5CL33rmiTzlTBspzDG/qAKbpievjfcv4znJnsImICnoP/7///V+Xt6R1B/eabKG4tcvFC14BktSkjwj1lWLA6AHT+WmVfY34oqhJ4h4dGz70ciV55sK8EHDnD/Ytn1YZ56MRhAdeJfLrPLo3oqAXnJs5boF7qv9gp1BRV7YtSQLvmk+4ImcVYq+c1NUYBrZuPo2FXAoWXXINQKOizSVWTOoSWjFFNBOi3MUmVxZWMEbaBvn0QlsVUwXqEbaB7G0brC8RT3ZiQLTYgom1LyJg6wRTljWYCMWci7yiRVGF17wGi9rhbK4TR+IupyUDY5NSL48VQnXX4OiDwuuHWOgEUnZ6TAkROyUmPFj4pbqFA7FC3FMGD60qA4CV1WOjcmQGEzxgucDYCxA8LFzeujEEnXBi+qweXxeToPwI920VL7ukaoKglWqhMrzy9G6iaHyBQdk9JTQPK/nKPOHn4LqDupjcPCJJPPwMaF532EyJP7f0XlSBo9RsiZN4eoLT3UAFiqdxAK4h4VnzcnwX0XtIiOg4OBYrHdh4THIE+NINzc8RG2jNA9Qnj9wqNrd50+ztaLTQ83qcbPFkrNEqLKXfUT2i8l0g593NCwx1o3yUyKmZS72KfwFiYTD33EIGx9k7qwQ2BsXkB/VRFXKCdDKAKi77Xgf6KuDAlMwD0dYoKVWWBKCQoggOABRWToPDwYQLwtIsJk8oGGIuJa9eXGWZXlhhIGYZHjywzTKfLDIk1IkIGIlAjsBQVlxqErBCJywwhLDMMScSlBnwgCqZlhhCWGT7k//9xNIThEEJ9AIYDUB+YhkNifQCGA/C+VQ12drA3CIdqX2BI32rRcCOUJUJvCIaQsAsscSEsRCgU1swGppxdUygQKn64/yhbHL3/hwpx8MylImDMokvPCIPmku3AnNtLmgXBPVe9gUG9C8YJgeevxgKTPn7HZhFQ4AeMumucCHhnO6somzbzv8JRwKxFL/C/tLHs0jiC/2HMLnDI7sqAMffrV10ZzGZXBqadNMmVobralUGS/rcmRXFlcEMsY+J+ksQuCIELQ5XdleFpd/5nYpf5KghAhFhl/VJXhqvBrgyPzBYB4O3HJrv2gxC0eLHJOxYxYEdsgvzEwHUbkzTeVy4GzrcxSfsyEIQ2xCLjkChQWxnEjEAU+rozCBIHgMzscdwsEI4zR9MwEIdmxBzqFYEAw5oYo1ENFAlXVMYoKweRGKg2MkVRwAqhAElJTOGPQCx2qD4McViaLRhAktihamQfCEeMWSHZPQrEo4xsjJBqBRFZM4UN1l2sEBLL3v6eBVKGjwcx+f4rLJBjBVH58X30y02vExbbt75MvSkjQFyW+HlR7qMiEJlNiydQLWH2o0ID3poTQrGC/UtAcBY2HaWX940q0QELFWolfuoBwjP/2CxavdcAAnS0F6VmPLdXhFgDptFp7EkQokuy6TR8lxi50EEln70JYqRBotKRiSBIW0w0iv1QlEgShUxXwIVBkoQJcnNl6O2l0JgxwuRKD4UkSZhIEoVqa10ZJOl/CzNdoVCCSZiA3Uydsb0gTtWT1NlWJVB83WkTrgYKFEBmyngPB6GCKGONFCpmyvhJIFaHuFPFa7JgOdJKlYx6weJbTpWN1wUL5DTRxP+8aPmonSJje0G0rvh5Az2K1wgXWP0BNRrVpeLlbJQfLTAGAduURYlENUzE7O3eRYeOdBCyT8ygg9QgZiZ1UsF0DQRtZAYNYgJETWAhDSobRM3GWhqcqxY12XNoIP8iavJ208B7oqhJT6QAQiBqMXZpsLswqCqQP0rgwtB3afjHYlFjx0DBd2eLGkyFf8xzZeinuzJELGr6VRqIsDGbqaCqrgymdDHT3e9JBdhdImR6sAcdDowQMr2qOx2i704SMVdVEx3mj+oRMdcbgZK7KkRMy1VahFQKmEmf7KLFricniZd7soCaWfcIl0eL19Cj4JgiWEqf2wwUDUpNECq5y08CVSOyRMoTj5UAbRcfEiTLwtfe7QnUbRzvLUIW7j74SWkyUPhi1eU64dGH72sESqf9NX2E4KgJ/BEo/mxtqdB4L+9ToPtHs5cIjMMjgPYJ+8tERXkCMODKrpZ8ITH64iMsAOt+OrZSFg5fv/DmGWDEWSsQlsVC+MvDgCFtGGFZHOQPK/se2NKGEZbFgLyyaV8aMKcNI2zlf1aMVswHJrXh6p4TfK8LV2MbMKtt8dV3EoN5naJ2TE63AdMe/GTb+nFBffyt1fNajKoA+27p6X2m5tKChVxNrkEoFFg5OT3kt0O6s7mZjFFNBLD1qe8b1/ExGSNsA/Yu22/9mn/JGGEbMHlyZH0455IxwjZg9vKYniaOJWOEbcD0hW2hf+FUMkbYBsz/UuJzwz/nTzJG2AZG8Ex30oiNVr4kY4RtYBgbvxjzBEeSMcI2MJTz37srjRPJGGEbGM65D+zmQTJG2AZGNL6vJZ/3FKxH2AYGdd1Px1bKPKduTMgWGxjYWSsQlrlNlDeaCQbXhhGWuUyF1b0HDLANIyzzl/EXU5PBGNswWl/AV3KtPevAONu2hIyp4yhvb56YAoZ6JvKO4iVfb322Agx3j/sPmVwkvD4yB4z4wjUBXtwjf9jU78Gg58Z1vxnwJc+QVzbtSwPjvunloldi1Kc4hYzRivlg8FcWL9l5gkfIGGEb8MDpo3/ZzhusSQjbgBOipzed4wpdl1GSDTji9Na+uO18IG2bemmy5QzwxeXbumadCfAoN3bJalOq+9/UOOCRm94q2rdjz5sf/XSKHR4aPfdyJHri75YtwDFzt37ih1/ZbW1adSKf7rNLIzpqgYd+6tI8szjaVFr/+KapUQrwVdsQESdQyIsT/EOBxzJRcbRp88Slk08uB25rG6JTulij337pAvBd7v/0tyZJZPwVng/c976bp/8+skwOGaMV84ET7ysxbUrIGGEbcOTSiGlTwYoRtgFnLo2YNgWU6K+wDTh0aT5Jr469kEfu324DTv3le82/ma7zxfWT8oBj/2wexXCPl921HPj2992tFay2e0ktcO/k1Ivj2ewtDFx83XBrHYMdeG8TH4OUnPRo5lohFQE3D3VLYaypX90Ajl5S18pWt2QBXzcdZqmZXcDb/y06mZUOvbgN+HvN6Vw2Mk/+EHj87qrL2ezTtbq2BTh9RMUQtkmrXPfmi7OB269UQlimWs58ugx4/pLIPHbpq/zjFuD8dS3s8sAC4P4KOsQqwWsj+B/cl8sqPVNBAM61sspEWQScq2aVbQdFwAXMKA33gBA0N7AJMokBOYdJrKhWDNRutrJIUhIIwqQkBpGRTRTYkMweGIMwxJg5ZGQTBzYkswbGIBAxZgwZ2USCDclsgTEIRYyZQkY2sWBDMktgDIIRY4aQkU002JDMDhiDcMSYGWRkEw82JLMCxiAgMWYEGdlEhA3JbFBTA0KypoYJWlGEmIhArSzgiUBQIk8WuBYqKkKvMYCigrBUFfqpMeIiRmWAvl705ZtTKibnpdtYrRmrG6VbzGvGfFG4nlI12ZeNtYOF6+tGX7arlMrJecle8rLasbpRsn9g7ZgvCvZfR6V6si/XR56qICzXGz6ifvTTcjX/Uz/kZd9QqvmPSgX9qJ8s1eRsDfnd/75cKLKGyOecLVOcSRU9Ny1Tt6gj8mAs0uZ2JQGKRC4zYL+SbG0ViV0lAYp0ECvJ3l6JSKmkwPtriCWKkGpKlgfvB08Qi5NYU1CcougytKrdhkPVZSiKLsP/+7/jn1KXAaHLQP6vFLHDAEinKKUuQ0BrEin2kq0J/8eGAINie0IaJEBbslx2GRC6DMunFgljS/LmiU1sSYoPdBncz1MJuYmRac1AZUkSI30P00lRxAjyo5Mg9Xmj3IXhyAhwYYwd58JgugIujJLkylBb7MowJ5tWZrMI2Z1HK4xFSOLvaaX2ixDcSiuMRYg9yJUBcCSlPO1CRPajk/IzCNHazVYqnesWI5CURKWpcYLEhmQKKSqI0pr1FGoQJxEhNfQZoQgTyJlHna7JIE5/jkmmzWWLQIEzQZSxojMixZs2SUkgUo/ebaWKjGxCBe57iCo1NSBWlUM0aUURggVUhSKeCISLSpFrocJFoUhPqa+cF4OnKszqRjn6CjNflGJOqbHsC7GxWmdYiMW8yvSF6Cl1dn61CKw19zVl6CtNv1KCq3OptbOdAjSr1ebJWwqwwmpzYtu+9eNSbR+4y75bV+oNn7Bvwnrz9gP7rl2vN0KaN7uyxEDK+6gJ4lIDbIuQJQa8DxvTMkMItiXWHetDWGb4kP87zyEsMwDLDInLDMD7a4hLDUJ+IApBtCyE6gPLgGUGpmUGoPYwVSKfc+st0NXrQ5gQTItudtzztTeODoEb6r81HyeK6aQ4eWVbbvZi+F+Hf1T5l20bXAt2TLXAzRf/kOrlUhD/4IMwYEvObhaKEB9Pj34bBtnzdTYDwcuuqh6DgbeSXAdCG2HQvl8nGrLbe0LyM856HeQKfjumDA4udLBPojXLv965tPGnUZdui7C8EsMRIqJ+cEBDJfuEYEzXN3fsgV/PzFGvLOcGkf0NDoBFlcxjbZHlHRhoV8UCbmBxP++IM73GKjX3jzBwr+1zeEGfGzB5CJaUWCUY7O9xHh9A7aMdEj6CeQBLfvwjDLqzYAUfaEO+DjmZwjxMhmRGNwwOGmee4QJdI8GRqgKEDMEuwBBsHj/CvEMOZMI4EooWg4jPGHGxzQI00ikYDQ2LhtDjx8CZswCP8qVHEUyYRYolPMrjKQPYAqPaq6SyBUblHNAcx7n5YDDSIGqO46Cw6Ud2nKtHgiGkUXEmhpId6dgkHxPG/ffN6OkWhjBhZEvJV4/1qvujZ3PbEBoNxKlHPBL+y8GQWbSJtITHqxPvMMPY8ttwLDqbsG+HLTA6U+JJP9qFDcf2pk3s7GiO42F2SLq9rEYDcTBImw6iHWQd9JJ0VQUHFIx9mESKmUxwuJJ9wpXSOuBwdBw45ARVlXDGwGVhQxEPhg47aaVMtlJaJ8cmFHKxN2hnJmb+ooBbY5LNGDi1FIzZYwbd8qQdz7rlqJUy0Upp3YA4FK95i0HbJ+x4CTmCMYlmDFxRKIS9PXc/YMbzBa5bKZOslNYVB4T2PP4uM775E2cwJsmMgfPChqI36LZoRv0Nd62UCVZK6+7YhELe01tzN8TM25U7GJNgxsC9pWC88pw1f/kKM+gSClspk6uUVgGIQ3HX7z5oy8Xmv8247jRgt0suY6CiDoU8+2m2tK2YSRcq1u99QWKV0qpgCsY/fLYpl5u7zGCCzsfaxNrtoHN2CMU77vpbS440Ymat5Q8mrTayVtJLKORvHrXkudvtIFaCqxtJ1c2hdCX7UPzRuQft6ClmHmbQakxSbRdaUFWhkGc/zQ6eskP6LPGLu6G2lTIU5+4zpDdjLys1Dz6YUt/5qx4YE4q/+u33WDGnmDkMUEs2Kb/dGmqlDATM7CPFxqoZG1nrmc+bVPNTGsJuF4qDTVZCLOZmdHPoJRtU5TTQ8lo2gYAVSWToKWZuF3mi60lNYd6FwoZkIuzawUsojk3KdkBbi20ooKaGCNPeDCJNAjSn5dnawpJDEYFaCXDtjJhZc6aAJo0RhQKQJwH+/yVmHGbIFeuCtcV1MEKv6e9ic8EM6XUJY3MaukZbmB1CATGK7t78ZrFyLyttbE7n/DXWSzBUVW+vaJ4yYxiQLZouaGwl+1AoHXoDxMqNrLUhNKeZyzSGqgoFTO7Sl/WXnjKjm0M72ZiQGbTeShkKy2V9eUDM3C7UpdSckOaw24XiDLJqemLcZ5rBS+RLPazf+4JAgCRpejhfzCTKFyYJdPhYG4oIdFnP6cwLdpxZX0pNSdLFH0wooOmIno5nwMyvXEN/gGfg6kYo4Dk1h88fIccrv+AB2ZTckC6MCQZ7LeHxQMzNr9+dMSSJbqeoZUczOf57JzKGouiC7ghGr6Z7FjnM432IjUmnxgRDONeh/hWIeeMKXgKecTqFY3VDR8BhchiTn0I6X+i4ESfGhL0GRQVy3kF+CKOTUYNKEmN8oY/1OhSCnE7/15D51fw6+4D+CE52X5MfimIA0sn6SX4mhQFScjI5EnOze4JAR5cbUNMu7S4znLw3t62tIRCCl50+kxswBAAve2gnt729IcDkZR1yA4YA4BgpqRJrU4AqQuYWTTGb9RIdg7SMFFMDsT5IGcchjLx5L3MNYAAIYsHqy7hGooqoDnKKEFv/sEsXETKSARUC2AVr/ijrArVs0itcIw4Cppy2toypfpFrCKlCGFUJISfAmOYIXSR6B1XJe2/PmH1tulhf97QQcgKMKVirC2A0ySyqQFAFKFfjqMW6YBpPi04FqUpiVtGWoXeALoHxtL2pIiVVgIxIsTV2HO8gVShbMNMV0EkcT/soXyyXJOmDlPHcsXxCZhMhQ+BjJyMqHgypzho3pI9vmY8oIQfU7iVjJEkX/3VUfE0Qc7n3pDGKoouPPOVuyOXMaWN0+oaPGFWCOJx2HhoCzf+MrG44vagbAPMflXF9abd8TLkcxAEwOTuyTt6rICVlQsjkb/9PBiA5sk6fURCgTLbfdHYArB+Xkf32HQWkTa/+1QFw68rYAgbT/sUBMOHYimuDae0Oa1KqwbXrY0uwm1806h1faA1CDWZXRtfk2fwEMOnH/tMa8vhIGd0XmsulCyGTj3zG4+RzzpYOyEQuvdrjzk3zE0ZVEnNpGmvi0UXIGH8wKqAqQC6kLYAcPcYZuoF0+ztc7r7N/BBUibn0jbgcmR+pipB5TDdtiZTjTxxl+8gvJYtIW1iHEEZZx0EUIcUb6fEgvwBdBDEHWDOdeomQ2ZHaoEBkl2E+95N+CCUaQ7qJPPbnuUVtmHIIwe32b85NAF1CyMHc6+gnm2uFK3GxEz/d2x9dPzw4yto8OynHqoRQnv7LjnLi4/MbDlQBisMQP22C5L+DKonFIVdpFGzXqgDlKXxrucq6XxTip5NWNK6hSSzOs245Sqvj8EwTIQvzEvKul/sZ93yBo3aNCkGRb9/8SU5pWyXQRBCLUn8jpyiKPjgwKMrtKqfotvhFrNElMvitZ01LCHZcdzmMXhISphsH2EEXOQzy/ICEcOOYzGBCFv/JNwOS47EXzKBM9o16UuYfYwfnser2pBz/SytsgUx+SRPy598mVjbHXNZdT8gdP2EG2Vx2QRPSXbeCCf6G4Csgno501AryCfCWejoufoMZ7BHTKDOb9cM0HR//Q0bYAh4Dowxj/WB2mAx5/GNtaI7ZpV/VUS/TcfNf2UDWp7U4yjDW0Ur2kzG7xQQmeLwL8RYMw2Q0nQm1V89Oxpm9QU9r2UxF25pA7NGvnbwwzsC3WkeYd1PR9xYcZvD4E/9RRnrJh3pabKfCRul9etnHjrVM7yk6wpnjaS8rj/qpjPZv4/T0eIqnqoLH5Hi7sO20jjieSmm96scbDF2tIxQ2loyBx3PKiL9wb7aOjk0kldL6tLE65iCiWUeWImm3g8+L+aib4qMjEEfRRtY+9ZRRv/URXdVR1M3hM0deZoKemKJou/CrH3dwi6ojzA4RxEv4PKeMfFO6nnqJICKvNlbHnvy1JvxniJ+avVrMR99//Jem5Qseip3DDD73lNHff6QmDEPsSO8VHeD0G1Qt6S9xs5eVX/34k0YVhiFuqgo+X52LA/4bVS3pLzFTSutVs+oBO8dVYRhixhh4vUIPeM1C18M/jphSWq/Wj4sLsleFYRMvxsDrW1ecgLq6LlpKaf2a0Ad6ZdhGizHw+9p1H5D5VV1LjpRSWs9mV5zgvkYXUaQYA79JccJ+RRfXcVJKm4lkFlVhdoiS3Q65aNHp6iVGNrL2LM7EDbc3da1kHyHdHJ53Cz8gdaGqImS78G1z2w/2oayV0puUtOIlfCf9oKMyGOMNglZE3mHfD+KBtlZKX0itavaOnR8IqQy7XWQcZvD+IDrSWjZxIb13pDgS5p0vUae9rLKSIGpbbP0AROdhQGaCNpw5Il4ga+8ixJceTxHRCryHN7EXkaKzeXxuYlKHwnpApe45ITeFoO/YRMNdLwpAoi9YaMmDAJ3e8OsAhOBNINZH6rTxOgEcmmp9fW+T/3kRwaTP6LG9ICRnhzgoXiMmeomCRnWpmFjJPgYwBkE5DBGQqIZxqBBMWMtm+uwqcGjABMy76fs5kkcl2rDYTt78ycCjARtw5qk7XicyHk9Tt6GcS0UrePJ6kriUkDagsKpCMAepIDSOjSrAnH/rEhuWVCWaA19OJYg2gFhLgDUFgFvBCqIZWg9WFbMIIatCdOC7RzQkZAZARk++LcQMwRuYrHiqN2GYMipf0QPwhhCsoDDCABm9WujB5A2GevtpSBAtiSPRE3Ari5emkEHMp0IbYs8gCin5TqhJdKvrG2kF6EGKN4ZgxvlTWmKyZLZwLMAMmDtWQyHcqAjJuFc5VqId32zT0I1HVmVUI0LcEbAjUA3XTgiGAKImXAuG27UDVJJoSaSkncQbdeRokba2/EFIO6DFpBngRk2n+USKnoBvSf3EYJcPNdnb8y1LkGbsnk5riwQ4hMyiHQhpBo6ecFaTT4BzLTo7mqs1dNhZyIfUJHrE9qYd/UO0M3OKc9hIvinpQYpHknaYvLUDYZ3OkSI7xT7sAIS04/kbQdLRkN5m7YRhZ8S2SHEmLhkPDDGr2gk97gxIkbuFTwhpBzTFaubdRubY3PavRUgzzw9lDtK/MlXN3L/PGaktEvadQhDt6DiqmbTHnBGkyOzcojPjL82g3W8LnFDog+gVl3bNkN/UUGoDY5DilSfvtSKzcJqGfLNFyekzVnRagd0d46EdK3CXljrz2GJnJm7ZwYr7vtXSnkgn9CW65Um/iGYUfailrNlO6FCg7RN+IaQRp05pqPxjcGIrOReFEnc94F+3lmjoqztJsd8r8QT96/KTGlr7CymqgxIHb3cMmUUbPkYa+mOEMybIab/XgRTPXHQ2jMrXUFOMM6Rp6sL2pgmRKaBhq0SK3cTBSBP8ZC1d+ZEUsn+gwfpxcc19WGDdXKslq69TpJ1kdDLW4NYV3+hoQWszaLhoLzipzWj+c19TYELfiAcG5HdN01LsRHLIu+4pcO26bwipL9YDNDXOSU2X05feua3f7Ip3bUfN0pLpCji5bXOCAvMxvZHinXNt08wFoOW6QGf1fVaQ5Z/Au65GXVX+WaDp+THOyj6pnndd7nQ1bAC6v5ukqzgT9zyxqWrJw6DxncdJA/f66Klb+Mc6Ne0wgdbjW4kDVZKONrf9o7mmqL5/hubsnuSB+Er9kP4xgZ744ibQ/tET5Im9PFc32PcPWdMTtgn0cJg80DCqVC/sHAS7Wo5drdTDzCkEgvrVejmIDjJ5VsnU0StBl2GdBCo68pA+SHHQC81lHWF7QJ+evyEQNHfwK/mcsypW3lGlkyl+JGqcvoJfnZtqyIuYBjr9Rz2JQBqihwjx0QejggfmgV7vfotITd6BOoCXAPktvDFWN6/HOScEJTDEWyTs+Cfods5HzsFNWlRFJCiqfjyrncNOS4yqg0QnYcpPjdFPK3ZSq0XRQwhOsr6uQNGPAk5qtEBfJ7cCsuvsA1ITaqKQ9gAnScwORZGKjahVfLTH5CRAdiaFWKK42645wKnsnsAgN9x4VcwOY1LFVtOkMZpbi04i5ECAaFZVre1CKlpLl9aenXhVv8oiblhjl5sLbiKIeZnNpEqtJnuQxs5+jjgKhkEQ1R9P0db0nFthTCrlQ4doKj4obqX2M8k0KVNLgKcw5YWxnszkAmsnrwqhHK1hXZhX5Y7temoau7711VKiW6kqMOoyLYXgKSGMAX9fLfkqUI60adecbF6VmJO9G/R98+4NCMrgTl4F5OR2Q2fTZ28AlF3craUQvGrMJJ093lw+PEIX9tMS4CkxK1XVmXzO2cODKGvVEpOnCJkRbtHbualV9iAtAV7V5aY3eTAeHnQBbhAAnnbdAYdFaZSZrmopuoogZnPiKDDLGdSqGVKcBdn0xrELLPod70v7yqY/pkOKbSvaT3XzvoPvgP5DOCRA9O+xayRCnJUpl7lLCHDoJpxt0AjcJYRMCvvzmSZyEqfKduGXQO5EA1IiOFUImTz7HcFCMEBt10iitwB5yBOWEczEIxc1EoK3JOZR+Dwwrqpqw1+BPMJ/dmGwewLJQ6gXMQ+Miba+agFgO5cSshx9f0ivfq0NWPQ03SF9xXdUnn6VDG17SFefqBiCmEFwMNF+VUxU+3kVMsDYEbf3hORnnPU6SICrn2FCcLAmQnAptX9wxzOHNf406tJtEZZXYrTzzOSQ2peYgLEmAJfCeDDpORkRe+BXM3PUgBSNhCiHfPE+XbdHTb86Per2wfWrmmDyF6b8PLzr34Cb7spK7QCNDtdjffobpaLjmcN6trhv6fHb+fXyQWCsCcBfQsjBPrD87h4YsKUzXiMFRv/4z9RUbjvWv+ecBVnOndtzxzddA4sayaly7KuAgaciGOSDd6Vrgv823pPvVdORmrULbv6OpWhAR/6mjehR2WsHNi0RBv3wBk3QaTycWUl8pwUGXLJm10BgXp4GSPHoEMuAMjxh8Le+qokzHBLpSL/rQRjkyu2zB5I3l9f9bctAuurBkTWVGvjKtQuudXz3Mgw646mBbP2J1+VVDcQfHHqmVwOv/IILzA4qOj0GV/HQrAGU+jsvQlz6D0/dzNIOen3LXe920ouGjEhw4J0hs25S9h9tzoNT/e5O068VjAMHh49w3tc/AKcr2SsoDHQEmHIbE5YDgEf6H6byuu3P3zMWAGbuvRUcfTLFedcfcoNhUFC70SEA47YtmLNo5PoMd+B1YLk3reXp0luGgaOVn8HpfIbjtWzczcl2EHzZUhz69e+2gwYTh8rtPSH5GWe9DjIbLP3Iv+L2XHD4uW7nEbnCvHO3O89RAFAeD5oMYZgcf7ar8adRl26LsLwSw2oAUAVOnBrnvJqdLbbuEn/vBJavbEObdsGvZuaoV5YzmzMVFZx+mMH9mZ3hVkOyY6oFBthVscCANGhAegWPJ2f2ICMS/+CDMGCvId3GY4TitL2sFLA7CEHGI/2uB2HgPa9nGw6LNzh9GKCxsM4SAxoMx3cvw2DDVxsNS2240zayVnFsnMEjaw1Hp8eg0trKDEbTc+D0bg6VltwVJqcZDFMkDD5wjLFISy503nahA8TOIDHIYEiSA8KWJhqKoERwOp+hhdwVmI8Zi7iJDoALHUbimLnAefR4LawAsvwTDMXBA45okAxEgn8WaIC1oLDuIKneUNSfcgS0mIxDfRI43xZQe2wUwNaJRiI00iGSZBgmbgUNNkc9ljSAPdBASP2GJtAOWiSrB8QaIL7SQJgcgtwMQmU8aPGZBE21ihn99UYBIXCoJBmD+v4Zmvg8a2JSAU3F8YZGUYxBcRNosidNeNtDKmBTmKExiA1vgiZPH4Tqh1+uo/LqMUNgksC4Jo8u18T7r96t64+/O6mAlaOnGgHJyJwMAk1+2LxLF8CyRZqAPVfFxoJR1zXxyn2g+UJo1kTVpToD4IYMywf5DaDB2CeOgA5nLbh7ngbgsrsBkCSjIgdh0GCDfzno86n05TudNxEXsJ+iGJV9o8D5ZQfqngO95tpD7ypwFrSr7GdYl90xzWkF49XqUtBxxlhzlrNmtq0XFaUjwdlZlrErQOfH/JOcBNPSjIrZzHrvNzoryf8Y6D+h/l0nRezfbFCCAxmvfCo4+d36BCDivdHOgRdeMCixExhvYpSTou8FUraMc07jCIPy+HOMZ1KcM64FaHnIbkw629nO7gmMiLExyQW2x5hvdWZxlHaL4ZIsHAWi8x2n9hsT3zC2mzSJLiDFz3CU2cx4iuKgXbiM6aqrHWZpJxNU9jc5iPmRm4Pgxi9MJ0mOyo8GUtcXb6p0iKIwniQ5au9jBiQ2XgJyx4ddXekI5GZQoMVkOBouVwLRj43eUzU4STIqksRypgQHFNWPmguEnxrW5zWoGNZLMBkS6I0YjM+SI6tLgfwnu9WiQXxfznZje8HhyI3p1qwZmI+krngIqBjffPbazgFdmsV226ocJ0lMt/Qz9wHsXK9KHUDN2fbQO8tvph4Dpg9XAx13/jzTwRtP3qT8ztB1HUDVjKz623+t0uc7trMPB8e7IbZL2hz5K4/XZ2UAdRtusxYBwM6vPEvZTop0giSxHbS8E5+dEZH5YQNQeY95j3VHyRtngekzvgPjAnOGqMPWrABaZ4xZ/cknFtB+SjmhPmZkYP/mLbOB5qWgx4Cc+GCkM0zsx+RkTsBpZwBCgm/ecFeGE5dFQ8yK93/sVoT0NwEy4vKVW5J275//rctwI7cLOpwwZsOf/v4tUVyO2fDoB7eUMiIlj5NsQmhOCLkQ/+u2wj4fyOZE5gLltikel1KXIR+nORX9jbcW99kAiL/Pb02AFo+dsEjxON6ajGIe0OMAuX1U/pZSPnGSBwFNKiCfgDwgmxSZB3EkR7iY5UFK/lbhGKpeHjTrXJjwGGLpbzETgGMQIAtSalICZMFskU8I/tar8on0tzIehTC6mzBmACBHQoejs8S2AiEDAGnWCPadjeRINxt/I+3D6bFcP/e3lOy7uDwW0r5IcferWT6xcaVk38lNexFgX3l+LPHavoCm9XRpHiBHuyvMI5vWyZsZdfihectl0/pAkVEv981DaFrLvnXjUo4YhXVk05LFZ40bDI8K7vbzbxmH3TEV/jaGcevtMcm3n1gXG9fXfvcl21bLo/pAaRsgzfuFJ6YBctR41d3e9yijpBx7m1zHjBoOLIuUJk4aFkdy5DtYRnercGzbtbtNp4ZNeGzLlWUBjYw0DDg2AQwjG9l8bthskVMpNTLSsF7VZSjj0cko2oXQyKJhgBw/KrvIRiZATnHSZQDasrOR1HAxs+tjsZkJo1E4rUPVM+vhRpoajbq4rEMszfqDx852NauDAEbdP9xtatOpUSc3ObW7I02dNKo8zyk+aGzzuU2A1HMUTYpPpbGTWYXKJLAl4cSkybC5RZsmLxWlgElAcxPAotRoWcxMmi2cba3VUvVM6lXO1jRaYmlSGRucjM4M+s89LQIYBEiTP4VBN6Vqcnlh0LFJNZld2dM0opfRnDiSRn9zklc0p0KzOy99Y8JmJ4A1k5eKYgRzAGdLjSbSnNnC2dZaTSmZ06sanpRjY5pGk8FlbHrDgTH/uacpJWsAafo7GPNU1BTgbtu1MY1ofrp0t+XKlgaqTt40ZlxK8wdMebRX9WdvGzMYetueqP7KLxuDnbO9+qd0CY1Zbx1AyrEhr9H21mdtWS09YDgw5NXarv/aFEA8cAdDZE9Z/z3+tl1b8miv6zs/8LflypIGukhLzkbig4AhknSlZAlOHW4RVdl6celwaT6YrmZOIIyWPD+YTm7coLLk2cFUnnvB+UcNYRpKgHjha39jSAjV5UffN0S5ovC4B/cM6XtVboge41LcsKIhTaeq5Tw9BkM/iJa0rSr5Gj2w8wMBMinGTI/1tn05706P1dLnJqogMp0WgHhiObaiaUT3B7O53HCQSbUPcbkdMunLfEqMS3HF7dqICUR7oh8dBkNfWK6MaEV91nU6YOcLAmSS+610WG9droO6oyfosFq6XCvqJYkKgHhjOTah16cofG44MGEoO8QOfhBH4o7btR9U8Iflyg8m9AcBsshspgHQ1gQH0mC2aGtiJ9CgVzmEMObQ48/RoIwuUeVQZzsFAPHI84/mUC7wutf+Joc6s3jdj76fQ5KFfJHikg/uGdDr8w0jH52iogFNq24XLuN00QLWT96+US/AJwTIob/6JfXIFkeeRu1ScruPRQVI7fySUbuHG2lzqN0fPNYAoaW6f7irAel1CMrt7oiGKXkdqRwfqOD3KekWn0qHkfyfGgJ0SKmdInUI0C4ln0tJB1I7BJ/TUj/S51LqMiDoEFsqUgcBtIsdBkA6DIuN10UlhFG1Q+FzgKhBzR69Lh2GM7Q9CJo9OvhcpKi52Wgm93yOilw/Vw2p5SFVm77gcgGZdDi4HJlJst95XEp6ROUe7tsdAVT7nTc8DiGXfJ7MpW/eqDwyipqda2sPKs3aictFTThRrGnE4QHRFOgyLGZdhqqn16QVh48jUTWWerUuV0EXAVqlCXOpazwOyKW29bjZQhkpx1r1vcf1Km2GA618voza7NAiAaLtdt1lWK66DAK0Rmcj6TDgNJ9C8LeLS4WkHOvUwt+uZhoNBzo19LeTG4120Engb+W5Rtt1S1SsRePlSqfkbz88qCSASkJ6W/9lnXaPW6EConP/l50tBJuglRw+rpIgegVgVKHV339dKXgFk0n9nmj9te/5GmDSszfU+uRzXxtJJvTVkt/uq8TkFbfaSVRA9P6znUohOEXBX4HE0AxQyS0XLSVToZiUY0f7cBuJnnxbNB8OHO2RuSQqP6DaDo52chSJXoVq27Wj3ZJHoHEpqi9Xjpb5FoEGQ90E4Gd/fZ1A2LVGf8oi0HrbGuEzBFotlZPSj5t5pZEHov7QizwhOIWpjMF2iDyAU9wKDLa1kSfRJ/JiyXO2+nf1lm3kAXwiawd5cCr62xAnW9hOnotLA9RO4kSnOHCZPFczA3wRcYR0ie4L5Dm5MQDs7lxMVYG85bkF6EdBA4iFTW8RR46v16MElTwrt/rD4W5gNDgzjTic+MPQDvKMS7Gxp4Y416/5w6RbyPPip4042UecKzN/iEghz+kfGuEzmjhyke7QrpLny39ihO0ieWbvcoeLR8jznZ81IsqdPK95izeoKpC3EiM9k8gj7N1r/OtWuJeRiO719juswEDg3hmCA4DZf/tHLQK1jyt4+BDopmcK8bE3mRQYwhWiVQJd+ZJCPHmbSX03uMIzPQSSewqxtm4SqApPyLlAoi/+7TIkGtXAEaqPA4mnrynD+rpNygiOcKOESD/7D2UAbIIzDdwg5LeZRPqDHywDk1HvruUFuWExQOR9lAEwqmzEFE7wz5FHydRx0MG3cXzgm5H/CWSOB4WIVl3YdpoHxP32IyA1WQJSzB66mgdMmQic4sK92cbvb6cu8AqIaDZ++yYCwRHtixDDp/gYvyqVaLAPpm19xPiBtJxbZCZwgB/PcQu4RTV+NRUEO3rEviNHTVM5wLQZBJtO7ZtObVOM39ESgiXax2QaFOUavpBtBAPsA2xL/8XwmTI5BgfEQPBYgmhb8VCjt/11kglpHSm2z1xm9NKHcAxkBqPfMYxjNPcavqBgogmibXEmtqtmw9evEg62dQvbYpvA8JvNLLe5bRtCxo/0W1u2kbapKu8CbMO+bUdDjV8Ith3s2cbONmn60QfYJrDtIBq3OR19TAOOFOPJ0QfYloadIPqWkMMOoy8OtwjxLlKGG+qPIA45JvfCkAth3EXIgEu0b+xj0IVQf44escu/SzCd1ptE+xLtCsG7QrAPsAvwrhJaxlR/omFA/RFyOScuMZBSgxGXGrB8EyFLDKhETMsMISwzWJ24zBDCMsOHEpxSlyGgy0D+bxSx0yCAa6TUZUDoMpANTxg7Dcy1lLoMASbEpoegX0o6kQYA0vRJ/RDam5T0I9sbC7WKBkRKayOAenSAlAyI7U2AeoDkWkDzI7NNRlE7ss1BpV1K/nU2ErU50c4Do3o41QvwLwGUu7jUazHTLiX/uprpVfW0Q/Cvkxu9Yqkd6QAyirqV53oJ4GCoVANE8d1jB+Mk2/q/rF30AEC1W8R0eX7QAPHAxUyz8cts+8k381fV02xwv23fqPNXLDXD3bZVt0M2LsUHAcXW67bhkhQbDP1rJcZ314ph515YW3dBiq23TiCMaj2DdaBCr9XSDahW/0X7oBYg3lVAzGcHm061+t479EOv716kVigMeOOZUuNS3HA+V+r1QgzsQ6nB0A9IpQ7XFggKnbDzrkvctQE6rbd+EJXaQ0wslFot/UAAje4fXrVBen2NAHGu/3hRjHzjWRvz2tCKPrxLRmf6FBsxE4U+ZyNxxVPogweGQB+c+sLlhUKFHYVCF5e+MLtS58m3xdBvP1HnauYLNyfqlK9Y8kqpzsmNL5yX6nyosKT4kDrluS8IoEy8FlOvozKA+BZpC6suw/lHnUvKsS4Btrz2N7qMS3HH4UAX0pbf+g1dBkN/2EGXlGz5xS/pgp0/bNe6WPuBQpf11h/Ot7Hcsq/LaukPgBBRUrJFFp/VBBDvQjDm599qVUhjxvAu8PZjuK/97kt6RIpLWrwYTl54ogedwo6IEq153yPvum4jCCDmXkc1AnzifBvTkWqQPgHInQuk5BS9DcSIFHunUzXc0qwSgxaR3gXb1zDcfO5eWR+RIsAg0r3OXyIFmXMpecUnT5NiuTQo6oHgFR+/TAoEgwTQgvSKDCAl2UbZXBqSZ7CcMGoRvULyIsXHok3UARCv3HeaEA830kYtSyfEHzy2CcG5nnqODPcPd20iVYgjcctTLWTY3RGbU1Khgl9EhpKBD3JuQr/ol4gQn4rRASoAfmEiA2kVqcJs4ReAkOHrVc41nWZdGZ2LtCqqAHHN0SYCzOdWCeBdqBQgsw6uwUmzixTXBDSIZglj7egci1n9ADGMzlX1ml2Ab8Qy6xBqt9n4hgB1ixTDydo9v3YumpZS7cj/xiGjs5oFWBbgXu9CzTYby8j6Re/4yT/W7Pl1zgHinY9+r2Zkq3X3TsZF//rDz2ScAPWKI/HPxWdrFjOugoP8/Fu1gtgOOdRqQgcZI+OErBXgIF/73ZdqBeuk1rOFg8gLT2oU95JzvcpD3veoRhTrp/Uqo4fIdcw31goQFyXrMzVv3mrQPDrYdFqfec5Fio+S9aF5cV8jesl8nm8CuBdZI2bcdOpdkEPGkU4Sc04YazOfO4kAOcfakM4V93vpLpCSgU2n5mPRS4Qx39pWy8ON+AnrEZADfa/lDx57F5kDau8f7voJQj1SyrjdHfHTzaYeWc8HjnL9vGnFp+KoZL71vQ6yHeuaZYa21TGdekpsXKSnCNCw5vN2bKKEbMekafxLGBtWdBbWIaVsA8S/ELJA2ol/IdSBzITWv8gmFSnOmlK+NV1+dJd6MuZB21YJQPKw7/ML8JaU8k3jZuMtAU3q+bW3kMcXKdlO+hfvdhnufaA9izXIxxAURG8R4Ohe/14uANkB4l/7Z7nAVCN2+1wAHEwYj00Oh0yLFI9pB1vMra1ppHhY02UniMOsazymbRVgmLWtx/T9MIuQ7PveYzQOAyjwcqZlhhCWGYZhYq0IYQisr9cKYAgAtSJxCDDVCmAIAO+LFYdBrBVClo+U/PveyZp5Wz5R2HQe0/cKZN4Nsbb1mK7RcPWx0kV4WdtqeEdTuq5qzNZKt3tJxcTLXtuU7t6TCppGPHai4jVXSnfmtJdJ0yiQrnQ7DykITvP0noaWhUOX36f+vfhsoIameDE/fp/TyKVXK5DCkZL/pQte0zQajq8Prdvv9BpSw8qtQ6v5Lq+5/R0aOClZnInCP/xwp+kb0Xj9Wsm6hQbp6TPTTRVXZiXb3FZBpyFVyOFgGOlnETK4sK9CED0GA4ydEjia7Hd2HcQKsjeLFJ1bWx6TOJYAjwlhLO3teYzeQ2VVhCgFPK0orEIVsVtPrGK/+ktahHSYEIaWYpcBhtYXfomnMQ2ttlUjiP4CaEkpw+BnCFZNnnG059dFK2mVxKBma8tdmo3hxfeqAbxl9/jW8HrZzWr29rzl+79U9ESzpAlaAGf5yLN/rgYQwxonO3i9qH28Myyoibu+cuGj/lbPL/cNk396uxJ52X96yud/+6eI2o8fxPITx7T81b95yvc9J3q//vemhddq+bRv+l8/+fpvFMXf+5pp8sxEifwJH/SS68fu1PT8k7a1rZZPmH+yk3z12yeiuP/bkmfyuvNf4SPfuy+a+WfGNZ0amf74vz7oIGeeFtUBxrWtHpkeu2vXPZ65R1RHiPF9r0he98h7/udh3/iRPxfdffOUf+SnfsH2rmcombk682A7ACiIzuAX6JlC0LmnynoAI57gFM+bUxpz9BaF2G/Tvx7iEnFp96SD7j1V9oMVif/gD2kPzijIAf17IAMAO17O4g3jP1x+HkiIZCMA+d+8Vc4R5LHSML8tQMT0WkMAG+akeVg5wWdDJnSnAzG7jAFAXnNAzwkOcHXe7kMpQNCfDhsEgGmLr76TGGzolL75n3WkAVH/FGUYAA5+sm39uKA+g7ZQ/ShGUYG0f00xEABbeno9D47AsvGajuK/PwUEntBqKAAg+T+DPT9eGmKwqlNuOwREPhJOuWDP/6r889uUfCOV+NCHR4HMZf+iHGwCyE90n26cvg2cAqSOkylHGAXwR7/pRul3oz8Dcs+lHMTuN//9VWO0bPkOkg2lHczKt+QkGqPUzZuA4Cu2Uy6aBedmrTBEFasqVZINSacaKXa/vPG5OiO0cMFaIPmwDqMCrwZ9boQeyOsiWnCQYQloX2aEYPw2oqn9NIsQy9f4vG+IfvNpDsnMZpp1th1PAGOc+71R2b1kWVnddYME9iEbyIUxze49admCGDDMeZmPEKtfpdmZ03YdObARDPSBtiRSYUyznYesWvmxXwQY6qr6dw0IOqPqXjYFgtG+N5pMdrpFm5Z3/xkM+KEpRAJVpRcpFuem764CQx6dbzCuTS0amzgdjLoUH2so/qG3p3II6gXjXnl5yHXiALbT6hAC4kZ9GmtBys89UnNyJmnGYlqZbKSpiujsmgqJ/3lw27QIsrx+llZ2H8J4+B8ZDhxwfdr+1adIQu8ElShjb+sanQd8cPMLI548+cmcnYR42ptWkGomRW6q5PY42g4c8YGnFz9aif6ixhHg+4PUMheSYEnX+n3FNcW+wCEPeY+8NNlyRm8nZ1HL/YDujqA3+vZkndsF/LLrMkqy6epwDtDbu1BX4V0HRqFF5cA7rUkI23T0H3Mo9k6Kjnxq1JEW4KMyRtiml4RXt1Mss0A3PpJaEwb8VMYI23Txy0/pQPG1D8/Tx07pfqkD+KqMEbZp7+jIylKawcZQPZTHtFszgL/K+Cs8X2u2xycB1WfvaNOe5/pbJgGfzQ/zL9fWDxhof26Ht8aqIjp/XgzcNvIfqpbmAgM+GippysP/yHDgubj289u1EusjsQD8eJslVjP3xK27Ow84b9/Gv4eO26IBjxuKBxMAXDcPua6F2O5wU85S4MA1L8VH7z9d7JwJKdviSoEVpx9ZVPmzsyas/UdLSxXwYrvPjYY+JXPySb+ywZi+Gbskqvr3Cw9nA0vmTSxamnLbyaMOKjs2qWfC+A7gzAvX7vnnaXM4+sud8zf8L8t37jvekLz62tWTE6e8Aaz5twf/9ML1vl2jF8QNwv3HL45IpVuygVsfCn1oVM/pHq9bvS59vvkpYNvclw6Y1HDlJuYzyI6aEoB750526z+wDNi4E5k8x74OT5+6Yld9wQXRbusGbx8T/H///2/WAFZQOCAAXAAA0KIDnQEqHAKgBT5hLpJGpCUkIygzivCgDAlpbvcUfs+Ob19/R/WWpddCsufInLTxPzz9u/tWlT7iylNccaHFf+V/s37o+Sf6z/mP0686frT6ln83/1Ws3/8fxK+MB7SXKU0Yv7v/j/538gPdD+ubyP0X0C//67tgn/+xbv/J5eZZ0/yH/I//X/O71/6n/7/33rx5B/Uf+/0B/R7/v/n+uH79+zP5v/vemF849X2kL8Fpj/pf/54r3/XtF+bbZ+c7//PALVNNLaW0tpbS2ltJhy+jGM5lwUBoBKCUEoJQSgkpxJQSglBKCUEk0hKPtx6U8HS2YA6OYkNIbPBTTM1XLskjRBKCUEoJQSglAqkoJQSglBJ8W+tgLwjw/lcMB2TGYUfQekcDBbcv0sTUl0ZTE13zFe0T/FZQ7R00tpbS2ltLZuRbS2ltLaWs/EGKXutRmfCb8hb+bu0u51IYNIyYFPZ1DCB6VlBKCUEoJQSLmPkYsGvNea815rden3ajvxr6HG8VIL9Nv9G9qyh5yzDxodLDqP2br2WqpNSahgTUmpNSak0sATyG/sYHLMpV/R+HpKM1isj1UznRb6JouPFfDVsXUGNLo1rLK1gJQSglBKCLlct9d8yki1P3bYgatlH3oJIL8YUzyoleODLDeW2TvsVWRazvwJqTUmpNSS/DUAlBKCUEnx8NOUVrupqNlWODXnJB6IZOiW4b5CubMd4GYkwX5i52ttsH+A0AlBKCT9h51CqFUKoVQUFeuVTUKGXUSZOTZj8B5r2RKPuKtyphJkUSZJcvZZXxeS1469Eg+4oWDYjiR8fcTcwa815rzXmtaPFsaO0aSnGWpgG8gICeT7vG8hSRBYXZB3isSDEZPRnHXPlApFW9H33OT7J8P14FO6WCFg2I4kfH2/RphLCWEsJYSpw2r43tY6O4lP2cavLQHyM6xiLlc9/YPRV+DS7wvNF0ksRxI+PuJjCopR8kF6aW0tpbS2lrOEYwvic2Qs7mpAZIzv8rI+pNHjIgMnj5+6GxfPlLk66D1qpMJtFYWM36VNgBO4PJyUmpNSak1IxTrDYevHYYTCv+eRR6WpCv5B0sZWt+7OOQcbrWJQMuNiwd8zLWpNSak1JqR0zKCUEoJQSgjePqgPUAu8oldP6DyVnBk6vuJvajteD1G/mVFOYxWXESlFYUO+OQILUSpsAJ3YjiR8fLbYKiwNea815rytoeWVjduZfY1X/V2IncRmKtkDfjv8LqCoCPVPNfCOGjqNZsrI68/w7o4UQlMGS0fXpIBgCLaW0tpZI+9F6L0XgcVxcqB/9BrX/wwLRvRfqX6c77KyQ06kYrMlu498C7WeE9z3QreOrCcdzWsshMUFaMWR9FnuMKLsZwBYiZ4S6WPFEgW9culTzqr+gSU4g1PnVbnNcaQqUdQqa69BfnEcfQUGqM8P5mFF6RZNqI45Q8YSbXdMFJiIS3XXRVpk/OW/XiD2DkLfXbtx2uZBJb1pZoPD/psb5BRma9DEGTEPRZUYplKH1Q7qBZbvA9n+NfsHH7PYUmlgAs7Cn3vz2gEE3Xqjk5k5rOlRwMDMhE/pzv45wBl4SlaibcZoRV8pwrBYsgG1xwU3hO+DwWi2sl5oPjTu4VunJmvNM8Fi0eNKolls5X7IpbtxRwyHP9rB8KYlrN1Tsxumr5LXUf8a/F6on8u9wDdFOPy4Hdi6zHGURSNstkun03LZ5wnJo/klU4vw7sfaShHKhkbOufwcrFoDx5I6DUG5+J2TwvuY6829NN8ae9X6IxU28E43n7QnLkW9qJKrjxqM6Iu4wqqiKVD5Dcw+FAWnJaMqn/vC/ouTCIsxR8yjAFOBhWeGUza0tFs98vEo7hkxeXUsxm9Naq/9gMu4I5ZR0Mw/TK/PTTmqaoGnh4mxXKFUiGHaNruV+kXBmZAucZUvIDeHxATTKlykjqE3/Tdk+/AD1LhXCCvhKvVCJZYreLPJTnlaBMnsCOodaE9M4RsFeQen1Ptp64exb4pJlDlYVcYQazCo0fH5uzVQhNc5pHROu1EL9JDFxPdNQ+3agaRu9g6PwykUnzASIZb1cy8m2TYrOCsXfu3WErP323PuvudwIGHqb7GxzejSwx0eGOlQOX8J699QUH+zgEO5X990jU+K83H7l3J1qA3tf9GmJ8XvFxLPQrN5NxBpeULcUSqTNuA+TgGLYdRQD/dixmOQ5mKLSUfIcz+HJ7Wg565SuuldlQVYx4t7m6pPwik3pUDy1r1FSP/My4O1285hbpcXupd1Y2JT9rE21CG+qJKALugkoZeaF0/5tDf8ss1U2ayU0Ht4F0HD4ax/gyHsLblVEj7ZkPSecth2mUIuK4ixQNUWMscngmZK+lyyVMzocjYgylT6yKnO+5m45heV/uwGD5GRKTNgFfsEMcAOxK6Dy0U9DkoYvWJQm1pmdlbYAxaYA+repNVEb5VA4PIdsIwfWcHP+0bE3NOHvbYt6pnvaaODHCnUrqXZAz/IaGV+YVlH28oYKjK8uGnmVBeDwKcYOFz/Nv3A8lPK7fGF0ITTiC9xZ2JXepGLXTlLTiSKjzd1xRIaQssHd4KrM3JP5wQ4ikCyNnYtMEO1RSXUS2Idy0T19OXVwH6dy64cdpCXwAga/JGIg7fYBRk22wyT4imAbUqOcjwJP97TmOmmt+28Uep6ULapTkdfp7uH+4vsbuwzibBf8CZ848sS6dOt2aqRZi2DreH8xDYo/4QfQw0TBAIxrqKqCz+8gPK5BsnCju3aXfDIH5wwEuEEnIBJ/XzvWy1Wqrfj/yEYF781dNZU5ibiM2G1+Otl7QNbFl37exkWPYz8ANYHphfLnhOm5WowDNNp5xV3wh26SsH3x4vpWU/ZDCJj3rEDUcF8Ol8SOYBOm1GvdAAiNaHtY7IMrq/qznRJi0D2fwOPb3jVVzv5bt3s7OcvvMBNnj028rAFw62jnjcHyd644hwHjlWu1fhwE9mmt7VclFDxU6NaxfxWFqilfn82QWvGdwHnlx9P4SoM9qt8wB1+pykGEixzg1o0T60SQHfp7sqlw0f9TqIn6BtEB11AQKZI5hIPyYHEJpYgdLG6lolw7FCGDmiLP5JFPsrXT8TFEFMGgmGkPr3NN+ZERrQSxD2g7AiiXGoqGerSIotJ9XPicjoYJcgpodGmEtyA/ueXVk9Yvpev8NbD9Qo/b5S3pfr7tWj7XhkOuuxBcNOxCL8a8V1gBrjM7SzkTGMrts4PZWjs5GWeLI6UxpoW+lEXMjOWK19r/QuJUeV6Wpo4TlCDg7yUCMO1z1Sjx+ccl5GesULnlqRmymAb6vl1Yu64eAoMhNNRoW73r6muOzogmdAJb768mUHPZ4sZvWbUOTmbwtYXfAQ75IVau++9N0bifO39QhwTwt5TLg4osHlCtMEi/FgXseRwfnFkwMUJ/17JTVyQpZXgjLGysUK1tjgSdGBscCh+2eMLJ17Lt7ydhhOcvdx/d/DyMYhGHU/GrbvM1HNfKvwsxkNNtLdD6scvlbUpx9NEwgzCr1sUML4XC3FHSXMEWgNbPNO/r7uuCiEtn7ziWDywbx0/QzHpi24N0PgWsl7RYIQIUU5zfDWSipAN7VnN1pCJBfebvCRFjcZd97XA+3cRH/54MN4daJSQNEhAREiLYGYw/x1CvUToWEbjfdObJfWKpxbm2+MDOXdTx9qpk54iZWny/qWz+o2/TODDogcgcGusvFj0O8gqRj8TDncvNaMhfouZLL/U8p+BWQ40ne5///irXxUv9f2ho8P1xGLQ2tEZcvqIuBnWITZlXxQcRBekqPy6JP3wvJHxXF0tC3EIEqcuNGbxr8euhJS12ON8T58AArY39BdprZEIxA9VS9jUJmG+okHKLmW/lPziKKFQAGJJi1i9pIF2zLYvHIZuC6GiRX66WHb+70/uC4P8uUHRejhQYM7j3rrbh14z0+OYHiABDt61lJ43LrInJT8u4mAxfhTrlK2p1rW7R/BiVP+5cWE8k4HC938AIyx9ZHOXOo3MFvCAJSffJgudjSYZEqmhFqDjrvR9Yc7MSnAOELSvVWOd+1ww9PHP+ccoI40QxV3V8/Xmp+d+6B5WD3rvwNEbOIAZX+fyaXFJxUU4e7M2VPkGWgfuqxhqrBWur7zwhxosOFLYqPKvjcqRhN9ak8gFICybkEUC8dcvsQfqzHI2jbOoCLBYSbfPxPN0s9vjlkSb6luK+U64qOrZZ+FJtbAX9T+8fBagdBuf0fDZhwxmKLkhcjvg/bE97EMnaoyQxA5RZIx5nth7MYYtP7HUGTOfUjrMM7W2XwJ5eY61+G60wN9BEzLUXw53oXsjsPA1B9k/Yq4R98QDdi6z86TePhdNgpgZBtsMoAQdVswCEaU26y5/HBmWv0GZllf5fTxrlRE/KecuebtrmVZ5W6+XKGRJB748EDmGuZ+GaHz4IfVMDwqRpy0nwSbkrnCj2W64CChN44xob6D0ZKMZLK6bhPn8WjC/qWRxFWmyN+7Gl0ZGDVMIWTzEFC22Kgn2zExZOhjTipT0ML7NGhuULpyS9XHO5RPr0T7Qu0LFvjr4sKLOPUGedL542mk7DXjQ/moumdDkLYDP3JSAohZ3tuQiJ24TEvgpxiEgqiIDjiqO27YJk3U5K+042m9KnN1IEJlMhwgPiPnttPGxw6lQ7/cIZj8U/udnP//rpoZP6jRM2tknGc6Jq1rSY7+vATzX16mSg6NurU78jb8Z/hcXAn5+ag27ZHHEZTgzeDPL3y7QZJwIlvpA0aJL9mIcWTBmAzOAfvA5Wf4FztwlgYu32kMc4DzExLO52zJW2CxQIshofL80wxFIgGatC8sz9Yus+qgIK3f/qAnMvltkfgztXWJNIV/9s/FNR7mZLmxLXQT8k+RDWwE0c2CW3VvRYy3p1vACz9E0ffVB7rvzTWC7nQ6BD3UCEHRY0HWkPRw67X2e+nnh29NKiFdTTbpJhgpe6nOj63ychBn1H7Je6dD9K5dv//+9G0Gh84yawGkcJgt8x2cWEsES+3udydQnlNt+1s9pzH4scQBDxJS5UWqSrSjpxCeX4tPNSPhTc4JA60eekeLkzrd3Zl2/jgJoYimLfdbHzvXca2BqkcUWJ6Dz6to/iCxTJ+5pK8YN75NPghUpoZbdorIZ43/YhzItH2dsP6KvU7Fq2rxBaTAcWx1uURlQMGr47jqV69Y43ZP/HGCEQrFFKFB+QL0zwY8tEFVRQPzXJEQgyvRHi4WoDU5aBd/NVyPoRcwCKRLFW13eFpqhdmRX/5+/n8LevhVLMMH7MinVJost3yI1wmDR7yNFjHWEsJ3PuAP8m+OJsYarCfYGTVzZD+p/VJ4BCYqs4iM7GCqMQAxJqjB7HYX0W8hAnx51zF6x1qOTK9rOSvKje0NlnIb24pRnEs//zbtBbek2EK7XP//Xq/kX2JkXvhBDMPdvPiedtC92ZBUqzYDRPWbfN7a6zOnYm1NDFrbqOckUgBv/4dRducfZ05J0dxh5lUeqCfumuC/NzdoFIWoOvIow4omIcS5t+/gxMVENtVpNh2HHQ5pryf+nsL1giNkNmLkpwHrdDbyNgAS+R01NXZ889S5O8mGzmubgs6kWsLNt4k9zqW8X1L+nxlEBy83wqEDABqbvkKQPNkAtEIRWrCshySDpMd5vhwuiIoFsP+63YaiN45BJz1GMT2pMMZCENW/fu4l+mawyG9hs67oz79QnuGPlVxqf0I8UeakgiIkWSaRrzcYgRJ40mDbHi+TiEyJJ72dpo5p5I5uDPaP9kaencel3bYln5O3YJ96bVRz2EqwjPmoqwOhMAWXPIh22gUpLkrminVk1pezoyhp5YOLLV9ujvQxoKJdyFAqIXep10KAKwY/1NZG1nG6E93fDyaxm8XXKmrr6pnPItZ1ExNFS+T+D6zznJAmtHk1WxJD55e5T68MAPiQowakfSUcHPqLaEPu7V9bo6hey64wJ77DNjJ6+pGXUaGUa4TROM5B57mb+6W16GLXE0au76jgPhOvP00Zy13HDAtEWUbrJ33LHvbPJPwPbuLEiTNInwQR9Hx+u+chHyM6G9g13TTd/lSYVhhNJcmv9X9Mjo832oIhP1klytUtY2Kg3wsftNqNfxfYoeDrxSuaknxft5J7VGFKbzOUwbFmUIIOnMdem5Ot660ttSL8PX8H5RuohT7bZYDXPt4/a4qJkAf3RHavNthreedfPc6gqI7WqS/u1OhoViWWg32Sk++TxkGkoTYmGrGvYfajkPkVC2L6OXkoStWAHnEpZeQ6I9V+eTt3P7Mm3zTiNlL7raKBK/USMAfx5B2yBMqJ7Rzwoag/Q0hCRW0BPo2paW23Z+YOL/R9VipCizGagJm99TWT/WJSAWLOcE6RoUKEE4DvLNEnsF9VbvQ9xa6b2E1hX8caVw14hIstLaNcDZH1xG/2KIDAMvYAwOLHECUW67pQP/vV+27X04fIoGldLPXv4ngMw7tyg/GMMnM4q3dVn737YBafLDa/1QV4KAXH4bYOnSJG66OBG6wKK3L13jlTaC/Z/V8aq3iVhh86xtkPcx3H2Y6DIFbV1GZCNmoKg64v4e7AoxeTmO9GLTdrkKwy10jupx0dXU8YKe2aiBy6qr4fHoLZ6Lq5ix/7NnxSoD5mNhN6y+BbXtglM3Mr2JvEcV5MTKlsOU57H1gtNphPwW4grkv8WTTLXaWFZRc2LMYgtwRo4LLgRJJIRJjXGr6Mxw4Eg/kL76qNPaNvLdUgqWtHeEsnGQDzeZBM7xL1W6XGDn4CYg2y9IK2Q96wiop/GY0rDONnyJtedH+ZV/0/KBkRuq50dkcGk0RzztwCIwtHVdoCndaJnXYErqzNZOd9iOSfC58etv+Xatf7xMHQ8p3xiI1snIfgvgGbqFUgXX1u55eg+lTIg+/I5WuJY5iMjH2S0ocok8jGW3gHIi0dagUwnGY4wzt7MiHF0Wd+aDOiXc2ZRGLVHMnmcrvYSB4Hv+uluoriYD3QFOWPQK4be0+gNmY+8RhpNYoRz8xCYOw4KXqtcvx9vvHfEbuyU8Txt/Ot0C7jRMPWRxMh2G5e2PTyYsTcMORksIMBB9iRloQ6a6HxeWnh+l6aZE000OnUp7g9+sEhq5MR0faKIT+KwL+SuKXVeajJdIWNdOgLfb6RpyQkuZw2mw4E8Cak1JAfuKb9pFukIWtP2Du8B4ATOskz3lcZN3zFM6QJZbyabrY0YNwia7tM5Q5O3p+wXly7bFJV896tQGS11d4oqXIjnTklJpn1YCUEn49cqFHA8P1OzauCfDttyyK5+LCbhdn5RpKb7QyQgfXXd/9gvnBQBXfeum2WabjmEA0Plzj2O+ubr2VVtgNAJPvBovCNUv8WKLZ4GMRTqlCA2m5yq8/9zrigahvTxHki1Yf570ngE+F9UtHm+Kos/9nhbFkKSKvbkoSLp2/tSak0xp5uvZaiBLAg4WpjY937iIrOIm6li29wg/Tyx+bysn4WGZFX3vca+bz2g0UTRhpoZstPcBoBJ+w86hVCo70aK/UTyREndcHwdG3VZrozxs0S//YIf/oOwunEygKSLzlMekpWLd2tpSDzMC2pOMzLCmAlUu+zVeq1Sak1JL8NQCUEn4m1krlXLjtKPXbgLS+MRQIjDDx0j8gs0qYKo4+KfyEvUV5L0MjCZjLyCgnTPP4me7cjDQOzdbkQTUmpGuKapsAJ3XG6Lr7zBZG3j4yd1los6cDlNdQ1cws5mYnCI8v/FXxqnmWoUV5R22U1Lm2ZQbmzDN17KmdLlvDeGiOPxeLSt92nT55ilPhU34P4EzlWO9HjWAfBmIjv2RcPP/SqoeeVJnQX5py9w/A5BK+bD6P24VQqg6XFga815e1B9FYDXBsZnPMwxq/fdV5aSCct/DKs4Axq0yu3dF7xByuhCPgInzq09d24OCDpezneBVSeW6YyPei9F6GtWA0AlBGq/P+AOUp0E/2kh4cvdRx3leUsqk4xEQpiQ+19WLpScBssIiWxiU9iTvisUgZ7uJLIVUTVHfFaV64RpMI73vIM0G8PNokTpAFqdDCmc9+wIZLAhea815brqhHVbIPVE34lBxEkr2as033q2DgYt8IzlEYM7f7w/eh4YzmJYBmempk9xmtXCmNAKwGxQ/Q1yU/Qri7phz1IfdohxHLkijqFUKgQsVZKWXDcJZkpntvh9v7XailhmS5PKz6Kj5Wy1TIo+9JoNDv2cD3NVdceWZDl5rjguBJBtvBxfYL/oeN3OvK6ckmLYte4fxZc8kMu6gOS7JwVPCLboAiG4JE3/pLKgNQ4zIEoHmvuih7a9QxxAUNj99x1DvDPM/ouTMxqASgk/fW60GgzuIDgNVhKMr3V0r4e3opGzA+4jiR7qbmsv90rC/bDCcHVYIY/F282MI2Bu6WQuJ/G/SpsADcwlhLCVTXERgCsr6UrN3xLtRmth7FNKb1pLJHpqASfS+agMDaB3vXLkZ129P65yINNrwHK2/jDoSUmmfVgJQSgEfECiIOywZPjztAh/CmymU6VKxk0zZ4+5wp2zwTUmlCwUGOJm/B4EDaH85HoTRi7AC+ARcqgCS8TmxsVTAlBHp4i1VJpnbzRVnKhJj5ZEqTtl7jIzVE+LcsooJQDIP8sB5Rlt9xaRX1YWXs6EPmOlHbxPC4aOUa00tpbPzbF6L0NNrHTyF0Va6ksmi2qxYedld1/4beKCC7oflz5t3BVpFqjmMPfjfhb3KqdI52+uOKvE1i2WTRVOYsufVnhwGgEoHoatY3goR3H8IuOv4DteVu6cn3L8YdL+yQGZKtFDwZcg3/6bn5ppsQGdgYjRb5Pr7SJ9IuSGPSd3h4VD4XSdbGAl9xSDkHH7PYVryUoIeJyDgv5YQ0gWg25hN8zZuediV5iupG84LyKNYSoxmIieE0Rsm99SMjJdhUbs/2pNSalKM9v7f2+yVGtrOlSnroqoK8eOTUMSG0lwIJmadytc9DryTkZjtdRdZZsbHjwi4HNsacYNyLaW0td00snTcu9tqmqe6b1ObuiN9qbUFbVd0EoI2JoiJ9JoVSupWe6dgVhA2I3TxWxhgbB44vRei6tGlOy5uvZaqTgx1Cf0PrjLhoim6DT+0EseT9oSiLcKoVFnidwJM5+HJUxSn7yKKm0CZtZxR9oBKCT798aY00t1u+h46TxoyYwS6v42rvUuKBgkUdQqhFMrWzArlP02ZBVzntNWYelokfH3ExfI6PMUdQqhVBNpc6qL1rZ6dtHaji58FYgcs5KTUmZuyET5NRSyo15M0lraxn5nHmady3huIfW+835Q4OYSxlD39MTpAjRzfnGYCTNO5bwo3pppComYHxsy0Zg/YHMM+a7LVUmpI1AseB8uzA1oKvLOu6MnGUxnC3ESkc/ei9F6DE2FhwI7LF59fdCjX43Abw3hvDQc2sGOQcg5BtYtwu9P05/fEpwJ6XfZgkxMKTUmlgCcy27YuBQ0Z0cyinmPZFga815ruYNea815cGLJ0gKZFfl9mjyxOUmpNM3yZ0f9x4W4x18+A1wcg5Bw+yglBKCT70+35Ouoi55nfYhqeRu+XHRutSak07H8Yr3GnvGSpHFTABSa4v7f2/t/gnYiUSiIM9fGov3yccT25rIvVvcv0ck9IOQcgLlP1sQprx1mEoR0U1H1mdQ6+SC3Krxmnct4bXSnct4aqEQukPpb0iwlRZgi7RqWMtO2wx8nFseW7mWbdKtSaksFADEaLr6D+9+5hrLqCWYTaxEXJdoWvcrlEmr3D+K+WdQqhUHFdYt0qF/+c7LeZCKIqtMMR6FgsoN4bw2mvGuHguNz2IxHzNX6HamCqw0WFrg0m9YBUKoVN63zxhHHEOj4M05PXr8cgkKdkABrzXa++65mptNYt1cayOMwRbam0uvZaiMyN4bw3hm6IvA4cb9Kmv/5YDU0Gx9xMYWL2YUOG0AP7AOwYjdeZCvE09QtcsrCZfWxcLFrB3DtBpyI8skvZ5LHEqZem5vRPWCtTCaVrI/F1WIfYWPp2/o3kXgpYQICabmOOdoMiycU5abhBYn/O/zqfdAFxWLZgAP30Na/AtNRoXXSaUrFxth7kpuWF9eYTazlGWB4VXjFUWjvKO1UEQ+ch/k0Ss7MrRKNbBCQBKA3iXm6VyllVl974PCWWOgkewQHmbOX5WMoB7xlFYBzBC0/PTNaKQtFnqQED0QIljbqG9jI51EsDT39qxCChHB56HOb3NMoEmciUVbYO3YjQ66OPnAIRQv8wOC0oGUAeFpLHAHJkjbejAcGluoADmPuXNuruWk9ky8KYkKlLrLI2RCoecUoXCBTJNlwAq8E0KEPT38ZoBJ4h/OoAooZbdMdQpll3cyuSAsHhBnYn6osLUGv/QgXB8vnxznyqN8hbGi//fQwnsABnZ7AAZ2ewAGdkSRa6Mvw5sWm+LEvrDWtI47UG4DfN2Kie+6s5HeBsb30EwuWO4KQu4NK9mEwzALjOZ0iaYDgw0FsX5g1sZWZyW2D2ra8FLZEzM7pl3oW0WMLTrZc32Yr0Q0TBu8Y6gMGDBgwYMRwLRI0pQaSToWyMMc638LcTcMIkTC50r3k2E94AcKmOulFaltNCi3E2vlmb41nl47r+YquQUa1YvLtviuxHCF6EC3ymsxbEuu8c2aDNMIWARGHlYQfB6Xu4yuacRw8MDAiIVHRMPMKgXztUEltq1ej5pM6rFPBsjBS9axUsms85tTEu03/trgN3ujgoCFLYAdm5WbFi/MBZvIFu5MxCtxB0XlaH7k7hDZVLBUYlH4QviIheGeAPnPyuYi+Ih+z6RStpXM5QmlG5ZN9QzpW/SNjPk9NtyS70BjHInOxYLPjrSjtK7efD1CaEOM5s/QqgVbxMjf1aUSxBdeZAFRaDSW2aeJId1pncWQjS1arsRYBXLt1a33DuqQKSRa4eCSYoLuDhPHRUuRWj8iB449yKst7B3o2xCES/7ReGWHLs8O03XJIKX9FnSZcgQHmRUYlUTrKhpvL1WuxAb4MgatyddF2jDJBaXgKQYvBKhGxP0vj75QxctaL3hSLVjaHQqls5MU4voB+rUhsjmhC/Ou0cPxj8ZGleQEf2uivveVVhW5cnaeKKAVPDypriAVUb4eNca9fFQq7PGfMBoFvqOnCRfKOMhQ1lVGsCir2sKjU7VuQizTYL7Hvzp8xiMl9ItK2Xx7pHN8hGP506qBAwZooO1Od9nLorp4ZDs2PQaQhHU3g+F/P0uMdxDthd1sD+bL/MxcgAb9zeX5k6V6aGeSfxW9pLkn8QHUMlv/gAs7Jr7aNr2kRSzL1ySTHfpkH4kck35oTpCwH7sS1FUuMUsYaknrpcU8Y5PcLZnWr2JisjNC1gEHh+0XOhL2ZcP5cUvQyizFmLlG9Wo8dls8NbKHB7Q+dgEWD2Bak4BLAAB4jVhE6heJlImS7nnbiNLntFC5WtjBdEkYZQxGT0qqoHWoOn+CI5R99YDgX2KEW3iZZKV6ywG0Gujm7q4mrLP0Wgv5i9ksntni30+HgIlOW3jIHxlxgxrHB90v2CjJ1nFRkVu5JhY6PVHAtYHe1EIWF1EK1Xu+t4uBVcmjRo0aNGkofqpopQPAO0DJ7cLKTlFEzPeT+JNeUV0TTsg5ZPs/FaWkDGxlG6NpRSY/gFg1QohxAYgi7tN7YYpadHc/SURpnJm2Q/aZZMH+Y6OKiLlW9vd7c+LV0v9g30OgwOrxf3F7TK85bV3Xe4xZs2IdYDQUD7x/1oFgYjn7+x7myM2U6ZrBdTxYV8Aho9NwGev9zZUpc2I/89mXeYcbRxQgfL5ZxfT8NJu0bS4Q2qggNQNzCZN2xQ0KASKyAD9GwQ8hJ3w07MHZPW09WKnHW7LlU6tE4nq2+tpjvBI1Bw5GA1q/mfKvN4q3Ya3jF/6HLZcks3qjKRuV7LNRM+zA9BuHXykLGBb1b+xbTgTSglXYUTURAzuhXFNJ5Z5+KLgyboMWwX+YyspAJBWGJVyXQ6u8qMWb4GHn/Ew4L4ALpLHHw0YtUWWJmh3SnOOeV4vLor2JMs+IosvL8Hxyk9fq9vSDBkMeBFg2HRCWbGHgi61ucBZvdT/xzakiQYP3/e/ExrqL/2cTzCvQyhPSOKlDZtjueMUun1YE1Git+5bwrIdz46uruCOMJ+d23Pkm00eYH4Lzl92JJTeKVY1/5au92bWm1fHvlgBDrQzJMjitSC//CPU+xVxZI2ThU7iGv7WW+8s7gZdtr7UONVvn5P0wUjLH0ACv0jELe4BbuJS4ZW6rGavrySBtZk9qDB7d4e6qhy0ODX0YTro0WzlUWJfqJns9uvVMGHhYMKOx6K3PkgRpVQJZlPWY+O6CbMgOaIdZDBK1BfdI6nWKw2zz6wN11x4r9bAEmKVlcke0REZ2D24yGL6XV8iho0R9lHVxDgtMvFWgigats5F15VzZiOFx67YGm6GbzpRI3efHtwThM5UqKwfzCldU1cEBEqUp/XUK5ue3fbrg3O1+fnUTDj8131Na0cfaHVWZqD7fsMlQXjOLLKMyW1OPLecIYY10fKattK17a2UhGMXSr2hgWeC3rpo7xtSWiTyWuDokSfESXGPlryuS/Ek+u9TexvW42mhrrf4MfaR9F7zA+hCRJncK0AaJIxjrUnzviRNOnkYOQQEbMpDNOuxgDaZHRJ3sW/8x3SxvxqZHdvIEBIqc5H/Aubblzl1PIKl708ao6ayzkyL3Jo71When93x7WYoP5CRhQEU6VoNK3+giCHlVhOLuqabmwsTmpZ0pAfstI5u4xSbv5l0qkGZiFQr//BEQVbofsHg6RMa9qJNtTpZl9+g8MxZMkT5T6Si1xrGwoyI6dSO7tCGilrmVw34A2LuzuWy9UJbGuhOnMhod5OkBSCTNrpa5TGQvSIyJnqN+e4BZ01aFqiIvkZR7nlZ2elnsu54D68SLZ0ibSOjZQZ5uJW2CAMWxaWsjglSUxHeL0v8tnmP7tKUNCN10qwKwi2peozQ/nEe5PjM9JSzaoa9KPZW3EPUNHvqTJhIZPJ+5LA5QUBz36zmAzJzC3+0qr+H5zfZ9Ovf1f9aGvKOOdtK7sMmAzS8pkjdu0eLvgV1OUAgQJyxtDWO3yFBGeWiAuZzQL7e22sZciWHHj7P+C5x70+rXEZSjtN0LU83HUf1XzRdvc5iWhpZg2KwCkaU4V7DX+gZtkOaXyfj7XSz3nAqH2OsAAQtmgmKqM0+wEkGd3Fg7ezzO6lh2iFwbMXamZ64zzxUT5YxOioFRo+mVvuILAM4JD+o0mypZE2GvstcYp8NEU+DndKDkWMaVSvkrCp+b5TL7Sh2LvPL9pgLhj3gmw4nsMuCcfsSG7xdC7u1fMluYn+hqbtdSNXoaqviTEqkCxqZcHilK5LYOBS4xQgMKkpFZCfotU8aR7XK9cRbDhZgIjyJp//MGOBc36ckWGV7UGIIQIdK65MSAV/O7h6Jh3tDkW4SiFH1qYSRM600uAIDuXaDPbk77J+n0YX2uauLyVS1OzutHuqr8LlIyZNctuSiHVs6J0sCQUYFpoa/PZHSmRq1e/n5U3W2gNL9ir1biEedAms97hqJaqnRHc4bYuEq7jJQ+AsWE+Fx/7r+iYHyGuFEdv1ftRPavj5XjPXo/Xr4qeACREj2ycTvUUAUu2i+Fjq5m0AaQamfhEoKZgOW33JKOgitHfuz8V5TRxYyoPK+hRQxUe7m805VmY5Sl0rAtonIngnHgiimST/g9wUEr3vLxntcIfgSpazP8brMztrEYnKoNUBg+E6jKbh4ZlvoxuExEgsCJGl5C1aB9yTSIannFxhpDx74YoFSa+PmFEQ7iDkwHLyry3zs974XkLybJd9W4XKGB7/xTp3FX9Si2dWiddRDVpGqy94ldwDJcELPw+Lk5xVEfqbylY+5ey+gK7cbQLr4CpTSy2KXWSl3sXvxCBclBIu/Wtob9nh/PvpczRzgAGFHVVAdtTEDZsl/6g5kwr/MTRJlLJ2qxSYvQyWGAuQnqQv0DvBmVYrcCbPryH7YxEjt+grUcga4zwMty1nBsOubGoXdqEPLjqC8k4ZRyYwoK4Bya+vFrOe76f1FQpkUwtcRmP97tF2UyQZUgPculQ3cAFW9DLXGw06kbfzj2GbzWUPUaVYA/4jXCEj8cpb73NFa+XQzVud9k2aN8WWxub4lzUDdy6cFDliDUOrr3UIIOP1SWl63Ar8f1S1NfarPw3cEOFue/IgYRyo2JWWetx/aq4ElAAWFBH/LQ/ZGMuFBb3HwI34rs8ghfXWAiYREPrAwH0EXgEtjXZ3JRdtuMtyqvHOsmc/oMxmKnMXM2kwqWoAe4o1iN1+gdcsFqsxBLBTIC+frihEMQFnRV0a86x4eQMtzWeHSNqLO6WyjgLZRekAVi4M7gajwhMttRXAudXuAturhmZaX7dBp3Kq+aeE5iRs+tpZdilDMhdq0laRkU44DJbtUET4l7+gWa9dwhxBB7SNKSzxh5McFIWp7n4DOu64QVmEcwJde1H7+6yyO6a6ZIo3P2WmvKcAl+BVWh0Um+HalXkD/pgW7CO0/38xXAs14z/1NAhjg3jaLOgjGZLtwUUpmuW2sx9nqJeVCGhbywIiZF3xX9ajGsNeHhlUnKUBZbnzKHV1UCBvX17sWGGItan+iZgQJtWtMHwBdCpUbuFY6uTp5MHvbEE8tc6jdYMiniXau3MWF/ti31pf3vtGhdwq/ouj5T3XzNjDch5JJoU9hVFKu9V63WfeZyrhTZHC/2T3QCtdsgXqn6rAd0R+qOHVt9ha877TtYpYVxONLoQj4jRHbjIUUUVHTzzHoblXUfzSl2O2rF4RZ58XGsurlTgaEu6XQnNm0DIXThEsk1YfiBQIOK9jqL6C9D5A6q7sJPNPFGvsc+PaRJPNupfMl8s5DAVjrpSxQPOcE1UjSMbcnFT/QfNlXyLnXGoKqFdU3TVWZAsSopQpy4CKQX+4r8V3B0b4ys29YSimclsmJqDyQilah60WI50QUpqX+4Xyz97L0Km9GGFX6HGQ8M9pO17ElXcFWhRcuHOsymgDJape8W6+4WsQu/4VXf4qUxJqUinKhzh4DIkt1QxnO5dG+kZAc9bpWm2EB1KtH6YSYRwBwoo8MkTEBR2jDLsiBVAhIy4Erte9eG4Z98rai+sNZ3YpElayV+oY0ojVRJSCd2Ug6VB+xi4M07LGUoirTTI4hLApKy9tnvondPi5BRj6fYVLiPf68Tq2aju03b0jR3VgwgDnDAAifSZfUHEEpOGwTrOckkZc2StFI0sarMA6HqsNbvtljF67bI3JYU4+QXkN07vE1JMmbYVo45gHvmDnZmNgqNpdZf45QtvLdIQKLIVhv+rQb/F6tIFdMaALWK5FxO0MahnHjt1mbz3Wz3Zy3Cj+Ax78V1koW7zylQsng9encj7TeucRokIpr9FT5YbdQGxI8RxX4fKY6FJgDZXMW8CwOtSxhVuvI/iU2cmVuYEyOUsHSX+3J2oKZ5+9WuSZq3Qua6RPpLB5IfKilLFZbvRvPV9ic0qlVKkX8kIrH+SFoc/YOL43bpO8aWZfkun7uusW9uyY20Mysxb9SrgjNNjGS8E1x+ZjT1ouV3jQ+8S31Vb/RiBB+2rpXm0xjsF+IzHHuN4lE5E7rvUTcUxgKKMkI3B8UdehjwaXFHGvvbe+80Yiordq94hZ/g31CfFyBetVZVdOj5kKCpXMffqvkoakFAWbTqig/CgwYfsQmZfMcBRNCCSmQLhWs+lX1Oojo5q7wIeczs7nGe+kn1rC1eJOEI16FNl0vSjprcXUuLstBbkWjqFkWL/DqP552+2Wf6/Pjm/wivcl0PMSgXdK9DrLv/LGPNmHpD9LMSUwtNE9O/NPimE2dBg7Ezay6C06OX1hVPEBZDpDYeH07xqv7jWVUwipjmuOYNPMrYYHmQULe7KHWcz3WcvGahAUSlvfIdpmvbZLRF4t4Rxqtac5+I3GMg7cl+YkQXMu+C/giQok1zkbM56tDdkUr2pVK+eVKqJiS0mMUCm/75FVfIW6vjrbCg8SvolIEcTMNAaydgPvREmuJPSCOhth995FHNpoozfiwEIxTZGT240fPD3hUCGpVhKPcn3sUiwhCazi8jmwOjO39YDHucd6zjvu0jirn6tsLYvtOEpwiTtI2heh0TDdWggH0h1gCLFCkb8zBaaQ0yrvptzgBZz/YDGTz4cIEnSR70cl3bWF+u9coj5pjIGrn/z4DAAW2rOz8Wrn/bj7MXdzz1aYFlRDMEg6c5DKSyNhMm3USEB/tUBnEzGdqxfT8JjC+ndVvuFuVyG0i2vPvjSrf9apO03kE079ILAcwmUmKvQ70UTVs28YIhrxDyyX6Nyn24T8goUSACZrHCgC+KTgVXNALdOo+AsZOAuFog9133NtbxY8fBeQ1i6VuFFWfUlxSyfDLTVboOhDWL4qRH3OQibr/cwBDrDWw87DG2UKzX1R7EfMFVDeNwgd/Ytwi8JMQT5eH4gPtXQPb9TNan4b8wLD0Cu64AlI8N2diCYdpQazi1mn5WL7dMvZt7r3LVLuA3sBHSZPX6/pjiR48a2egi2VqwXlATrWTGNquaPoRuy4qKNs9s5rT5AGtY4Dvumaz4mhcL5KrEZIsNMvWB5Sc1ElCPkoYKKTSmpMiuygu18AJe6aJjY6DjC1SirGKaZpJzv9eFEW6gf2xAFqCUsaFwix3bT9p/dzK/N4wujgKOzxEpu286k+OBjmtWOrILX1UBzldoTLl9kUaQfy4sK/IeEBRCjP81eOm1MpWeAdGXVLe7B5Hdf6QDr7R5G7puRKwk4SXLFFjY2HicNfLtdOewz6WP/tDYvRBpmbFvfjoXaxvSP+CzRkLxGyDu11z2pAtnlBsco7oKlrpvW0gLmY0Rui+oWLZA+TiYycRSe92clDfBhh8UJs6BYqjsVQzw/uMEcmDcfle7B3039Z88oA7s3ZKi0RWXQfAwuUdBFM7VPgq3GHunHrCzl6bicss/XPEnYr4fcxJ/AIDokcu3V4rmGExgsmcP37jmzY+r8VZHU0SGRZDJu9smcgVR/5+xs5GTM0dPAH8b32iwnnpzPXGxfd70T/gn/uBYwpqkuZzDVXyXhj7ejHoTpc67HX1Utt3GfzBmV+1l8gj/ERgmj17ZsVGOja4Aw2QheWgsYvW4PB/0Ju6tIqkMtzmC465XlZ1ce9NcuhrKOJPTuDMDSlrjb+HkAN2Laz6fxxHMwzJCpcq9P+LdDhFLAaMnq7l1znW78czfZcq5afO0Uzzb/vAABDsHdpn80kzF+l6zx7S0O96y5aB5TGqCiaGapcFnV/p57rJMfyPsbCg4p7ZJJUDWtEHPNTUQw90K90LcIYMCx2Cuyp9AALL6+FPrQo+/H9QuZheQBxkmuALOr4S26uWnsmqH4SfaxN8RApqgNl0aAiApsMJDFWAOI58zxJfXUhq7QIqE6Tg/2Pl136qiNpUq8KJQXn6JuCc7tMFr6UQFgTJSug+3yVjqzZ0DIwQa9g9bAU96Y/3ctCICJImgkZvkU4uPpyD8Kl8PNVXy4PDoPH1h87iOMqS5rqZtsmLSRCJtGFP14ZAttKSE3ygxcUNRa1M+YpvkgZDLs0sduNUXz62fK3l/3hgttBbGYEGgUsBZX90Et4DhVFt87qn1BXOf9lTvRo3DoS9u/EaQBiwlKpFL7U1eFLl4PAmpnSTkSZ/8SvnRBevX8OprMKgXPUUyIFBqOG9/IK+77OqF+o/vnnh8+OCImxzvuQMZ9cAsOIhJCsNbmtjoL9NCbeC+Et7RJU0DW3jWfbENnZsW79+13DMaXQazhlO54kD/91cAPL/qIzgYFLl9d2VRJbxEHgKD+irxivnyWhTVqi27z/2f8R4d6rM92JROYYjl9uPqRkDdX4nqFINHWYEN6bb+OaYiXuN5cUr27bXNjhyqbx2a5mNZPpaK/6vUx4NgkOL3j5xUFHB7MVz+tfpvAiW9ptWvU8iThdR1DChG1z7bPXH0NVT1FHzGVcpQcI6cAeSqXXMyC2qmk+zyWMMr+UrLGVAzMVI8ssOrazo/aF7imNJbPaxlUEUiNHHIO32UkWYMCi4A1Wrrb4usJIMFokJO3TpXO67449dM3WozHkX8aHsH98nnQK3WaFXicyvWpIYkb8LoVylOmPyrgZL42agaTJuImufgU7ZX6HFCwt+hjdaEFOzN1bD3C2KsV8domsSqfA/MWgdMKRw8fXpckA9FbcZ0NXQuz9DDH6KUbz5kySQExA4M398tN8+79zYKDWNNoaeFpyUnXdyTjTTyEcZ8TeJVj/xSx7JPT52XhiRLkureKxcs4lKPHRkHB2Sae79lYwHQcGxBHfspBNkEDH5VBt4e1gNgNpqL5BL1R12v6G525sxvJYIjZoiV14arbHqmlL/F1leevzSlfOQLdPYaIiDb4yXFySFcUQ0Wdn1exls7rpQC5U1ID9F50VeDSQr1dzgbx/X08kyebHqY/Bp5RYUS9lM2iAt2t3Lh48X3nZpb5QJwT2LrTeIspj/8Phgur1v+Zl11uzySDPy4gIWsDAdpCEMRGjPrr41a060dOm4/yinxv0P838TJP3L+APBHfx7cD086B5utG+mzlh3EI/w1KmtEF1NjNDRd2VSESYBVBgMQD0LdNNldPs4Negc6DI914fpWi5MB97YYrcYw3Jce8IVhkgxoNBBq7rKmKpoeiMiqdY4iNu0/EJe41O5xmwiQH9g0oZapP07v2t8eFhUYGLjNDX2XxKY+F7yStP/jEsm6Xr6k976pgUnYqb87zduFeSiDlV/Pg2iZfgMYy5bB5rb3f8mOphtsKZh4szTHw17RTcpQGjI4/Z46geP9RI5FBECPhyNAh9Vgf9S9+V3XMbU4MVS0gji8XsWcNLk1WxRtFsrVcVHpSwJT5IRHeS9zADO91z6ftmawd5CE7WLZYj1N2KMZfu2u4FJJLst1hdh3qI6pFV9nviKWTucKDgxl2N/Wry0P6zbzN4MilfMwLFUleDRkTD1lZgarqtVkcHqaSMDEPB/6pBCZcC9khT4bij36yz6aj/dR6YVdrmSutEh4g0BFZ3BkQez9K/BA9JZxGmSqEut3/4YVPPIeEdPOKYjKRoUlgFdYzxFIOBGXghvhOZPFfy9doHv8FY5ZmORkAMi5mTlyVXPNFVRAtItTHKJ0mHuYC/nw+bwtdiYv3l1CHSu/IsNUr/pM6HDZWARHKqhTjlp+M4OgVUZv/lcHSrI1Xfj5RUwBAqtHkbAqU5IOX+fy+e8bY83BuQvwE5eQcB21hz0qumw6pIfIQXbV0hY083gSpj3v/vo1ik1JAUQYZWwbHJOw6ltSb5h9keGkxKsGwZGVPtzFzNeW/fV6JDpRwjksg+GJh7QfeyX+BTHq4oQgcyOOfswxTGq9KuLjSD2qAijkXr+t1pXlBe9RLWAHsCBIBMHwYVgHqQGSK4F4+/yQmX322e54YqN2QXZvcdoficrZnF+QGHh/i5P1LwrWE/fD03uygfqXuQbo6wlIuxF1/D0ME7tS3oKUPQOF5LftwVl7En7DEpNPSZe8Efx52TVvrdYqQWbmV2ru9M3HXj2TrjRa6+ocVFgc7zhw7DallSIJ1UQEl81I/Vao9O/d26hZTiCaT3uVUruhXQaG52kg/L3UQRjNSONZ8CTZ9lPgVL0FARGhxhKimuf94aVAApXRdKHTKhoTme+V5wrsrQ0kplXoPS1dU3j7KGZKiiEtXR7vG7a9fpiuuaV9wePg0tuQmJxDU/MdqHh+qk+kIQHFqR4HWQWq6tGx1XppKI3hEEqgyuQSxwe8IqnnPNgOqdYc/2Z9A844uROKQwV+jVHk7XMrTqpR8cLpB2ytM/xsbVLVrTZJb1m5IKqwnGulow0NFyU8MI/uQRrnMRXmmRQPoFMAgzYp+TXOsKwrUv4b9urPtUvn6FOd6Tc1RTg3uJS7euDqzRqJ1mWMbGkeDkH1Ssc9MPsgoulkmWjCw8lMblP4drMaqYWKKNnwfxYSYz7vown1qoyRVBD1ZcCPbjvKWTK+TQAgfzAUDV082tJeo/dJrUyGYhUAkES3xFFDzihKswmJ1tcH0oCBXqjBEkcTvNth6tZOWZqIDgBGYCXV4G7ZnZ0nerG5fZM4ng2OIL12nJ1cGMOvS8pz18uL17SNE1ZT1Et/lvMO5xAHKH05E/TlxSn337T/kUO/CSxJCA5n/aStSYBUhli+3MRSKnYf20lFnklJ2CN5fPRbbJJ9E17KpXrXowmvwV3/XChOLHCvUxzw2HXxwTle/DfPZVt09SHaX7jZNssnuKJ8YVTpR31JmI3sARVjM7OdXDsOoNOwM96/bEYwbsdeVVP+h/83SuskMgzBLgspkwAEZuEnnw5HpomfeNkBvnmlJ1uJqCVoiOJ4CSjP9Jh5wN1EG7zoMSx75I/U97Oth6K2ll23scbTd+tOPQuPAAmfdM/PeGTZYGKKTqfZuPSeK0jdWqA9at38wKeWTqp46CSAFB1PIXIcdMhPUwcKXDGCvIRO590eTdhzV1kVTo64zEq87xr8yC8AUwUlHAjZTc/Do8Zg8pHvpbO3hX22d374ZmrMD12Owhea23lICobRqqtYhYE7fMd6yFqgxggCXZzUMpMmAg4A6IK/PETcsW8xOmKIxE0WNvng26aUhcdlk+zQPvEERe8g5JuxGZx87hw3bITVF8H7s+s5b2b5txFMyKvlCG/4Ib8AVIaDjSjRDBCzyRhkaOx6xYG8H5/vjNqvddZ0OUzVPc4YLYebaeKLczunlRxlVq2DDrSnE0gIJf5Xpe6m4TaOuP85tcRnU1acd7/TKbxU638KGiI7tf+FuBhq37Y7WOFM06mRkpPfH5/R4bmBfW2EMJrfM05VtR3SAXuKIrb1XHRkt3k458IPwc2GL6Gxu+rRNAlwjNIBLANxvJO5pe9LJfk7EcBV49IRsMgShDv5KOZjuRJpoTG3eDSgQ8GPmy0k/N6nU+deekAICbEnHX2UjiW8MtA8hxwP/gYqvuyHiZG63N/gO5e8gU+gWnlSBsIXTfrJseBZWuksg7khdyodMdDL9Y+6DFXkOTJMeBOZXZnHMafCDr6Ea/+rwMvuwBSyOQMPIBXPLNzBd3ceDaq7mBNZWXAR0CL36SVc5ARt6Q/dXTDYimcJpu9zYbPXOFdtIktpRydlZhr0pkNuknXCeTxrULr5mTwaf2rJGB0+nNGMclZs3QyA0rPH2LTYd03CO2IEw5nhMNa3hPgmcAVLu4pO6PrNdPUKgWSkJJxA1Zh1WN32C9+RheR/H4or9WwEJ5YX6JVj1cyhzd7s7YLwftc2UVI+J60DEVcjwvtNTHkFoEKklYnogMrGqQmegvhtcyPv6ifz/cdd/IBAN5O7TkvRonoy5ugP1AiU+XzBAtEvW7htlifBGLLpF+/KDVEysHIigvyrCCcMZMIrfB50flqm5ciMPSp4+CMDe04nAE4rY8X2z/Rn8LjUbICRyASNBVaZqkpZR4Tsh2W97xCS+58U9p19uPdsoHUVaRcirgF0Q1JORWOdoj8Wk0t+xFLfElstxZ9is/bd3EuxaPuvc0jBQoOrHLvGyqp3uhHfPzrawbC0TAmvO9Zpcw37Zq7BUH1Yjw89/vErO/LRIwSMML1xbYV0mfxoCpLRZyo8LgXKV9QK6GwgOnWXo5AzLLYZnW1NRghavn+wrbL3MTePpymq5SmM3489qtBkJM5IMCd0jilA91q9ZFRDJpfcxlA4+pO1yt8fZRJugjuteCDeSYyJPZYcCnMA8qklwrmDc3DP55YHBW2EXPYn+ztiBD/pxroHW/oT+TQnTfVTVIugFWUV/yE+eeQHrkiZRuszsmCxDnxuBMnMu7GI6HEErX4pi/J4Hnjqzb4Y+VRP0YwniuuDOPefelCTmttK6Ik8Ri24xWV6t4yZOTI816ByV/tysJm2f+YE9eKzKViR0YVAkrYDqvNeRCjji3UyWD12bHLX08PqUIH31Y+aIK2mm56k0IYLNE2J0AGqKetTiDT6t+5Benl7NlM/jEEt8K/dlX/XlyMZPxAwkQmPa2YIdtl3QKz430kzl0Uc3OEqNVyyQzQNypKYTOr01lwlWknAzaYpuvxUQVTikruYHfpQZNXFCM09gJEPKC+EzQl9Sxx62YE4Fwv640bTi46g/9fcclesIgmAH3VO9of2cZ8jwH7kp3jgjtvXPw/yHqUglrYxbLuuVTPdiaXVP44+pI+wPb7LygR/TtNREResWOeUs+8OWi5+YV1oycVIyA2oL7jHZ8w/aBsDpnfdKWDk1g5H78rooPQS1M2D1lQ3IdXL7+pUAq3gW1UCGbD+wSfv2XqfOwcZFG8z7L+Hvv4oCG9hYyqz3559ja+J6ZaX8x8/C9eTCOqJpvEEvIkJQ1Dg6MDK2/aYD8lKA0+RIzHS4EtUIWUj9Cw6RlqAXoUw/pr+PvZGrxbr/MgsehjVH3bXTJkE4UHA3paihtrfqAjnWU149VsyaZCXgQxukm3ZBEI8YHN9OZWCc6s+k5wU7hJ/GkxavK7TVmaBWn3OdSJNxkJ8FSYjZo+uwAHSMgEZvys3AMxrw/LXNmrQRgyTf29NUCr+vj1+qCFfjuc/dvZfvL8qhkYuxjgaw+bU8uGwE/dYpydz1+qtg5r58Y3ilLQjbQLDJUPq9IkhrFmcaTRjokRG6gJV1/28lKb8roPV8SzCbms83jggRvg9c5vTOOJnDE8wXachLCb0Xf+Ubzbhx2x5OasrRcJizEpnTXz9CqZxoGsghHuEM4jY/OV26C5/mCScg/hrMqWaUh4cQw/yh270/IFxii9AsHB0rSa9/znMZuPkgv9jsyqNd3fBrnCU5nCv+3F+NELtQ638ztVxP6jzILqBA9dN95OVoYduPQ+V7FbNXHvYHMRBFG1ru9tk2VpZYWW3VGEwzrAKZimd+SoxRIWUquanbEWbzgAJSRxYEk171K6n5B7lvG8nZlH4jvEiTHxNaYV/UdwCUBU5DNzJShZ6ZO//uPOKLqSBjVO2b28hKOlAuy8FglPk2uaiGPDRjnKHgkwm318C7LQNqFMaPT+6sK/lnclQrsHVMi5jyz20HuXghl8kfh5HTjd8gWOUjEq2nfGZJV/vPMgVpZZm6J1+XguQ2mKP5YvvqYEUJohx/Uv5BLn3CrR/zaQ/uYf4a49cfM52V0NQC1J3M/GrWImwPY/RwtFGcVg95D+FlN/FKGMFk9lgmKnEgEDRFK/ha5yzdKPA8r6O+Zf8H72x+Aq/bYRIzGz+ATJdGI1q3AgfetAz1RkgkQq31e/3YsLDj8Tyn3qs03PL8mUxxAAaTPbq/KKVwlfCDhAfHa3b+EGtmuD94FbRQdfp0jA0t3wwFkxW8sPD/pHzQ5OfjwDmT/CmSj9SYjnSnF5YvaIYj1wsRnoOKYlbKlZs+d4eAtBRvRl0Vm4Pb9Br3up53wsBo3qcnrn6fkqznktfpRAur8T8WM3OuaAapAe5HMaLAPUo17TrDewTTedIeqNll9dUKvO/mA0jUiLet1WTuiu4o/vUGXxMfmXWBq2z3OU8MQD7H5ikiFTWMZzviO+TPdP9WVFRWqBt5yPljOJZNS1m4dZlSwEXbPWNAuQoxO2HaqXi/6IQf3MBCGOXbBQ256QVDNhrchInXDq406XZvlb6+TFkfx0MNlvnE4aYSffTrU+wmDGyshO8Rck1pGj/ReC1rU685SQDxZeX0NDvmLjRoP67+9QHKDYXEaUHbYGRYQzEkyeIvcunlAJ4e7ZmPpSgT5hnOm2REXW48l7FzuqhuZ+cIAX3EXFNrr5rbJyp+CWvRISPa3NpV0iQH+DCnfsU/zjVrfhhvwjx9qnMQIyzcHSAuE1Ql9UMOaGPG9ylcPLferSYaf0Xj9aSl4mCpDzvp8w3NzOv6+zAGXUMnR+4DDb2Z9ZozWbY9wXzbZJztk9aU/RmUcrpxtf+mRq2xH5HZ35c6McL9VjRnBsQUS1DVsEkB6bRLCKzrtLGQWE2IeNcwT6ZKUXt/isJHzfDOEyU0e3tCgGdP28pjo3+I9W+fh1TmL9LxfekIGrBYows/GxYWXtI3mFPWpd0sNLJl7n4TwOPqRhBT3ibj/k8BsT2xpq5RPFyR/hVktr3dX/ptXd0okUK4L8pILVxmLsgpb1qMZCH963rMZGfvLHxuC1ENrRspvXUA+g9KLQBIXlp2NTVrlUGEjI6n6PBLIWT5FdogUIzulZPR1wgT2RrC0tx4bhFs8nuhUuBqDD+XOmUYebkZRTescaCQi+hVlUs3OK9IfwGm3ilYqwm7y2wdgDWS86iUr7IMtn/qarrc6vCSWTADUplAbznf4kF549PWJNzSuJrU96inXO1gpv6KVTGDmtgxkMdsY4ouSbZdHKReTOQgslztdhXZf+1Xz0tsMI9u9PZP1BN2gYRVCjETNh10/Ga/GFk4P0Kxu2uJfRE3iSGfCmeb4iJrRTI0MWqf+c2VbRTITZcwaAd3BvSKfUbwzL2P1QYECCo2ocdIiujpJNSX5IsAOmTlEGYorTvItzgUyHdT+WBwPCk/3G9TcBY+28wsj/EzYpY6TTxj+UW7a8qIYvXZFaM5GNfb/w0ZA+29NaF80VyIdsxGO2eFom3UAOHL0in9tgBiZ3kDFZHkGJQYL+qMrbGrEhuufSZ12gWGgbr6gZtON+6LZ/m3NuirVDd8OcY4+lBNpgu2f/OvaE9uIcjvGXDvecW2z4g6xLOq/uS28wtFOBY8Tu8R6TX7Qe75NHZDSWV0yCNuk/EGafVSQHP5h3vryw0uNEc5NRIrBawWqxhkeGAORkvBJCEkOUTyGROuAy36QwxJuHEXM7KyKrKDryEFdSShckWwfxPnQApYDtrVDxLmtnesGP0gX2QMx0018C6DLV3yAMDD0dBcnHmV473eqjP+tGokOqLFJm7su4dlYrXRwA2tSZepWZt06VsXpk6yH/7L8oiB6+vEHhdz8shJ4xt7RkvrTdBOCYXi/HRpjCLdKdbeXIxwbMP4SYP7r2jVgOvvg+/U9msr8vwaS3koLjRQ9FszOs2Ntf1lWD0PxKQWveuf/i6oNfTLFiUn5And1pMdBTaKeoJC/TcpVWNW10XM/P5T22BMzhVDrkjqhiFso1YyP13zXN8M3tlHWEvkIIs17V/dWudG5Enrfh0LCxhoiU+4IkXppTp3R4qAvO1JkQVrevgQLJiWM06HelOoElcBzhe8T5/4eMIgHq+pAjPWwA5tgpKsLOkxJq3vGcb9aW6E5sKlWrA0MCD0ponCS498cBeBY6katTBw3dpQkJKTXX781bhUD8claucc7OShIMYUvyzLJtvoro47l0XBoUCzyWyUHl24yA1GRrSj/LbmPDzJUhNedZTEvP+4TuQbXsiW5soen1YodUcDBJrohByF5wwYhIyzBsYX9YDi2MQBp8QSoJ9+T+EVR185EJis5urdC8WXHefHOyRYbD6qELS5YHhxyEa8b785K2ztgkB9VvEL26/UGkQb4sKxEmCk78OjV9z+kgqBpoFjUirESy4O3cPh0vjeXrUZisDJ868ToVgjLNvZu231QLXNB1gTXvYazFJ4/FVqYYcJ8mqN1WgLf/yGZEpM0ly83viQS70AHH2IcetramBQDS0SO/fjGhEQbNzK1WkOa/De2q44NcsbZy38oIEW9fw8aD7IxIKlc9Wev6F9mkpzCguZKn5/VZfB1jNk/xU48rO1O8bwIQ4DcH5Hg+2pjz9uUXMBxwUsGipP5g9W9aJRWVRh/e6SKWP5cSvIeZRq9wPnq/hsWz8QSBt0RVjPjPu7a3Bs+hLveXPsNB2us0RBo2MW9Vej9JRr3OL5+31mLKVJwK0ayIr9wea5GVPjrwNq2s1C1dvB3xNzKaqSz4qZsrXMR4TM0T8n3fV2YC9zHkLe2yEHhE5UAhTKQzM/9QKd+fNopW2duuHrWMt0nNq170rZje21O2Fm2Jd9Q5gQ4erIUBnaH3mhEdTiwLbeIuLoExH0gzWerhZGLnISEZwq0pp/aE6aUKqeaq0H24j57NS23vDukhLofpSgp0lgl5ADms/PFBvElvVPjeuV1OA8pi+8CJTsSdBSGBRyaiZApiIfv2RYOI4KVx3Fa32dGiARcevmnNmHljZEf70C7R4OQao2+TIUMgp2BrU8AJ07MIezNkbhrApVoGTTMcDJCFrvq1Vi2+jseaD6PRxDJg7/Xp4DADWaE5cjGUihgtJBOhUQNKyUFr01NBarI7teRRXPrGpfy3sW8I96xewh7/iNnnlOEDnOj1YjPL6e1PfrO/GEeVzfawuzkDcB4tLhNuuBuGcQhtFBv30RTIKX0ewN7kqInQDmdXdMc+0cCnFRBeFcQbAgbzZk58JIqWruvrsXpH2V50y0udhBI59QS6tY7PpOrRj8nq4Junx4JXHyDNwPIR5zwpQ0RcSsnSdi0upaxax8CSA34tUlM5Xi8Y/xzDWZ1xd9gn/pBB7jBjfdR348WpVR7Oe2Qm2wruSkyBITRtTIt8B0hb2aJL5PFD1EW5sL6cEUDKLLfXDSfvCITHsDOn+xX6zJwyd6UJF4K4wKI9ZX2MoNCLwNMsR/RRXzgOrc/1RjsvlDHouV19S6eQNEM5ca2Isl3f/4ZlLoj5V2KLu6IUsj+W08e8uG6mQaXYEfyPAlYXkHp0DYyn6jGg0seoq2lUdpdaytUVbcz7tb7fahE3Rw3qglsexJGPgtgpXvcJuxFpdEJU3w8+5YpljiJf/v1/vDqNB5qy5WajCk2+poxnqnKAQaNvJFquEP1P6n3acQTAKW6H9tlptn/79Sepea5eJVz7Pcbduu82cYN3tbREn+n4J8QGSXGKyVl/EndfJIQjIVyHCXFe90qieZKARhFwZmxuzAp7v0fqS19cw95CV8f/Qg+GNbcJcfLx4NuLhFx4vFuyxbEmzLPCDw+br5TH0ZZ+mHcEEaF/LtwHEDI34xDs977ChARVVuzDO/hdTN7F95d3z61xZr4EyDrYMAolPKrRXT2OQcQDWd7/N3tvcOdZjPsZAeZqCAgqtlBJCrNxnURbxEkhxvxj3YBm6CHpH9+z2CGbVBDock/it7SOyqTRoJ0Z59CkBLEwR0j35lLR1Ska8oKOhEZcav32Rcv2UgTJNVUQoBViw34SNLM6tEfNj5qdaRnXoKBn6BdWHNwpqZOm0wbqqPED7l4p3WmlVvr7Xqu3Kde1bb5EhDSqmQnnsbzqVTlmwZOkN0hBVKIxuF502fC2y4BLCdC0j9IKf9nGtm9JPrF06eJ8biwUEJ1YGNnH4gVlwXBALzxyAYc+Qfm30pxFPR0M8k/i5O+YcdOXJVLRsNy63qRyzDiBV5lyQsrujB1GEsX0FYHfiEX+EvNPH4O4wt0DOBWQWMekfKw3NTMfMEaDOd7v1E/Os/6wfOwtK31CHwEcFaf5DbamqMoPg7+uHvVSKfBv5f/iySWUrirPhPyBiLDY12dV9erDvn7ibC3Xnrkkm5EDdhF9FmXFjn5cufS5mxzUTGNIDCJm65ZEWqIg38Z6tXl1IxMQ9rq4v/KMYBjo9EnFy48FBSzYDYrgy9tNHZrkqIkAlefgOMahYvh9qMoPQkDe+1G2d8AjigV4g8MOySpnkg0t1rVCSIegml4TjALgWSciwIdkk3YaMDNC3MFmf3hInWGzPMPTQeRg/M9K27DekE+HxbEL319WPZFqwBuX0hHswZoIqoIFy9ICVB9g8YRb1wSGa+x6WlRyRA3oe9dL0rbDUPgVMEzVxH35+4SL7I+YZZWZF8iDsvVh3Diy0PBGCP+XJa6IUJBWDnqdJbMMCXv+5vQIkxWLO9474kkWjysMTHTWyiDLQTmpk9VwN8sA3NQGtsnINS8HuopLK4dIGyIKBkZWQkJP8iYzwoF4PxMmZYQ7BMykvspkCVFEN8KGled/CYrWcjVKXv2Y+7hbTsET+D3Wt+9hjN/Utw9PLtNS0gsNv4ACnG0yww2IOQlXJiWTWEEbUbdbnM9xWxE3I38WUMu4OPjV3MiQA6jvKNnspUlDp5Ey1NasWLFixYm71yGs89XbIm8CzETQZ834FaE5u3OVIvx371PN1+CA9ObtaXorES6b3Yg9ayyvQOYWu/VBgEXIvSUngEHdGTz1wd+xeNrdaJQNkfqjL0F6QOerxyoHuKX7Mp4o8WGb2xlDIUuyQNVE1vxRod+BB+Sn4AtcCSQ2HkN7UQGm+xln9ZzNVJ55ccohiBIC7NLqZJDxbZLiM5LFrrQS3S891BP6smT4+GhU+itO1BPkTQTsfxiGv7Z7WZZBqguWtXvH0jGtcrKHzM7/EzhNjGd0z//BX3tmgUkcBGlLFqV3+mSc6yvZuMpM6w79EuFr/eDBkos/43nvYNGNn6tDgC/nQRdXD2MI1Om4V8Ci+q5Irf/s4l+gXUxUWkO10lXL+nzGv/0b8DrnMAh7tCmCMlJ8/tb4X4hHlAaLRPqLE3RAI9glHptm5D6NGN6VdtCUrIgbFZ2yoo3scbgpHT5S+MemJsp+n8HsuyKpk4B4NolZ34uHDIhKTp06dOZQfK/WtZTU867AK7DScpQ5qN+xQXshOHEShXAo65hj4TZdx4yBORsfEnpsmFRSgi+5tbSbo9YLZrF+PiwUfrLeh5gfLuCObQ50/KfwtxlnjU3bVh2yd8Zcrhw30KYjPItDHRa6L7j4QR18/AF1Y2kkt4EVZgZU6+bpP9lI9bCxQURzHr+OgB+s1tHsTBMvNqJclK6vWy8wb9pZ2ZQJwlVsJ1p7BDu4j8iHhQrxTvF1dQzCd6cNVJ7+wTvyKQ+x+CiHUirO8IuJ2fTOqTUqsDJDxqwGTfOEQoBEbbxVxdeTnP2vriXSuqOaa7PycWPwWdG9jGptf1uJGQXPNYGEgrJa6I7J7R3U9m66qlrTvM02bSWarqrQa2l69rZLirrmJLET3ZWc4PkWR5Pg5YL5e+Y4DuAG3iUFP5PhWuhGWzgbzf+8b8FCt1L5J+CgH+a5bsRyDUH6o1rYc7jxWaOAorN8gN5d6/tCOjSN1TZKhI7PVSRv/dkiqPuDc43GZ23YF4R9hrcnjSFChZWIXA/NSY5jEjhHovHb6Q9EfwwcPh4KEwyxKTDK9cL9XnKFk5gIB43T27qZ5XwKTnKQ1GWKZXHFcNTB6TZnb+wJWJ+BpIzE6At1COAqJAAx74wENoMsnzPyyIDd/ub75bNKJIA+YRHFJmUYbiW2vY8ok2RRm7l1cwrMXjR5ITVtotUUmCt7kNVTgDJxwRNZfeNXWAeHkvwoXxuvXhgfdxc1jBnpCSDv2SMNFDN3PIEuEAmPcw2Q/DaywjqLGYuwgpRmQQ7SW+Ot5TPi3v2y7jRrvQXuc+r0Aq0X6Yi8PZOf4fVxOOACxhMVWmAYOj0pUgQZ7cOcOOk2zAS5pI4F8aLCf3nIZmb42a9p4niHvMFsSj5XBdrYzBpkQmjsuBpgpni46ZfcuX9/pN1APdGZKL7zR8m1XzdDH5wmmtG0zfpA/4cjmKC5Ujzca4vWqJiD7wjl04rEP3iozkrUXwPupqLWoLdZz2+mdjo/jJHKg2RXt76+9+AHtiLRftqckQWxY7QcGdCDcGbwufotsOrK7hfTbd6YckbTT7gv2eQM0+U49z/1UArzn2abErtIjg0EnIDQRmAQEVVgpN58w50StD0HzbXizVYlKteF26XRqgpudlPFplc0GoHVbSAv7Jyh//nhZWQNf6kcLLiOQTOLek6VYsl+LM6vDXpI9LCTA415uCwAlLfrIaF+UNrx2G1CcxkWpp7RzvyQAz09f97R31YmNF7gWJgYMGDBBIpnejI/w0HBhAq18LchXA4rZEG40VqpXhS7TY5QOlICVVHKckYMXgYL4eT74R733nDTmdYZtSxLQyqLey5GT1nH6PFZ55fQQHe6bTlNX9vTpyAC/XD7YyoWAgMewVyPV8q5bclObeF1HnKxv7WUEVcjS2ke1jXRpDk2opBqCiRy6TMFYtJgKcY4L/j7GttiC3waALhsdfglF9AaB4nSw0DY8dke8PFJHh85SCf/VSF0yUu0fi7uq8KxG6oAVLi2z08ef4sRYQd7BmDr5M6rlq0EVofRe7/Wi4rNo36V4WJqUS2GQ+jEDHtY/rW1hqNWiyNluz1cycCCxJYlwZYW33W6xm9SESA+qmkT2KbrS6Cpnw8z2rQtF6Ui/8yELzIQvOJ3YDSMvcGUeWdAB2vvG2vUXDmVzAsPreCKXbUcQNs0IplIGlDs3/PKqg4e3Td2PH3KwwTdeoLRIJ6X9HWbajO6HsfWpq2qugn24Gbfe7X7n50SlMltUSkQ3NAhL6KpBZdlRqPmaxO0GuuOFzlVeND6J7RItKDYzSXTF89FFJchoy8pNzgZ8v/9qzQlLxc6J+CWTuMRExfwW6Jlwcus0X/xxf6/5fuwFXdzsG2UgjHm5nvvkJQLOAKO23EKq/XURtov+XgSsWBBscfuGX3qYGXU3oW3FjQGX1QzgUZFMbfGFBo+xinQDYwU4L2rM7vgs3jW7QIm2VzZiJL91ZeWLKsCKMg3POo+ADpjBBK801xAU9qKPRd2MY5AIrAw/8JZTCDC1iVWO3EUdpx2Ls4x7HN4kzT+LAKegeiWd7SXJP4re3cUDF6jZASVhh5kH6rPDX316MKh0tjPqm0l8Z5NfL83BKXTSpLM6GrXxHfXSd5Sh4uuxvJnghfEMPhg45Yr59cNTZKc99AkgdjSFx2+1rGmEGAxGXxBFLefSFikDFHzxVBeeOQC87Iye1BEYSseqwH22xK41FF/Eg5EE+1YTyH/aTmjnX4jOyQFl5s+3G7lrt1gPiSkopvfG3AMUWqCFDkMKApeyI3hm3QsLrpk0V2Camm3gzbE0pkb34RPr2eXwOk52IMO11pRdlpBa9a706RrVHZ0itcSjnAKtYU8KicxhPALD7pRdmJW7RupEgJ4v2gRkthRvLZAuFvaeWnHswanPvQwVXb6B+4sIuNQ00Dc5QIF+bkBw+9Kw/6Yx3hayG6EIt5ygry0Jw9LzMa55ZaeORZRULjWCX6a22OyqUWspP9oEshetdqEOf54DDKN1vSrtMPzoaR9S/vu43uCE3ZqdYeq9G/qUPIpemJvrQf+CoctDjV35P0oIJX/X0TYzAq5kinqw5Xj5jW2LFsVTlcoOFWaNNiwmdHwljQ5S8BB4e5uB4k2ocdw61HjPxj9XSWJl8xXunkidSJ0XvhTs0VGSBKIkaBIehO2Dy5qbwUyjcHmEDGZqR77yDYedi8oJM8dpZ/Ghn2RAU2/2JIYVnGKOvhcOlNvTAzR0Xjc/c17D06DjD8JaCyaiwFcvHpGhT6DfNDS497614Sa6+Wq1sky3mpEiiocIo4uQZRjDlk/f1YNYARw/Zla7QmYN3Dxt55d4VeqBtjkAAAAAAA=";

  const MUSCLE_PATHS = {
    front: [
      ["Спина", "M111.7 114C113.4 114.7 111.7 126.6 109.7 129.2C107.6 131.7 99.5 134.1 95.3 134.4C91.1 134.6 75.6 132.6 75.7 131.3C75.9 129.9 92.1 125.6 96.6 123.4C101.1 121.3 110.1 113.3 111.7 114Z"],
      ["Спина", "M174.4 123.4C178.9 125.6 195.1 129.9 195.3 131.3C195.4 132.6 179.9 134.6 175.7 134.4C171.5 134.1 163.4 131.7 161.3 129.2C159.3 126.6 157.6 114.7 159.3 114C160.9 113.3 169.9 121.3 174.4 123.4Z"],
      ["Плечи", "M56.1 135.7C59.1 134.9 65.8 134.1 69.2 134.9C72.6 135.7 82.7 139.7 83.6 142.2C84.4 144.8 77.8 151.5 75.7 155.3C73.6 159 68.5 168.8 66.6 172.2C64.7 175.7 62.9 180.6 60.6 182.7C58.3 184.7 51 187.2 48.3 188.7C45.6 190.2 41.1 192.9 39.2 194.4C37.2 196 33.8 202.3 32.6 201C31.5 199.7 29.9 188.4 29.8 184C29.6 179.6 30.3 169.9 31.3 165.7C32.3 161.5 36.1 153.7 37.9 150.6C39.7 147.5 43.4 142.8 45.7 140.9C48 139.1 53.2 136.4 56.1 135.7Z"],
      ["Плечи", "M225.3 140.9C227.6 142.8 231.3 147.5 233.1 150.6C234.9 153.7 238.7 161.5 239.7 165.7C240.7 169.9 241.4 179.6 241.2 184C241.1 188.4 239.5 199.7 238.4 201C237.2 202.3 233.8 196 231.8 194.4C229.9 192.9 225.4 190.2 222.8 188.7C220 187.2 212.7 184.7 210.4 182.7C208.1 180.6 206.3 175.7 204.4 172.2C202.5 168.8 197.4 159 195.3 155.3C193.2 151.5 186.6 144.8 187.4 142.2C188.3 139.7 198.4 135.7 201.8 134.9C205.2 134.1 211.9 134.9 214.9 135.7C217.8 136.4 223 139.1 225.3 140.9Z"],
      ["Грудь", "M84.1 143C88.2 141.5 104.7 144.1 109.7 144.8C114.7 145.5 121.3 147.3 124 148.7C126.7 150.2 130.1 153.2 131.1 156.6C132 160 131.8 171.4 131.9 176.2C132 180.9 132.1 190.6 131.9 194.4C131.6 198.3 131.3 204.7 130 207C128.7 209.3 124.7 211.7 121.4 212.7C118.2 213.7 108.7 215.2 104.4 214.8C100.2 214.4 91.5 211.5 87.5 209.6C83.4 207.6 74.6 202 71.8 199.1C69 196.3 65.2 189.6 64.8 186.6C64.3 183.6 66.4 178.6 67.9 174.9C69.4 171.1 75 160.6 77 156.6C79 152.6 80 144.5 84.1 143Z"],
      ["Грудь", "M194 156.6C196 160.6 201.6 171.1 203.1 174.9C204.6 178.6 206.7 183.6 206.2 186.6C205.8 189.6 202 196.3 199.2 199.1C196.4 202 187.6 207.6 183.5 209.6C179.5 211.5 170.8 214.4 166.6 214.8C162.3 215.2 152.8 213.7 149.6 212.7C146.4 211.7 142.3 209.3 141 207C139.7 204.7 139.4 198.3 139.1 194.4C138.9 190.6 139 180.9 139.1 176.2C139.2 171.4 139 160 139.9 156.6C140.9 153.2 144.3 150.2 147 148.7C149.7 147.3 156.3 145.5 161.3 144.8C166.3 144.1 182.8 141.5 186.9 143C191 144.5 192 152.6 194 156.6Z"],
      ["Пресс", "M135.5 213.2C131.7 213.2 124.2 213 120.1 214C116.1 215 105.6 218.3 103.1 222.8C100.7 223.8 100.7 231.1 100.5 236.2C100.4 241.4 101.4 255.8 101.8 262.3C102.3 268.9 103.3 281.9 103.9 288.4C104.5 295 105.3 308.3 106.5 314.5C107.7 320.7 111.2 332.7 113.6 338C115.9 343.4 122.8 354.4 125.3 357.6C128.1 360.8 133 363.6 135.5 363.6C138.1 363.6 142.9 360.8 145.7 357.6C148.4 354.4 155.1 343.4 157.4 338C159.8 332.7 163.3 320.7 164.5 314.5C165.7 308.3 166.5 295 167.1 288.4C167.7 281.9 168.7 268.9 169.2 262.3C169.6 255.8 170.6 241.4 170.5 236.2C170.3 231.1 170.3 223.8 167.9 222.8C165.4 218.3 154.9 215 150.9 214C146.9 213 139.4 213.2 135.5 213.2Z"],
      ["Пресс", "M71.8 212.7C73.4 210.4 83.9 216.1 87.5 217.9C91 219.7 98.6 223.2 100 227.1C101.4 231 98.6 243.2 98.7 249.3C98.8 255.3 99.9 268.5 100.5 275.4C101.2 282.2 103.9 299 103.9 304.1C103.9 309.2 102.7 314.5 100.5 315.8C98.3 317.2 89.2 315.8 86.2 315.1C83.1 314.3 77.2 313.5 76.2 309.8C75.3 306.2 78.6 291.8 78.9 285.8C79.1 279.9 78.9 268.5 78.3 262.3C77.8 256.1 75.2 242.4 74.4 236.2C73.6 230 70.2 215 71.8 212.7Z"],
      ["Пресс", "M196.6 236.2C195.8 242.4 193.2 256.1 192.7 262.3C192.1 268.5 191.9 279.9 192.1 285.8C192.4 291.8 195.7 306.2 194.8 309.8C193.8 313.5 187.9 314.3 184.8 315.1C181.8 315.8 172.7 317.2 170.5 315.8C168.3 314.5 167.1 309.2 167.1 304.1C167.1 299 169.8 282.2 170.5 275.4C171.1 268.5 172.2 255.3 172.3 249.3C172.4 243.2 169.6 231 171 227.1C172.4 223.2 180 219.7 183.5 217.9C187.1 216.1 197.6 210.4 199.2 212.7C200.8 215 197.4 230 196.6 236.2Z"],
      ["Бицепс", "M60.6 189.2C62.2 190.8 63.8 197 64 201C64.2 204.9 63.1 215.5 62.1 220.5C61.2 225.6 57.9 236.9 56.1 241.4C54.4 246 50.4 254.2 48.3 257.1C46.2 260 41.6 264.4 39.7 264.4C37.7 264.4 33.9 260.6 32.6 257.1C31.3 253.6 29.2 241.8 29.2 236.2C29.2 230.7 31.1 217.9 32.6 212.7C34.2 207.6 39.5 198 41.8 195C44.1 191.9 48.6 188.9 50.9 188.2C53.3 187.5 58.9 187.6 60.6 189.2Z"],
      ["Бицепс", "M220.1 188.2C222.8 188.9 226.9 191.9 229.2 195C231.5 198 236.8 207.6 238.4 212.7C239.9 217.9 241.8 230.7 241.8 236.2C241.8 241.8 239.7 253.6 238.4 257.1C237.1 260.6 233.3 264.4 231.3 264.4C229.4 264.4 224.8 260 222.8 257.1C220.6 254.2 216.6 246 214.9 241.4C213.1 236.9 209.8 225.6 208.9 220.5C207.9 215.5 206.8 204.9 207 201C207.2 197 208.8 190.8 210.4 189.2C212.1 187.6 217.7 187.5 220.1 188.2Z"],
      ["Предплечье", "M26.1 251.9C28.1 251.5 31.5 262.5 33.9 264.4C36.4 266.4 43.4 268 45.7 267.5C48 267.1 51.6 259.2 52.2 261C52.8 262.8 51.4 276 50.4 281.9C49.3 287.8 46.2 301.5 43.9 308C41.5 314.5 34.1 328.3 31.9 334.1C29.6 339.9 28.5 351.6 26.1 354.2C24.1 356.9 14.4 358.9 12.5 355.3C10.6 351.6 10.8 333 11 325C11.1 317 12.7 298.2 13.6 291C14.5 283.9 16.7 272.4 18.3 267.5C19.8 262.7 24.2 252.3 26.1 251.9Z"],
      ["Предплечье", "M252.7 267.5C254.3 272.4 256.5 283.9 257.4 291C258.3 298.2 259.9 317 260 325C260.2 333 260.4 351.6 258.5 355.3C256.6 358.9 247.3 356.9 244.9 354.2C242.5 351.6 241.4 339.9 239.1 334.1C236.9 328.3 229.5 314.5 227.1 308C224.8 301.5 221.7 287.8 220.6 281.9C219.6 276 218.2 262.8 218.8 261C219.4 259.2 223 267.1 225.3 267.5C227.6 268 234.6 266.4 237.1 264.4C239.5 262.5 242.9 251.5 244.9 251.9C246.8 252.3 251.2 262.7 252.7 267.5Z"],
      ["Ноги", "M77.7 326.3C80 326 85.9 330.8 89 334.3C92.1 337.9 98.7 348.6 102.4 354.5C106 360.4 115.3 375.3 118.1 381.2C120.9 387.2 124.1 394.2 124.7 402C125.1 409.8 123 434.3 122.8 443.5C121.5 452.8 119.4 469.1 118.7 476.2C118 483.2 117.9 495.8 116.6 499.9C115.3 504 110.6 507.6 108.3 508.8C106 510 100.1 512.4 97.9 509.4C95.7 506.4 92.7 488.6 90.5 485.1C88.4 481.6 82.9 481.5 80.7 481.5C78.5 481.5 74.8 488 72.7 485.1C70.6 482.2 65.5 466.2 63.8 458.4C62.1 450.6 59.7 431.3 59.3 422.8C59 414.2 60 398.3 60.8 390.1C61.6 382 64.6 364.2 65.9 357.5C67.2 350.8 69.7 340.6 71.2 336.7C72.7 332.8 75.5 326.6 77.7 326.3Z"],
      ["Ноги", "M199.8 336.7C201.3 340.6 203.8 350.8 205.1 357.5C206.4 364.2 209.4 382 210.2 390.1C211 398.3 212 414.2 211.7 422.8C211.3 431.3 208.9 450.6 207.2 458.4C205.5 466.2 200.4 482.2 198.3 485.1C196.2 488 192.5 481.5 190.3 481.5C188.1 481.5 182.6 481.6 180.5 485.1C178.3 488.6 175.3 506.4 173.1 509.4C170.9 512.4 165 510 162.7 508.8C160.4 507.6 155.7 504 154.4 499.9C153.1 495.8 153 483.2 152.3 476.2C151.6 469.1 149.5 452.8 148.7 443.5C148 434.3 145.9 409.8 146.4 402C146.9 394.2 150.1 387.2 152.9 381.2C155.7 375.3 165 360.4 168.6 354.5C172.3 348.6 178.9 337.9 182 334.3C185.1 330.8 191 326 193.3 326.3C195.5 326.6 198.3 332.8 199.8 336.7Z"],
      ["Ноги", "M72.7 529.6C74.8 529.4 81.2 537.9 84.6 540C87.9 542 96.2 545.8 99.4 545.9C102.6 546 108.5 537.7 110.4 540.9C112.2 544 114.4 564.2 114.2 571.1C114.1 578.1 110.9 589.7 109.2 596.4C107.5 603 102.1 617.7 100.9 624.7C99.7 631.4 101.1 647.5 99.7 651.2C98.3 655 92 654.6 89.6 654.8C87.2 655 82.6 656.9 80.7 652.7C78.8 648.6 75.9 629.2 74.2 621.6C72.4 614 68 599.3 66.8 591.9C65.6 584.5 64.6 568.5 64.7 562.2C64.8 555.9 66.7 545.5 67.7 541.5C68.7 537.4 70.6 529.8 72.7 529.6Z"],
      ["Ноги", "M203.3 541.5C204.3 545.5 206.2 555.9 206.3 562.2C206.4 568.5 205.4 584.5 204.2 591.9C203 599.3 198.6 614 196.8 621.6C195.1 629.2 192.2 648.6 190.3 652.7C188.4 656.9 183.8 655 181.4 654.8C179 654.6 172.7 655 171.3 651.2C169.9 647.5 171.3 631.4 170.1 624.7C168.9 617.7 163.5 603 161.8 596.4C160.1 589.7 156.9 578.1 156.8 571.1C156.6 564.2 158.8 544 160.6 540.9C162.5 537.7 168.4 546 171.6 545.9C174.8 545.8 183.1 542 186.4 540C189.8 537.9 196.2 529.4 198.3 529.6C200.4 529.8 202.3 537.4 203.3 541.5Z"]
    ],
    back: [
      ["Спина", "M135.5 101C131.3 101 123 104.2 118.8 106.2C114.6 108.1 107.2 113.5 101.8 116.6C96.4 119.8 77.2 127.6 75.7 131.3C74.2 134.9 90 142.5 90.1 146.1C90.1 149.7 79.9 155.7 76.2 160C72.6 164.2 62.6 175 61.1 180.1C59.6 185.2 63.3 193.9 64.2 201C65.1 208 66.6 227.9 68.4 236.2C70.2 244.5 75.6 260.9 78.3 267.5C81 274.2 87.6 285 90.1 289.7C92.5 294.5 94.6 302.6 97.9 305.4C101.2 308.2 112.4 308.8 116.2 311.9C119.9 315 125.5 326.8 127.9 330.2C130.4 333.6 133.6 339.3 135.5 339.3C137.4 339.3 140.6 333.6 143.1 330.2C145.5 326.8 151.1 315 154.8 311.9C158.6 308.8 169.8 308.2 173.1 305.4C176.4 302.6 178.5 294.5 180.9 289.7C183.4 285 190 274.2 192.7 267.5C195.4 260.9 200.8 244.5 202.6 236.2C204.4 227.9 205.9 208 206.8 201C207.7 193.9 211.4 185.2 209.9 180.1C208.4 175 198.4 164.2 194.8 160C191.1 155.7 180.9 149.7 180.9 146.1C181 142.5 196.8 134.9 195.3 131.3C193.8 127.6 174.6 119.8 169.2 116.6C163.8 113.5 156.4 108.1 152.2 106.2C148 104.2 139.7 101 135.5 101Z"],
      ["Плечи", "M56.1 135.7C59.6 134.5 64.9 132.3 69.2 134.4C73.4 136.5 89.3 149.3 90.1 152.7C90.9 156 79.2 158.1 75.7 161C72.2 164 65.6 173.3 62.1 176.2C58.7 179 52 181.1 48.3 184C44.6 186.9 34.9 200 32.6 199.7C30.4 199.3 30.1 186.3 30 181.4C30 176.5 30.6 165.1 32.1 160.5C33.6 155.9 38.8 147.4 41.8 144.3C44.8 141.2 52.7 136.9 56.1 135.7Z"],
      ["Плечи", "M229.2 144.3C232.2 147.4 237.4 155.9 238.9 160.5C240.4 165.1 241 176.5 241 181.4C240.9 186.3 240.6 199.3 238.4 199.7C236.1 200 226.4 186.9 222.8 184C219 181.1 212.3 179 208.9 176.2C205.4 173.3 198.8 164 195.3 161C191.8 158.1 180.1 156 180.9 152.7C181.7 149.3 197.6 136.5 201.8 134.4C206.1 132.3 211.4 134.5 214.9 135.7C218.3 136.9 226.2 141.2 229.2 144.3Z"],
      ["Трицепс", "M56.1 180.9C58.4 182.4 60.9 194 61.4 199.7C61.8 205.3 60.7 219.1 59.5 225.8C58.4 232.5 54.8 247.1 52.2 253.2C49.6 259.2 42 271.5 38.6 274.1C35.3 276.7 27.6 276.2 25.6 274.1C23.5 272 22.8 263.1 22.8 257.1C22.8 251.1 24.1 232.6 24.8 225.8C25.9 218.9 29 207.1 31.3 202.3C33.6 197.4 40 189.8 43.1 187.1C46.2 184.5 53.9 179.3 56.1 180.9Z"],
      ["Трицепс", "M227.9 187.1C231 189.8 237.4 197.4 239.7 202.3C242 207.1 245.1 218.9 246.2 225.8C247.3 232.6 248.9 251.1 248.8 257.1C248.7 263.1 247.5 272 245.4 274.1C243.4 276.2 235.7 276.7 232.4 274.1C229 271.5 221.4 259.2 218.8 253.2C216.2 247.1 212.6 232.5 211.5 225.8C210.3 219.1 209.2 205.3 209.6 199.7C210.1 194 212.6 182.4 214.9 180.9C217.1 179.3 224.8 184.5 227.9 187.1Z"],
      ["Предплечье", "M19.6 271.5C22.8 269.6 30.2 277.3 33.9 277.5C37.7 277.6 48 269.9 49.6 272.8C51.2 275.6 48.4 293 46.5 300.2C44.6 307.4 37.2 322.8 34.5 330.2C31.8 337.6 27.5 355.8 24.8 359.5C22.8 363.1 14.5 363.8 12.5 359.5C10.6 355.1 9.4 333.4 9.4 325C9.4 316.6 11.3 299 12.5 292.3C13.8 285.7 16.9 273.3 19.6 271.5Z"],
      ["Предплечье", "M258.5 292.3C259.7 299 261.6 316.6 261.6 325C261.6 333.4 260.4 355.1 258.5 359.5C256.5 363.8 248.9 363.1 246.2 359.5C243.5 355.8 239.2 337.6 236.5 330.2C233.8 322.8 226.4 307.4 224.7 300.2C222.8 293 219.8 275.6 221.4 272.8C223 269.9 233.3 277.6 237.1 277.5C240.8 277.3 248.7 269.6 251.4 271.5C254.1 273.3 257.2 285.7 258.5 292.3Z"],
      ["Ноги", "M81.6 312.4C84.9 309.5 94.8 311 99.4 312.4C104 313.7 114.2 318.6 118.7 323.4C123.1 328.1 133 343.2 135 350.1C137.1 356.9 135.6 372.3 135 378.2C134.5 384.2 131.1 393.8 130.6 397.5C130 401.2 130.9 402.9 130.6 407.9C130.2 412.9 128.9 429.1 127.6 437.6C126.3 446.1 122.8 463.9 120.2 476.2C118.2 488.4 114.4 530.1 112.2 535.5C109.9 540.9 105.3 522.8 102.4 519.2C99.5 515.7 91.9 507.7 89 507.3C86.2 507 81.6 513.4 79.5 516.2C77.4 519 73.4 533.1 72.1 529.6C70.8 526.1 70.2 498.8 68.8 488C67.5 477.3 62.5 453.5 61.4 443.5C60.3 433.5 59 417.2 59.9 407.9C60.9 398.6 67.2 378.4 68.8 369.3C70.4 360.3 71.1 342.3 72.7 335.2C74.3 328.1 78.3 315.2 81.6 312.4Z"],
      ["Ноги", "M198.3 335.2C199.9 342.3 200.6 360.3 202.2 369.3C203.8 378.4 210.1 398.6 211.1 407.9C212 417.2 210.7 433.5 209.6 443.5C208.5 453.5 203.5 477.3 202.2 488C200.8 498.8 200.2 526.1 198.9 529.6C197.6 533.1 193.6 519 191.5 516.2C189.4 513.4 184.8 507 182 507.3C179.1 507.7 171.5 515.7 168.6 519.2C165.7 522.8 161.1 540.9 158.8 535.5C156.6 530.1 152.8 488.4 150.8 476.2C148.9 463.9 144.7 446.1 143.4 437.6C142.1 429.1 140.8 412.9 140.4 407.9C140.1 402.9 141 401.2 140.4 397.5C139.9 393.8 136.5 384.2 136 378.2C135.4 372.3 133.9 356.9 136 350.1C138 343.2 147.9 328.1 152.3 323.4C156.8 318.6 167 313.7 171.6 312.4C176.2 311 186.1 309.5 189.4 312.4C192.7 315.2 196.7 328.1 198.3 335.2Z"],
      ["Ноги", "M77.7 517.1C80.3 515.2 86.7 524.7 89 524.2C91.4 524.2 94.5 516.8 96.4 516.8C98.4 516.8 102.7 520.4 104.5 524.2C106.2 528.1 109.2 541.5 110.4 547.4C111.6 553.2 114.2 565.2 114.2 571.1C114.3 577.1 112.5 590 111 594.9C109.5 599.7 103.2 604.5 102.4 609.7C101.6 614.9 104.6 630.3 104.5 636.4C104.3 642.5 103.4 655.8 100.9 658.7C98.4 661.6 87.8 664.2 84.6 659.6C81.3 654.9 77.1 630.8 74.8 621.6C72.4 612.4 67.2 593 65.9 586C64.5 578.9 63.8 570.9 64.1 565.2C64.4 559.4 66.5 546 68.2 540C70 534 75.1 519.1 77.7 517.1Z"],
      ["Ноги", "M202.8 540C204.5 546 206.6 559.4 206.9 565.2C207.2 570.9 206.5 578.9 205.1 586C203.8 593 198.6 612.4 196.2 621.6C193.9 630.8 189.7 654.9 186.4 659.6C183.2 664.2 172.6 661.6 170.1 658.7C167.6 655.8 166.7 642.5 166.5 636.4C166.4 630.3 169.4 614.9 168.6 609.7C167.8 604.5 161.5 599.7 160 594.9C158.5 590 156.7 577.1 156.8 571.1C156.8 565.2 159.4 553.2 160.6 547.4C161.8 541.5 164.8 528.1 166.5 524.2C168.3 520.4 172.6 516.8 174.6 516.8C176.5 516.8 179.6 524.2 182 524.2C184.3 524.7 190.7 515.2 193.3 517.1C195.9 519.1 201 534 202.8 540Z"]
    ]
  };

  /* Режим «Нагрузка»: яркость зависит от тоннажа за месяц относительно самой нагруженной группы */
  const loadMode = () => ui.muscleMode === "load";
  const loadShare = (data, n) => (data[n]?.tonnage || 0) / Math.max(1, ...GROUPS.map((g) => data[g].tonnage));
  const rowValue = (data, g) => loadMode()
    ? `<span class="small m-val" style="color:var(--muted);font-weight:700">${fmt(Math.round(data[g].tonnage))} кг</span>`
    : `<span class="small m-val" style="color:${data[g].color === "#6f9975" ? "var(--ok,#6f9975)" : data[g].color};font-weight:700">${data[g].pct}%</span>`;

  function muscleSvg(side, data, selName) {
    const isFront = side === "front";
    const vb = isFront ? "0 0 271 720" : "0 0 270 720";
    const imgHref = isFront ? MANNEQUIN_FRONT : MANNEQUIN_BACK;
    const paths = MUSCLE_PATHS[isFront ? "front" : "back"];
    const fillOf = (n) => data[n]?.color || "#6f9975";
    const top = subMax(data);
    const fills = paths.map(([n, d], i) => subParts(isFront ? "front" : "back", n, i, d).map((part) => {
      const look = subLook(data, n, part.k), ton = data[n]?.subs?.[part.k]?.tonnage || 0;
      const clip = part.clip ? `<clipPath id="${part.clip}"><path d="${part.shape}" clip-rule="${part.rule || "nonzero"}"/></clipPath>` : "";
      const paint = loadMode() ? `fill="var(--mm,#2fbf5b)" style="fill-opacity:${ton ? (0.3 + 0.7 * ton / top).toFixed(2) : 0}"` : `fill="${look.color}"`;
      return `${clip}<path class="m-fill${!loadMode() && look.pct < 50 ? " hot" : ""}" ${paint} ${part.clip ? `clip-path="url(#${part.clip})"` : ""} data-muscle="${n}" d="${d}"/>`;
    }).join("")).join("");
    const rings = paths.map(([n, d]) => `<path class="m-ring${n === selName ? " sel" : ""}" data-ring="${n}" d="${d}"/>`).join("");
    const w = isFront ? 271 : 270;
    const lit = paths.filter(([n]) => !loadMode() || data[n]?.tonnage).map(([, d]) => `<path d="${d}"/>`).join("");
    return `<div class="muscle-stage"><svg class="muscle-svg" viewBox="${vb}" role="img" aria-label="Схема мышц ${isFront ? "спереди" : "сзади"}">
      <defs>
        <image id="mImg" href="${imgHref}" width="${w}" height="720" preserveAspectRatio="xMidYMid meet"/>
        <filter id="mLight" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="table" tableValues="0 0.21 0.4 0.55 0.66 0.73 0.77 0.8 0.81"/><feFuncG type="table" tableValues="0 0.21 0.4 0.55 0.66 0.73 0.77 0.8 0.81"/><feFuncB type="table" tableValues="0 0.21 0.4 0.55 0.66 0.73 0.77 0.8 0.81"/></feComponentTransfer></filter>
        <filter id="mLightOn" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="table" tableValues="0 0.27 0.5 0.65 0.74 0.79 0.82 0.83 0.84"/><feFuncG type="table" tableValues="0 0.27 0.5 0.65 0.74 0.79 0.82 0.83 0.84"/><feFuncB type="table" tableValues="0 0.27 0.5 0.65 0.74 0.79 0.82 0.83 0.84"/></feComponentTransfer></filter>
        <mask id="mBody" style="mask-type:alpha"><use href="#mImg"/></mask>
        <clipPath id="mLit">${lit}</clipPath>
      </defs>
      <g mask="url(#mBody)">
        <use class="muscle-photo" href="#mImg"/>
        <g clip-path="url(#mLit)"><use class="muscle-lit" href="#mImg"/></g>
        ${fills}
      </g>
      ${rings}
    </svg></div>`;
  }

  function muscleDetailPane(data, selName) {
    if (!selName || !data[selName]) {
      return `<div class="md-pane md-empty muted small" style="display:grid"><div style="grid-area:1/1;visibility:hidden" aria-hidden="true">${muscleDetailPane(data, "Ноги")}</div><div style="grid-area:1/1;align-self:center;text-align:center">Нажмите на группу мышц на манекене или в списке ниже, чтобы посмотреть восстановление. Повторное нажатие снимает выбор.</div></div>`;
    }
    const m = data[selName];
    return `<div class="md-pane">
      <div class="row-between" style="align-items:baseline">
        <strong style="font-size:18px">${esc(m.name)}</strong>
        <span class="small" style="color:${loadMode() ? "var(--up)" : m.color === "#6f9975" ? "var(--ok,#6f9975)" : m.color};font-weight:700">${loadMode() ? `${Math.round(loadShare(data, selName) * 100)}% от максимума` : esc(m.status)}</span>
      </div>
      ${(loadMode()
        ? [`Тоннаж за месяц: <strong>${fmt(Math.round(m.tonnage))} кг</strong>`, "Подходы и тоннаж по отделам за месяц:", "&nbsp;"]
        : [m.lastDate ? `Прошлая нагрузка: ${dateLabel(m.lastDate)} (${m.days === 0 ? "сегодня" : `${m.days} дн. назад`})` : "В истории пока нет тренировок на эту группу",
          m.lastDate ? `Подходов в тот раз: ${fmt(m.sets)} · отдых ≈ ${fmt(Math.round(m.full * 2) / 2)} дн.` : "&nbsp;",
          "Восстановление по отделам:"]
      ).map((t, n) => `<div class="muted small${n ? "" : " mt-s"}">${t}</div>`).join("")}
      ${Object.entries(SUBS).filter(([, x]) => x.g === selName).map(([k, x]) => `<div class="row-between small"><span class="muted"><span style="color:${loadMode() ? "var(--up)" : subLook(data, selName, k).color}">●</span> ${x.n}</span><span>${loadMode() ? `${fmt(m.subs?.[k]?.sets || 0)} подх. · ${fmt(Math.round(m.subs?.[k]?.tonnage || 0))} кг` : m.subs?.[k]?.days === undefined ? "не нагружалась" : `${subLook(data, selName, k).pct}%`}</span></div>`).join("")}${'<div class="small" style="visibility:hidden">&nbsp;</div>'.repeat(5 - Object.values(SUBS).filter((x) => x.g === selName).length)}
      <div class="progress-bar"><span style="width:${loadMode() ? Math.round(loadShare(data, selName) * 100) : m.pct}%;background:${loadMode() ? "var(--up)" : m.color === "#6f9975" ? "var(--ok,#6f9975)" : m.color}"></span></div>
    </div>`;
  }

  /* Карточка не пересоздаётся и не меняет высоту: меняется только содержимое */
  function swapMuscleDetail(data, selName, dir) {
    const box = $("muscleDetail")?.querySelector(".md-stack");
    if (!box) return;
    const old = box.lastElementChild;
    const oldBar = old?.querySelector(".progress-bar > span");
    const fromW = oldBar ? getComputedStyle(oldBar).width : "0px";
    [...box.children].forEach((c) => { if (c !== old) c.remove(); });
    box.insertAdjacentHTML("beforeend", muscleDetailPane(data, selName));
    const pane = box.lastElementChild;
    if (still()) { old?.remove(); return; }
    const ease = GT_EASE;
    old?.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: `translateY(${-10 * dir}px)` }], { duration: GT_DUR_FAST, easing: GT_EASE, fill: "forwards" })
      .finished.then(() => old.remove(), () => {});
    pane.animate([{ opacity: 0, filter: "blur(2px)" }, { opacity: 1, transform: "none", filter: "blur(0px)" }], { duration: 380, delay: 60, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" });
    const bar = pane.querySelector(".progress-bar > span");
    if (bar) bar.animate([{ width: fromW }, { width: getComputedStyle(bar).width }], { duration: GT_DUR, delay: 60, easing: GT_EASE, fill: "backwards" });
  }

  /* v16.1: подразделы вырезаются из контуров групп (левая половина, правая — зеркально) */
  const CUTS = {
    front: { "Грудь": ["cm", { cu: "0,0 135,0 135,170 0,170" }], "Плечи": ["df", { ds: "0,0 58,0 58,140 43,210 0,210" }],
      "Бицепс": ["bi", { br: "0,180 41,180 36,270 0,270" }], "Предплечье": ["ff", { fe: "0,240 31,240 22,370 0,370" }],
      "Ноги": ["q", { ad: "92,320 136,320 136,445 112,445", ca: "0,520 136,520 136,665 0,665" }] },
    back: { "Спина": ["lat", { tu: "70,90 200,90 200,137 70,137", mb: "75,137 195,137 190,200 135,262 80,200", lb: "135,262 150,245 156,272 162,300 167,325 166,400 104,400 103,325 108,300 114,272 120,245" }],
      "Плечи": ["dr", { ds: "0,0 48,0 40,210 0,210" }], "Трицепс": ["ts", { tl: "49,170 80,170 80,285 34,285" }],
      "Предплечье": ["fe", { ff: "37,260 70,260 70,370 30,370" }], "Ноги": ["h", { gl: "0,300 135,300 135,405 0,405", ca: "0,530 69.6,530 75,523 79.2,518.5 83,517 86,520 90.2,525.5 94,520.5 97.1,517 101,518 104.5,524 108,531 111,537 135,537 135,670 0,670" }] }
  };
  const FIXED = { front: ["tu", "tu", null, null, null, null, "ab", "ob", "ob"] };
  function subParts(side, group, i, d) {
    const fixed = FIXED[side]?.[i];
    if (fixed) return [{ k: fixed, d, clip: "" }];
    const cut = CUTS[side][group];
    if (!cut) return [{ k: "", d, clip: "" }];
    const [base, parts] = cut, w = side === "front" ? 271 : 270;
    const both = (pts) => [pts, pts.split(" ").map((p) => { const [x, y] = p.split(","); return `${w - x},${y}`; }).join(" ")].map((q) => `M${q.replace(/ /g, "L")}Z`).join("");
    const list = Object.entries(parts).map(([k, pts]) => ({ k, d, shape: both(pts) }));
    // спина симметрична сама по себе: зеркало не нужно
    if (group === "Спина") list.forEach((x) => (x.shape = `M${parts[x.k].replace(/ /g, "L")}Z`));
    return [{ k: base, d, shape: `M-9,-9L300,-9L300,800L-9,800Z${list.map((x) => x.shape).join("")}` , rule: "evenodd" }, ...list]
      .map((x, n) => ({ ...x, clip: `mc-${side}-${i}-${n}` }));
  }
  function subLook(data, group, k) {
    const g = data[group], x = g?.subs?.[k];
    if (x?.days === undefined) return { color: "#6f9975", pct: 100 };
    const pct = Math.min(100, Math.round(15 + 85 * x.days / (RECOVERY_DAYS[group] * volumeFactor(x.last))));
    return { pct, color: pct < 50 ? "#d97268" : pct < 100 ? "#d9a452" : "#6f9975" };
  }
  const subMax = (data) => Math.max(1, ...GROUPS.flatMap((g) => Object.values(data[g].subs || {}).map((x) => x.tonnage)));

  function muscleBodyInner() {
    const side = ui.muscleSide || "front";
    const data = muscleRecoveryData();
    const selName = ui.selMuscle && data[ui.selMuscle] ? ui.selMuscle : null;
    return `${muscleSvg(side, data, selName)}
      <div class="muscle-legend">${loadMode()
        ? `<span><b style="color:var(--mm,#2fbf5b);opacity:.35">●</b> меньше</span><span><b style="color:var(--mm,#2fbf5b)">●</b> больше тоннаж за месяц</span>`
        : `<span><b style="color:#d97268">●</b> меньше 50%</span><span><b style="color:#d9a452">●</b> 50–99%</span><span><b style="color:#6f9975">●</b> готово</span>`}
      </div>`;
  }

  function renderMuscles() {
    const side = ui.muscleSide || "front";
    const data = muscleRecoveryData();
    const selName = ui.selMuscle && data[ui.selMuscle] ? ui.selMuscle : null;

    return `<button class="btn secondary sm" data-action="goto" data-tab="${parentTab()}" style="margin-bottom:12px">${chev("left")} Назад</button>
      <section class="card muscle-wrap">
        <div class="seg" data-seg="muscle" role="group" aria-label="Сторона тела" style="--n:2;--p:${side === "front" ? 0 : 1}"><i class="seg-pill"></i>
          <button type="button" data-action="muscle-side" data-mode="front" data-side="front" aria-pressed="${side === "front"}">Спереди</button>
          <button type="button" data-action="muscle-side" data-mode="back" data-side="back" aria-pressed="${side === "back"}">Сзади</button>
        </div>
        <div class="seg" data-seg="mmode" role="group" aria-label="Что показывать" style="--n:2;--p:${loadMode() ? 1 : 0};margin-top:8px"><i class="seg-pill"></i>
          <button type="button" data-action="muscle-mode" data-mode="rec" aria-pressed="${!loadMode()}">Восстановление</button>
          <button type="button" data-action="muscle-mode" data-mode="load" aria-pressed="${loadMode()}">Нагрузка за месяц</button>
        </div>
        <div id="muscleBody">${muscleBodyInner()}</div>
      </section>
      <section class="card" id="muscleDetail"><div class="md-stack">${muscleDetailPane(data, selName)}</div></section>
      <section class="card">
        <div class="label">Все группы мышц</div>
        <div class="m-list${selName ? " has-sel" : ""}" style="--n:${GROUPS.length};--i:${Math.max(0, GROUPS.indexOf(selName))}"><i class="m-pill"></i>
        ${GROUPS.map((g) => `<div class="ex-item m-row${selName === g ? " active" : ""}" data-muscle-pick="${esc(g)}">
          <span><strong>${esc(g)}</strong><span class="muted small"> · ${data[g].lastDate ? (data[g].days === 0 ? "сегодня" : `${data[g].days} дн. назад`) : "нет данных"}</span></span>
          ${rowValue(data, g)}
        </div>`).join("")}
        </div>
      </section>`;
  }


  /* Свайп влево/вправо на манекене: Спереди / Сзади */
  let muscleSwipe = null;
  document.addEventListener("touchstart", (e) => {
    const stage = e.target.closest("#muscleBody");
    if (!stage) { muscleSwipe = null; return; }
    muscleSwipe = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!muscleSwipe) return;
    const dx = e.changedTouches[0].clientX - muscleSwipe.x;
    const dy = e.changedTouches[0].clientY - muscleSwipe.y;
    muscleSwipe = null;
    if (Math.abs(dx) < 38 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
    const seg = $("view").querySelector('.seg[data-seg="muscle"]');
    if (!seg) return;
    const next = dx < 0 ? "back" : "front";
    if ((ui.muscleSide || "front") !== next) setSegMode(seg, next);
  }, { passive: true });

  /* ----------------------- Экран: История веса и замеров ----------------------- */

  const BODY_METRICS = {
    weight: { label: "Вес", unit: "кг" },
    waist: { label: "Талия", unit: "см" },
    chest: { label: "Грудь", unit: "см" },
    biceps: { label: "Бицепс", unit: "см" }
  };

  function bodyLogInner() {
    const type = BODY_METRICS[ui.bodyType] ? ui.bodyType : "weight";
    const meta = BODY_METRICS[type];
    const list = (state.bodyLog || []).filter((b) => b.type === type).sort((a, b) => a.date.localeCompare(b.date));
    const pts = list.map((b) => ({ date: b.date, value: b.value }));
    const curVal = list.length ? list[list.length - 1].value : (type === "weight" ? Number(state.profile.weight) || 0 : 0);
    const firstVal = list.length > 1 ? list[0].value : curVal;
    const diff = list.length > 1 ? curVal - firstVal : 0;
    return `<div class="row-between" style="align-items:baseline">
        <div><div class="label">${meta.label}</div><div class="value">${curVal ? `${fmtW(curVal)} <span class="muted small">${meta.unit}</span>` : "—"}</div></div>
        ${list.length > 1 ? `<div class="${diff <= 0 && type === "waist" ? "trend-up" : diff >= 0 && (type === "chest" || type === "biceps") ? "trend-up" : "muted"} small" style="font-weight:700">${diff > 0 ? "+" : ""}${fmtW(diff)} ${meta.unit}</div>` : ""}
      </div>
      ${pts.length ? lineChart(pts, meta.label) : `<p class="empty mt-s">Добавьте первый замер ниже — здесь появится график.</p>`}
      <div class="label mt-s" style="margin-top:16px">Новый замер (${meta.unit})</div>
      <div class="row-2" style="gap:8px">
        <div><label class="field-label" for="blDate">Дата</label><input id="blDate" type="date" value="${todayISO()}"/></div>
        <div><label class="field-label" for="blVal">Значение, ${meta.unit}</label><input id="blVal" type="text" inputmode="decimal" placeholder="${type === "weight" ? String(state.profile.weight || 80) : ""}"/></div>
      </div>
      <button class="btn" data-action="body-add">Сохранить замер</button>
      <div class="label" style="margin-top:16px">История (${list.length})</div>
      ${list.slice().reverse().map((b) => `<div class="ex-item">
        <div><strong>${fmtW(b.value)} ${meta.unit}</strong> <span class="muted small">· ${dateLabel(b.date)}</span></div>
        <button class="icon-btn" data-action="body-del" data-id="${esc(b.id)}" aria-label="Удалить замер">×</button>
      </div>`).join("") || `<p class="empty">Записей пока нет</p>`}`;
  }

  function renderBodyLog() {
    const type = BODY_METRICS[ui.bodyType] ? ui.bodyType : "weight";
    const keys = Object.keys(BODY_METRICS);

    return `<button class="btn secondary sm" data-action="goto" data-tab="${parentTab()}" style="margin-bottom:12px">${chev("left")} Назад</button>
      <section class="card">
        <div class="seg" data-seg="body" role="group" aria-label="Показатель замера" style="--n:4;--p:${keys.indexOf(type)}"><i class="seg-pill"></i>
          ${keys.map((k) => `<button type="button" data-action="body-type" data-mode="${k}" data-type="${k}" aria-pressed="${k === type}">${BODY_METRICS[k].label}</button>`).join("")}
        </div>
        <div id="bodyContent">${bodyLogInner()}</div>
      </section>`;
  }

  /* ----------------------------- Экран: Профиль ----------------------------- */

  function renderProfile() {
    const lib = (tab, title, text) => `<section class="card tappable" data-action="goto" data-tab="${tab}"><div class="row-between"><div class="h2">${title}</div><span class="muted small">все ${chev("right")}</span></div><div class="muted small">${text}</div></section>`;
    return profileBody(lib("programs", "Упражнения", `Всего: ${state.exercises.length}`) + (state.settings.kbju === false ? "" : lib("foods", "Продукты", `Всего: ${Object.keys(kFoods()).length}`))) + `<p class="muted small" style="text-align:center">v${APP_VER} | 30.12.26</p>`;
  }

  function profileBody(libs) {
    let open = false;
    open = !!ui.setOpen;
    const o = open ? " open" : "";
    const po = ui.paramOpen ? " open" : "", g = kb.data.goal, t = kb.data.set ? kGoal() : null;
    const sel = (id, label, opts, cur) => `<label class="field-label" for="${id}">${label}</label><select id="${id}">${opts.map(([v, n]) => `<option value="${v}"${String(v) === String(cur) ? " selected" : ""}>${n}</option>`).join("")}</select>`;
    const goal = state.settings.kbju === false ? "" : `<div id="pfGoal">
        ${sel("kSex", "Пол", [[5, "Мужской"], [-161, "Женский"]], g.sex)}${kField("kAge", "Возраст", g.age, "numeric")}${kField("kH", "Рост, см", g.h)}
        ${sel("kAct", "Активность", [[1.2, "Сидячая"], [1.375, "Лёгкая"], [1.55, "Средняя"], [1.725, "Высокая"], [1.9, "Экстремальная"]], g.act)}
        ${sel("kAim", "Цель", [["cut", "Похудение"], ["keep", "Поддержание"], ["bulk", "Набор массы"]], g.aim)}
        <div id="kDefBox"${g.aim === "cut" ? "" : " hidden"}>${sel("kDef", "Дефицит калорий", [[10, "10%"], [15, "15%"], [20, "20%"], [25, "25%"]], g.def)}</div>
        ${sel("kTrain", "Бонус ккал +250 в дни тренировок", [[0, "Выключено"], [1, "Включено"]], g.train ? 1 : 0)}
        <p id="kPreview" class="small">${t ? `ккал ${t.k} · Б ${t.p} · Ж ${t.f} · У ${t.c}` : "Заполните возраст, рост и вес"}</p></div>`;
    return `<section class="card">
        <button class="collapse-header${po}" type="button" data-action="collapse" data-param="1"><span class="set-title">Параметры</span><span class="chevron">${chev("right")}</span></button>
        <div class="collapse-wrap${po}"><div class="collapse-inner">
        <label class="field-label" for="kW">Вес тела, кг</label>
        <input id="kW" type="text" inputmode="decimal" step="0.1" value="${esc(state.profile.weight)}" data-profile="weight" />
        ${goal}
        </div></div>
      </section>
      ${libs}
      <section class="card">
        <button class="collapse-header${o}" type="button" data-action="collapse" data-set="1"><span class="set-title">Настройки</span><span class="chevron">${chev("right")}</span></button>
        <div class="collapse-wrap${o}"><div class="collapse-inner">
        ${[["animations", "Анимации"], ["haptics", "Вибрация"], ["liquidGlass", "Режим Liquid Glass"], ["kbju", "Раздел КБЖУ"], ["water", "Учёт воды"]].map(([k, t]) => { const row = `<label class="setting">${t}<input type="checkbox" switch data-setting="${k}" ${state.settings[k] !== false ? "checked" : ""} /></label>`; return k === "water" ? `<div class="acc water-row${state.settings.kbju === false ? " closed" : ""}"><div>${row}</div></div>` : row; }).join("")}
        <label class="field-label" for="stTheme">Тема оформления</label>
        <select id="stTheme" data-setting="theme">${[["graphite", "Сапфир"], ["dark", "Малахит"], ["denim", "Деним"], ["forest", "Ельник"], ["ios", "Тёмная"], ["light", "Светлая"], ["system", "Системная"]].map(([k, v]) => `<option value="${k}" ${state.settings.theme === k ? "selected" : ""}>${v}</option>`).join("")}</select>
        </div></div>
      </section>
      <section class="card">
        <button class="collapse-header${ui.dataOpen ? " open" : ""}" type="button" data-action="collapse" data-data="1"><span class="set-title">Данные</span><span class="chevron">${chev("right")}</span></button>
        <div class="collapse-wrap${ui.dataOpen ? " open" : ""}"><div class="collapse-inner">
        <button class="btn" data-ai-setup>ИИ-Помощник</button>
<button class="btn secondary mt-s" data-action="export">Экспорт в JSON</button>
        <button class="btn secondary mt-s" data-action="import">Импорт из JSON</button>
        <input type="file" id="importFile" accept="application/json,.json" hidden />
        <button class="btn danger mt-s" data-action="reset">Сбросить локальные данные</button>
      </section>`;
  }

  function exportBackup() {
    const raw = locked ? localStorage.getItem(BROKEN_KEY) || localStorage.getItem(STORAGE_KEY) : null;
    const blob = new Blob([raw || JSON.stringify({ ...state, kbju: kb.data, foodLibrary: kFoods() }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `gymtrack-backup-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    state.lastExport = Date.now();
    saveState();
    render();
    hideToast();
    toast("Резервная копия создана");
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importBackup(file) {
    if (file.size > 10 * 1024 * 1024) { showError("Ошибка 201: Файл больше 10 МБ"); return; }
    const reader = new FileReader();
    reader.onerror = () => showError("Ошибка 202: Не удалось прочитать файл");
    reader.onload = () => {
      try {
        let parsed = JSON.parse(String(reader.result));
        if (parsed && parsed.schema !== undefined && parsed.data) parsed = parsed.data;
        if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.history)) throw Object.assign(new Error("это не резервная копия GymTrack"), { gt: 203 });
        if (parsed.history.some((h) => !h || !/^\d{4}-\d{2}-\d{2}$/.test(h.date))) throw Object.assign(new Error("в файле есть тренировки с некорректной датой"), { gt: 204 });
        ask(`Заменить текущие данные? Тренировок сейчас: ${state.history.length}, в файле: ${parsed.history.length}.`, "Заменить", () => {
          let next, food = null;
          try {
            next = normalize(parsed);
            if (parsed.kbju) food = kClean(parsed.kbju);
          } catch (e) { showError("Ошибка 205: не удалось импортировать файл, " + e.message); return; }
          const prev = locked ? null : state;
          const prevFood = kb.data;
          if (food) { kb.data = food; kSave(); }
          delete next.kbju;
          delete next.foodLibrary;
          state = next;
          ui.drafts = {};
          ui.editGoal = null;
          ui.goalForm = null;
          locked = false;
          $("errorBanner").innerHTML = "";
          const saved = saveState();
          if (saved) saveCheckpoint();
          render();
          if (!saved) return;
          if (prev) toast("Данные импортированы", "Отменить", () => { state = prev; ui.drafts = {}; kb.data = prevFood; kSave(); saveState(); saveCheckpoint(); render(); });
          else flash("Данные импортированы");
        });
      } catch (e) {
        showError(`Ошибка ${e.gt || 205}: не удалось импортировать файл, ${e.message}`);
      }
    };
    reader.readAsText(file);
  }

  function resetStorage() {
    ask("Удалить все данные на этом устройстве? Это действие нельзя отменить.", "Удалить", () => {
      try { [STORAGE_KEY, CHECKPOINT_KEY, BROKEN_KEY, K_KEY, K_KEY + "_broken"].forEach((k) => localStorage.removeItem(k)); } catch (_) { /* ignore */ }
      locked = false;
      state = defaultState();
      kb.data = kEmpty();
      ui.drafts = {};
      ui.editProg = null;
      ui.editEx = null;
      ui.editGoal = null;
      ui.goalForm = null;
      $("errorBanner").innerHTML = "";
      render();
    });
  }

  /* -------------------------------- Рендер -------------------------------- */

  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const ICON_FAV = "data:image/png;base64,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";
  const ICON_TOUCH = "data:image/png;base64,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";
  const ICONS = { light: [ICON_FAV, ICON_TOUCH], dark: [ICON_FAV, ICON_TOUCH] };
  function applyTheme() {
    if (String(state.settings.theme).startsWith("p-")) state.settings.theme = "system";
const t = state.settings.theme;
    const light = t === "light" || t === "denim" || (t === "system" && !darkQuery.matches);
    const root = document.documentElement;
    root.dataset.lv = t === "denim" ? "denim" : "";
    root.dataset.theme = t === "graphite" || t === "dark" || t === "forest" ? t : light ? "light" : "ios";
    const [fav, touch] = ICONS[light ? "light" : "dark"];
    document.querySelectorAll('link[rel="icon"]').forEach((l) => { if (l.getAttribute("href") !== fav) l.href = fav; });
    const at = document.querySelector('link[rel="apple-touch-icon"]');
    if (at && at.getAttribute("href") !== touch) at.href = touch;
    root.dataset.animations = state.settings.animations === false ? "off" : "on";
    root.dataset.glass = state.settings.liquidGlass === false ? "off" : "on";
    document.querySelector('meta[name="theme-color"]').content = t === "forest" ? "#0b121a" : t === "graphite" ? "#000000" : t === "denim" ? "#e9ecf1" : light ? "#f2f2f7" : "#000000";
  }
  darkQuery.addEventListener("change", applyTheme);

  const NAV_ICONS = {
    home: `<svg viewBox="0 0 24 24"><path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/></svg>`,
    programs: `<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>`,
    workout: `<svg viewBox="0 0 24 24"><path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/></svg>`,
    progress: `<svg viewBox="0 0 24 24"><path d="M4 19V5M4 19h16M8 15v-3M12 15V8M16 15v-5"/></svg>`,
    food: `<svg viewBox="0 0 24 24"><path d="M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.5 2-3.5 5-3 10h3"/></svg>`,
    profile: `<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.7-3.6 3.4-5.5 7-5.5s6.3 1.9 7 5.5"/></svg>`
  };
  const NAV_LABELS = { home: "Главная", programs: "Упражнения", workout: "Тренировка", progress: "Аналитика", food: "КБЖУ", profile: "Профиль" };
  const parentTab = () => ui.back[ui.tab] || (ui.tab === "programs" || ui.tab === "foods" ? "profile" : ui.tab === "records" || ui.tab === "body" || ui.tab === "muscles" || ui.tab === "insights" ? "progress" : ui.tab === "pick" ? "workout" : ui.tab === "history" ? ui.from || "home" : "home");

  function renderNav() {
    const nav = $("nav");
    const tabs = tabsNow();
    // позиции снимаем до смены числа колонок
    const navBefore = nav.dataset.count && nav.dataset.count !== String(tabs.length) && !still()
      ? [...nav.querySelectorAll("button[data-tab]")].map((b) => ({ el: b, tab: b.dataset.tab, rect: b.getBoundingClientRect() })) : null;
    nav.style.setProperty("--tab-count", String(tabs.length));
    const activeKey = tabs.includes(ui.tab) ? ui.tab : parentTab();
    const idx = Math.max(0, tabs.indexOf(activeKey));
    let ind = $("navIndicator");
    if (!ind || nav.dataset.count !== String(tabs.length)) {
      nav.dataset.count = String(tabs.length);
      nav.innerHTML = `<div class="nav-indicator" id="navIndicator"></div>` + tabs.map((t) =>
        `<button type="button" data-tab="${t}">${NAV_ICONS[t]}<span>${NAV_LABELS[t]}</span></button>`
      ).join("");
      ind = $("navIndicator");
    }
    nav.querySelectorAll("button[data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === activeKey));
    if (ind) ind.style.transform = `translateX(${idx * 100}%)`;
    if (navBefore) playNav(nav, navBefore);
  }

  // Нижний блок: раздел плавно исчезает или появляется, соседние раздвигаются
  function playNav(nav, before) {
    const now = [...nav.querySelectorAll("button[data-tab]")];
    now.forEach((b) => {
      const old = before.find((o) => o.tab === b.dataset.tab);
      if (!old) { b.animate([{ opacity: 0, transform: "scale(0.4)" }, { opacity: 1, transform: "none" }], MOVE); return; }
      const dx = old.rect.left - b.getBoundingClientRect().left;
      b.animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], MOVE);
    });
    before.filter((o) => !now.some((b) => b.dataset.tab === o.tab)).forEach(({ el, rect }) => {
      const ghost = document.createElement("div");
      ghost.className = "nav-ghost";
      ghost.innerHTML = el.innerHTML;
      Object.assign(ghost.style, { position: "fixed", left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px", zIndex: 21, pointerEvents: "none" });
      document.body.appendChild(ghost);
      ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(10px) scale(0.3)" }], { duration: GT_DUR_FAST, easing: GT_EASE, fill: "forwards" })
        .finished.finally(() => ghost.remove());
    });
  }

  


  // Раздел «Упражнения»: элементы плавно переезжают, появляются и исчезают
  let drawnTab = "";
  const MOVE = { duration: GT_DUR, easing: GT_EASE };
  const still = () => state.settings.animations === false || matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button, summary, [aria-expanded]");
    if (!b || still()) return;
    requestAnimationFrame(() => (b.matches('[data-action="fold"]') ? b.querySelector("svg") : b.querySelector('.k-arrow, .gt-sel-chev, .share-chev, .plan i, [data-action="fold"] svg'))
      ?.animate([{ rotate: "-180deg", scale: 0.4 }, { rotate: "0deg", scale: 1 }], { duration: 450, easing: GT_EASE }));
  }, true);

  function snapshot() {
    const map = new Map();
    document.querySelectorAll("#view > .card, #kLibBody > .card").forEach((card) => {
      const name = card.matches("details") ? "new" : card.querySelector("#libList, #kLibList") ? "lib" : card.querySelector("#progName") ? "editor" : "progs";
      const top = card.getBoundingClientRect().top;
      map.set(name, { el: card, card: true, rect: card.getBoundingClientRect() });
      card.querySelectorAll(".ex-item").forEach((el) => {
        const id = el.querySelector("[data-id]")?.dataset.id || el.querySelector("strong")?.textContent;
        const rect = el.getBoundingClientRect();
        map.set(name + ":" + id, { el, rect, y: rect.top - top, html: el.outerHTML });
      });
    });
    return map;
  }

  const onScreen = (r) => r.bottom > 0 && r.top < window.innerHeight;

  function playChanges(before) {
    const after = snapshot();
    let entered = 0;
    after.forEach((now, key) => {
      const old = before.get(key);
      if (!onScreen(now.rect) && !(old && onScreen(old.rect))) return;
      if (!old) {
        now.el.animate([{ opacity: 0, transform: "translateY(-10px)" }, { opacity: 1, transform: "none" }], { ...MOVE, delay: Math.min(entered++, 6) * 25, fill: "backwards" });
        return;
      }
      const resized = Math.abs(old.rect.height - now.rect.height) > 1;
      if (resized) now.el.animate([{ height: old.rect.height + "px", overflow: "hidden" }, { height: now.rect.height + "px", overflow: "hidden" }], MOVE);
      if (!now.card && Math.abs(old.y - now.y) > 1) now.el.animate([{ transform: `translateY(${old.y - now.y}px)` }, { transform: "none" }], MOVE);
      if (!now.card && resized) [...now.el.children].forEach((c) => c.animate([{ opacity: 0 }, { opacity: 1 }], MOVE));
    });
    const gone = [...before].filter(([key, v]) => !v.card && !after.has(key) && onScreen(v.rect));
    if (gone.length > 3) return; // при фильтрации «призраки» только мешают
    gone.forEach(([, v]) => {
      const ghost = document.createElement("div");
      ghost.innerHTML = v.html;
      ghost.inert = true;
      ghost.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
      Object.assign(ghost.style, { position: "fixed", left: v.rect.left + "px", top: v.rect.top + "px", width: v.rect.width + "px", pointerEvents: "none", zIndex: 5 });
      document.body.appendChild(ghost);
      ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-40px)" }], { duration: GT_DUR_FAST, easing: GT_EASE, fill: "forwards" })
        .finished.finally(() => ghost.remove());
    });
  }

  function animateChanges(change) {
    if (still()) { change(); return; }
    const before = snapshot();
    change();
    playChanges(before);
  }

  // Раскрывающиеся строки и «+ Новое упражнение»: плавно в обе стороны
  document.addEventListener("click", (e) => {
    const summary = e.target.closest?.("#view summary");
    if (!summary || (ui.tab !== "programs" && ui.tab !== "foods") || still()) return;
    e.preventDefault();
    const d = summary.parentElement;
    if (d.dataset.busy) return;
    d.dataset.busy = "1";
    const from = d.offsetHeight;
    const closing = d.open;
    d.open = !closing;
    const to = d.offsetHeight;
    if (closing) d.open = true;
    const anim = d.animate([{ height: from + "px", overflow: "hidden" }, { height: to + "px", overflow: "hidden" }], { ...MOVE, fill: "forwards" });
    anim.finished.then(() => { d.open = !closing; anim.cancel(); delete d.dataset.busy; });
  });

  // Раздел «Тренировка»: раскрытие карточек, добавление и удаление элементов
  const rowKeys = new WeakMap();
  let rowSeq = 0;
  const rowKey = (d) => rowKeys.get(d) || (rowKeys.set(d, ++rowSeq), rowSeq);

  function workoutSnapshot() {
    const map = new Map();
    document.querySelectorAll("#view > [data-key]").forEach((card) => {
      const rect = card.getBoundingClientRect();
      const key = card.dataset.key;
      const name = card.querySelector("strong")?.getBoundingClientRect();
map.set(key, { el: card, rect, folded: !!card.dataset.folded, title: name && { x: name.left - rect.left, y: name.top - rect.top } });
      card.querySelectorAll("[data-key]").forEach((el) => {
        const r = el.getBoundingClientRect();
        map.set(key + "/" + el.dataset.key, { el, rect: r, y: r.top - rect.top, card: key });
      });
    });
    return map;
  }

  const SOFT = { duration: GT_DUR, easing: GT_EASE };

  function fadeGhost(el, rect) {
    const ghost = el.cloneNode(true);
    ghost.inert = true;
    ghost.removeAttribute("data-key");
    ghost.querySelectorAll("[id], [data-key]").forEach((n) => { n.removeAttribute("id"); n.removeAttribute("data-key"); });
    Object.assign(ghost.style, { position: "fixed", left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px", margin: 0, pointerEvents: "none", zIndex: 5 });
    document.body.appendChild(ghost);
    ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-22px)" }], { duration: GT_DUR_FAST, easing: GT_EASE, fill: "forwards" })
      .finished.finally(() => ghost.remove());
  }

  function playWorkout(before) {
    const after = workoutSnapshot();
    const enter = [{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }];
    after.forEach((now, key) => {
      const old = before.get(key);
      if (now.card) { // строка внутри карточки
        if (!before.has(now.card)) return;
        if (!old) now.el.animate(enter, SOFT);
        else if (Math.abs(old.y - now.y) > 1) now.el.animate([{ transform: `translateY(${old.y - now.y}px)` }, { transform: "none" }], SOFT);
        return;
      }
      if (!old) { now.el.animate(enter, SOFT); return; }
      if (Math.abs(old.rect.top - now.rect.top) > 1) now.el.animate([{ transform: `translateY(${old.rect.top - now.rect.top}px)` }, { transform: "none" }], SOFT);
      if (Math.abs(old.rect.height - now.rect.height) > 1) {
        now.el.animate([{ height: old.rect.height + "px", overflow: "hidden" }, { height: now.rect.height + "px", overflow: "hidden" }], SOFT);
      }
      if (old.folded !== now.folded) {
        const title = now.el.querySelector("strong");
const fade = (c) => { if (c === title) return; if (title && c.contains(title)) [...c.children].forEach(fade); else c.animate([{ opacity: 0 }, { opacity: 1 }], SOFT); };
[...now.el.children].forEach(fade);
if (title && old.title && now.title) {
title.style.display = "inline-block";
title.animate([{ transform: `translate(${old.title.x - now.title.x}px, ${old.title.y - now.title.y}px)` }, { transform: "none" }], SOFT);
}
        if (now.folded) { // старое содержимое гаснет, пока карточка сворачивается
          const layer = document.createElement("div");
          layer.inert = true;
          layer.innerHTML = old.el.innerHTML;
          layer.querySelectorAll("[id], [data-key]").forEach((n) => { n.removeAttribute("id"); n.removeAttribute("data-key"); });
layer.querySelector("strong")?.style.setProperty("visibility", "hidden");
          Object.assign(layer.style, { position: "absolute", left: 0, right: 0, top: 0, padding: "14px", pointerEvents: "none" });
          now.el.style.position = "relative";
          now.el.appendChild(layer);
          layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: GT_DUR_FAST, easing: GT_EASE, fill: "forwards" }).finished.finally(() => layer.remove());
        }
      }
    });
    before.forEach((old, key) => {
      if (after.has(key) || !onScreen(old.rect)) return;
      if (old.card) {
        const card = after.get(old.card);
        if (!card || card.folded) return;
      }
      fadeGhost(old.el, old.rect);
    });
  }

  // Пульсация не сбивается при перерисовке, а на паузе медленно гаснет
  let pulseFrom = 0;
  function syncPulse(glow) {
    const hero = document.querySelector("#view .active-workout");
    if (!hero) return;
    if (hero.classList.contains("running")) {
      pulseFrom ||= performance.now();
      hero.style.setProperty("--pulse-delay", `${-((performance.now() - pulseFrom) % 3600)}ms`);
    } else {
      pulseFrom = 0;
      if (glow > 0 && !still()) hero.animate([{ opacity: glow }, { opacity: 0 }], { duration: 1800, easing: "ease-out", pseudoElement: "::after" });
    }
  }

  let filterTab = null;
  // поиск и фильтры запоминаются для каждого раздела отдельно
  const filters = {};
  function swapFilters(to) {
    if (to === filterTab) return;
    if (filterTab) filters[filterTab] = { search: ui.search, muscle: ui.muscle, recSearch: ui.recSearch, histDate: ui.histDate, calMonth: ui.calMonth };
    Object.assign(ui, { search: "", muscle: "all", recSearch: "", histDate: "", calMonth: "" }, filters[to]);
    filterTab = to;
  }

  // ── КБЖУ ──
  const K_KEY = "gymtrack_kbju";
  const K_BASE = { "Овсянка": [352,12,6,62,40], "Яйцо": [143,13,10,1,55], "Банан": [96,1.5,0.5,21,120], "Яблоко": [52,0.3,0.2,14,170], "Апельсин": [47,0.9,0.1,12,180], "Куриная грудь": [113,23.6,1.9,0.4,0], "Макароны варёные": [140,5,1,28,200], "Картофель отварной": [82,2,0.4,17,200], "Картофельное пюре": [100,2.1,3.5,15,200], "Картофель запечённый": [93,2.5,0.1,21,200], "Картофель жареный": [192,2.8,9.5,23,200], "Котлета куриная": [190,18,10,8,80], "Котлета говяжья": [240,17,16,9,80], "Котлета свиная": [290,15,22,9,80], "Котлета из индейки": [170,19,8,6,80], "Стейк говяжий": [220,26,13,0,200], "Стейк из индейки": [150,28,4,0,180], "Куриная грудка в панировке (аэрогриль)": [180,26,4,10,170], "Куриная грудка со специями (аэрогриль)": [140,29,2.5,1,170], "Сырники (аэрогриль)": [200,15,7,19,60], "Лосось запечённый": [208,22,13,0,150], "Омлет": [170,11,13,2,150], "Творог 2%": [103,18,2,3.3,180], "Творог 5%": [121,17,5,2,180], "Кефир 2,5%": [53,2.9,2.5,4,250], "Молоко 2,5%": [52,3,2.5,4.7,250], "Греческий йогурт 2%": [73,9,2,4,150], "Сметана 15%": [158,2.6,15,3,20], "Огурец": [15,0.8,0.1,3,100], "Помидор": [20,1,0.2,4,120], "Авокадо": [160,2,15,9,140], "Орехи грецкие": [654,15,65,14,30], "Масло сливочное": [748,0.5,82,0.8,10], "Масло растительное": [899,0,100,0,15], "Протеин (порошок)": [380,75,6,8,30], "Сахар": [399, 0, 0, 99.8, 0], "Соль": [0, 0, 0, 0, 0], "Мука пшеничная": [334, 10.3, 1.1, 70, 0], "Панировочные сухари": [347, 10, 2, 72, 0], "Мёд": [328, 0.8, 0, 81, 0], "Масло оливковое": [898, 0, 99.8, 0, 0], "Майонез": [627, 3, 67, 2.6, 0], "Кетчуп": [100, 1.8, 0.2, 23, 0], "Томатная паста": [100, 4.8, 0, 19, 0], "Соевый соус": [53, 8, 0.6, 5, 0], "Фарш куриный": [143, 17, 8, 0, 0], "Фарш говяжий": [254, 17, 20, 0, 0], "Фарш свиной": [263, 17, 21, 0, 0], "Фарш из индейки": [161, 20, 9, 0, 0], "Лук репчатый": [41, 1.4, 0.2, 8, 0], "Чеснок": [143, 6.5, 0.5, 30, 0], "Морковь": [35, 1.3, 0.1, 7, 0], "Рис сухой": [344, 7, 1, 74, 0], "Гречка сухая": [308, 12.6, 3.3, 57, 0], "Макароны сухие": [350, 12, 1.5, 71, 0], "Котлета свино-говяжья": [260,16,19,8,0], "Филе грудки индейки Индилайт": [105,21,2,1,0], "Хлеб белый": [260,8,3,50,0], "Хлеб чёрный": [210,7,1.3,41,0], "Сыр лёгкий «Тысяча озер»": [260,30,15,0,0], "Сухари с изюмом": [390,9,7,72,0], "Сметана 20% «Простоквашино»": [206,2.5,20,3.4,0], "Молоко сгущённое 8,5%": [328,7.2,8.5,55.5,0], "Мандарин": [38,0.8,0.2,7.5,0], "Грейпфрут": [35,0.7,0.2,6.5,0], "Горчица": [162,8,11,8,0], "Сок Rich/J7 яблочный": [46,0,0,11,0], "Сок Rich/J7 вишнёвый": [50,0,0,12,0], "Сок Rich/J7 апельсиновый": [46,0.5,0,11,0], "Сок Rich/J7 грейпфрутовый": [40,0.3,0,9.5,0], "Коктейль TEOS шоколадный": [60,8,1,4.5,0], "Коктейль TEOS ванильный": [58,8,1,4,0], "Зефир «Шармель»": [320,1,0.1,79,0], "Печенье овсяное": [440,6.5,15,70,0], "Печенье «Полёт» овсяное классическое": [440,6,16,68,0], "Оливье с говядиной (без майонеза)": [100,8,4,8,0], "Крабовый салат (без майонеза)": [100,6,3,12,0], "Салат овощной (без заправки)": [22,1,0.2,4,0], "Бутерброд с красной икрой": [290,13,13,30,0], "Бутерброд с чёрной икрой": [300,13,14,30,0], "Миндаль": [609,19,54,13,0], "Фундук": [651,15,61,9,0], "Кешью": [600,18,48,22,0], "Арахис": [552,26,45,10,0], "Фисташки": [560,20,45,28,0], "Кедровые орехи": [673,14,68,13,0], "Масло кокосовое": [892,0,99,0,0], "Масло льняное": [898,0,99.8,0,0], "Перец чёрный": [251,10,3,39,0], "Паприка": [282,14,13,34,0], "Куркума": [312,10,3,58,0], "Корица": [247,4,1,27,0], "Приправа универсальная": [200,8,3,35,0] };
  const K_SIZES = (() => {
    const out = {}, add = (names, list) => names.split(";").forEach((n) => (out[n] = list));
    const sml = (a, b, c) => [["Мал.", a], ["Сред.", b], ["Бол.", c]];
    add("Банан", sml(90, 120, 150)); add("Яблоко;Апельсин", sml(130, 180, 230)); add("Яйцо", sml(45, 55, 65));
    add("Огурец;Помидор", sml(70, 110, 160)); add("Авокадо", sml(100, 140, 190));
    add("Котлета куриная;Котлета говяжья;Котлета свиная;Котлета из индейки", sml(60, 80, 110));
    add("Сырники (аэрогриль)", sml(40, 60, 80)); add("Стейк говяжий;Стейк свиной;Стейк из индейки", sml(150, 200, 300));
    add("Куриная грудка в панировке (аэрогриль);Куриная грудка со специями (аэрогриль)", sml(120, 170, 220));
    add("Кефир 2,5%;Молоко 2,5%", [["Стакан", 250]]); add("Хлеб;Сыр твёрдый", [["Ломтик", 30]]);
    add("Масло растительное;Масло сливочное;Сметана 15%", [["Ч. ложка", 7], ["Ст. ложка", 17]]);
    add("Сахар", [["Ч. ложка", 8], ["Ст. ложка", 25]]); add("Соль", [["Щепотка", 1], ["Ч. ложка", 7]]);
    add("Мука пшеничная;Мука овсяная;Крахмал;Панировочные сухари;Манная крупа", [["Ст. ложка", 25], ["Стакан", 160]]);
    add("Мёд", [["Ч. ложка", 10], ["Ст. ложка", 30]]);
    add("Масло оливковое;Майонез;Кетчуп;Томатная паста;Соевый соус", [["Ч. ложка", 7], ["Ст. ложка", 17]]);
    add("Котлета свино-говяжья", [["Мал.", 60],["Сред.", 80],["Бол.", 110]]);
    add("Филе грудки индейки Индилайт", [["Слайс", 20]]);
    add("Хлеб белый", [["Ломтик", 30]]);
    add("Хлеб чёрный", [["Ломтик", 30]]);
    add("Сыр лёгкий «Тысяча озер»", [["Слайс", 20]]);
    add("Сухари с изюмом", [["Шт.", 25],["Упаковка (12 шт.)", 300]]);
    add("Сметана 20% «Простоквашино»", [["Ч. ложка", 7],["Ст. ложка", 20]]);
    add("Молоко сгущённое 8,5%", [["Ч. ложка", 12],["Ст. ложка", 30]]);
    add("Мандарин", [["Мал.", 50],["Сред.", 70],["Бол.", 100]]);
    add("Грейпфрут", [["Мал.", 200],["Сред.", 270],["Бол.", 350]]);
    add("Горчица", [["Ч. ложка", 8],["Ст. ложка", 20]]);
    add("Сок Rich/J7 яблочный", [["Стакан", 250]]);
    add("Сок Rich/J7 вишнёвый", [["Стакан", 250]]);
    add("Сок Rich/J7 апельсиновый", [["Стакан", 250]]);
    add("Сок Rich/J7 грейпфрутовый", [["Стакан", 250]]);
    add("Коктейль TEOS шоколадный", [["Бутылка", 300]]);
    add("Коктейль TEOS ванильный", [["Бутылка", 300]]);
    add("Зефир «Шармель»", [["Шт.", 33]]);
    add("Печенье овсяное", [["Шт.", 20]]);
    add("Печенье «Полёт» овсяное классическое", [["Шт.", 20]]);
    add("Оливье с говядиной (без майонеза)", [["Порция", 150]]);
    add("Крабовый салат (без майонеза)", [["Порция", 150]]);
    add("Салат овощной (без заправки)", [["Порция", 150]]);
    add("Бутерброд с красной икрой", [["Шт.", 50]]);
    add("Бутерброд с чёрной икрой", [["Шт.", 50]]);
    add("Миндаль", [["Горсть", 30]]);
    add("Фундук", [["Горсть", 30]]);
    add("Кешью", [["Горсть", 30]]);
    add("Арахис", [["Горсть", 30]]);
    add("Фисташки", [["Горсть", 30]]);
    add("Кедровые орехи", [["Ст. ложка", 15]]);
    add("Масло кокосовое", [["Ч. ложка", 7],["Ст. ложка", 17]]);
    add("Масло льняное", [["Ч. ложка", 7],["Ст. ложка", 17]]);
    add("Перец чёрный", [["Щепотка", 1],["Ч. ложка", 3]]);
    add("Паприка", [["Щепотка", 1],["Ч. ложка", 3]]);
    add("Куркума", [["Щепотка", 1],["Ч. ложка", 3]]);
    add("Корица", [["Щепотка", 1],["Ч. ложка", 3]]);
    add("Приправа универсальная", [["Щепотка", 1],["Ч. ложка", 5]]);
    add("Картофельное пюре", [["Ст. ложка", 30]]);
    return out;
  })();
  const K_CODES = { "Сухари с изюмом": "4607030068435", "Сыр лёгкий «Тысяча озер»": "4607023234069" };
  const kSizes = (n) => kb.data.units?.[n] || K_SIZES[n];
  const kCode = (n) => kb.data.codes?.[n] ?? K_CODES[n] ?? "";
  const K_CATS = ["мясо и рыба", "молочное", "крупы и выпечка", "овощи и фрукты", "орехи", "масла и специи", "напитки", "сладкое", "прочее", "салаты"];
  const K_RULES = [[/(^|\s)[Сс]алат|^(Оливье|Винегрет|Цезарь)/, 9], [/^(Масло|Соль|Перец|Паприка|Куркума|Корица|Приправа|Горчица)/, 5], [/^(Сок |Коктейль|Протеин)/, 6], [/^(Зефир|Печенье|Сахар|Мёд|Молоко сгущ)/, 7], [/^(Омлет|Бутерброд)/, 8], [/(Котлета|Стейк|Курин|индейки|Лосось|Фарш)/, 0], [/^(Творог|Кефир|Молоко|Греческий|Сметана|Сыр)/, 1], [/^(Овсянка|Рис|Гречка|Макароны|Хлеб|Мука|Панировочные|Сухари)/, 2], [/^(Орехи|Миндаль|Фундук|Кешью|Арахис|Фисташки|Кедровые)/, 4], [/^(Банан|Яблоко|Апельсин|Мандарин|Грейпфрут|Картоф|Огурец|Помидор|Авокадо|Лук|Чеснок|Морковь)/, 3]];
  const K_SALAD = /(^|\s)салат|^(оливье|винегрет|цезарь)/i;
  const kCat = (n) => (kb.data.cats?.[n] && !(kb.data.cats[n] === "прочее" && K_SALAD.test(n)) && kb.data.cats[n]) || K_CATS[K_RULES.find(([r]) => r.test(n))?.[1] ?? 8];
  const kIsDish = (n) => (kb.data.recipes[n]?.items.length || 0) > 1;
  const kCatField = (pre, n) => `<label class="field-label" for="${pre}K">Категория</label><select id="${pre}K">${K_CATS.map((c) => `<option${n && kCat(n) === c ? " selected" : !n && c === "прочее" ? " selected" : ""}>${c}</option>`).join("")}</select>`;
  const kExtra = (pre, n) => `${kField(pre + "U", "Меры, г (например: Слайс=20, Шт.=25)", (kSizes(n) || []).map(([l, g]) => `${l}=${g}`).join(", "), "text")}${kField(pre + "C", "Штрихкод", kCode(n), "numeric")}${kCatField(pre, n)}`;
  // меры, штрихкод и категория из формы; при переименовании старые записи удаляются
  function kSaveExtra(pre, old, name) {
    const units = $(pre + "U").value.split(/;|,\s+|,(?=[^\d,;]*=)/).map((x) => x.split("=")).map(([l, g]) => [(l || "").trim(), parseNum(g || "")]).filter(([l, g]) => l && g > 0);
    const code = $(pre + "C").value.replace(/\D/g, ""), cat = $(pre + "K").value;
    if (old && old !== name) {
      delete kb.data.units[old]; delete kb.data.codes[old]; delete kb.data.cats[old];
      if (pre !== "kR" && kb.data.recipes[old]) { kb.data.recipes[name] = kb.data.recipes[old]; delete kb.data.recipes[old]; }
    }
    if (units.length) kb.data.units[name] = units; else delete kb.data.units[name];
    kb.data.codes[name] = code;
    delete kb.data.cats[name]; // без своей записи категория определяется по названию
    if (cat !== kCat(name) && (old || cat !== "прочее")) kb.data.cats[name] = cat;
  }
  const K_MEALS = ["Завтрак", "Обед", "Ужин", "Перекус"];
  const kEmpty = () => ({ fav: [], hidden: [], meals: [], recipes: {}, water: {}, goal: { sex: 5, age: 30, h: 175, act: 1.55, aim: "keep", def: 15 }, set: false, foods: {}, units: {}, codes: {}, cats: {}, days: {} });
  // история: текущий месяц и не меньше 14 дней
  const kShift = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  const kFrom = () => { const t = todayISO(), a = t.slice(0, 7) + "-01", b = kShift(t, -13); return a < b ? a : b; };
  const kClean = (d) => {
    const o = { ...kEmpty(), ...(d && typeof d === "object" ? safeData(d) : {}) }, from = kFrom();
    o.days = Object.fromEntries(Object.entries(o.days || {}).filter(([k, v]) => k >= from && Array.isArray(v)));
    o.water = Object.fromEntries(Object.entries(o.water || {}).filter(([k]) => k >= from));
    o.cats = Object.fromEntries(Object.entries(o.cats || {}).filter(([, c]) => K_CATS.includes(c)));
    return o;
  };
  const kLoad = () => {
    let raw = null;
    try { raw = localStorage.getItem(K_KEY); return kClean(JSON.parse(raw)); }
    catch (_) { try { if (raw) localStorage.setItem(K_KEY + "_broken", raw); } catch (__) {} if (raw) showError("Ошибка 115: Дневник питания повреждён. Повреждённая копия сохранена на устройстве."); return kEmpty(); }
  };
  const kb = { data: kLoad(), day: "", open: "", meal: "", food: "" };
  const kSave = () => { try { kb.data = kClean(kb.data); localStorage.setItem(K_KEY, JSON.stringify(kb.data)); } catch (_) { showError("Ошибка 114: Не удалось сохранить дневник питания"); } };
  const kFoods = () => Object.fromEntries(Object.entries({ ...K_BASE, ...kb.data.foods }).filter(([n]) => !kb.data.hidden.includes(n)));
  const kSum = (a, i) => a.reduce((s, x) => s + x.v[i] * x.g / 100, 0);
  function kGoal(day = kb.day || todayISO()) {
    const g = kb.data.goal, w = Number(state.profile.weight) || 80;
    const bmr = 10 * w + 6.25 * g.h - 5 * g.age + Number(g.sex);
    const bonus = g.train && state.history.some((h) => h.date === day) ? 250 : 0;
    const k = bonus + Math.round(bmr * g.act * (g.aim === "cut" ? 1 - g.def / 100 : g.aim === "bulk" ? 1.1 : 1));
    const p = Math.round(w * (g.aim === "cut" ? 2 : 1.7)), f = Math.round(w * .9);
    return { bonus, bmr: Math.round(bmr), k, p, f, c: Math.max(0, Math.round((k - p * 4 - f * 9) / 4)) };
  }
  const kMealNow = () => { const h = new Date().getHours(); return K_MEALS[h < 11 ? 0 : h < 16 ? 1 : h < 21 ? 2 : 3]; };
  function kTipsCard(g, list) {
    const lack = Math.round(g.p - kSum(list, 1));
    if (lack < 10) return "";
    const tips = Object.entries(kFoods()).filter(([, v]) => v[1] >= 10).sort((a, b) => b[1][1] / (b[1][0] || 1) - a[1][1] / (a[1][0] || 1)).slice(0, 3);
    const o = ui.tipsOpen ? " open" : "";
    return `<section class="card"><button class="collapse-header${o}" type="button" data-action="collapse" data-tips="1"><span class="set-title">Чем добрать белок</span><span class="chevron">${chev("right")}</span></button><div class="collapse-wrap${o}"><div class="collapse-inner"><div style="padding-top:12px"><div class="muted small">Не хватает ${lack} г</div>${tips.map(([n, v]) => `<button type="button" class="k-pick" data-k="tip" data-v="${esc(n)}" data-g="${Math.round(lack / v[1] * 10) * 10}"><span>${esc(n)}</span><span class="muted small">${Math.round(lack / v[1] * 10) * 10} г</span></button>`).join("")}</div></div></div></section>`;
  }
  // приложение осталось открытым после полуночи: переключаем дневник на новый день
  document.addEventListener("visibilitychange", () => { if (!document.hidden && kb.seen && kb.seen !== todayISO() && (ui.tab === "food" || ui.tab === "home")) render(); });
  function kWaterCard() {
    if (state.settings.water === false) return "";
    const ml = kb.data.water[kb.day] || 0, goal = Math.round((Number(state.profile.weight) || 80) * 3) * 10;
    return `<section class="card"><div class="row-between" style="align-items:center"><div class="label" style="flex:1;margin:0">Вода</div><button type="button" class="btn sm k-plus" data-k="waterAdd" aria-label="Добавить своё количество воды">+</button><span style="width:36px;height:36px;flex:none;display:grid;place-items:center"><button type="button" class="btn sm k-plus" data-k="waterSub" aria-label="Убрать своё количество воды">−</button></span></div><div class="value">мл ${ml}</div><div class="muted small">из ${goal}</div><div class="progress-bar"><span style="width:${Math.min(100, ml / goal * 100)}%"></span></div><div class="k-chips">${[[-250, "−250"], [250, "+250"], [500, "+500"]].map(([n, l]) => `<button type="button" class="k-chip" data-k="water" data-v="${n}">${esc(l)}</button>`).join("")}</div></section>`;
  }
  function kDaysHtml(sel, action) {
    const today = todayISO(), [y, m] = today.split("-").map(Number);
    return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
      const iso = `${today.slice(0, 7)}-${String(i + 1).padStart(2, "0")}`;
      const look = iso === sel ? "background:var(--up);color:var(--bg)" : iso === today ? "box-shadow:inset 0 0 0 2px var(--up)" : "";
      return `<button type="button" data-k="${action}" data-v="${iso}"><span class="muted k-wd">${new Date(y, m - 1, i + 1).toLocaleDateString("ru-RU", { weekday: "short" })}</span><i class="dn" style="${look}">${i + 1}</i></button>`;
    }).join("");
  }
  function kSummary(day) {
    const g = kGoal(day), list = kb.data.days[day] || [], sum = (a, i) => Math.round(kSum(a, i));
    const rows = [["Калории", g.k], ["Белки, г", g.p], ["Жиры, г", g.f], ["Углеводы, г", g.c]]
      .map(([n, t], i) => `<div class="row-between k-line"><span>${n}</span><strong>${sum(list, i)} из ${t}</strong></div>`).join("");
    const meals = K_MEALS.map((name) => {
      const l = list.filter((x) => x.meal === name);
      return l.length ? `<div class="k-line"><div class="row-between"><strong>${name}</strong><span class="muted small">ккал ${sum(l, 0)} · Б ${sum(l, 1)} · Ж ${sum(l, 2)} · У ${sum(l, 3)}</span></div><div class="muted small">${l.map((x) => esc(x.name)).join(", ")}</div></div>` : "";
    }).join("");
    const body = `${rows}${meals || `<p class="muted small">За этот день записей нет</p>`}`;
    const title = `Сводка · ${dateLabel(day)}`, open = !$("kModal").hidden && $("kSumBody");
    if (!open) {
      kModal(`<div class="h2" id="kSumTitle">${title}</div><div class="k-days" id="kSumDays">${kDaysHtml(day, "sum")}</div><div id="kSumWrap" style="position:relative;overflow:hidden;touch-action:pan-y"><div id="kSumBody">${body}</div></div>`);
      kb.sumDay = day;
      const strip = $("kSumDays"), on = strip.querySelector(`[data-v="${day}"]`);
      strip.scrollLeft = on.offsetLeft - (strip.clientWidth - on.offsetWidth) / 2;
      return;
    }
    if (day === kb.sumDay) return;
    const dir = day > kb.sumDay ? 1 : -1, wrap = $("kSumWrap"), next = $("kSumBody"), strip = $("kSumDays"), x = strip.scrollLeft;
    kb.sumDay = day;
    $("kSumTitle").textContent = title;
    strip.innerHTML = kDaysHtml(day, "sum");
    strip.scrollLeft = x;
    wrap.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    wrap.querySelectorAll("[data-old]").forEach((n) => n.remove());
    const from = wrap.offsetHeight, old = next.cloneNode(true);
    old.removeAttribute("id"); old.dataset.old = "1";
    Object.assign(old.style, { position: "absolute", left: 0, right: 0, top: 0, pointerEvents: "none" });
    next.innerHTML = body;
    const to = wrap.offsetHeight;
    if (still()) return;
    wrap.appendChild(old);
    const opts = { duration: 380, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
    wrap.animate([{ height: from + "px" }, { height: to + "px" }], opts);
    next.animate([{ transform: `translateX(${100 * dir}%)` }, { transform: "none" }], opts);
    old.animate([{ transform: "none" }, { transform: `translateX(${-100 * dir}%)` }], { ...opts, fill: "forwards" }).onfinish = () => old.remove();
  }
  let sumSwipe = null;
  document.addEventListener("touchstart", (e) => { const p = e.touches[0]; sumSwipe = e.target.closest("#kSumWrap") ? { x: p.clientX, y: p.clientY } : null; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    const g = sumSwipe;
    sumSwipe = null;
    if (!g) return;
    const dx = e.changedTouches[0].clientX - g.x, dy = e.changedTouches[0].clientY - g.y;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const day = kShift(kb.sumDay, dx < 0 ? 1 : -1);
    if (day.slice(0, 7) !== todayISO().slice(0, 7)) return;
    kSummary(day);
    $("kSumDays").querySelector(`[data-v="${day}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  }, { passive: true });

  function renderFood() {
    const today = todayISO();
    if (kb.seen !== today) { kb.seen = today; kb.day = today; }
    if (!kb.day || kb.day < kFrom() || kb.day.slice(0, 7) > today.slice(0, 7)) kb.day = today;
    const [y, m] = today.split("-").map(Number), g = kGoal(), list = kb.data.days[kb.day] || [];
    const eaten = Math.round(kSum(list, 0)), over = eaten > g.k * 1.05;
    const days = kDaysHtml(kb.day, "day");
    const tiles = [["Белки", g.p, 1], ["Жиры", g.f, 2], ["Углеводы", g.c, 3]].map(([n, t, i]) => {
      const e = Math.round(kSum(list, i)), bad = i > 1 && e > t * 1.05;
      return `<section class="card"><div class="value" style="color:var(${bad ? "--down" : "--up"})">${e > t ? "+" + (e - t) : t - e}</div><div class="muted small">${n}<br>${e > t ? "сверх" : ""}</div></section>`;
    }).join("");
    const meals = K_MEALS.map((name) => {
      const rows = list.map((x, i) => ({ x, i })).filter((r) => r.x.meal === name), open = kb.open === name;
      return `<section class="card">
        <div class="row-between" style="align-items:center">
          <button type="button" class="k-head k-meal" data-k="open" data-v="${name}" aria-expanded="${open}"><span class="k-name">${name}</span><span class="k-sum"><span>${[0, 1, 2, 3].map((n) => ["ккал ", "Б ", "Ж ", "У "][n] + Math.round(kSum(rows.map((r) => r.x), n))).join(" · ")}</span></span></button>
          <button type="button" class="btn sm k-plus" data-k="add" data-v="${name}" aria-label="Добавить: ${name}">+</button>
          <button type="button" class="k-arrow muted small${open ? " open" : ""}" data-k="open" data-v="${name}" aria-label="Список: ${name}">${chev("right")}</button>
        </div>
        <div class="acc${open ? "" : " closed"}"><div>${rows.map(({ x, i }) => `<div class="row-between k-line">${x.quick ? `<span>${esc(x.name)}</span>` : `<button type="button" class="k-head" data-k="edit" data-v="${i}">${esc(x.name)}, ${x.g} г</button>`}<span class="muted small">ккал ${Math.round(x.v[0] * x.g / 100)} <button type="button" class="k-x" data-k="del" data-v="${i}" aria-label="Удалить">✕</button></span></div>`).join("") || `<p class="muted small k-line">Пока пусто</p>`}${rows.length ? `<button type="button" class="k-link" data-k="mealSave" data-v="${name}">Сохранить приём</button>` : ""}</div></div>
      </section>`;
    }).join("");
    return `<div class="k-days" id="kDays">${days}</div>
            <section class="card tappable" data-k="sum" data-v="${kb.day}" role="button" aria-label="Сводка за день"><div class="value"${over ? ' style="color:var(--down)"' : ""}>ккал ${Math.abs(g.k - eaten)}</div><div class="muted small">${eaten > g.k ? "сверх нормы" : "осталось"} · съедено ${eaten} из ${g.k}</div>
        <div class="progress-bar"><span style="width:${Math.min(100, eaten / g.k * 100)}%${over ? ";background:var(--down)" : ""}"></span></div></section>
      <div class="k-tiles">${tiles}</div>${g.bonus ? `<p class="muted small">День тренировки: к цели добавлено ккал ${g.bonus}</p>` : ""}${meals}${kWaterCard()}${kTipsCard(g, list)}`;
  }
  let kAnim = [];
  const kFrames = [[{ backgroundColor: "transparent" }, {}], [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }]];
  const kPlay = (m, direction) => [m, m.firstElementChild].map((el, i) => el.animate(kFrames[i], { duration: 380, easing: "cubic-bezier(0.32, 0.72, 0, 1)", direction, fill: direction === "reverse" ? "forwards" : "none" }));
  const kLabels = ["Калории на 100 г, ккал", "Белки на 100 г", "Жиры на 100 г", "Углеводы на 100 г"];
  const kInputs = (pre, v) => `${kField(pre + "Name", "Название", v.name || "", "text")}${kLabels.map((t, i) => kField(pre + i, t, v.v?.[i] ?? "")).join("")}${kExtra(pre, v.name)}`;
  const kLibList = () => Object.entries(kFoods()).filter(([n]) => kIsDish(n) === (kb.lib === "recipes") && (!kb.cat || kCat(n) === kb.cat) && `${n} ${kCat(n)}`.toLowerCase().includes((kb.q || "").trim().toLowerCase()));
  const kLibRows = () => kLibList().map(([n, v]) => kb.editFood === n
    ? `<div class="ex-item" style="display:block">${kInputs("kE", { name: n, v })}<div class="row-2" style="gap:8px"><button type="button" class="btn" data-k="libSave" data-id="${esc(n)}">Сохранить</button><button type="button" class="btn secondary" data-k="libCancel">Отмена</button></div><button type="button" class="btn danger mt-s" data-k="libDel" data-v="${esc(n)}">Удалить блюдо</button></div>`
    : `<div class="ex-item"><details style="flex:1;min-width:0"><summary style="cursor:pointer;display:flex;justify-content:space-between;gap:8px;min-height:44px;align-items:center"><strong>${esc(n)}</strong><span class="chevron">${chev("right")}</span></summary>
        <div class="mt-s ex-meta"><span class="pill pill-sm">${kCat(n)}</span></div><div class="mt-s ex-meta"><span class="pill pill-sm">ккал ${v[0]}</span> <span class="pill pill-sm">Б ${v[1]}</span> <span class="pill pill-sm">Ж ${v[2]}</span> <span class="pill pill-sm">У ${v[3]}</span> <button type="button" class="btn secondary sm" data-k="libEdit" data-v="${esc(n)}" data-id="${esc(n)}">Изм.</button></div>${kb.data.recipes[n] ? `<div class="muted small">Рецепт: ${esc(kb.data.recipes[n].items.map((x) => `${x.name} ${x.g} г`).join(", "))}</div>` : ""}</details></div>`).join("") || `<p class="empty">Ничего не найдено</p>`;
  const kMealRows = () => kb.data.meals.map((m, i) => `<div class="ex-item"><details style="flex:1;min-width:0"><summary style="cursor:pointer;display:flex;justify-content:space-between;gap:8px;min-height:44px;align-items:center"><strong>${esc(m.name)}</strong><span class="chevron">${chev("right")}</span></summary>
      <div class="muted small">${esc(m.items.map((x) => x.quick ? x.name : `${x.name} ${x.g} г`).join(", "))}</div>
      <div class="mt-s ex-meta"><span class="pill pill-sm">ккал ${Math.round(kSum(m.items, 0))}</span> ${["Б", "Ж", "У"].map((l, n) => `<span class="pill pill-sm">${l} ${Math.round(kSum(m.items, n + 1))}</span>`).join(" ")} <button type="button" class="btn secondary sm" data-k="mealEdit" data-v="${i}" data-id="meal${i}">Изм.</button></div></details></div>`).join("") || `<p class="empty">Пока пусто. Создайте приём здесь или сохраните из дневника.</p>`;
  const kLibBody = () => {
    if (kb.lib === "meals") return `<button type="button" class="btn" data-k="mealNew" style="margin-bottom:12px">+ Новый приём</button><section class="card"><div class="label">Мои приёмы (${kb.data.meals.length})</div><div id="kLibList">${kMealRows()}</div></section>`;
    const rec = kb.lib === "recipes";
    return `${rec ? `<button type="button" class="btn" data-k="recNew" style="margin-bottom:12px">+ Новое блюдо</button>` : `<details class="new-box"><summary class="btn new-ex">+ Новый продукт</summary><button type="button" class="btn secondary" data-k="scan">Сканировать штрих</button>${kInputs("kN", {})}<button type="button" class="btn" data-k="libAdd">Сохранить продукт</button></details>`}
      <section class="card"><div class="label">${rec ? "Блюда" : "Продукты"} (<span id="kCount">${kLibList().length}</span>)</div><div class="search-box"><input type="search" id="kLib" placeholder="Поиск по названию" value="${esc(kb.q || "")}" aria-label="Поиск" /><button type="button" class="search-x" aria-label="Очистить поиск">×</button></div><div class="k-chips" style="flex-wrap:wrap">${["", ...K_CATS].map((c) => `<button type="button" class="k-chip${(kb.cat || "") === c ? " on" : ""}" style="flex:0 0 auto;padding-left:12px;padding-right:12px" data-k="cat" data-v="${c}">${c || "все"}</button>`).join("")}</div><div id="kLibList">${kLibRows()}</div></section>`;
  };
  const renderFoods = () => `<button class="btn secondary sm" data-action="goto" data-tab="${parentTab()}" style="margin-bottom:12px">${chev("left")} Назад</button>
    <div class="seg" data-seg="lib" role="group" aria-label="Библиотека" style="--n:3;--p:${Math.max(0, ["foods", "recipes", "meals"].indexOf(kb.lib))}"><i class="seg-pill"></i>${[["foods", "Продукты"], ["recipes", "Блюда"], ["meals", "Мои приёмы"]].map(([t, l]) => `<button type="button" data-k="tab" data-mode="${t}" aria-pressed="${(kb.lib || "foods") === t}">${l}</button>`).join("")}</div>
    <div id="kLibBody">${kLibBody()}</div>`;
  function kSetTab(seg, mode) {
    const lib = seg.dataset.seg === "lib", key = lib ? "lib" : "tab", buttons = [...seg.querySelectorAll("button")];
    const changed = (kb[key] || (lib ? "foods" : "all")) !== mode;
    kb[key] = mode;
    seg.style.setProperty("--p", buttons.findIndex((b) => b.dataset.mode === mode));
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
    if (!changed) return;
    const body = $(lib ? "kLibBody" : "kFound"), from = body.offsetHeight;
    body.getAnimations().forEach((a) => a.cancel());
    if (lib) { kb.q = ""; kb.editFood = ""; }
    body.innerHTML = lib ? kLibBody() : kList($("kFind").value);
    if (still()) return;
    body.animate([{ height: from + "px", overflow: "hidden" }, { height: body.offsetHeight + "px", overflow: "hidden" }], { duration: GT_DUR, easing: GT_EASE });
    seg.querySelector(".seg-pill").animate([{ transform: "scale(1)" }, { transform: "scale(1.14, 0.9)", offset: 0.4 }, { transform: "scale(1)" }], { duration: GT_DUR_FAST, easing: GT_EASE });
  }
  // приём пищи раскрывается плавно после добавления
  function kReveal(meal) {
    const card = () => $("view").querySelector(`.k-arrow[data-v="${meal}"]`)?.closest(".card");
    const prev = kb.open, from = card()?.querySelector(".acc").offsetHeight || 0;
    kb.open = prev === meal ? meal : "";
    render();
    const acc = card().querySelector(".acc");
    if (prev === meal) { if (!still()) acc.animate([{ height: from + "px", overflow: "hidden" }, { height: acc.offsetHeight + "px", overflow: "hidden" }], MOVE); return; }
    void acc.offsetHeight;
    kb.open = meal;
    acc.classList.remove("closed");
    card().querySelector(".k-arrow").classList.add("open");
    card().querySelector(".k-head").setAttribute("aria-expanded", true);
  }
  const kDraftRows = () => kb.draft.items.map((x, i) => `<div class="row-between k-line"><span>${esc(x.name)}${x.quick ? "" : `, ${x.g} г`}</span><button type="button" class="k-x" data-k="ingDel" data-v="${i}" aria-label="Убрать">✕</button></div>`).join("") || `<p class="muted small">Список пока пуст</p>`;
  const kSearchField = () => `<label class="field-label" for="kRFind">Продукт</label><div class="search-box"><input id="kRFind" placeholder="Введите название" autocomplete="off" /><button type="button" class="search-x" aria-label="Очистить поиск">×</button></div><div id="kRFound" class="k-found"></div>`;
  const kMatches = (q) => {
    const t = q.trim().toLowerCase().replace(/ё/g, "е");
    if (!t) return "";
    return Object.entries(kFoods()).filter(([n]) => n !== kb.draft.old && n.toLowerCase().replace(/ё/g, "е").includes(t)).slice(0, 6)
      .map(([n, v]) => `<button type="button" class="k-pick" data-k="ingPick" data-v="${esc(n)}"><span>${esc(n)}</span><span class="muted small">ккал ${v[0]} / 100 г</span></button>`).join("") || `<p class="muted small">Не найдено</p>`;
  };
  function kMealForm(i) {
    const m = kb.data.meals[i];
    kb.draft = { i, items: m ? m.items.map((x) => ({ ...x })) : [] };
    kModal(`<div class="h2">${m ? "Изменение приёма" : "Новый приём пищи"}</div>${kField("kMName", "Название", m?.name || "", "text")}
      ${kSearchField()}
      ${kField("kRG", "Вес, г", 100)}<button type="button" class="btn secondary mt-s" data-k="ingAdd">Добавить продукт</button><div id="kRList">${kDraftRows()}</div>
      <button type="button" class="btn k-save" data-k="mealPut">Сохранить приём</button>${m ? `<button type="button" class="btn danger mt-s" data-k="mealDel" data-v="${i}">Удалить приём</button>` : ""}`, "close");
  }
  function kRecipe(old) {
    const r = kb.data.recipes[old];
    kb.draft = { old, items: r ? r.items.map((x) => ({ ...x })) : [] };
    kModal(`<div class="h2">${old ? "Изменение блюда" : "Новое блюдо"}</div>${kField("kRName", "Название", old, "text")}
      ${kSearchField()}
      ${kField("kRG", "Вес ингредиента, г", 100)}<button type="button" class="btn secondary mt-s" data-k="ingAdd">Добавить ингредиент</button><div id="kRList">${kDraftRows()}</div>
      ${kField("kRW", "Вес готового блюда, г (пусто = сумма)", r?.w || "")}${kExtra("kR", old)}<button type="button" class="btn k-save" data-k="recSave">Сохранить блюдо</button>${old ? `<button type="button" class="btn danger mt-s" data-k="libDel" data-v="${esc(old)}">Удалить блюдо</button>` : ""}`, "close");
  }
  function kRecipeSave() {
    const { old, items } = kb.draft, name = $("kRName").value.trim();
    if (!name) return $("kRName").focus();
    if (!items.length) return flash("Добавьте хотя бы один ингредиент");
    if (name !== old && kFoods()[name]) return flash("Блюдо с таким названием уже есть");
    const w = parseNum($("kRW").value), total = w > 0 ? w : items.reduce((a, x) => a + x.g, 0);
    if (old && old !== name) { delete kb.data.foods[old]; delete kb.data.recipes[old]; kb.data.fav = kb.data.fav.map((n) => (n === old ? name : n)); }
    kb.data.hidden = kb.data.hidden.filter((n) => n !== name);
    kb.data.foods[name] = [...[0, 1, 2, 3].map((i) => Math.round(kSum(items, i) / total * 1000) / 10), 0];
    kb.data.recipes[name] = { items, w: w > 0 ? w : 0 };
    kSaveExtra("kR", old, name);
    kSave(); kClose(); render(); flash("Блюдо сохранено");
  }
  function kStore(pre, old) {
    const name = $(pre + "Name").value.trim();
    if (!name) return $(pre + "Name").focus();
    if (name !== old && kFoods()[name]) return flash("Блюдо с таким названием уже есть");
    const portion = kFoods()[old]?.[4] || 0;
    if (old && old !== name) {
      delete kb.data.foods[old];
      if (K_BASE[old]) kb.data.hidden.push(old);
      kb.data.fav = kb.data.fav.map((n) => (n === old ? name : n));
    }
    kb.data.hidden = kb.data.hidden.filter((n) => n !== name);
    kSaveExtra(pre, old, name);
    kb.data.foods[name] = [...[0, 1, 2, 3].map((i) => Math.max(0, parseNum($(pre + i).value) || 0)), portion];
    kb.editFood = ""; kSave(); render(); flash("Блюдо сохранено");
  }
  const kFoodForm = (name, back, code = "") => {
    kb.newCode = code;
    const v = name ? kFoods()[name] : [];
    kb.editing = name;
    kModal(`<div class="h2">${name ? "Изменение блюда" : "Добавление блюда"}</div>${code ? `<p class="small muted">Штрихкод ${esc(code)} сохранится вместе с блюдом</p>` : ""}${kField("kName", "Название", name, "text")}${["Калории на 100 г, ккал", "Белки на 100 г", "Жиры на 100 г", "Углеводы на 100 г"].map((t, i) => kField("k" + i, t, v[i] ?? "")).join("")}<button type="button" class="btn k-save" data-k="saveFood">Сохранить</button>`, back);
  };
  const kModal = (html, back) => {
    stopBarcodeCamera();
    const m = $("kModal"), fresh = m.hidden || m.style.pointerEvents === "none";
    kAnim.forEach((x) => x.cancel());
    m.style.pointerEvents = "";
    m.innerHTML = `<div class="modal-card">${back ? `<button type="button" class="k-back muted small" data-k="close" aria-label="Закрыть">✕</button>` : ""}${html}<button type="button" class="btn ghost" data-k="${back || "close"}">${back ? "Назад" : "Закрыть"}</button></div>`;
    m.hidden = false;
    enhanceSelects(m);
    if (fresh && !still()) kAnim = kPlay(m, "normal");
  };
  const kClose = () => {
    stopBarcodeCamera();
    const m = $("kModal");
    if (m.hidden || m.style.pointerEvents === "none") return;
    if (still()) { m.hidden = true; return; }
    m.style.pointerEvents = "none";
    document.activeElement?.blur();
    kAnim.forEach((x) => x.cancel());
    kAnim = [m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: GT_DUR_FAST, easing: GT_EASE, fill: "forwards" }), m.firstElementChild.animate([{ transform: "none" }, { transform: "scale(.7)" }], { duration: 360, easing: "cubic-bezier(.34,1.45,.5,1)", fill: "forwards" })];
    kAnim[0].onfinish = () => { m.hidden = true; m.style.pointerEvents = ""; kAnim.forEach((x) => x.cancel()); };
  };
  const kField = (id, label, v, mode = "decimal") => `<label class="field-label" for="${id}">${label}</label><input id="${id}" inputmode="${mode}" value="${esc(v)}">`;
  const kTabNames = () => kb.tab === "fav" ? kb.data.fav : kb.tab === "recent" ? [...new Set(Object.keys(kb.data.days).sort().reverse().flatMap((d) => [...kb.data.days[d]].reverse().map((x) => x.name)))] : Object.keys(kFoods());
  const kMy = (q) => kb.data.meals.map((m, i) => ({ m, i })).filter(({ m }) => m.name.toLowerCase().includes(q.trim().toLowerCase()))
    .map(({ m, i }) => `<div class="row-between k-pick"><button type="button" class="k-head" data-k="myAdd" data-v="${i}"><span>${esc(m.name)}</span><span class="muted small">ккал ${Math.round(kSum(m.items, 0))} · ${esc(m.items.map((x) => x.name).join(", "))}</span></button><button type="button" class="k-x" data-k="myDel" data-v="${i}" aria-label="Удалить">✕</button></div>`).join("") || `<p class="muted small">Пока пусто. Раскройте приём пищи и нажмите «Сохранить приём».</p>`;
  const kList = (q) => kb.tab === "my" ? kMy(q) : kTabNames().filter((n) => kFoods()[n]).map((n) => [n, kFoods()[n]]).filter(([n]) => n.toLowerCase().includes(q.trim().toLowerCase()))
    .map(([n, v]) => `<button type="button" class="k-pick" data-k="food" data-v="${esc(n)}"><span>${esc(n)}</span><span class="muted small">ккал ${v[0]} / 100 г</span></button>`).join("") || `<p class="muted small">Не найдено. Добавьте новое блюдо.</p>`;
  let qrScanner = null, qrLibPromise = null, barSessionId = 0, scanProgTimer = 0, scanIdleTimer = 0;

  function setScanProgress(pct, text) {
    const wrap = $("kScanProgWrap"), bar = $("kScanProgBar"), pEl = $("kScanProgPct"), lEl = $("kScanProgLbl");
    if (!wrap || !bar || !pEl) return;
    if (pct === null) { wrap.hidden = true; return; }
    wrap.hidden = false;
    const v = Math.max(0, Math.min(100, Math.round(pct)));
    bar.style.width = v + "%";
    pEl.textContent = v + "%";
    if (lEl && text) lEl.textContent = text;
  }

  function stopBarcodeCamera() {
    barSessionId++;
    clearInterval(scanProgTimer); scanProgTimer = 0;
    clearTimeout(scanIdleTimer); scanIdleTimer = 0;
    const inst = qrScanner;
    qrScanner = null;
    if (inst) {
      try {
        Promise.resolve(inst.isScanning ? inst.stop() : null)
          .catch(() => {})
          .finally(() => { try { inst.clear(); } catch (_) {} });
      } catch (_) {}
    }
    const tBtn = $("kScanTorch");
    if (tBtn) { tBtn.classList.remove("active"); tBtn.setAttribute("aria-pressed", "false"); }
    // Немедленно гасим все активные видеотреки (индикатор камеры выключается сразу)
    document.querySelectorAll("#kModal video").forEach((v) => {
      try {
        const tr = v.srcObject?.getVideoTracks?.()[0];
        if (tr?.getCapabilities?.()?.torch) tr.applyConstraints({ advanced: [{ torch: false }] }).catch(() => {});
      } catch (_) {}
      try {
        if (v.srcObject && v.srcObject.getTracks) {
          v.srcObject.getTracks().forEach((t) => t.stop());
        }
        v.srcObject = null;
      } catch (_) {}
    });
  }

  function loadHtml5Qrcode() {
    if (window.Html5Qrcode) return Promise.resolve(window.Html5Qrcode);
    if (qrLibPromise) return qrLibPromise;
    const load = (src) => new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.async = true;
      const fail = () => { clearTimeout(timer); s.remove(); reject(new Error("Нет сети для загрузки сканера")); };
      const timer = setTimeout(fail, 8000);
      s.onload = () => { clearTimeout(timer); window.Html5Qrcode ? resolve(window.Html5Qrcode) : fail(); };
      s.onerror = fail;
      document.head.appendChild(s);
    });
    qrLibPromise = load("https://cdn.jsdelivr.net/npm/html5-qrcode@2.3.8/html5-qrcode.min.js")
      .catch(() => load("https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js"))
      .catch((e) => { qrLibPromise = null; throw e; });
    return qrLibPromise;
  }

  /* Быстрый распознаватель: встроенный в браузер, где он есть, иначе ZXing-C++ (WebAssembly).
     Повторяет вызовы Html5Qrcode (start, stop, clear, scanFile), который остаётся запасным. */
  const ZX = "https://cdn.jsdelivr.net/npm/zxing-wasm@3.1.6/dist/";
  let scanEnginePromise = null;
  async function makeDecoder() {
    const native = ["data_matrix", "ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39"];
    const have = await window.BarcodeDetector?.getSupportedFormats?.().catch(() => []);
    if (have && native.every((f) => have.includes(f))) {
      const d = new window.BarcodeDetector({ formats: native });
      return async (canvas) => (await d.detect(canvas))[0]?.rawValue;
    }
    if (!window.ZXingWASM) await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      const fail = () => { clearTimeout(timer); s.remove(); reject(new Error("Нет сети для загрузки сканера")); };
      const timer = setTimeout(fail, 8000);
      s.onload = () => { clearTimeout(timer); window.ZXingWASM ? resolve() : fail(); };
      s.onerror = fail;
      s.src = ZX + "iife/reader/index.js";
      document.head.appendChild(s);
    });
    await window.ZXingWASM.prepareZXingModule({ overrides: { locateFile: (path, prefix) => (path.endsWith(".wasm") ? ZX + "reader/" + path : prefix + path) }, fireImmediately: true });
    let turn = 0;
    return async (canvas) => {
      const img = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      const [r] = await window.ZXingWASM.readBarcodes(img, {
        formats: ["DataMatrix", "EAN13", "EAN8", "UPCA", "UPCE", "Code128", "Code39"],
        // кадры по очереди обрабатываются двумя способами: так код чаще читается при бликах и тенях
        binarizer: turn++ % 2 ? "GlobalHistogram" : "LocalAverage",
        tryHarder: true, tryRotate: true, tryInvert: true, textMode: "Plain", maxNumberOfSymbols: 1
      });
      return r?.text;
    };
  }

  const fastScanner = (decode) => class {
    constructor(id) { this.box = $(id); this.isScanning = false; this.canvas = document.createElement("canvas"); }
    draw(src, x, y, w, h, max) {
      const k = Math.min(1, max / Math.max(w, h));
      this.canvas.width = Math.round(w * k); this.canvas.height = Math.round(h * k);
      this.canvas.getContext("2d", { willReadFrequently: true }).drawImage(src, x, y, w, h, 0, 0, this.canvas.width, this.canvas.height);
    }
    async start(cam, cfg, onHit) {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: cfg.videoConstraints || cam });
      const v = document.createElement("video");
      v.muted = true; v.playsInline = true; v.srcObject = this.stream;
      this.box.replaceChildren(v);
      try { await v.play(); } catch (e) { this.stop(); throw e; }
      this.isScanning = true;
      const tick = async () => {
        if (!this.isScanning) return;
        const t = Date.now();
        try {
          // только видимая в окне часть кадра, в полном разрешении камеры
          const r = v.getBoundingClientRect(), o = this.box.parentElement.getBoundingClientRect();
          const x = Math.max(r.left, o.left), y = Math.max(r.top, o.top);
          const w = Math.min(r.right, o.right) - x, h = Math.min(r.bottom, o.bottom) - y;
          if (v.videoWidth && w > 0 && h > 0) {
            const k = v.videoWidth / r.width;
            this.draw(v, (x - r.left) * k, (y - r.top) * k, w * k, h * k, 1280);
            const text = await decode(this.canvas);
            if (text && this.isScanning) onHit(text);
          }
        } catch (_) {}
        if (this.isScanning) this.timer = setTimeout(tick, Math.max(40, 125 - (Date.now() - t)));
      };
      tick();
    }
    async stop() {
      this.isScanning = false;
      clearTimeout(this.timer);
      this.stream?.getTracks().forEach((t) => t.stop());
    }
    clear() { this.box?.replaceChildren(); }
    async scanFile(file) {
      const bmp = await createImageBitmap(file);
      for (const max of [1600, 1600, 900, 900]) {
        this.draw(bmp, 0, 0, bmp.width, bmp.height, max);
        const text = await decode(this.canvas);
        if (text) return text;
      }
      throw new Error("Код не найден");
    }
  };

  function loadScanner() {
    scanEnginePromise ||= makeDecoder().then(fastScanner).catch(() => { scanEnginePromise = null; return loadHtml5Qrcode(); });
    return scanEnginePromise;
  }

  function extractBarcodeFromRaw(raw) {
    const s = String(raw || "").replace(/[\x1d\x1e\s]+/g, "");
    const dm = s.match(/^\]?\w*?01(\d{14})/);
    if (dm) {
      const gtin14 = dm[1];
      return { code: gtin14.startsWith("0") ? gtin14.slice(1) : gtin14, isDM: true };
    }
    return { code: s.replace(/\D/g, ""), isDM: false };
  }

  const SCAN_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
  const scanFrames = (h) => [{ height: "0px", opacity: 0, transform: "translateY(12px)", overflow: "hidden" }, { height: h + "px", opacity: 1, transform: "none", overflow: "hidden" }];
  function scanShow(html) {
    const box = $("kScanRes");
    if (!box) return;
    box.getAnimations().forEach((a) => a.cancel());
    box.inert = false;
    box.innerHTML = html;
    if (!still()) box.animate(scanFrames(box.offsetHeight), { duration: 360, easing: SCAN_EASE });
  }
  function scanHide(then) {
    const box = $("kScanRes");
    if (!box || !box.firstChild || still()) { if (box) box.innerHTML = ""; then?.(); return; }
    box.inert = true; // пока карточка уходит, повторные нажатия не проходят
    const a = box.animate(scanFrames(box.offsetHeight).reverse(), { duration: 240, easing: SCAN_EASE, fill: "forwards" });
    a.onfinish = () => { box.innerHTML = ""; box.inert = false; a.cancel(); then?.(); };
  }

  async function lookupBarcode(code) {
    const parsed = extractBarcodeFromRaw(code);
    const clean = parsed.code;
    if (clean.length < 4) {
      if ($("kScanMsg")) $("kScanMsg").textContent = "Введите корректный код (цифры).";
      setScanProgress(null);
      return;
    }
    stopBarcodeCamera();
    try { if (navigator.vibrate && state.settings.haptics !== false) navigator.vibrate(55); } catch (_) {}
    if ($("kBarCode")) $("kBarCode").value = clean;
    // сравнение без ведущих нулей: код «Честного знака» (GTIN) находит обычный штрихкод
    const norm = (x) => String(x).replace(/\D/g, "").replace(/^0+/, "");
    const own = Object.keys(kFoods()).find((n) => kCode(n) && norm(kCode(n)) === norm(clean));
    if (own && $("kScanRes")) {
      kb.scanned = { code: kCode(own), name: own, v: kFoods()[own].slice(0, 4) };
      setScanProgress(null);
      if ($("kScanMsg")) $("kScanMsg").textContent = "";
      scanShow(`<section class="card mt-s"><strong>${esc(own)}</strong><div class="muted small mt-s">Из вашей библиотеки</div><button type="button" class="btn mt-s" data-k="scanAdd">Добавить в приём пищи</button></section>`);
      return;
    }
    scanHide();
    if ($("kScanMsg")) $("kScanMsg").textContent = parsed.isDM ? `Честный ЗНАК → ${clean}` : `Код ${clean}`;

    // Плавная шкала загрузки 0–100%
    let pct = 15, label = "Поиск в Open Food Facts...";
    setScanProgress(pct, "Поиск продукта...");
    clearInterval(scanProgTimer);
    scanProgTimer = setInterval(() => {
      pct += pct < 86 ? Math.max(1.5, (88 - pct) * 0.14) : (97 - pct) * 0.03;
      setScanProgress(pct, label);
    }, 180);

    const mine = barSessionId;
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(clean)}.json?fields=product_name,product_name_ru,brands,nutriments,serving_quantity`;
    try {
      let data;
      // медленный ответ или сбой сервера: один автоматический повтор с большим ожиданием
      for (const [attempt, wait] of [8000, 15000].entries()) {
        const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
        const timeoutId = ctrl ? setTimeout(() => ctrl.abort(), wait) : 0;
        try {
          const res = await fetch(url, ctrl ? { signal: ctrl.signal } : undefined);
          if (res.status === 429 || res.status >= 500) throw new Error("server");
          data = await res.json();
          break;
        } catch (e) {
          if (attempt || mine !== barSessionId) throw e;
          label = "Сервер отвечает медленно, повторяю...";
        } finally {
          clearTimeout(timeoutId);
        }
      }
      if (mine !== barSessionId) return;
      clearInterval(scanProgTimer); scanProgTimer = 0;

      if (!data || data.status !== 1 || !data.product) {
        setScanProgress(100, "Не найден");
        if ($("kScanMsg")) $("kScanMsg").textContent = `Ошибка 302: продукт ${clean} не найден в базе.`;
        scanShow(`<button type="button" class="btn mt-s" data-k="scanManual" data-c="${esc(clean)}">Добавить вручную</button><button type="button" class="btn secondary mt-s" data-k="scanAi">Сфотографировать этикетку для ИИ</button>`);
        return;
      }
      const pr = data.product, nu = pr.nutriments || {};
      const name = String(pr.product_name_ru || pr.product_name || pr.brands || ("Товар " + clean)).trim().slice(0, 60);
      const kj = Number(nu.energy_100g);
        const rawKcal = nu["energy-kcal_100g"] ?? (Number.isFinite(kj) ? kj / 4.184 : undefined);
        if (rawKcal === undefined) { setScanProgress(null); if ($("kScanMsg")) $("kScanMsg").textContent = "В базе нет КБЖУ этого продукта."; scanShow(`<button type="button" class="btn secondary mt-s" data-k="scanAi">Сфотографировать этикетку для ИИ</button>`); return; }
        const kcal = Math.max(0, Math.round(Number(rawKcal) || 0));
      const p = Math.round((Number(nu.proteins_100g) || 0) * 10) / 10;
      const f = Math.round((Number(nu.fat_100g) || 0) * 10) / 10;
      const c = Math.round((Number(nu.carbohydrates_100g) || 0) * 10) / 10;
      const serv = Math.round(Number(pr.serving_quantity) || 0);
      kb.scanned = { code: clean, name, v: [kcal, p, f, c], g: serv > 0 && serv <= 2000 ? serv : 0 };
      setScanProgress(100, "Готово");
      if ($("kScanMsg")) $("kScanMsg").textContent = "";
      if ($("kScanRes")) {
        scanShow(`<section class="card mt-s"><strong>${esc(name)}</strong><div class="muted small mt-s">На 100 г: ккал ${kcal} · Б ${p} · Ж ${f} · У ${c}</div><button type="button" class="btn mt-s" data-k="scanAdd">Добавить в приём пищи</button><button type="button" class="btn secondary mt-s" data-k="scanLib">Добавить в библиотеку</button></section>`);
      }
    } catch (err) {
      if (mine !== barSessionId) return;
      clearInterval(scanProgTimer); scanProgTimer = 0;
      setScanProgress(null);
      if ($("kScanMsg")) {
        $("kScanMsg").textContent = err && err.name === "AbortError"
          ? "Ошибка 303: Сервер не ответил вовремя. Попробуйте ещё раз."
          : "Ошибка 304: Нет сети или Open Food Facts недоступен.";
      }
    }
  }

  async function scanBarcodeFile(file) {
    if (!file) return;
    setScanProgress(30, "Анализ фото...");
    if ($("kScanMsg")) $("kScanMsg").textContent = "";
    let session = barSessionId, tmp = null;
    try {
      const H5Q = await loadScanner();
      if (session !== barSessionId) return;
      stopBarcodeCamera();
      session = barSessionId;
      if (!$("kQrReader")) return;
      tmp = new H5Q("kQrReader", { verbose: false, experimentalFeatures: { useBarCodeDetectorIfSupported: true } });
      const decoded = await tmp.scanFile(file, false);
      try { tmp.clear(); } catch (_) {}
      if (session !== barSessionId) return;
      setScanProgress(60, "Код найден!");
      lookupBarcode(decoded);
    } catch (_) {
      try { tmp?.clear(); } catch (_) {}
      if (session !== barSessionId) return;
      setScanProgress(null);
      setTimeout(() => { if (session === barSessionId) startLiveScan(session, true); }, 0);
      if ($("kScanMsg")) $("kScanMsg").textContent = "Ошибка 305: Код на фото не распознан — снимите ближе/ровнее или введите цифры.";
    }
  }

  async function startLiveScan(mySession, keepMsg) {
    const msg = $("kScanMsg");
    if (!window.isSecureContext && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
      if (msg) msg.textContent = "Ошибка 306: Живая камера работает только по HTTPS.";
      return;
    }
    try {
      const H5Q = await loadScanner();
      if (mySession !== barSessionId || !$("kQrReader")) return;
      const fmts = window.Html5QrcodeSupportedFormats ? [
        window.Html5QrcodeSupportedFormats.DATA_MATRIX,
        window.Html5QrcodeSupportedFormats.EAN_13,
        window.Html5QrcodeSupportedFormats.EAN_8,
        window.Html5QrcodeSupportedFormats.UPC_A,
        window.Html5QrcodeSupportedFormats.UPC_E,
        window.Html5QrcodeSupportedFormats.CODE_128,
        window.Html5QrcodeSupportedFormats.CODE_39
      ] : undefined;

      let handled = false;
      const onHit = (text) => {
        if (handled || mySession !== barSessionId || !text) return;
        const parsed = extractBarcodeFromRaw(text);
        if (!parsed.code || parsed.code.length < 6) return;
        handled = true;
        lookupBarcode(text);
      };

      const makeInst = () => {
        const el = $("kQrReader");
        if (el) el.innerHTML = "";
        const i = new H5Q("kQrReader", {
          verbose: false,
          formatsToSupport: fmts,
          experimentalFeatures: { useBarCodeDetectorIfSupported: true }
        });
        qrScanner = i;
        return i;
      };

      const cfgBase = {
        fps: 8,
        qrbox: (vw, vh) => {
          const safeW = Math.max(50, Math.floor(vw));
          const safeH = Math.max(50, Math.floor(vh));
          const w = Math.min(safeW, Math.max(50, Math.min(960, Math.floor(safeW * 0.8))));
          const h = Math.min(safeH, Math.max(50, Math.min(500, Math.floor(w * 0.6))));
          return { width: w, height: h };
        },
        disableFlip: true
      };

      const attempts = [
        [{ facingMode: "environment" }, { ...cfgBase, videoConstraints: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } }],
        [{ facingMode: "environment" }, cfgBase],
        [{ facingMode: "user" }, cfgBase]
      ];

      let inst = null, lastErr = null, started = false;
      for (const [camCfg, scanCfg] of attempts) {
        if (mySession !== barSessionId || !$("kQrReader")) return;
        inst = makeInst();
        try {
          await inst.start(camCfg, scanCfg, onHit, () => {});
          started = true;
          break;
        } catch (e) {
          lastErr = e;
          try { if (inst.isScanning) await inst.stop(); } catch (_) {}
          try { inst.clear(); } catch (_) {}
          if (qrScanner === inst) qrScanner = null;
          if (/NotAllowed|Permission/i.test(String((e && (e.message || e.name)) || e || ""))) break;
        }
      }
      if (!started) throw lastErr || new Error("Не удалось запустить камеру");

      // Если пользователь успел выйти пока камера запускалась — немедленно гасим!
      if (mySession !== barSessionId) {
        try { await inst.stop(); inst.clear(); } catch (_) {}
        return;
      }

      // Непрерывный автофокус, экспозиция и кнопка зума (помогает читать код с 20–30 см)
      try {
        const track = $("kQrReader")?.querySelector("video")?.srcObject?.getVideoTracks?.()[0];
        const caps = track?.getCapabilities?.();
        const adv = {};
        if (caps?.focusMode?.includes?.("continuous")) adv.focusMode = "continuous";
        if (caps?.exposureMode?.includes?.("continuous")) adv.exposureMode = "continuous";
        if (caps?.whiteBalanceMode?.includes?.("continuous")) adv.whiteBalanceMode = "continuous";
        if (Object.keys(adv).length) track.applyConstraints({ advanced: [adv] }).catch(() => {});
        const zBtn = $("kScanZoom");
        if (zBtn && caps?.zoom && caps.zoom.max > caps.zoom.min) {
          const zMin = caps.zoom.min, zMax = caps.zoom.max;
          const steps = [1, 1.5, 2, 2.5].filter((v) => v <= zMax + 0.01 && v >= zMin - 0.01);
          if (steps.length < 2) steps.push(Math.min(zMax, Math.max(zMin, +(zMin + (zMax - zMin) * 0.5).toFixed(1))));
          let zi = Math.max(0, steps.indexOf(2) >= 0 ? steps.indexOf(2) : steps.indexOf(1.5));
          track.applyConstraints({ advanced: [{ zoom: steps[zi] }] }).catch(() => {});
          zBtn.hidden = false;
          zBtn.textContent = steps[zi] + "×";
          zBtn.onclick = () => {
            zi = (zi + 1) % steps.length;
            const z = Math.min(zMax, Math.max(zMin, steps[zi]));
            zBtn.textContent = z + "×";
            track.applyConstraints({ advanced: [{ zoom: z }] }).catch(() => {});
          };
        } else if (zBtn) {
          zBtn.hidden = true;
        }
        const tBtn = $("kScanTorch");
        if (tBtn && caps?.torch) {
          let torchOn = false;
          tBtn.hidden = false;
          tBtn.classList.remove("active");
          tBtn.setAttribute("aria-pressed", "false");
          tBtn.onclick = () => {
            torchOn = !torchOn;
            tBtn.classList.toggle("active", torchOn);
            tBtn.setAttribute("aria-pressed", String(torchOn));
            track.applyConstraints({ advanced: [{ torch: torchOn }] }).catch(() => {
              torchOn = false;
              tBtn.classList.remove("active");
              tBtn.setAttribute("aria-pressed", "false");
            });
          };
        } else if (tBtn) {
          tBtn.hidden = true;
        }
      } catch (_) {}

      if (msg && !handled && !keepMsg) msg.textContent = "Держите код в 20–30 см от камеры";
      if (!handled) scanIdleTimer = setTimeout(() => {
        stopBarcodeCamera();
        if (msg) msg.textContent = "Камера выключена для экономии заряда. Нажмите «Очистить / новый».";
      }, 30000);
    } catch (err) {
      if (mySession !== barSessionId || !msg) return;
      const txt = String((err && (err.message || err.name)) || err || "");
      if (/NotAllowed|Permission/i.test(txt)) msg.textContent = "Ошибка 307: Разрешите доступ к камере или используйте фото.";
      else if (/сети|загруз/i.test(txt)) msg.textContent = "Ошибка 301: Нет интернета для загрузки сканера.";
      else msg.textContent = "Ошибка 308: Камера недоступна — попробуйте фото или ввод цифр.";
    }
  }

  function resetBarcodeScan() {
    kb.scanned = null;
    if ($("kBarCode")) $("kBarCode").value = "";
    scanHide();
    setScanProgress(null);
    if ($("kScanMsg")) $("kScanMsg").textContent = "Запуск камеры...";
    stopBarcodeCamera();
    startLiveScan(barSessionId);
  }

  async function openBarcodeScanner() {
    kb.scanFromPicker = !$("kModal").hidden;
    kb.scanned = null;
    kModal(`<div class="h2">Сканер</div>
      <div class="scan-box">
        <div id="kQrReader"></div>
        <div class="scan-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="scan-ctrls">
          <button type="button" class="scan-torch" id="kScanTorch" hidden aria-pressed="false" aria-label="Фонарик"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 10-12h-7l1-8z"/></svg></button>
          <button type="button" class="scan-zoom" id="kScanZoom" hidden>1×</button>
        </div>
      </div>
      <div class="scan-prog-wrap" id="kScanProgWrap" hidden>
        <div class="scan-prog-top"><span id="kScanProgLbl">Поиск...</span><span id="kScanProgPct">0%</span></div>
        <div class="progress-bar" style="margin-top:0"><span id="kScanProgBar" style="width:0%"></span></div>
      </div>
      <p id="kScanMsg" class="small muted" style="text-align:center;margin:2px 0 6px">Запуск камеры...</p>
      <div id="kScanRes"></div>
      <div class="search-row mt-s">
        <input id="kBarCode" type="text" inputmode="numeric" placeholder="Код вручную" style="margin:0"/>
        <button type="button" class="btn sm" style="width:auto" data-k="scanLookup">Найти</button>
      </div>
      <div class="scan-actions">
        <button type="button" class="btn secondary sm" data-k="scanPhoto">Фото кода</button>
        <button type="button" class="btn secondary sm" data-k="scanReset">Очистить / новый</button>
      </div>
      <input type="file" id="kBarFile" accept="image/*" capture="environment" hidden />`, "back");

    const fileInput = $("kBarFile");
    if (fileInput) fileInput.onchange = () => { if (fileInput.files && fileInput.files[0]) scanBarcodeFile(fileInput.files[0]); fileInput.value = ""; };
    startLiveScan(barSessionId);
  }
  const kPicker = () => kModal(`<div class="h2">${kb.meal}</div><div class="search-box"><input id="kFind" placeholder="Поиск блюда" autocomplete="off"><button type="button" class="search-x" aria-label="Очистить поиск">×</button></div><div class="seg" data-seg="food" role="group" aria-label="Список блюд" style="--n:4;--p:${Math.max(0, ["all", "recent", "fav", "my"].indexOf(kb.tab))}"><i class="seg-pill"></i>${[["all", "Все"], ["recent", "Недавние"], ["fav", "Избранное"], ["my", "Мои"]].map(([t, l]) => `<button type="button" data-k="tab" data-mode="${t}" aria-pressed="${(kb.tab || "all") === t}">${l}</button>`).join("")}</div><div id="kFound" class="k-found">${kList("")}</div><button type="button" class="btn secondary" data-k="new">+ Новое блюдо</button><button type="button" class="btn secondary mt-s" data-k="scan">Сканировать штрих-код</button><button type="button" class="btn secondary mt-s" data-k="fast">Быстрые калории</button>`, "close");
  const kCalc = () => {
    const v = kCur(), g = parseNum($("kGrams").value) || 0;
    $("kCalc").textContent = `ккал ${Math.round(v[0] * g / 100)} · Б ${Math.round(v[1] * g / 100)} · Ж ${Math.round(v[2] * g / 100)} · У ${Math.round(v[3] * g / 100)}`;
  };
  const kAfter = () => {
    const v = kCur(), g = parseNum($("kGrams").value) || 0, t = kGoal(), list = (kb.data.days[kb.day] || []).filter((x) => x !== kb.edit);
    const [k, p, f, c] = [t.k, t.p, t.f, t.c].map((x, i) => Math.round(x - kSum(list, i) - v[i] * g / 100));
    $("kAfter").textContent = `Остаток: ккал ${k} · Б ${p} · Ж ${f} · У ${c}`;
  };
  const kCur = () => kb.edit ? kb.edit.v : kFoods()[kb.food];
  function kAmount(name, entry = null) {
    kb.edit = entry; kb.size = 0; kb.qty = 1;
    kb.food = name;
    const portion = kb.edit ? kb.edit.g : kFoods()[name][4] || kSizes(name)?.[0][1];
    kModal(`<div class="h2">${esc(name)}</div>${kField("kGrams", "Вес, г", portion || 100)}<div class="k-chips">${(kSizes(name) || [50, 100, 150, 200].map((n) => [n + " г", n])).map(([l, n]) => `<button type="button" class="k-chip" data-k="grams" data-v="${n}">${esc(l)}</button>`).join("")}</div><div class="k-chips" style="align-items:center;justify-content:center"><button type="button" class="k-chip" style="flex:0 0 44px" data-k="qty" data-v="-1" aria-label="Меньше">−</button><span id="kQty" class="small">${kSizes(name) ? "1 шт." : "1 порц."}</span><button type="button" class="k-chip" style="flex:0 0 44px" data-k="qty" data-v="1" aria-label="Больше">+</button></div>${kSizes(name) ? "" : `<button type="button" class="btn secondary sm mt-s" data-k="aiPortion">Узнать вес порции у ИИ</button><p id="kAiNote" class="muted small"></p>`}${kCat(name) === "салаты" || K_SALAD.test(name) ? kSauceField() : ""}<p id="kCalc" class="small"></p><p id="kAfter" class="muted small"></p><button type="button" class="btn" data-k="put">${kb.edit ? "Сохранить" : "Добавить"}</button>${kFoods()[name] ? `<button type="button" class="btn secondary mt-s" data-k="fav">${kb.data.fav.includes(name) ? "★ В избранном" : "☆ В избранное"}</button>` : ""}`, kb.edit ? "close" : "back");
    kCalc();
    kAfter();
  }
  const K_SAUCE = /соус|майонез|кетчуп|горчица|сметана|заправка|песто|^масло (оливк|подсолн|льнян)/i;
  const kSauceField = () => `<label class="field-label" for="kSauce">Добавить заправку</label><select id="kSauce"><option value="">Без заправки</option>${Object.keys(kFoods()).filter((n) => K_SAUCE.test(n) && kCat(n) !== "салаты").sort((a, b) => a.localeCompare(b, "ru")).map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join("")}</select><div class="acc closed" id="kSauceBox" inert><div>${kField("kSauceG", "Заправка, г", 20)}<p id="kSauceSum" class="small"></p></div></div>`;
  function kSauceSync() {
    const name = $("kSauce")?.value, box = $("kSauceBox");
    if (!box) return;
    box.classList.toggle("closed", !name); box.inert = !name;
    if (!name) return;
    const kcal = (n, g) => ((kFoods()[n]?.[0] || 0) * (parseNum($(g).value) || 0)) / 100;
    $("kSauceSum").textContent = `Всего с заправкой: ккал ${Math.round(kcal(kb.food, "kGrams") + kcal(name, "kSauceG"))}`;
  }
  document.addEventListener("change", (e) => { if (e.target.id === "kSauce") kSauceSync(); });
  document.addEventListener("input", (e) => { if (e.target.id !== "kGrams") return; kb.size = 0; kb.qty = 1; if ($("kQty")) $("kQty").textContent = kSizes(kb.food) ? "1 шт." : "1 порц."; });
  document.addEventListener("input", (e) => { if (e.target.id === "kGrams" || e.target.id === "kSauceG") kSauceSync(); });
  document.addEventListener("click", (e) => { if (e.target.closest('[data-k="grams"], [data-k="qty"]')) setTimeout(kSauceSync); });

  function kGoalForm() {
    const g = kb.data.goal;
    const sel = (id, label, opts, cur) => `<label class="field-label" for="${id}">${label}</label><select id="${id}">${opts.map(([v, n]) => `<option value="${v}"${String(v) === String(cur) ? " selected" : ""}>${n}</option>`).join("")}</select>`;
    kModal(`<div class="h2">Цели и параметры</div>
      ${sel("kSex", "Пол", [[5, "Мужской"], [-161, "Женский"]], g.sex)}${kField("kAge", "Возраст", g.age, "numeric")}${kField("kH", "Рост, см", g.h)}${kField("kW", "Вес, кг (общий с профилем)", state.profile.weight)}
      ${sel("kAct", "Активность", [[1.2, "Сидячая"], [1.375, "Лёгкая"], [1.55, "Средняя"], [1.725, "Высокая"], [1.9, "Экстремальная"]], g.act)}
      ${sel("kAim", "Цель", [["cut", "Похудение"], ["keep", "Поддержание"], ["bulk", "Набор массы"]], g.aim)}
      <div id="kDefBox"${g.aim === "cut" ? "" : " hidden"}>${sel("kDef", "Дефицит калорий", [[10, "10%"], [15, "15%"], [20, "20%"], [25, "25%"]], g.def)}</div>
      ${sel("kTrain", "Бонус ккал +250 в дни тренировок", [[0, "Выключено"], [1, "Включено"]], g.train ? 1 : 0)}
      <p id="kPreview" class="small"></p><button type="button" class="btn" data-k="saveGoal">Сохранить</button>`);
    kPreview();
  }
  const kRead = () => ({ train: Number($("kTrain").value), sex: Number($("kSex").value), age: parseNum($("kAge").value), h: parseNum($("kH").value), act: Number($("kAct").value), aim: $("kAim").value, def: Number($("kDef").value) });
  function kPreview() {
    const d = kRead(), w = parseNum($("kW").value);
    $("kDefBox").hidden = d.aim !== "cut";
    if (!(d.age > 0 && d.h > 0 && w > 0)) { $("kPreview").textContent = "Заполните возраст, рост и вес"; return; }
    const oldGoal = kb.data.goal, oldW = state.profile.weight;
    kb.data.goal = d; state.profile.weight = w;
    const g = kGoal();
    kb.data.goal = oldGoal; state.profile.weight = oldW;
    $("kPreview").textContent = `ккал ${g.k} · Б ${g.p} · Ж ${g.f} · У ${g.c}` + (g.k < g.bmr ? ". Это ниже базового обмена: выберите меньший дефицит." : "");
  }
  document.addEventListener("change", (e) => { if (e.target.closest("#kModal") && $("kPreview")) kPreview(); });
  document.addEventListener("input", (e) => {
    const id = e.target.id;
    if (id === "kRFind") { kb.draft.pick = ""; $("kRFound").innerHTML = kMatches(e.target.value); }
    else if (id === "kLib") { kb.q = e.target.value; animateChanges(() => { $("kLibList").innerHTML = kLibRows(); }); $("kCount").textContent = kLibList().length; }
    else if (id === "kFind") $("kFound").innerHTML = kList(e.target.value);
    else if (id === "kGrams") { kCalc(); kAfter(); }
    else if (e.target.closest("#kModal") && $("kPreview")) kPreview();
  });
  document.addEventListener("click", (e) => {
    if (e.target.id === "kModal") return kClose();
    const el = e.target.closest("[data-k]");
    if (!el) return;
    const a = el.dataset.k, v = el.dataset.v;
    if (a === "day") { kb.day = v; render(); }
    else if (a === "sum") kSummary(v);
    else if (a === "open") {
      kb.open = kb.open === v ? "" : v;
      $("view").querySelectorAll(".k-arrow").forEach((b) => {
        const on = b.dataset.v === kb.open, card = b.closest(".card");
        b.classList.toggle("open", on);
        const acc = card.querySelector(".acc"), was = !acc.classList.contains("closed");
if (was !== on) {
const from = acc.offsetHeight;
acc.getAnimations().forEach((x) => x.cancel());
acc.style.transition = "none";
acc.classList.toggle("closed", !on);
const to = on ? acc.offsetHeight : 0;
const frame = (h, o) => ({ height: h + "px", opacity: o, visibility: "visible", gridTemplateRows: "1fr", overflow: "hidden" });
if (!still()) acc.animate([frame(from, was ? 1 : 0), frame(to, on ? 1 : 0)], { duration: 340, easing: "cubic-bezier(.33,1,.68,1)" });
requestAnimationFrame(() => (acc.style.transition = ""));
}
        card.querySelector(".k-head").setAttribute("aria-expanded", on);
      });
    }
    else if (a === "add") { kb.meal = v; kPicker(); }
    else if (a === "food") kAmount(v);
    else if (a === "grams" || a === "qty") {
      if (a === "grams") { kb.size = Number(v); kb.qty = 1; el.parentElement.querySelectorAll(".k-chip").forEach((c) => c.classList.toggle("on", c === el)); }
      else { if (!kb.size) kb.size = parseNum($("kGrams").value) || 100; kb.qty = Math.max(1, (kb.qty || 1) + Number(v)); }
      if ($("kQty")) $("kQty").textContent = `${kb.qty} ${kSizes(kb.food) ? "шт." : "порц."}`;
      $("kGrams").value = kb.size * kb.qty; kCalc(); kAfter();
    }
    else if (a === "scanAi") { stopBarcodeCamera(); kClose(); aiOpen(); }
    else if (a === "aiPortion") {
      const cfg = aiCfg(), note = $("kAiNote"), food = kb.food;
      if (!cfg.url) { note.textContent = "Сначала подключите ИИ-Помощника в настройках."; return; }
      el.disabled = true; note.textContent = "Спрашиваю ИИ…";
      fetch(cfg.url, { method: "POST", headers: { "Content-Type": "application/json", "X-App-Password": cfg.pass || "", ...(cfg.key ? { "X-Giga-Key": cfg.key } : {}) }, body: JSON.stringify({ question: `Сколько граммов весит одна обычная порция или штука продукта «${food}»? Ответь только числом.` }) })
        .then((r) => r.json()).then((j) => {
          if (kb.food !== food || !note.isConnected) return;
          const g = Math.round(parseFloat(String(j.answer || "").replace(",", ".").match(/\d+(\.\d+)?/)?.[0]));
          if (!(g > 0 && g <= 2000)) throw new Error("answer");
          kb.size = g; kb.qty = 1; $("kGrams").value = g; $("kQty").textContent = "1 порц."; kCalc(); kAfter(); kSauceSync();
          note.textContent = `Примерно ${g} г по оценке ИИ. Проверьте по упаковке.`;
        }).catch(() => { note.textContent = "ИИ не дал вес. Введите граммы вручную."; })
        .finally(() => { el.disabled = false; });
    }
    else if (a === "tab") kSetTab(el.closest(".seg"), el.dataset.mode);
    else if (a === "fav") { const f = kb.data.fav, i = f.indexOf(kb.food); i < 0 ? f.push(kb.food) : f.splice(i, 1); const at = kb.edit ? kb.data.days[kb.day].indexOf(kb.edit) : -1; kSave(); if (at >= 0) kb.edit = kb.data.days[kb.day][at]; el.textContent = i < 0 ? "★ В избранном" : "☆ В избранное"; }
    else if (a === "edit") { const x = kb.data.days[kb.day][Number(v)]; kb.meal = x.meal; kb.food = x.name; kAmount(x.name, x); }
    else if (a === "scan") openBarcodeScanner();
    else if (a === "scanLookup") lookupBarcode(($("kBarCode")?.value || "").trim());
    else if (a === "scanPhoto") $("kBarFile")?.click();
    else if (a === "scanReset") resetBarcodeScan();
    else if (a === "scanLib" && kb.scanned) {
      const p = kb.scanned;
      if (kFoods()[p.name]) return flash("Блюдо с таким названием уже есть");
      kb.data.hidden = kb.data.hidden.filter((n) => n !== p.name);
      kb.data.foods[p.name] = [...p.v, 0]; kb.data.codes[p.name] = p.code;
      kSave(); scanHide(() => { kClose(); render(); flash("Добавлено в библиотеку"); });
    }
    else if (a === "scanAdd" && kb.scanned) {
      const p = kb.scanned;
      const same = (v) => !!v && p.v.every((x, i) => x === v[i]);
      let name = p.name;
      if (kFoods()[name] && !same(kFoods()[name])) name = `${p.name} (${p.code})`;
      kb.data.hidden = kb.data.hidden.filter((n) => n !== name);
      if (!same(kFoods()[name])) kb.data.foods[name] = [...p.v, p.g || 100];
      if (p.code) kb.data.codes[name] = p.code; // следующий скан найдёт продукт без сети
      kSave();
      scanHide(() => kAmount(name));
    }
    else if (a === "fast") kModal(`<div class="h2">Быстрые калории</div>${["Калории", "Белки, г", "Жиры, г", "Углеводы, г"].map((l, i) => kField("kQ" + i, l, "")).join("")}<button type="button" class="btn" data-k="putFast">Добавить</button>`, "back");
    else if (a === "putFast") {
      const q = [0, 1, 2, 3].map((i) => Math.max(0, parseNum($("kQ" + i).value) || 0));
      if (!q[0]) return $("kQ0").focus();
      (kb.data.days[kb.day] ||= []).push({ meal: kb.meal, name: "Быстрая запись", g: 100, v: q, quick: true });
      kSave(); kClose(); kReveal(kb.meal);
    }
    else if (a === "tip") { kb.meal = kMealNow(); kAmount(v); $("kGrams").value = el.dataset.g; kCalc(); kAfter(); }
    
    else if (a === "goal") kGoalForm();
    else if (a === "close") kClose();
    else if (a === "back") kPicker();
    else if (a === "put") {
      const g = parseNum($("kGrams").value);
      if (!(g > 0)) return $("kGrams").focus();
      if (kb.edit) {
        const add = $("kSauce")?.value, ag = add ? parseNum($("kSauceG").value) : 0;
        if (add && !(ag > 0)) return $("kSauceG").focus();
        kb.edit.g = g;
        if (add) kb.data.days[kb.day].push({ meal: kb.edit.meal, name: add, g: ag, v: kFoods()[add].slice(0, 4) });
        kSave(); kClose(); render(); return;
      }
      const sauce = $("kSauce")?.value, sg = sauce ? parseNum($("kSauceG").value) : 0;
      if (sauce && !(sg > 0)) return $("kSauceG").focus();
      (kb.data.days[kb.day] ||= []).push({ meal: kb.meal, name: kb.food, g, v: kFoods()[kb.food].slice(0, 4) });
      if (sauce) kb.data.days[kb.day].push({ meal: kb.meal, name: sauce, g: sg, v: kFoods()[sauce].slice(0, 4) });
      kSave(); kClose(); kReveal(kb.meal); flash("Блюдо добавлено");
    } else if (a === "del") {
      const day = kb.day, [gone] = kb.data.days[day].splice(Number(v), 1);
      kSave(); render();
      toast("Блюдо удалено", "Отменить", () => { (kb.data.days[day] ||= []).splice(Number(v), 0, gone); kSave(); render(); });
    } else if (a === "new") kFoodForm("", "back");
    else if (a === "scanManual") kFoodForm("", "back", el.dataset.c);
    else if (a === "water") { kb.data.water[kb.day] = Math.max(0, (kb.data.water[kb.day] || 0) + Number(v)); kSave(); render(); }
    else if (a === "waterAdd" || a === "waterSub") { const minus = a === "waterSub"; kModal(`<div class="h2">Вода</div>${kField("kWater", "Количество, мл", "", "numeric")}<button type="button" class="btn k-save" data-k="waterPut" data-v="${minus ? -1 : 1}">${minus ? "Убрать" : "Добавить"}</button>`, "close"); }
    else if (a === "waterPut") {
      const ml = Math.round(parseNum($("kWater").value));
      if (!(ml > 0 && ml <= 5000)) return $("kWater").focus();
      kb.data.water[kb.day] = Math.max(0, (kb.data.water[kb.day] || 0) + ml * Number(v)); kSave(); kClose(); render();
    }
    else if (a === "mealSave") { kb.meal = v; kModal(`<div class="h2">Мой приём пищи</div>${kField("kMName", "Название", v, "text")}<button type="button" class="btn k-save" data-k="myStore">Сохранить</button>`, "close"); }
    else if (a === "myStore") {
      const name = $("kMName").value.trim(), items = (kb.data.days[kb.day] || []).filter((x) => x.meal === kb.meal).map(({ meal, ...x }) => ({ ...x }));
      if (!name) return $("kMName").focus();
      if (items.length) kb.data.meals.push({ name, items });
      kSave(); kClose(); flash(items.length ? "Приём пищи сохранён" : "В этом приёме нет продуктов");
    }
    else if (a === "myAdd") {
      const add = kb.data.meals[Number(v)].items.map((x) => ({ ...x, meal: kb.meal }));
      (kb.data.days[kb.day] ||= []).push(...add);
      kSave(); kClose(); kReveal(kb.meal); flash("Приём пищи добавлен");
    }
    else if (a === "myDel") {
      const [gone] = kb.data.meals.splice(Number(v), 1);
      kSave(); kPicker();
      toast("Приём пищи удалён", "Отменить", () => { kb.data.meals.splice(Number(v), 0, gone); kSave(); kClose(); });
    }
    else if (a === "mealNew") kMealForm(-1);
    else if (a === "mealEdit") kMealForm(Number(v));
    else if (a === "mealPut") {
      const name = $("kMName").value.trim(), { i, items } = kb.draft;
      if (!name) return $("kMName").focus();
      if (!items.length) return flash("Добавьте хотя бы один продукт");
      if (i < 0) kb.data.meals.push({ name, items }); else kb.data.meals[i] = { name, items };
      kSave(); kClose(); render(); flash("Приём пищи сохранён");
    }
    else if (a === "mealDel") {
      const [gone] = kb.data.meals.splice(Number(v), 1);
      kSave(); kClose(); render();
      toast("Приём пищи удалён", "Отменить", () => { kb.data.meals.splice(Number(v), 0, gone); kSave(); });
    }
    else if (a === "recNew") kRecipe("");
    else if (a === "ingAdd") {
      const q = $("kRFind").value.trim().toLowerCase(), name = kb.draft.pick || Object.keys(kFoods()).find((n) => n !== kb.draft.old && n.toLowerCase() === q), g = parseNum($("kRG").value);
      if (!name) return $("kRFind").focus();
      if (!(g > 0)) return $("kRG").focus();
      kb.draft.items.push({ name, g, v: kFoods()[name].slice(0, 4) });
      $("kRList").innerHTML = kDraftRows();
      kb.draft.pick = ""; $("kRFind").value = ""; $("kRFound").innerHTML = "";
    }
    else if (a === "ingPick") { kb.draft.pick = v; $("kRFind").value = v; $("kRFound").innerHTML = ""; if (kSizes(v)) $("kRG").value = kSizes(v)[0][1]; }
    else if (a === "ingDel") { kb.draft.items.splice(Number(v), 1); $("kRList").innerHTML = kDraftRows(); }
    else if (a === "recSave") kRecipeSave();
    else if (a === "libAdd") kStore("kN", "");
    else if (a === "libSave") kStore("kE", kb.editFood);
    else if (a === "libEdit") { if (kb.data.recipes[v]) return kRecipe(v); kb.editFood = v; render(); }
    else if (a === "cat") { kb.cat = v; kb.editFood = ""; $("kLibBody").innerHTML = kLibBody(); }
    else if (a === "libCancel") { kb.editFood = ""; render(); }
    else if (a === "libDel") {
      const own = kb.data.foods[v], rec = kb.data.recipes[v], cat = kb.data.cats[v];
      delete kb.data.foods[v]; delete kb.data.recipes[v]; delete kb.data.cats[v]; kClose();
      if (K_BASE[v]) kb.data.hidden.push(v);
      kb.editFood = ""; kSave(); render();
      toast("Блюдо удалено", "Отменить", () => { if (own) kb.data.foods[v] = own; if (rec) kb.data.recipes[v] = rec; if (cat) kb.data.cats[v] = cat; kb.data.hidden = kb.data.hidden.filter((n) => n !== v); kSave(); });
    } else if (a === "saveFood") {
      const name = $("kName").value.trim();
      if (!name) return $("kName").focus();
      if (kFoods()[name] && kb.editing !== name) { flash("Блюдо с таким названием уже есть"); return; }
      kb.data.hidden = (kb.data.hidden || []).filter((n) => n !== name);
      kb.data.foods[name] = [...[0, 1, 2, 3].map((i) => Math.max(0, parseNum($("k" + i).value) || 0)), 0];
      if (kb.editing && kb.editing !== name) delete kb.data.foods[kb.editing];
      if (kb.newCode) { kb.data.codes[name] = kb.newCode; kb.newCode = ""; }
      kSave();
      if (ui.tab === "foods") { kClose(); render(); } else kAmount(name);
    } else if (a === "saveGoal") {
      const d = kRead(), w = parseNum($("kW").value);
      if (!(d.age > 0 && d.h > 0 && w > 0)) return;
      kb.data.goal = d; kb.data.set = true; state.profile.weight = w;
      kSave(); saveState(); kClose(); render();
    }
  });

  // нормы КБЖУ в «Профиль → Параметры» сохраняются сразу
  document.addEventListener("change", (e) => {
    if (!e.target.closest("#pfGoal")) return;
    kPreview();
    const d = kRead(), w = parseNum($("kW").value);
    if (!(d.age > 0 && d.h > 0 && w > 0)) return;
    kb.data.goal = d; kb.data.set = true; state.profile.weight = w;
    kSave(); saveState();
  });

  function render() {
    swapFilters(ui.tab);
    const moving = ui.tab === "workout" && drawnTab === "workout" && !!state.activeWorkout && !ui.oneHand && !still();
    const workoutBefore = moving ? workoutSnapshot() : null;
    const oldHero = document.querySelector("#view .active-workout.running");
    const glow = oldHero ? Number(getComputedStyle(oldHero, "::after").opacity) : 0;
    const flip = (ui.tab === "programs" || ui.tab === "foods") && drawnTab === ui.tab && !still();
    const before = flip ? snapshot() : null;
    drawnTab = ui.tab;
    applyTheme();
    histCache = null;
    if ((ui.tab === "pick" || ui.tab === "workout") && !state.activeWorkout) ui.tab = "home";
    if ((ui.tab === "food" || ui.tab === "foods") && state.settings.kbju === false) ui.tab = "home";
    if (ui.tab !== "food" && ui.tab !== "foods") kClose();
    $("kGear").hidden = ui.tab !== "food";
    renderNav();
    $("title").textContent = TAB_TITLES[ui.tab];
    const view = $("view");
    const one = ui.tab === "workout" && ui.oneHand && !!oneItem();
    document.body.classList.toggle("one-hand", one);
    if (one) { view.innerHTML = renderOne(); mountOne(); }
    else if (ui.tab === "workout") view.innerHTML = renderActive(state.activeWorkout);
    else if (ui.tab === "programs") view.innerHTML = `<button class="btn secondary sm" data-action="goto" data-tab="${parentTab()}" style="margin-bottom:12px">${chev("left")} Назад</button>` + renderPrograms();
    else if (ui.tab === "progress") view.innerHTML = renderProgress();
    else if (ui.tab === "records") view.innerHTML = renderRecords();
    else if (ui.tab === "muscles") view.innerHTML = renderMuscles();
    else if (ui.tab === "insights") view.innerHTML = renderInsights();
    else if (ui.tab === "body") view.innerHTML = renderBodyLog();
    else if (ui.tab === "history") view.innerHTML = renderHistory();
    else if (ui.tab === "session") { view.innerHTML = renderSession(); const d = $("sesDays"), c = d.querySelector('[style*="background"]'); if (c) d.scrollLeft = c.parentElement.offsetLeft - d.clientWidth / 2 + 22; }
    else if (ui.tab === "pick") view.innerHTML = renderPick();
    else if (ui.tab === "profile") view.innerHTML = renderProfile();
    else if (ui.tab === "food") { const x = $("kDays")?.scrollLeft; view.innerHTML = renderFood(); const d = $("kDays"); d.scrollLeft = x ?? (d.querySelector(`[data-v="${kb.day}"]`)?.offsetLeft ?? d.clientWidth / 2) - d.clientWidth / 2; }
    else if (ui.tab === "foods") view.innerHTML = renderFoods();
    else view.innerHTML = renderHome();
    if (ui.tab === "records" && ui.recSearch) $("recSearch")?.dispatchEvent(new Event("input", { bubbles: true }));
    if (before) playChanges(before);
    if (workoutBefore) playWorkout(workoutBefore);
    enhanceSelects(view);
    syncPulse(glow);
    tickTimers();
  }

  const workoutY = () => (ui.scroll.workout && ui.scroll.workout.id === state.activeWorkout?.id ? ui.scroll.workout.y : 0);

  // где пользователь был на странице перед уходом с неё
  const places = {};
  const KEEP = ["search", "muscle", "recSearch", "histDate", "calMonth", "metric", "progEx", "setOpen", "dataOpen"];

  function setTab(tab) {
    const leaving = ui.tab !== tab;
    // выход из вложенной страницы назад к той, откуда вошли
    const place = leaving && !tabsNow().includes(ui.tab) && tab === parentTab() ? places[tab] : null;
    if (leaving && SCREENS.includes(tab)) places[ui.tab] = { y: window.scrollY, state: Object.fromEntries(KEEP.map((k) => [k, ui[k]])) };
    if (tab !== "profile") ui.setOpen = ui.dataOpen = false;
    if (!SCREENS.includes(tab)) return;
    stopBarcodeCamera();
    const changed = ui.tab !== tab;
    if (changed && ui.tab === "workout" && !ui.oneHand && state.activeWorkout) ui.scroll.workout = { id: state.activeWorkout.id, y: window.scrollY };
    if (changed) { ui.oneHand = false; ui.oneId = null; }
    if (changed) Object.assign(ui, { metric: "score", progEx: null });
    swapFilters(tab);
    if (place) Object.assign(ui, place.state);
    ui.tab = tab;
    try { history.replaceState(null, "", "#" + tab); } catch (_) { /* ignore */ }
    render();
    if (changed) { const v = $("view"); v.classList.remove("view-enter"); void v.offsetWidth; v.classList.add("view-enter"); }
    window.scrollTo(0, place ? place.y : tab === "workout" ? workoutY() : 0);
  }

  function tickTimers() {
    const aw = state.activeWorkout;
    if (!aw) return;
    for (const id of ["workoutTimer", "homeWorkoutTimer"]) if ($(id)) $(id).textContent = clock(elapsedSec(aw));
  }
  setInterval(tickTimers, 1000);

  /* Тактильный отклик. iPhone: вибрирует только настоящее касание системного тумблера,
     поэтому поверх кнопки кладётся невидимый switch. Android: navigator.vibrate. */
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const hapOn = () => state.settings.haptics !== false;
  let ghost = null;
  // отклик без касания кнопки (свайп, барабан): на iPhone срабатывает только до iOS 26.4
  function buzz() {
    if (!hapOn()) return;
    if (!IOS) { try { navigator.vibrate?.(10); } catch (_) {} return; }
    if (!ghost) {
      ghost = document.createElement("label");
      ghost.style.display = "none";
      ghost.innerHTML = '<input type="checkbox" switch>';
      document.body.appendChild(ghost);
    }
    ghost.click();
  }
  const HAP = '#nav button[data-tab], .oh-sw, .oh-nav, .oh-wheel > .sel, .k-plus, .k-chip, .seg button, #modal button, [data-ok], [data-back], ' + ["one-step", "one-undo", "repeat", "repeat-prev", "add-set", "add-draft", "del-set", "start", "pause", "finish", "collapse", "ses-open", "ses-day", "cal-day"].map((a) => `[data-action="${a}"]`).join();
  if (IOS) {
    const arm = () => !hapOn() ? document.querySelectorAll(".hx").forEach((x) => x.remove()) : document.querySelectorAll(HAP).forEach((el) => {
      if (el.querySelector(":scope > .hx")) return;
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.insertAdjacentHTML("beforeend", '<label class="hx" aria-hidden="true"><input type="checkbox" switch tabindex="-1"></label>');
    });
    // клик по label гасим: до кнопки доходит один клик — от самого тумблера
    window.addEventListener("click", (e) => { if (e.target.classList?.contains("hx")) e.stopPropagation(); }, true);
    for (const t of ["input", "change"]) window.addEventListener(t, (e) => { if (e.target.closest?.(".hx")) e.stopPropagation(); }, true);
    let armFrame = 0; // не чаще одного обхода за кадр
    new MutationObserver(() => { armFrame ||= requestAnimationFrame(() => { armFrame = 0; arm(); }); }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    arm();
  } else document.addEventListener("click", (e) => { if (hapOn() && e.target.closest?.(HAP)) try { navigator.vibrate?.(10); } catch (_) {} }, true);

  /* ------------------------------ События ------------------------------ */

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".gt-sel, .share-details")) closeAllSelects();
    const nav = e.target.closest("#nav button[data-tab]");
    if (nav) { setTab(nav.dataset.tab); return; }

    const mEl = e.target.closest("[data-muscle], [data-muscle-pick]");
    if (mEl) {
      const picked = mEl.dataset.muscle || mEl.dataset.musclePick;
      const prevIdx = GROUPS.indexOf(ui.selMuscle);
      ui.selMuscle = ui.selMuscle === picked ? null : picked;
      const mb = $("muscleBody"), list = $("view").querySelector(".m-list");
      if (mb && list) {
        const idx = GROUPS.indexOf(ui.selMuscle);
        mb.querySelectorAll("[data-ring]").forEach((r) => r.classList.toggle("sel", r.dataset.ring === ui.selMuscle));
        list.querySelectorAll("[data-muscle-pick]").forEach((r) => r.classList.toggle("active", r.dataset.musclePick === ui.selMuscle));
        // подсветка скользит между строками; при первом выборе появляется сразу на месте
        list.classList.toggle("no-slide", prevIdx < 0);
        if (idx >= 0) list.style.setProperty("--i", idx);
        void list.offsetWidth;
        list.classList.toggle("has-sel", idx >= 0);
        swapMuscleDetail(muscleRecoveryData(), ui.selMuscle, idx >= 0 && prevIdx >= 0 && idx < prevIdx ? -1 : 1);
      } else { render(); }
      return;
    }
    const el = e.target.closest("[data-action]");
    if (!el || el.id === "toastBtn") return;
    const a = el.dataset.action;
    const i = Number(el.dataset.i);
    const j = Number(el.dataset.j);
    const id = el.dataset.id;
    

    switch (a) {
      case "goto":
        if (el.dataset.tab === "history") ui.from = ui.tab;
        if (el.dataset.tab !== ui.tab && !tabsNow().includes(el.dataset.tab)) ui.back[el.dataset.tab] = ui.tab;
        setTab(el.dataset.tab);
        break;
      case "start": startWorkout(id || null); break;
      case "one": toggleOne(); break;
      case "one-save": oneSave(); break;
      case "one-undo": { const it = oneItem(); deleteSet(state.activeWorkout.items.indexOf(it), it.sets.length - 1); break; }
      case "one-nav": oneGo(Number(el.dataset.d)); break;
      case "one-cfg": ui.oneCfg = !ui.oneCfg; render(); break;
      case "one-cfg-set": state.settings[el.dataset.k] = Number(el.dataset.d); saveState(); render(); break;
      case "one-step": {
        const k = el.dataset.k, w = $("view").querySelector(`[data-wheel="${k}"]`);
        const v = Math.max(0, +(ui.one[k] + Number(el.dataset.d)).toFixed(2));
        // дробного значения в барабане с ходом 1 кг нет — перестраиваем ряд
        if (k === "w" && !w.querySelector(`[data-v="${v}"]`)) w.innerHTML = wheelRows(k, wheelVals(v, 1, 300));
        if (w.querySelector(`[data-v="${v}"]`)) { wheelSet(w, v); w.gtMark(); }
        break;
      }
      case "add-set": addSet(i, Number(el.dataset.k)); break;
      case "add-round": [i, Number(el.dataset.j)].forEach((n) => (state.activeWorkout.items[n].draftSets ||= []).push({ w: "", r: "" })); saveState(); render(); break;
      case "add-draft": state.activeWorkout.items[i].draftSets.push({ w: "", r: "" }); saveState(); render(); break;
      case "del-draft": {
        const row = state.activeWorkout.items[i].draftSets[Number(el.dataset.k)];
        if (!row.w && !row.r) { // пустую строку крестик убирает совсем
          const it = state.activeWorkout.items[i];
          if (it.sets.length + it.draftSets.length > 1) { it.draftSets.splice(Number(el.dataset.k), 1); saveState(); render(); }
          break;
        }
        const old = { ...row };
        row.w = ""; row.r = "";
        saveState(); render();
        toast("Строка очищена", "Отменить", () => Object.assign(row, old));
        break;
      }
      case "pause": {
        const aw = state.activeWorkout;
        if (aw.pausedAt) { aw.pausedTotal = (aw.pausedTotal || 0) + Date.now() - aw.pausedAt; aw.pausedAt = null; }
        else aw.pausedAt = Date.now();
        saveState(); render();
        break;
      }
      case "collapse": {
        const wrap = el.parentElement.querySelector(".collapse-wrap");
        const open = wrap.classList.toggle("open");
        el.classList.toggle("open", open);
        if (el.closest("[data-picker]") && !state.activeWorkout) ui.progOpen = open;
        if (el.dataset.set) ui.setOpen = open;
        if (el.dataset.data) ui.dataOpen = open;
        if (el.dataset.param) ui.paramOpen = open;
        if (el.dataset.progs) { try { localStorage.setItem("gymtrack-programs-open", open ? "1" : "0"); } catch (_) {} }
        if (el.dataset.goals) { ui.goalsOpen = open; }
        if (el.dataset.tips) ui.tipsOpen = open;
        break;
      }
      case "an-p": ui.anP = Number(el.dataset.mode); render(); break;
      case "an-t": ui.anT = Number(el.dataset.mode); render(); break;
      case "all-goals": ui.goalsOpen = true; setTab("progress"); break;
      case "muscle-mode": setSegMode(el.closest(".seg"), el.dataset.mode); break;
      case "muscle-side": setSegMode(el.closest(".seg"), el.dataset.mode || el.dataset.side); break;
      case "body-type": setSegMode(el.closest(".seg"), el.dataset.mode || el.dataset.type); break;
      case "body-add": {
        const type = BODY_METRICS[ui.bodyType] ? ui.bodyType : "weight";
        const val = parseNum($("blVal")?.value);
        const date = $("blDate")?.value || todayISO();
        if (!(val > 0)) { flash("Укажите значение больше нуля"); return; }
        (state.bodyLog ||= []).push({ id: uid("b"), date, type, value: val });
        if (type === "weight") syncWeight();
        const ok = saveState(); render(); if (ok) flash("Замер сохранён");
        break;
      }
      case "body-del": {
        const idx = (state.bodyLog || []).findIndex((b) => b.id === id);
        if (idx < 0) return;
        const [removed] = state.bodyLog.splice(idx, 1);
        syncWeight(); saveState(); render();
        toast("Замер удалён", "Отменить", () => { state.bodyLog.splice(idx, 0, removed); syncWeight(); });
        break;
      }
      case "cal-nav": ui.calMonth = el.dataset.month; ui.histDate = ""; render(); break;
      case "ex-mode":
      case "metric": setSegMode(el.closest(".seg"), el.dataset.mode); break;
      case "cal-day": ui.histDate = ui.histDate === el.dataset.date ? "" : el.dataset.date; ui.calMonth = el.dataset.date.slice(0, 7); render(); break;
      case "clear-date": ui.histDate = ""; render(); break;
      case "next-ex": {
const l = state.activeWorkout.items, n = nextEx(i);
if (n < 0 || ui.switching) break;
ui.switching = true;
const cur = l[i], next = l[n], wait = still() ? 0 : 360;
const toggle = (it) => document.querySelector(`#view [data-key="ex-${CSS.escape(String(it.exId))}"] [data-action="fold"]`)?.click();
if (!cur.collapsed) toggle(cur);
setTimeout(() => {
if (next.collapsed) toggle(next);
setTimeout(() => { ui.switching = false; window.scrollBy({ top: 120, behavior: still() ? "auto" : "smooth" }); }, wait);
}, wait);
break;
}
case "fold": {
        const it = state.activeWorkout.items[i];
        it.collapsed = !it.collapsed;
        saveState();
        render();
        break;
      }
      case "del-set": deleteSet(i, j); break;
      case "remove-item": removeItem(i); break;
      case "finish":
        // короткая пауза, чтобы было видно нажатие
        if (el.dataset.busy) return;
        el.dataset.busy = "1";
        el.classList.add("pressed");
        setTimeout(() => {
          finishWorkout();
          el.classList.remove("pressed");
          delete el.dataset.busy;
        }, still() ? 0 : 140);
        break;
      case "repeat-prev":
      case "repeat": {
        const it = state.activeWorkout.items[i];
        const past = el.dataset.action === "repeat-prev" ? lastSession(it.exId)?.sets : null;
        const src = past ? past[Math.min(it.sets.length, past.length - 1)] : lastSet(it); // тот же по счёту подход, что в прошлый раз
        if (!src) return;
        const rows = (state.activeWorkout.items[i].draftSets ||= []);
        rows.splice(0, rows[0] && !rows[0].w && !rows[0].r ? 1 : 0, { w: String(src.weight || ""), r: String(src.sec || src.reps) });
        if (ui.oneHand) ui.one = null;
        const before = it.sets.length;
        addSet(i, 0);

        break;
      }
      case "cancel-workout": cancelWorkout(); break;
      case "add-to-workout": addExerciseToWorkout(id); break;

      case "prog-create": {
        const input = $("newProgName");
        const name = input.value.trim();
        if (!name) { flash("Введите название программы"); return; }
        const p = { id: uid("p"), name, exercises: [] };
        state.programs.push(p);
        ui.editProg = p.id;
        saveState();
        render();
        break;
      }
      case "prog-edit": ui.editProg = id; render(); break;
      case "prog-done": {
        const p = state.programs.find((x) => x.id === ui.editProg);
        const input = $("progName");
        if (p && input && input.value.trim()) p.name = input.value.trim();
        ui.editProg = null;
        saveState();
        render();
        break;
      }
      case "prog-delete": {
        const idx = state.programs.findIndex((p) => p.id === id);
        if (idx < 0) return;
        const [removed] = state.programs.splice(idx, 1);
        saveState();
        render();
        toast("Программа удалена", "Отменить", () => state.programs.splice(idx, 0, removed));
        break;
      }
      case "prog-add-ex": {
        const p = state.programs.find((x) => x.id === ui.editProg);
        if (p && !p.exercises.includes(id)) p.exercises.push(id);
        saveState();
        render();
        break;
      }
      case "prog-del-ex": {
        const p = state.programs.find((x) => x.id === ui.editProg);
        if (!p) return;
        const k = p.exercises.indexOf(id);
        if (k < 0) return;
        p.exercises.splice(k, 1);
        saveState();
        render();
        toast("Убрано из программы", "Отменить", () => p.exercises.splice(k, 0, id));
        break;
      }
      case "prog-move": {
        const p = state.programs.find((x) => x.id === ui.editProg);
        if (!p) return;
        const k = p.exercises.indexOf(id);
        const to = k + Number(el.dataset.dir);
        if (k < 0 || to < 0 || to >= p.exercises.length) return;
        [p.exercises[k], p.exercises[to]] = [p.exercises[to], p.exercises[k]];
        saveState();
        render();
        break;
      }
      case "ex-edit": ui.editEx = id; render(); break;
      case "ex-cancel": ui.editEx = null; render(); break;
      case "share-toggle": {
        const d = e.target.closest(".share-details");
        if (!d) break;
        const willOpen = !d.classList.contains("open");
        closeAllSelects(d);
        d.classList.toggle("open", willOpen);
        const h = d.querySelector(".share-head");
        if (h) h.setAttribute("aria-expanded", String(willOpen));
        break;
      }
      case "shares-clear": {
        const d = e.target.closest(".share-details");
        if (!d) break;
        d.querySelectorAll("[data-share]").forEach((el) => { el.value = ""; el.closest(".share-row")?.classList.remove("active"); });
        updateShareSummary(d);
        break;
      }
      case "ex-save": {
        const ex = exById(id);
        if (!ex) return;
        const name = $("edName").value.trim();
        const coeff = parseNum($("edCoeff").value);
        if (!name) { flash("Введите название упражнения"); return; }
        if (state.exercises.some((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase())) { flash("Такое упражнение уже есть"); return; }
        if (!(coeff > 0)) { flash("Коэффициент должен быть больше нуля"); return; }
        const shares = readShares(e.target.closest(".ex-item") || document);
        if (!shares.length || shareKey(shares) === shareKey(defShares(name))) delete ex.shares;
        else ex.shares = shares;
        ex.name = name;
        ex.muscle = $("edMuscle").value;
        ex.tags = $("edTags").value.replace(/#/g, "").trim();
        ex.type = $("edType").value;
        ex.coeff = coeff;
        // обновляем упражнение в текущей тренировке (уже введённые подходы не меняются)
        if (state.activeWorkout) {
          state.activeWorkout.items.filter((it) => it.exId === id).forEach((it) => {
            it.name = ex.name; it.muscle = ex.muscle; it.type = ex.type; it.coeff = ex.coeff;
          });
        }
        ui.editEx = null;
        saveState();
        render();
        flash("Упражнение сохранено");
        break;
      }
      case "ex-delete": {
        const idx = state.exercises.findIndex((x) => x.id === id);
        if (idx < 0) return;
        const [removed] = state.exercises.splice(idx, 1);
        const inProgs = [];
        state.programs.forEach((pr) => {
          const k = pr.exercises.indexOf(id);
          if (k >= 0) { pr.exercises.splice(k, 1); inProgs.push([pr, k]); }
        });
        ui.editEx = null;
        saveState();
        render();
        toast("Упражнение удалено", "Отменить", () => {
          state.exercises.splice(idx, 0, removed);
          inProgs.forEach(([pr, k]) => pr.exercises.splice(k, 0, id));
        });
        break;
      }
      case "add-custom-ex": {
        const name = $("newExName").value.trim();
        if (!name) { flash("Введите название упражнения"); return; }
        if (state.exercises.some((x) => x.name.toLowerCase() === name.toLowerCase())) { flash("Такое упражнение уже есть"); return; }
        const type = $("newExType").value;
        const raw = parseNum($("newExCoeff").value);
        const coeff = raw > 0 ? raw : inferCoeff(name, type);
        const newShares = readShares(e.target.closest(".new-box") || document);
        const created = { id: uid("ex"), name, muscle: $("newExMuscle").value, type, coeff };
        if (newShares.length && shareKey(newShares) !== shareKey(defShares(name))) created.shares = newShares;
        state.exercises.push(created);
        // если сейчас редактируется программа — сразу добавляем упражнение в неё
        const targetProg = ui.editProg && state.programs.find((x) => x.id === ui.editProg);
        if (targetProg) targetProg.exercises.push(created.id);
        saveState();
        render();
        flash(targetProg ? "Упражнение добавлено в программу" : "Упражнение добавлено");
        break;
      }

      case "hist-edit": ui.draft = JSON.parse(JSON.stringify(state.history.find((h) => h.id === id))); render(); break;
      case "hist-cancel": ui.draft = null; render(); break;
      case "hist-save": saveHistory(); break;
      case "hist-del-set": ui.draft.items[i].sets.splice(j, 1); render(); break;
      case "hist-add-set": {
        const it = ui.draft.items[i], sets = it.sets, last = sets[sets.length - 1], type = typeOf(it);
        sets.push(last ? { ...last, pr: false } : { weight: 0, reps: type === "time" ? 0 : 1, ...(type === "time" ? { sec: 1 } : {}), coeff: it.coeff, bw: type === "bodyweight" ? Number(state.profile.weight) || 0 : 0 });
        render();
        break;
      }
      case "ses-open": ui.sesDay = state.history.find((h) => h.id === id)?.date; ui.draft = null; ui.back.session = "history"; setTab("session"); break;
      case "ses-day": ui.sesDay = el.dataset.date; ui.draft = null; render(); break;
      case "ses-back": setTab("history"); break;
      case "del-hist": {
        const idx = state.history.findIndex((h) => h.id === id);
        if (idx < 0) return;
        const [removed] = state.history.splice(idx, 1);
        ui.openHist = null;
        saveState();
        render();
        toast("Тренировка удалена", "Отменить", () => state.history.splice(idx, 0, removed));
        break;
      }

      case "goal-new":
        if (state.goals.length >= MAX_GOALS) { flash("Максимум целей: " + MAX_GOALS); return; }
        showGoalForm("new");
        break;
      case "goal-edit": showGoalForm(id); break;
      case "goal-cancel": hideGoalForm(() => { ui.editGoal = null; ui.goalForm = null; render(); }); break;
      case "goal-save": hideGoalForm(saveGoal); break;
      case "goal-delete": hideGoalForm(() => {
        const idx = state.goals.findIndex((g) => g.id === id);
        if (idx < 0) return;
        const [removed] = state.goals.splice(idx, 1);
        ui.editGoal = null;
        ui.goalForm = null;
        saveState();
        render();
        toast("Цель удалена", "Отменить", () => state.goals.splice(idx, 0, removed));
      }, true); break;

      case "export": exportBackup(); break;
      case "import": $("importFile").click(); break;
      case "reset": resetStorage(); break;
      case "restore": restoreCheckpoint(); break;
      case "fresh":
        ask("Стереть тренировки, программы, замеры и настройки и начать с чистого дневника? Дневник КБЖУ сохранится. Отменить это нельзя.", "Стереть", () => {
          locked = false;
          state = defaultState();
          $("errorBanner").innerHTML = "";
          saveState();
          render();
        });
        break;
    }
  });

  let draftTimer = 0;
  window.addEventListener("pagehide", () => { stopBarcodeCamera(); if (draftTimer) { clearTimeout(draftTimer); saveState(); } });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    if (draftTimer) { clearTimeout(draftTimer); draftTimer = 0; saveState(); } // не терять только что введённое
    const msg = qrScanner && $("kScanMsg");
    stopBarcodeCamera();
    if (msg) msg.textContent = "Камера выключена. Нажмите «Очистить / новый».";
  });

  // Ввод: черновики подхода, поиск, фильтры, профиль
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.draft) {
      const i = Number(t.dataset.i);
      const it = state.activeWorkout && state.activeWorkout.items[i];
      if (!it) return;
      const row = it.draftSets?.[Number(t.dataset.k)];
      if (row) row[t.dataset.draft] = t.value;
      clearTimeout(draftTimer);
      draftTimer = setTimeout(() => { draftTimer = 0; saveState(); }, 300);
      return;
    }
    if (t.dataset && t.dataset.gf && t.tagName !== "SELECT") {
      if (ui.goalForm) ui.goalForm[t.dataset.gf] = t.value;
      return;
    }
    if (t.dataset && t.dataset.hs && ui.draft) {
      if (t.dataset.hs === "date") ui.draft.date = t.value;
      else {
        const [i, j, key] = t.dataset.hs.split(",");
        ui.draft.items[i].sets[j][key] = key === "reps" || key === "sec" ? Math.floor(parseNum(t.value)) : parseNum(t.value);
      }
      return;
    }
    if (t.id === "recSearch") {
      ui.recSearch = t.value;
      document.querySelectorAll("[data-rec]").forEach((c) => { c.hidden = !pvFind([{ name: c.dataset.rec }], t.value).length; });
      return;
    }
    if (t.id === "pickSearch") {
      ui.search = t.value;
      $("pickList").innerHTML = pickItems();
      return;
    }
    if (t.dataset && t.dataset.share) {
      const v = Math.max(0, Math.min(100, Number(String(t.value || "").replace(",", ".")) || 0));
      t.closest(".share-row")?.classList.toggle("active", v > 0);
      updateShareSummary(t.closest(".share-details"));
      return;
    }
    if (t.id === "libSearch") {
      ui.search = t.value;
      animateChanges(() => { $("libList").innerHTML = libraryItems(); });
      $("libCount").textContent = filteredExercises().length;
    }
  });

  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset && t.dataset.draft) {
      saveState();
      const i = Number(t.dataset.i), k = Number(t.dataset.k), it = state.activeWorkout?.items[i];
      if (t.dataset.draft !== "r" || !t.value || !it || it.ss || state.activeWorkout.items.some((v) => v.ss === it.exId)) return;
      const row = it.draftSets?.[k];
      setTimeout(() => {
        const n = it.draftSets?.indexOf(row), a = document.activeElement;
        if (!row || n < 0 || (a?.dataset?.draft && Number(a.dataset.i) === i && Number(a.dataset.k) === n)) return;
        const g = goalSets(it)[it.sets.length + n];
        if (!row.w && g?.w) row.w = String(g.w);
        if (parseNum(row.r) > 0 && (typeOf(it) !== "weight" || parseNum(row.w) > 0)) addSet(i, n);
      }, 250);
      return;
    }
    if (t.id === "histDate") { ui.histDate = t.value; render(); return; }
    if (t.dataset && t.dataset.setting) {
      state.settings[t.dataset.setting] = t.type === "checkbox" ? t.checked : t.value;
      const isKbju = t.dataset.setting === "kbju";
      if (isKbju && !t.checked) state.settings.water = false;
      const wasChecked = document.querySelector('[data-setting="water"]')?.checked;
      saveState();
      render();
      const row = document.querySelector(".water-row");
      if (isKbju && row && !still()) {
        const box = row.querySelector("input"), now = box.checked;
        row.classList.toggle("closed", t.checked);
        box.checked = wasChecked;
        void row.offsetHeight;
        row.classList.toggle("closed", !t.checked);
        box.checked = now;
      }
      return;
    }
    if (t.dataset && t.dataset.gf) {
      const f = ui.goalForm;
      if (!f) return;
      if (t.dataset.gf === "type") {
        const oldMeta = GOAL_TYPES[f.type];
        const old = f.type;
        const next = t.value;
        const newMeta = GOAL_TYPES[next];
        if (!String(f.title).trim() || f.title === oldMeta.title) f.title = newMeta.title;
        if (!parseNum(f.target) || parseNum(f.target) === oldMeta.target) f.target = newMeta.target;
        if (next === "bodyweight" && old !== "bodyweight") f.start = Number(state.profile.weight) || 80;
        if (next !== "bodyweight" && next !== "custom") f.start = 0;
        if (next === "custom" && old === "bodyweight") f.start = 0;
        f.unit = next === "custom" ? (old === "custom" ? f.unit : "") : newMeta.unit;
        f.type = next;
        render();
      } else if (t.dataset.gf === "exId") {
        f.exId = t.value;
      }
      return;
    }
    if (t.dataset && t.dataset.goalcur) {
      const g = state.goals.find((x) => x.id === t.dataset.goalcur);
      if (g) { g.current = parseNum(t.value); saveState(); render(); }
      return;
    }
    if (t.id === "progName") {
      const pr = state.programs.find((x) => x.id === ui.editProg);
      if (pr && t.value.trim()) { pr.name = t.value.trim(); saveState(); }
      return;
    }
    if (t.id === "pickMuscle") {
      ui.muscle = t.value;
      $("pickList").innerHTML = pickItems();
    } else if (t.id === "libMuscle") {
      ui.muscle = t.value;
      animateChanges(() => { $("libList").innerHTML = libraryItems(); });
      $("libCount").textContent = filteredExercises().length;
    } else if (t.id === "progEx") {
      ui.progEx = t.value;
    const timeNow = exById(ui.progEx)?.type === "time", card = t.closest(".card");
    if (timeNow === !card.querySelector(".seg")) t.addEventListener("blur", () => render(), { once: true });
    $("exTrend").innerHTML = exTrend();
      if (!still()) drawCharts($("progEx").closest(".card"));
    } else if (t.id === "importFile") {
      if (t.files && t.files[0]) importBackup(t.files[0]);
      t.value = "";
    } else if (t.dataset && t.dataset.profile) {
      const v = parseNum(t.value);
      if (t.dataset.profile === "weight") {
        if (!(v >= 30 && v <= 300)) { t.value = state.profile.weight; flash("Проверьте вес"); return; }
        state.profile.weight = v;
      }
      saveState();
    }
  });

  document.addEventListener("focusin", (e) => {
    const t = e.target;
    if (!t.matches('input[inputmode="decimal"], input[inputmode="numeric"]') || t.type === "number") return;
    setTimeout(() => { if (t.isConnected && document.activeElement === t) t.setSelectionRange(t.value.length, t.value.length); }, 50);
  });

  document.addEventListener("pointerdown", (e) => {
    const handle = e.target.closest && e.target.closest("[data-drag]");
    if (handle) startGoalDrag(e, handle);
  });

  // Для доступности: стрелки вверх/вниз на значке ≡ двигают цель
  document.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    const handle = e.target.closest && e.target.closest("[data-drag]");
    if (!handle) return;
    e.preventDefault();
    const id = handle.closest(".goal-row").dataset.id;
    const k = state.goals.findIndex((g) => g.id === id);
    const n = k + (e.key === "ArrowUp" ? -1 : 1);
    if (k < 0 || n < 0 || n >= state.goals.length) return;
    const [g] = state.goals.splice(k, 1);
    state.goals.splice(n, 0, g);
    saveState();
    render();
    const again = document.querySelector(`.goal-row[data-id="${CSS.escape(id)}"] [data-drag]`);
    if (again) again.focus();
  });

  // Enter в поле подхода — добавить подход
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.dataset && e.target.dataset.draft) {
      e.preventDefault();
      const t = e.target;
      const reps = t.dataset.draft === "w" && t.parentElement.querySelector('[data-draft="r"]');
      if (reps && !reps.value.trim()) reps.focus();
      else addSet(Number(t.dataset.i), Number(t.dataset.k));
    }
  });

  // Автозачёт, когда фокус ушёл из полей подходов (пока вводят следующую строку, экран не перерисовывается)
  document.addEventListener("focusout", (e) => {
    const t = e.target;
    if (!t.dataset || !t.dataset.draft) return;
    setTimeout(() => {
      if (t.isConnected && !document.activeElement?.dataset?.draft) creditDrafts();
    }, 250);
  });

  // Диаграммы: касание или ведение пальцем показывает ближайшую точку
  function showTip(e) {
    const svg = e.target.closest && e.target.closest("svg.chart");
    document.querySelectorAll("svg.chart .tip").forEach((t) => { if (t.parentNode !== svg) t.remove(); });
    if (!svg) { document.querySelectorAll("svg.chart .dot.on").forEach((d) => d.classList.remove("on")); return; }
    const box = svg.getBoundingClientRect(), W = svg.viewBox.baseVal.width, x = ((e.clientX - box.left) / box.width) * W;
    const dots = [...svg.querySelectorAll(".dot")];
    if (!dots.length) return;
    const dist = (d) => Math.abs(d.cx.baseVal.value - x);
    const dot = dots.reduce((a, d) => (dist(d) < dist(a) ? d : a));
    dots.forEach((d) => d.classList.toggle("on", d === dot));
    let tip = svg.querySelector(".tip");
    if (!tip) {
      tip = document.createElementNS("http://www.w3.org/2000/svg", "g");
      tip.setAttribute("class", "tip");
      tip.innerHTML = `<rect height="20" rx="6"/><text y="14" text-anchor="middle"></text>`;
      svg.appendChild(tip);
    }
    const [rect, text] = tip.children;
    text.textContent = dot.dataset.tip;
    const w = text.getComputedTextLength() + 14;
    rect.setAttribute("width", w);
    rect.setAttribute("x", -w / 2);
    const cx = Math.min(W - w / 2 - 1, Math.max(w / 2 + 1, dot.cx.baseVal.value));
    const cy = dot.cy.baseVal.value;
    tip.setAttribute("transform", `translate(${cx},${cy > 34 ? cy - 30 : cy + 10})`);
  }
  document.addEventListener("pointerdown", showTip);
  document.addEventListener("pointermove", (e) => { if (e.target.closest?.("svg.chart")) showTip(e); });

  document.addEventListener("click", (e) => {
    const x = e.target.closest && e.target.closest(".search-x");
    if (!x) return;
    const input = x.previousElementSibling;
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.blur();
  });

  // нажатие на строку поиска очищает прежний запрос
  document.addEventListener("click", (e) => {
    const t = e.target;
    if (!t.matches?.(".search-box input") || !t.value) return;
    t.value = "";
    t.dispatchEvent(new Event("input", { bubbles: true }));
  });

  // Enter в остальных полях закрывает клавиатуру
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.defaultPrevented || e.target.tagName !== "INPUT") return;
    e.preventDefault();
    e.target.blur();
  });

  // Свайп: расстояние 60px или быстрый взмах; прокрутка и системный жест «назад» не считаются
  let swipe = null;
  // свайпы по разделам с переключателем (диаграммы, продукты / рецепты / мои приёмы)
  let segSwipe = null;
  const SEG = '.seg:not([data-seg="muscle"]):not([data-seg="mmode"])';
  const segFor = (node) => {
    for (let n = node; n && n !== document.body && n.id !== "view" && n.id !== "app"; n = n.parentElement) {
      const seg = n.querySelector(SEG);
      if (seg) return seg;
    }
    return $("view").contains(node) ? $("view").querySelector('.seg[data-seg="lib"]') : null;
  };
  document.addEventListener("touchstart", (e) => {
    const p = e.touches[0];
    const blocked = e.touches.length > 1 || p.clientX < 24 || p.clientX > window.innerWidth - 24 ||
      e.target.closest("input, select, textarea, .seg, .k-days, [data-drag], [data-cal], .grip, .toast, #muscleBody, #nav");
    const seg = blocked ? null : segFor(e.target);
    segSwipe = seg ? { seg, x: p.clientX, y: p.clientY, t: e.timeStamp, chart: !!e.target.closest("svg.chart") } : null;
  }, { passive: true, capture: true });
  document.addEventListener("touchcancel", () => { segSwipe = null; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    const g = segSwipe;
    segSwipe = null;
    if (!g) return;
    const dx = e.changedTouches[0].clientX - g.x, dy = e.changedTouches[0].clientY - g.y, time = e.timeStamp - g.t;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (g.chart && time > 300) return; // медленное ведение по графику показывает значения
    const buttons = [...g.seg.querySelectorAll("button")];
    const next = buttons[buttons.findIndex((b) => b.getAttribute("aria-pressed") === "true") + (dx < 0 ? 1 : -1)];
    if (!next) return; // на крайней вкладке свайп переключает страницу, как раньше
    swipe = null;
    setSegMode(g.seg, next.dataset.mode || next.dataset.side || next.dataset.type);
  }, { passive: true, capture: true });

  function oneGo(d) {
    const l = state.activeWorkout.items, next = l[l.indexOf(oneItem()) + d];
    if (!next) return;
    const cards = () => [...$("view").querySelectorAll(".oh > .oh-glass")];
    const before = cards().map((c) => c.getBoundingClientRect().height);
    ui.oneId = next.exId; ui.one = null; render();
    if (still()) return;
    const opts = { duration: 420, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
    cards().forEach((c, i) => {
      c.animate([{ height: before[i] + "px", overflow: "hidden" }, { height: c.getBoundingClientRect().height + "px", overflow: "hidden" }], opts);
      [...c.children].forEach((x) => x.animate([{ opacity: 0, transform: `translateX(${18 * d}px)` }, { opacity: 1, transform: "none" }], opts));
    });
  }

  // свайп по верхнему блоку листает упражнения, свайп вправо вне его — выход из режима «в одной руке»
  let oneSwipe = null;
  document.addEventListener("touchstart", (e) => {
    const p = e.touches[0];
    oneSwipe = ui.oneHand && e.touches.length === 1 && !e.target.closest(".toast, .sum, #kModal") ? { x: p.clientX, y: p.clientY, head: !!e.target.closest(".oh-head") } : null;
  }, { passive: true });
  document.addEventListener("touchcancel", () => { oneSwipe = null; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    const g = oneSwipe;
    oneSwipe = null;
    if (!g || !ui.oneHand) return;
    const dx = e.changedTouches[0].clientX - g.x, dy = e.changedTouches[0].clientY - g.y;
    if (g.head) { if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { buzz(); oneGo(dx < 0 ? 1 : -1); } return; }
    if (dx > 60 && dx > Math.abs(dy) * 1.8) { buzz(); toggleOne(); }
  }, { passive: true });

  // выход из сканера свайпом: вправо — назад, вниз — закрыть
  let scanSwipe = null;
  document.addEventListener("touchstart", (e) => {
    const m = $("kModal"), p = e.touches[0];
    scanSwipe = e.touches.length === 1 && !m.hidden && m.contains(e.target) && m.querySelector(".scan-box") && !e.target.closest("input, button")
      ? { x: p.clientX, y: p.clientY, top: m.scrollTop + m.firstElementChild.scrollTop } : null;
  }, { passive: true, capture: true });
  document.addEventListener("touchcancel", () => { scanSwipe = null; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    const g = scanSwipe;
    scanSwipe = null;
    if (!g) return;
    const dx = e.changedTouches[0].clientX - g.x, dy = e.changedTouches[0].clientY - g.y;
    const right = dx > 60 && dx > Math.abs(dy) * 1.5;
    const down = g.top <= 0 && dy > 90 && dy > Math.abs(dx) * 1.5;
    if (!right && !down) return;
    swipe = null;
    const back = $("kModal").querySelector(".k-back");
    if (right && kb.scanFromPicker) kPicker(); else if (right && back) back.click(); else kClose();
  }, { passive: true, capture: true });

  document.addEventListener("click", (e) => {
    const s = e.target.closest("summary"), d = s?.parentElement;
    if (!d?.open || still()) return;
    e.preventDefault();
    if (d.dataset.closing) return;
    d.dataset.closing = "1";
    const a = d.animate([{ height: d.offsetHeight + "px", overflow: "hidden" }, { height: s.offsetHeight + "px", paddingTop: 0, paddingBottom: 0, borderColor: "transparent", overflow: "hidden" }], { duration: 300, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
    a.onfinish = () => { d.open = false; delete d.dataset.closing; a.cancel(); };
  });

  // нажатие на карточку упражнения открывает и закрывает подходы
  let typing = false;
  document.addEventListener("pointerdown", () => { typing = !!document.activeElement?.matches("input, textarea, select"); }, true);
  document.addEventListener("click", (e) => {
    const card = e.target.closest('#view .card[data-key^="ex-"]');
    if (!card || typing || e.target.closest("button, input, select, textarea, label, a, summary, [data-action], .set-row-edit")) return;
    card.querySelector('[data-action="fold"]')?.click();
  });

  $("app").addEventListener("touchstart", (e) => {
    const p = e.touches[0];
    const blocked = e.touches.length > 1 || p.clientX < 24 || p.clientX > window.innerWidth - 24 ||
      e.target.closest("input, select, textarea, svg, .seg, .k-days, [data-drag], [data-cal], .oh, .toast, body.one-hand");
    swipe = blocked ? null : { x: p.clientX, y: p.clientY, t: e.timeStamp, scroll: window.scrollY };
  }, { passive: true });
  $("app").addEventListener("touchcancel", () => { swipe = null; }, { passive: true });
  $("app").addEventListener("touchend", (e) => {
    const g = swipe;
    swipe = null;
    if (!g || Math.abs(window.scrollY - g.scroll) > 10) return;
    const dx = e.changedTouches[0].clientX - g.x;
    const dy = e.changedTouches[0].clientY - g.y;
    const fast = Math.abs(dx) > 30 && Math.abs(dx) / Math.max(1, e.timeStamp - g.t) > 0.4;
    if ((Math.abs(dx) < 60 && !fast) || Math.abs(dx) < Math.abs(dy) * 1.8) return;
    const TABS = tabsNow();
    if (!TABS.includes(ui.tab)) { if (dx > 0) { buzz(); setTab(parentTab()); } return; }
    const next = TABS[TABS.indexOf(ui.tab) + (dx < 0 ? 1 : -1)];
    if (next) { buzz(); setTab(next); }
  }, { passive: true });

  window.addEventListener("hashchange", () => {
    const h = location.hash.slice(1);
    if (SCREENS.includes(h) && h !== ui.tab) { ui.tab = h; render(); }
  });

  const softError = (code, m, line) => { console.error(m); toast(`Ошибка ${code}${line ? ` (строка ${line})` : ""}: ${String(m?.message || m).slice(0, 80)}`, "", null, 6000); };
  window.addEventListener("error", (e) => { if (!/ResizeObserver/.test(e.message)) softError(401, e.message, e.lineno); });
  window.addEventListener("unhandledrejection", (e) => softError(402, e.reason));

  /* ------------------------- Анимации 9.1 ------------------------- */
  const nativeAnimate = Element.prototype.animate;
  Element.prototype.animate = function (frames, o) {
    if (document.documentElement.dataset.animations === "off") o = { ...(typeof o === "number" ? {} : o), duration: 0, delay: 0 };
    return nativeAnimate.call(this, frames, o);
  };
  const EASE91 = "cubic-bezier(0.22, 1, 0.36, 1)";
  const planOf = (p, id) => ({ s: "", r: "", ...p.plan?.[id] });
  const dismiss = (el) => {
    if (still()) return el.remove();
    el.inert = true;
    el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-22px)" }], { duration: GT_DUR_FAST, easing: GT_EASE, fill: "forwards" }).finished.finally(() => el.remove());
  };
  const fadeUp = (el) => el.animate([{ opacity: 0, transform: "translateY(9px)" }, { opacity: 1, transform: "none" }], { duration: GT_DUR, easing: GT_EASE, fill: "backwards" });
  const grip = () => { const b = document.createElement("button"); b.className = "grip"; b.textContent = "≡"; b.setAttribute("aria-label", "Перетащить"); return b; };

  let shownTab = null, flashAt = 0;
  const known = {};
  const baseItem = renderItem;
  renderItem = (it, i) => { const c = it.collapsed; it.collapsed = false; const html = baseItem(it, i); it.collapsed = c; return html; };
  // до замера высот, иначе свёрнутые карточки дёргаются
  function foldCards() {
      $("view").querySelectorAll('.card[data-key^="ex-"]:not([data-sort])').forEach((c) => {
        c.dataset.sort = c.dataset.key.slice(3);
        const head = c.querySelector(".row-between"), it = state.activeWorkout.items.find((x) => x.exId === c.dataset.sort);
        const acc = document.createElement("div"); acc.className = "acc"; acc.innerHTML = "<div></div>";
        const prevLine = head.firstElementChild.querySelector(".label");
        acc.firstChild.append(...(prevLine ? [prevLine] : []), ...[...c.children].filter((x) => x !== head));
        c.append(acc); head.prepend(grip());
        c.classList.toggle("done", exDone(it)); c.classList.toggle("folded", !!it.collapsed); acc.classList.toggle("closed", !!it.collapsed);
      });
  }
  const basePlay = playWorkout;
  playWorkout = (before) => { foldCards(); basePlay(before); };
  const baseRender = render;
  render = function () {
    const opened = shownTab !== ui.tab;
    // второе упражнение пары всегда идёт сразу за первым, в том числе после перетаскивания
    const list = state.activeWorkout?.items || [];
    list.filter((x) => x.ss).forEach((a) => {
      const j = list.findIndex((x) => x.exId === a.ss);
      if (j >= 0 && j !== list.indexOf(a) + 1) { const [b] = list.splice(j, 1); list.splice(list.indexOf(a) + 1, 0, b); }
    });
    baseRender();
    shownTab = ui.tab;
    backupToast();
    const view = $("view");
    if (ui.tab === "workout") {
      foldCards();
      (state.activeWorkout?.items || []).flatMap((it) => it.sets).filter((s) => s.pr).forEach((s) => {
        const row = view.querySelector(`[data-key="set-${s.at}"]`);
        if (!row) return;
        row.classList.add("pr"); if (s.at === flashAt) row.classList.add("flash");
        row.insertAdjacentHTML("beforeend", '<span class="pr-badge">🏆 Новый 1ПМ</span>');
      });
    }
    if (ui.tab === "programs" && !ui.editProg) view.querySelectorAll('.ex-item [data-action="prog-edit"]').forEach((b) => { const row = b.closest(".ex-item"); row.dataset.sort = b.dataset.id; row.prepend(grip()); });
    if (ui.tab === "programs") {
      const prog = state.programs.find((p) => p.id === ui.editProg);
      view.querySelectorAll('[data-action="prog-del-ex"]').forEach((btn) => {
        const row = btn.closest(".ex-item"), id = btn.dataset.id, x = planOf(prog, id);
        row.dataset.sort = id; row.prepend(grip());
        row.children[1].insertAdjacentHTML("beforeend", `<button class="plan" aria-expanded="false"><span></span><i>▾</i></button><div class="acc plan-acc closed"><div><div class="plan-edit">${[["s", "Подходы"], ["r", "Повторы"]].map(([k, t]) => `<label>${t}<input data-k="${k}" inputmode="numeric" value="${esc(x[k])}" onfocus="this.select()"></label>`).join("")}</div></div></div>`);
        const btnPlan = row.querySelector(".plan"), acc = row.querySelector(".plan-acc");
        const label = () => { const v = planOf(prog, id); btnPlan.firstChild.textContent = v.s || v.r ? `Ввод подходов: ${v.s || "—"} × ${v.r || "—"}` : "Ввод подходов"; };
        label();
        btnPlan.onclick = () => btnPlan.setAttribute("aria-expanded", !acc.classList.toggle("closed"));
        const rounds = acc.querySelector(".plan-edit");
        rounds.insertAdjacentHTML("beforeend", `<button class="btn secondary sm" data-ss></button><button class="btn secondary sm" data-plus>+ Круг</button>`);
        const ssBtn = rounds.querySelector("[data-ss]"), plus = rounds.querySelector("[data-plus]"), sIn = rounds.querySelector('[data-k="s"]');
        const paint = () => { const on = !!planOf(prog, id).ss; ssBtn.textContent = on ? "✓ Суперсет со следующим" : "Суперсет со следующим"; plus.hidden = !on; sIn.parentElement.firstChild.textContent = on ? "Круги" : "Подходы"; };
        const put = (k, v) => { (prog.plan ||= {})[id] = { ...planOf(prog, id), [k]: v }; saveState(); label(); paint(); };
        ssBtn.onclick = () => put("ss", !planOf(prog, id).ss);
        plus.onclick = () => { sIn.value = String(Math.min(20, (parseInt(sIn.value, 10) || 3) + 1)); put("s", sIn.value); };
        paint();
        acc.oninput = (ev) => { (prog.plan ||= {})[id] = { ...planOf(prog, id), [ev.target.dataset.k]: ev.target.value.trim() }; saveState(); label(); };
      });
    }
    const ctx = ui.tab === "workout" ? "w" + state.activeWorkout?.id : "";
    if (ctx) {
      const cards = [...view.querySelectorAll("[data-sort]")], had = known[ctx];
      known[ctx] = new Set(cards.map((c) => c.dataset.sort));
      if (had && !still()) cards.filter((c) => !had.has(c.dataset.sort)).forEach((c) => {
        const cs = getComputedStyle(c);
        c.animate([{ height: "0px", paddingTop: 0, paddingBottom: 0, opacity: 0, transform: "scale(.96)", overflow: "hidden" }, { height: c.offsetHeight + "px", paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1, transform: "none", overflow: "hidden" }], { duration: GT_DUR, easing: GT_EASE });
      });
    }
    if (!opened || still()) return;
    view.querySelectorAll(".value").forEach(fadeUp);
    view.querySelectorAll(".progress-bar > span").forEach((el) => el.animate([{ width: "0%" }, { width: el.style.width }], { duration: 1000, easing: EASE91 }));
    drawCharts(view);
  };

  function drawCharts(view) {
    view.querySelectorAll(".chart").forEach((svg) => {
      const line = svg.querySelector(".line");
      if (line) { line.setAttribute("pathLength", "1"); line.animate([{ strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDasharray: 1, strokeDashoffset: 0 }], { duration: 1100, easing: EASE91 }); }
      const dots = svg.querySelectorAll(".dot");
      dots.forEach((d, i) => {
        d.style.transformBox = "fill-box"; d.style.transformOrigin = "center";
        d.animate([{ transform: "scale(0)" }, { transform: "scale(1)" }], { duration: 400, delay: (900 * i) / Math.max(1, dots.length - 1), easing: GT_EASE, fill: "backwards" });
      });
    });
  }

  /* Напоминание о копии по понедельникам */
  function backupToast() {
    const monday = new Date().getDay() === 1;
    const need = monday && state.history.length > 0
      && (state.lastExport || 0) < new Date().setHours(0, 0, 0, 0);
    const old = document.querySelector(".bk:not([inert])");
    if (!need) { if (old) dismiss(old); return; }
    if (old) return;
    const el = document.createElement("button");
    el.type = "button"; el.className = "bk"; el.textContent = "Создать копию";
    el.onclick = exportBackup;
    document.body.append(el);
    if (!still()) fadeUp(el);
  }

  document.addEventListener("visibilitychange", () => { if (!document.hidden) backupToast(); });

  // v18.32: долгое нажатие на «Повторить» подставляет только вес
  let lpTimer = 0, lpDone = false, lpXY;
  const lpStop = () => clearTimeout(lpTimer);
  document.addEventListener("pointerdown", (e) => {
    lpStop(); lpDone = false;
    const b = e.target.closest('.set-actions [data-action="repeat"]');
    if (!b) return;
    lpXY = [e.clientX, e.clientY];
    lpTimer = setTimeout(() => {
      const it = state.activeWorkout?.items[Number(b.dataset.i)], src = it && lastSet(it);
      if (!src) return;
      lpDone = true;
      const rows = (it.draftSets ||= []), w = String(src.weight || "");
      const row = rows.find((d) => !d.w && !d.r);
      if (row) row.w = w; else rows.push({ w, r: "" });
      saveState(); render();
    }, 500);
  }, true);
  document.addEventListener("pointermove", (e) => { if (lpXY && Math.hypot(e.clientX - lpXY[0], e.clientY - lpXY[1]) > 10) lpStop(); }, true);
  ["pointerup", "pointercancel"].forEach((n) => document.addEventListener(n, lpStop, true));
  document.addEventListener("click", (e) => { if (lpDone && e.target.closest('[data-action="repeat"]')) { lpDone = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  document.addEventListener("contextmenu", (e) => { if (e.target.closest('[data-action="repeat"]')) e.preventDefault(); });

  // v18.34: ИИ-Помощник. Настройки лежат отдельно и не попадают в экспорт
  const AI_KEY = "gymtrack_ai";
  const aiCfg = () => { try { return JSON.parse(localStorage.getItem(AI_KEY)) || {}; } catch (_) { return {}; } };
  const aiSummary = (n = 5) => sortedHistory().slice(0, n).map((h) => `${h.date.slice(0, 10)}: ` + (h.items || []).map((it) => `${it.name} ${(it.sets || []).map((x) => setShort(x)).join(", ")}`).join("; ")).join("\n");
  const AI_CHAT = "gymtrack_ai_chat";
  const aiLoad = () => { try { const l = JSON.parse(localStorage.getItem(AI_CHAT)); return Array.isArray(l) ? l : []; } catch (_) { return []; } };
  const aiStore = (l) => { try { localStorage.setItem(AI_CHAT, JSON.stringify(l.slice(-40))); } catch (_) {} };
  // служебные строки ответа превращаются в кнопки
  const aiLines = (t, tag) => [...String(t).replace(/\*/g, "").matchAll(new RegExp("^[ \\t]*" + tag + ":[ \\t]*([^\\n]*\\|[^\\n]*)$", "gmi"))].map((m) => m[1].split("|").map((x) => x.trim()));
  const aiNum = (x) => { const m = String(x || "").match(/\d+(?:[.,]\d+)?/); return m ? Number(m[0].replace(",", ".")) : NaN; };
  const aiFoods = (t) => aiLines(t, "КБЖУ").map((p) => ({ name: p[0].slice(0, 60), v: p.slice(1, 5).map(aiNum), g: aiNum(p[5]) || 100 })).filter((f) => f.v.length === 4 && f.v.every(Number.isFinite));
  const aiNorm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[«»"().,-]/g, " ").replace(/\s+/g, " ").trim();
  // ---- Intent System: обёртки над существующими функциями ----
  let gtPending = null;
  const gtStem = (s) => aiNorm(s).split(" ").filter((w) => w.length > 2).map((w) => w.slice(0, 4));
  const gtKey = (w) => w.slice(0, Math.max(3, Math.min(5, w.length - 1)));
  const gtStems = (s) => aiNorm(s).split(" ").filter((w) => w.length > 2 && !["для", "под", "над", "при"].includes(w)).map(gtKey);
  // берём упражнения, в названии которых есть все названные слова; из них самое частое в истории
  const gtFind = (t) => {
    const all = state.exercises.map((e) => [e, gtStems(e.name)]);
    const said = gtStems(t).filter((k) => all.some(([, n]) => n.includes(k)));
    if (!said.length) return [];
    const used = (e) => state.history.filter((w) => w.items.some((i) => i.exId === e.id)).length;
    return all.filter(([, n]) => said.every((k) => n.includes(k))).map(([e, n]) => ({ e, n: n.length, u: used(e) })).sort((a, b) => b.u - a.u || a.n - b.n).slice(0, 2).map((x) => x.e);
  };
  const gtISO = (d) => { if (d === "сегодня") return todayISO(); if (d === "вчера") return aiAgo(1); const [dd, mm, yy] = String(d).split("."); return mm ? `${yy?.length === 2 ? "20" + yy : yy || ""}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}` : "?"; };
  // Итоги за календарный месяц: считает приложение, без ИИ
  const monthReport = ({ month, year, detail, only } = {}) => {
    const today = todayISO(), nowY = +today.slice(0, 4), nowM = +today.slice(5, 7);
    const m = month || nowM, y = year || (m > nowM ? nowY - 1 : nowY);
    const key = (yy, mm) => `${yy}-${String(mm).padStart(2, "0")}`;
    const cur = key(y, m), prev = m === 1 ? key(y - 1, 12) : key(y, m - 1);
    const name = new Date(y, m - 1, 1).toLocaleDateString("ru-RU", { month: "long" });
    const inMonth = (k) => state.history.filter((w) => w.date.startsWith(k));
    const itemsOf = (w) => w.flatMap((x) => x.items || []).filter((i) => i.sets.length);
    const sum = (w) => { const items = itemsOf(w); return { w: w.length, s: items.reduce((a, i) => a + i.sets.length, 0), t: Math.round(items.reduce((a, i) => a + itemTonnage(i), 0)) }; };
    // лучший результат: секунды, расчётный 1ПМ или повторы (если веса нет)
    const best = (w) => itemsOf(w).reduce((map, i) => {
      const e1 = itemBestE1RM(i), time = typeOf(i) === "time";
      const unit = time ? "с" : e1 > 0 ? "кг" : "повт.";
      const v = time || !e1 ? Math.max(0, ...i.sets.map((s) => Number(time ? s.sec : s.reps) || 0)) : e1;
      const k = `${i.exId}|${unit}`;
      return v > 0 ? map.set(k, Math.max(map.get(k) || 0, v)) : map;
    }, new Map());
    const list = inMonth(cur);
    if (!list.length) return `За ${name} ${y} тренировок в журнале нет.`;
    const partial = cur === today.slice(0, 7);
    // незаконченный месяц сравниваем с теми же числами прошлого
    const prevList = inMonth(prev).filter((w) => !partial || w.date.slice(8) <= today.slice(8));
    const a = sum(list), b = sum(prevList);
    const diff = (x, z) => (!z ? "" : x === z ? " (без изменений)" : ` (${x >= z ? "+" : "−"}${Math.round(Math.abs(x - z) / z * 100)}%)`);
    const now = best(list), before = best(state.history.filter((w) => w.date < `${cur}-01`)), last = best(prevList);
    const exName = (k) => exById(k.split("|")[0])?.name || "Удалённое упражнение";
    const unit = (k) => k.split("|")[1];
    const kg = (v) => Math.round(v * 10) / 10;
    const records = [...now].filter(([id, v]) => before.get(id) > 0 && v > before.get(id) + 0.05);
    const growth = [...now].filter(([id, v]) => last.get(id) > 0 && v > last.get(id) + 0.05)
      .map(([id, v]) => [id, last.get(id), v, (v / last.get(id) - 1) * 100]).sort((p, q) => q[3] - p[3]).slice(0, 5);
    const out = [
      `Итоги: ${name} ${y}${partial ? " (месяц ещё не закончен)" : ""}`,
      `Тренировок: ${a.w}${diff(a.w, b.w)}`,
      `Подходов: ${a.s}${diff(a.s, b.s)}`,
      `Тоннаж: ${a.t} кг${diff(a.t, b.t)}`,
      b.w ? (partial ? `Проценты: к тем же числам прошлого месяца.` : "Проценты: к прошлому месяцу.") : "В прошлом месяце сравнивать не с чем.",
      "",
      records.length ? `Рекорды:\n${records.map(([id, v]) => `• ${exName(id)}: ${unit(id) === "кг" ? "1ПМ " : ""}${kg(v)} ${unit(id)}`).join("\n")}` : "Новых рекордов нет.",
    ];
    if (growth.length) out.push("", `Лучший прирост:\n${growth.map(([id, x, z, pc], n) => `${n + 1}. ${exName(id)}: ${kg(x)} → ${kg(z)} ${unit(id)} (+${kg(pc)}%)`).join("\n")}`);
    if (!detail) out.push("", "Мышцы и оценки: напишите «расскажи подробнее».");
    else {
      const scores = scoreSeries().filter((x) => x.date.startsWith(cur));
      const days = [...list].sort((p, q) => p.date.localeCompare(q.date)).map((w) => {
        const d = sum([w]), mark = scores.find((x) => x.date === w.date);
        return `• ${new Date(`${w.date}T12:00:00`).toLocaleDateString("ru-RU", { day: "numeric", month: "long" })}, ${w.title || "тренировка"}: подходов ${d.s}, ${d.t} кг${mark ? `, оценка ${mark.value}` : ""}`;
      });
      const per = itemsOf(list).reduce((map, i) => { const p = map.get(i.exId) || { n: 0, t: 0, sec: 0, reps: 0 }; p.n += i.sets.length; p.t += itemTonnage(i); p.sec += i.sets.reduce((x, q) => x + (Number(q.sec) || 0), 0); p.reps += i.sets.reduce((x, q) => x + (Number(q.reps) || 0), 0); return map.set(i.exId, p); }, new Map());
      const exs = [...per].sort((p, q) => q[1].t - p[1].t).map(([id, p]) => `• ${exById(id)?.name || "Удалённое упражнение"}: подходов ${p.n}, ${p.t ? `${Math.round(p.t)} кг` : p.sec ? `${p.sec} с` : `${p.reps} повт.`}`);
      const groups = itemsOf(list).reduce((map, i) => { const g = exById(i.exId)?.muscle || "Другое"; return map.set(g, (map.get(g) || 0) + i.sets.length); }, new Map());
      const extra = ["По тренировкам:", ...days, "", "По упражнениям:", ...exs, "", "Подходы по мышцам:", ...[...groups].sort((p, q) => q[1] - p[1]).map(([g, n]) => `• ${g}: ${n}`)];
      if (scores.length) extra.push("", `Средняя оценка: ${kg(scores.reduce((t, x) => t + x.value, 0) / scores.length)} из 10`);
      if (only) return [`Подробно: ${name} ${y}`, "", ...extra].join("\n");
      out.push("", ...extra);
    }
    return out.join("\n");
  };
  const MONTH_RE = ["январ", "феврал", "март", "апрел", "ма(й|я|е)$", "июн", "июл", "август", "сентябр", "октябр", "ноябр", "декабр"];
  const MONTH_NOM = ["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"];
  const reportRef = (text) => { const m = String(text || "").match(/^(?:Итоги: |Подробно: |За )([а-я]+) (\d{4})/); const i = m ? MONTH_NOM.indexOf(m[1]) : -1; return i < 0 ? null : { month: i + 1, year: +m[2] }; };
  // «расскажи подробнее»: месяц из фразы, иначе из последнего отчёта
  const monthFollow = (text, log) => {
    const words = text.toLowerCase().replace(/ё/g, "е").split(/[^а-я0-9]+/).filter(Boolean);
    if (!words.some((w) => /^((по)?подробн[а-я]*|детальн[а-я]*|детали|деталях|деталей|развернут[а-я]*|разверни|раскрой)$/.test(w))) return null;
    let month = 0, year = 0, past = false, topic = false;
    for (const w of words) {
      const i = MONTH_RE.findIndex((r) => new RegExp("^" + r).test(w));
      if (i >= 0) month = i + 1;
      else if (/^20\d\d$/.test(w)) year = +w;
      else if (/^прошл/.test(w)) past = true;
      else if (/^(итог|свод|отчет|месяц)/.test(w)) topic = true;
      else if (!/^(а|и|ну|теперь|расскажи|расскажите|расскажешь|напиши|покажи|дай|давай|сделай|выдай|хочу|узнать|мне|еще|более|чуть|немного|пожалуйста|можешь|можно|про|о|об|за|по|с|мой|моем|мои|этом|это|этот|эти|все|(по)?подробн[а-я]*|детальн[а-я]*|детали|деталях|деталей|развернут[а-я]*|разверни|раскрой)$/.test(w)) return null;
    }
    if (past && !month) { const now = +todayISO().slice(5, 7), y = +todayISO().slice(0, 4); month = now === 1 ? 12 : now - 1; year = now === 1 ? y - 1 : y; }
    const ref = reportRef([...log].reverse().find((x) => !x.me)?.t);
    if (!month && !ref && !topic) return null;
    const want = month ? { month, year } : ref || {};
    const same = ref && (!want.month || (want.month === ref.month && (!want.year || want.year === ref.year)));
    return monthReport({ ...want, detail: true, only: !!same });
  };
  const reportCard = (text) => {
    const tiles = [...text.matchAll(/^(Тренировок|Подходов|Тоннаж): (\d+)(?: кг)?(?: \((.*)\))?$/gm)].map(([, label, v, d]) => {
      const dir = d?.startsWith("+") ? ["#28a745", "▲ "] : d?.startsWith("−") ? ["#e5484d", "▼ "] : ["inherit", ""];
      return `<div style="background:rgba(127,127,127,.12);border-radius:12px;padding:8px 4px;text-align:center;min-width:0"><b style="display:block;font-size:20px">${v}</b><small style="display:block;opacity:.6">${label === "Тоннаж" ? "Тоннаж, кг" : label}</small><small style="color:${dir[0]}">${d ? dir[1] + (d === "без изменений" ? "=" : d.slice(1)) : "—"}</small></div>`;
    });
    const rest = text.split("\n").slice(1).filter((l) => !/^(Тренировок|Подходов|Тоннаж):|^Мышцы и оценки/.test(l)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
    const body = esc(rest).replace(/\(\+([\d.]+)%\)/g, '<b style="color:#28a745;white-space:nowrap">▲ $1%</b>');
    return `<b>${esc(text.split("\n")[0])}</b><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:8px 0">${tiles.join("")}</div>${body}`;
  };
  // «что ты умеешь» и похожие: отвечает приложение
  const HELP_RE = new RegExp("^(" + [
    "(что|чего)( еще)?( ты| вы)?( еще)?( мне)? (умеешь|умеете|можешь|можете|знаешь)( еще)?( делать| сделать)?",
    "что (умеет|может) (помощник|приложение|бот|ии)",
    "чем( ты)?( можешь| сможешь)?( мне)? (помочь|поможешь|полезен)",
    "(что|о чем) (у тебя |тебя )?(можно )?(спросить|спрашивать|написать|попросить)",
    "что (можно|мне) (делать|сделать) (тут|здесь|в чате)",
    "как( тобой| этим| чатом)? пользоваться",
    "на что( ты)? способен",
    "для чего ты( нужен)?",
    "((покажи|дай|напиши|расскажи)( мне)?( про)? )?(какие )?(у тебя )?(есть )?(список )?(твои |свои )?(команд[ыу]?|возможност[а-я]*|функци[а-я]*)( у тебя( есть)?| есть)?",
    "помощь|помоги разобраться|help|что дальше спросить",
  ].join("|") + ")$");
  const aiHelp = (text) => {
    const s = text.toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9 ]+/g, " ").replace(/\s+/g, " ").trim().replace(/^(а |и |ну |слушай |привет |скажи |расскажи )+/, "").replace(/ пожалуйста$/, "");
    if (!HELP_RE.test(s)) return null;
    return ["Вот что я умею без ИИ. Напишите, например:", "", "Итоги и анализ", "• итоги за месяц", "• расскажи подробнее", "• итоги за неделю", "• сравни этот и прошлый месяц", "• разбери последнюю тренировку", "• оцени тренировку", "• какой тоннаж за месяц", "• сколько подходов за неделю", "• где мои слабые места", "• нагрузка на мышцы за месяц", "", "Упражнения", "• замени упражнение жим", "• план подходов на жим штанги лежа", "• история жима штанги лежа", "• лучший результат в жиме штанги лежа", "• прогноз прогресса в жиме штанги лежа", "• где застой", "• есть 30 минут", "• какие мышцы восстановились", "", "Экраны", "• мои рекорды", "• покажи схему мышц", "• открой историю", "• покажи тренировку за 22.12", "• мои замеры тела", "", "Питание и тело", "• добавь 200 г творога", "• сколько белка осталось", "• как меняется мой вес", "", "Инструменты и настройки", "• посчитай 1пм 80х8", "• переведи 100 фунтов в кг", "• таймер 2 минуты", "• включи секундомер", "• выключи анимации", "• сделай экспорт данных", "", "Остальные вопросы отправляются в GigaChat, если он подключён."].join("\n");
  };
  // Этап 2: ИИ только переводит свободную фразу в команду, отвечает приложение
  const AI_CMDS = ["итоги за месяц", "итоги за ноябрь", "итоги за ноябрь подробно", "итоги за неделю", "сравни этот и прошлый месяц", "разбери последнюю тренировку", "какой тоннаж за месяц", "сколько подходов за неделю", "где застой", "нагрузка на мышцы за месяц", "какие у тебя возможности"];
  const AI_HINT = /итог|трениров|трень|тоннаж|подход|повтор|рекорд|застой|прогресс|мышц|месяц|недел|жал|поднял|занимал|умеешь|можешь|январ|феврал|март|апрел|июн|июл|август|сентябр|октябр|ноябр|декабр/i;
  const numsOk = (cmd, text) => (cmd.match(/\d+/g) || []).every((n) => (text.match(/\d+/g) || []).includes(n));
  const aiTranslate = async (text, cfg) => {
    const prompt = `Переведи фразу пользователя в одну команду из списка. Месяц можно заменить, числа не добавляй. Ответь только командой. Если ни одна не подходит по смыслу, ответь NONE.\nКоманды:\n${AI_CMDS.join("\n")}\nФраза: ${text.slice(0, 200)}`;
    const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const r = await fetch(cfg.url, { method: "POST", signal: ctrl.signal, headers: { "Content-Type": "application/json", "X-App-Password": cfg.pass || "", ...(cfg.key ? { "X-Giga-Key": cfg.key } : {}) }, body: JSON.stringify({ question: prompt }) });
      const j = await r.json();
      const cmd = String((r.ok && j.answer) || "").split("\n")[0].replace(/[«»"'.*]/g, "").trim().toLowerCase();
      return !cmd || /^none/.test(cmd) || cmd.length > 80 || !numsOk(cmd, text) ? null : cmd;
    } catch (_) { return null; } finally { clearTimeout(timer); }
  };
  const gtRead = (kind) => () => { try { const r = aiLocal(kind); return r ? { say: r } : { ai: true }; } catch (e) { return { ai: true }; } };
  const gtItem = (kind) => (p) => { const e = p.ex;
    if (e && p.ex2 && !state.history.some((w) => w.items.some((i) => i.exId === e.id))) return { say: `Уточните упражнение: «${e.name}» или «${p.ex2.name}»?` }; const r = e && aiLocal(kind, { exId: e.id, name: e.name, muscle: e.muscle }); return r ? { say: r } : null; };
  const gtGo = (tab) => () => ({ go: tab });
  const gtHandlers = () => {
    const h = {};
    const add = (ids, fn) => ids.split(" ").forEach((id) => (h[id] = fn));
    Object.entries({ TRN_001: "workout", TRN_002: "week", PRG_001: "weights", PRG_002: "program", PLN_004: "today", PLN_005: "short", NUT_001: "kbju", BOD_001: "trend" }).forEach(([id, k]) => add(id, gtRead(k)));
    add("PRG_009 STR_005", gtRead("stall"));
    add("PRG_004", gtItem("plan"));
    add("PRG_005 PRG_010 STR_004", gtItem("forecast"));
    add("PRG_007 EXR_007 STR_002 DAT_002", gtItem("history"));
    add("EXR_002 EXR_003", gtItem("swap"));
    add("TRN_010 MUS_001 MUS_005", () => ({ say: aiLeast() }));
    add("TRN_007", gtGo("progress"));
    add("STR_001", gtGo("records"));
    add("MUS_003 MUS_008", gtGo("muscles"));
    add("BOD_002", gtGo("body"));
    add("DAT_001 DAT_003", gtGo("history"));
    add("SYS_002 SYS_003 SYS_004 DAT_006", gtGo("profile"));
    // изменения: выполняются только после «Да»
    add("DAT_004", (p) => {
      const list = state.history.filter((w) => w.date.endsWith(gtISO(p.date)));
      if (list.length !== 1) return { go: "history", say: list.length ? "За этот день несколько тренировок — удалите нужную в истории." : "Тренировка за эту дату не найдена." };
      const i = state.history.indexOf(list[0]); state.history.splice(i, 1); saveState(); render();
      toast("Тренировка удалена", "Отменить", () => state.history.splice(i, 0, list[0]));
      return { say: "Тренировка удалена." };
    });
    add("EXR_009", (p) => {
      const i = state.exercises.indexOf(p.ex); if (i < 0) return { say: "Упражнение не найдено." };
      if (state.programs.some((pr) => pr.exercises.includes(p.ex.id)) || state.activeWorkout?.items.some((it) => it.exId === p.ex.id)) return { say: "Упражнение есть в программе или текущей тренировке — удалите его на экране упражнений." };
      state.exercises.splice(i, 1); saveState(); render();
      toast("Упражнение удалено", "Отменить", () => state.exercises.splice(i, 0, p.ex));
      return { say: "Упражнение удалено." };
    });
    // ---- остальные intent: расчёты, честные ответы, экраны, GigaChat ----
    const say = (text) => () => ({ say: text });
    const days = (p) => ({ "недел": 7, "год": 365 })[p.period] || 30;
    const stats = (n, from = 0) => {
      const w = state.history.filter((x) => x.date >= aiAgo(from + n - 1) && x.date <= aiAgo(from));
      const items = w.flatMap((x) => x.items), sets = items.flatMap((i) => i.sets);
      return { w: w.length, sets: sets.length, reps: sets.reduce((a, s) => a + (+s.reps || 0), 0), t: Math.round(items.reduce((a, i) => a + itemTonnage(i), 0)) };
    };
    const line = (s) => `тренировок ${s.w}, подходов ${s.sets}, повторов ${s.reps}, тоннаж ${s.t} кг`;
    add("TRN_003 DAT_007 TRN_007 TRN_008 TRN_009", (p) => ({ say: `За ${days(p)} дн.: ${line(stats(days(p)))}.` }));
    add("TRN_003", (p) => ({ say: monthReport(p) }));
    add("TRN_005", (p) => ({ say: `Последние ${days(p)} дн.: ${line(stats(days(p)))}.\nПредыдущие ${days(p)} дн.: ${line(stats(days(p), days(p)))}.` }));
    add("TRN_006", gtRead("workout"));
    add("PRG_008", (p) => (p.weight && p.reps ? { say: `Расчётный 1ПМ для ${p.weight} кг × ${p.reps}: ${Math.round(setE1RM({ weight: p.weight, reps: p.reps, coeff: 1, bw: 0 }))} кг.` } : { say: "Напишите вес и повторы, например: «посчитай 1пм 80х8»." }));
    add("TOL_002", () => ({ do: () => {
      const from = +sessionStorage.getItem("gt-sw");
      if (!from) { sessionStorage.setItem("gt-sw", Date.now()); return "Секундомер запущен. Напишите «секундомер», чтобы остановить."; }
      sessionStorage.removeItem("gt-sw");
      const sec = Math.round((Date.now() - from) / 1000);
      return `Секундомер: ${Math.floor(sec / 60)} мин ${sec % 60} с.`;
    } }));
    add("TOL_006", (p) => {
      const c = { "фунт": [0.45359237, "кг"], "кг": [2.20462262, "фунтов"], "дюйм": [2.54, "см"], "см": [0.39370079, "дюймов"] }[p.unit];
      return c && p.value != null ? { say: `${p.value} ${p.unit} = ${+(p.value * c[0]).toFixed(1)} ${c[1]}.` } : { say: "Напишите число и единицу, например: «переведи 100 фунтов в кг»." };
    });
    add("BOD_003", say("Фото тела приложение не хранит, поэтому сравнить их не может."));
    add("BOD_004", say("Процент жира в приложении не измеряется и не записывается."));
    add("REC_007", say("Данных о сне в приложении нет."));
    add("PLN_010", say("Расписания тренировок в приложении пока нет."));
    add("SYS_005", say("Напоминания из приложения пока не поддерживаются. Поставьте их на телефоне."));
    add("DAT_008", say("Вернуть удалённое можно кнопкой «Отменить» сразу после удаления."));
    add("HLP_001", say("Привет! Спросите о тренировках или питании."));
    add("SYS_006", say("Разделы внизу: Главная, Аналитика, КБЖУ, Профиль. В чате можно спрашивать о тренировках и еде."));
    add("EXR_008", say("Новое упражнение добавляется в окне выбора упражнения."));
    add("TOL_001", say("Напишите, например: «таймер 2 минуты»."));
    add("REC_005", () => ({ guard: true }));
    add("REC_003 EXR_006", gtGo("muscles"));
    add("NUT_002 NUT_003 NUT_005 NUT_006", gtGo("food"));
    add("PRG_003 PLN_006", gtGo("home"));
    add("TRN_004", gtGo("history"));
    add("SYS_001", (p) => ({ go: { "истори": "history", "питани": "food", "кбжу": "food", "профил": "profile", "прогресс": "progress" }[p.section] || "home" }));
    window.GymIntent.parseIds.forEach((id) => (h[id] ||= () => ({ ai: true })));
    return h;
  };
  const gtEngine = () => window.GymIntent?.create({ spec: window.GymIntent.SPEC, handlers: gtHandlers(), findExercise: gtFind });

  const aiEx = (n) => { const k = aiNorm(n); return k ? state.exercises.find((e) => aiNorm(e.name) === k) || state.exercises.find((e) => aiNorm(e.name).includes(k)) : null; };
  const aiSets = (h) => (h.items || []).flatMap((it) => it.sets || []);
  const aiAgo = (n) => { const d = new Date(todayISO() + "T12:00:00"); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
  function aiPlan(t) {
    const out = new Map();
    for (const p of aiLines(t, "ПЛАН")) {
      const ex = aiEx(p[0]), w = aiNum(p[1]), r = aiNum(p[2]);
      if (ex && Number.isFinite(r)) out.set(ex.id, { ex, sets: Array.from({ length: Math.max(1, Math.min(10, aiNum(p[3]) || 3)) }, () => [Number.isFinite(w) ? w : 0, r]) });
    }
    for (const m of String(t).replace(/\*/g, "").matchAll(/^[ \t]*(?:[-•]|\d+\.)?[ \t]*([^:\n|]+):[ \t]*(\d[^\n]*)$/gm)) {
      const ex = aiEx(m[1]), sets = [...m[2].matchAll(/(\d+(?:[.,]\d+)?)\s*(?:кг)?\s*[×xх]\s*(\d+)/g)].map((s) => [aiNum(s[1]), Number(s[2])]).slice(0, 10);
      if (ex && sets.length && !out.has(ex.id)) out.set(ex.id, { ex, sets });
    }
    return [...out.values()];
  }
  // программа, названная в вопросе, с прошлыми результатами по каждому упражнению
  function aiProgram(q) {
    const words = (s) => aiNorm(s).split(/[^a-zа-я]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 4));
    const asked = words(q);
    const best = state.programs.map((p) => { const n = words(p.name), hit = n.filter((w) => asked.includes(w)).length; return { p, score: n.length ? hit / n.length : 0 }; }).sort((a, b) => b.score - a.score)[0];
    if (!best || best.score < 0.5) return "";
    const past = sortedHistory().flatMap((h) => h.items || []);
    return `Программа «${best.p.name}». Дай веса только по этим упражнениям и по всем из них:\n` + best.p.exercises.map(exById).filter(Boolean).map((e) => { const l = past.filter((x) => x.exId === e.id && x.sets?.length).slice(0, 3); return `${e.name}: ${l.length ? "последние тренировки (новые первыми): " + l.map((it) => it.sets.map((s) => setShort(s)).join(", ")).join(" / ") : "не делал"}`; }).join("\n");
  }
  // подробности добавляются по теме вопроса, самые нужные идут первыми
  function aiDetails(q) {
    const out = [], has = (re) => re.test(q);
    if (has(/ед[аыуе]|съе|ел |ккал|кбжу|калор|белк|жир|углев|завтрак|обед|ужин|перекус|диет|рацион|похуд|суш|масс/i) && state.settings.kbju !== false) {
      const today = (kb.data.days[todayISO()] || []).map((x) => `${x.meal}: ${x.name}`);
      const days = Object.keys(kb.data.days).filter((d) => d > aiAgo(8) && d < todayISO() && kb.data.days[d].length);
      if (today.length) out.push("Сегодня в дневнике: " + today.join("; ").slice(0, 700));
      if (days.length) out.push(`Среднее за ${days.length} дн. ккал/Б/Ж/У: ${[0, 1, 2, 3].map((i) => Math.round(days.reduce((s, d) => s + kSum(kb.data.days[d], i), 0) / days.length)).join("/")}`);
    }
    if (has(/вес тела|похуд|суш|масс|замер|прогресс|талия|обхват|фигур/i)) {
      const log = [...(state.bodyLog || [])].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
      if (log.length) out.push("Замеры тела (новые первыми): " + log.map((b) => `${b.date} ${b.type} ${b.value}`).join("; "));
    }
    if (has(/программ|праграмм|трениров|план|замен/i) && state.programs.length)
      out.push("Программы: " + state.programs.map((p) => `${p.name}: ${p.exercises.map((id) => exById(id)?.name).filter(Boolean).join(", ")}`).join(" | ").slice(0, 900));
    if (has(/рекорд|максим|прогресс|застой|сил|итог|разбор|разбер/i)) {
      const best = {};
      for (const it of state.history.flatMap((h) => h.items || [])) best[it.name] = Math.max(best[it.name] || 0, itemBestE1RM(it));
      const top = Object.entries(best).filter(([, v]) => v > 0).slice(0, 20).map(([n, v]) => `${n} ${Math.round(v)}`);
      if (top.length) out.push("Расчётный максимум на 1 раз, кг: " + top.join("; "));
    }
    return out.join("\n");
  }
  // блюдо из ответа должно быть названо в вопросе, иначе тренер его подменил
  const aiStems = (s) => aiNorm(s).split(/[^a-zа-я]+/).filter((w) => w.length > 2 && !/^(добав|обед|ужин|завт|пере)/.test(w)).map((w) => w.slice(0, 3));
  const aiAsked = (name, q) => !q || aiStems(name).some((w) => aiStems(q).includes(w));
  // продукты из вашей базы, названные в вопросе
  function aiKnown(q) {
    const asked = aiStems(q);
    const hit = Object.entries(kFoods()).filter(([n]) => { const s = aiStems(n); return s.length && s.every((w) => asked.includes(w)); }).slice(0, 8);
    return hit.length ? "Значения из базы на 100 г (используй только их): " + hit.map(([n, v]) => `${n} ${v.slice(0, 4).join("/")}`).join("; ") : "";
  }
  // боль и «кто ты» отвечает само приложение: медицинских советов от модели не берём
  const AI_PAIN = "Немедленно прекратите упражнение, которое вызывает боль, и не тренируйтесь через неё. Обратитесь к специалисту: травматологу-ортопеду или спортивному врачу. Медицинские рекомендации я не даю.";
  const AI_PAIN_RE = /(^|[^а-я])(боль($|[^а-я])|боли($|[^а-я])|болью|болит|болят|болел[аои]?($|[^а-я])|болезнен|травм|потянул|надорвал|защемил|прострел)/;
  function aiGuard(t, log) {
    const s = String(t).toLowerCase().replace(/ё/g, "е");
    if (/^\s*(а )?(ты кто|кто ты)( такой)?[\s?!.]*$/.test(s)) return { t: "Я ИИ-Помощник GymTrack, работаю на GigaChat. Помогаю с тренировками, весами и дневником питания. Могу ошибаться." };
    if (AI_PAIN_RE.test(s)) return { t: AI_PAIN, pain: true };
    // продолжение разговора о боли: тот же ответ, пока не начат новый вопрос
    const last = [...log].reverse().find((x) => !x.me), topic = aiTopics(s);
    if (last?.pain && !topic.food && !/\?|(^|[^а-я])(как|какие|сколько|что|составь)($|[^а-я])/.test(s)) return { t: AI_PAIN, pain: true };
    return null;
  }
  // «таймер 2 минуты», «отдых 90 сек»: секунды или 0, если это не просьба о таймере
  function pvNum(s) {
    const W = { "полторы": 90, "полминуты": 30, "один": 1, "одну": 1, "одна": 1, "два": 2, "две": 2, "три": 3, "четыре": 4, "пять": 5, "шесть": 6, "семь": 7, "восемь": 8, "девять": 9, "десять": 10, "пятнадцать": 15, "двадцать": 20, "тридцать": 30, "сорок": 40, "пятьдесят": 50, "шестьдесят": 60, "девяносто": 90 };
    s = s.replace(/ё/g, "е").replace(/полторы минуты/, "90 секунд").replace(/полминуты/, "30 секунд");
    s = s.replace(/(двадцать|тридцать|сорок|пятьдесят) (одну|один|две|два|три|четыре|пять|шесть|семь|восемь|девять)(?= |$)/, (_, a, b) => W[a] + W[b]);
    s = s.replace(/[а-я]+/g, (w) => W[w] ?? w);
    return s.replace(/(таймер|отдых|на) (минуту|минутку)/, "$1 1 минуту");
  }
  function aiRestSec(t) {
    const q = pvNum(String(t).toLowerCase().trim()).replace(/[.!]+$/, "").match(/^(?:(?:поставь|установи|запусти|включи|засеки)\s+)?(?:таймер|отдых)(?:\s+отдыха)?(?:\s*:)?(?:\s+на)?\s*(.*)$/);
    if (!q) return 0;
    const v = q[1].trim();
    if (!v) return 90;
    let m = v.match(/^(\d{1,2}):([0-5]\d)$/);
    if (m) return Math.min(3600, m[1] * 60 + +m[2]);
    m = v.match(/^(\d{1,3})\s*(мин[а-я]*|м)?(?:\s*(?:и\s+)?(\d{1,2})\s*(?:сек[а-я]*|с)?)?$/);
    if (m && (m[2] || !m[3])) return Math.min(3600, m[2] || +m[1] <= 10 ? m[1] * 60 + +(m[3] || 0) : +m[1]);
    m = v.match(/^(\d{1,4})\s*(?:сек[а-я]*|с)$/);
    return m ? Math.min(3600, +m[1]) : 0;
  }
  function pvOld(t) {
    const m = String(t).toLowerCase().trim().match(/^(?:(?:поставь|запусти|включи|засеки)\s+)?(?:таймер|отдых)(?:\s+отдыха)?(?:\s+на)?(?:\s+(\d{1,3})\s*(сек[а-я]*|с|мин[а-я]*|м)?)?[.!]?$/);
    if (!m) return 0;
    const n = Number(m[1] || 90);
    return Math.min(3600, m[2]?.startsWith("м") || (!m[2] && n <= 10) ? n * 60 : n);
  }
  let aiRestTimer = 0;
  // подходы по группам за 28 дней: считаем сами, по основной мышце
  function aiLeast() {
    const sum = Object.fromEntries(GROUPS.map((g) => [g, 0])), names = {};
    for (const it of state.history.filter((h) => h.date.slice(0, 10) > aiAgo(28)).flatMap((h) => h.items || [])) {
      if (!(it.muscle in sum) || !it.sets?.length) continue;
      sum[it.muscle] += it.sets.length;
      (names[it.muscle] ||= new Set()).add(it.name);
    }
    if (!Object.values(sum).some(Boolean)) return "За последние 28 дней тренировок в дневнике нет.";
    const list = Object.entries(sum).sort((a, b) => a[1] - b[1]);
    return `Меньше всего подходов за 28 дней:\n` + list.slice(0, 3).map(([g, n]) => `• ${g}: ${n}${names[g] ? ` (${[...names[g]].join(", ")})` : ""}`).join("\n") + `\n\nВсе группы: ${list.map(([g, n]) => `${g} ${n}`).join(", ")}.\nСчитаю по основной мышце упражнения.`;
  }
  // тема вопроса: от неё зависит, какие данные уйдут в запрос
  function aiTopics(q) {
    const s = q.toLowerCase().replace(/ё/g, "е");
    return {
      food: /(^|[^а-я])(ед[аыуе]|ел|ела)([^а-я]|$)|съе|поесть|ккал|кбжу|калор|белк|белок|жир|углев|завтрак|обед|ужин|перекус|диет|рацион|питан|продукт|блюд|похуд|сушк|набор массы/.test(s),
      train: /трениров|упражн|подход|повтор|жим|жму|жать|боль|болит|тяг|присед|вес(а|ов)?([^а-я]|$)|программ|праграмм|мышц|груд|спин|ног|плеч|бицепс|трицепс|пресс|восстанов|рекорд|прогресс|застой|замен|зал|нагруз|отдых/.test(s),
      body: /вес тела|замер|талия|обхват|фигур|похуд|сушк|набор массы|мой вес/.test(s),
    };
  }
  // история только по названным упражнениям: 8 последних раз на каждое
  function aiExHistory(q) {
    const asked = aiStems(q);
    const named = state.exercises.filter((v) => { const n = aiStems(v.name); return n.length && n.every((w) => asked.includes(w)); }).slice(0, 3);
    return named.map((ex) => {
      const rows = sortedHistory().map((h) => { const it = (h.items || []).find((x) => x.exId === ex.id && x.sets?.length); return it && `${h.date.slice(0, 10)}: ${it.sets.map((x) => (x.sec ? `${x.sec}с` : `${x.weight || 0}×${x.reps}`)).join(", ")}`; }).filter(Boolean).slice(0, 8);
      return rows.length ? `${ex.name}: ${rows.join("; ")}` : "";
    }).filter(Boolean).join("\n");
  }
  function aiContext(topic = { food: true, train: true }) {
    const out = [];
    if (state.profile.weight) out.push(`Вес тела: ${state.profile.weight} кг`);
    if (topic.food && state.settings.kbju !== false) {
      const a = kb.data.days[todayISO()] || [], s = [0, 1, 2, 3].map((i) => Math.round(kSum(a, i)));
      out.push(`Съедено сегодня ккал/Б/Ж/У: ${s.join("/")}`);
      if (kb.data.set) { const g = kGoal(todayISO()); out.push(`Цель: ${g.k}/${g.p}/${g.f}/${g.c}`); }
    }
    if (topic.train) out.push("Восстановление мышц, %: " + Object.values(muscleRecoveryData()).map((m) => `${m.name} ${Math.round(m.pct)}`).join(", "));
    return out.join("\n");
  }
  function aiWeek() {
    const part = (from, to) => state.history.filter((h) => h.date > aiAgo(from) && h.date <= aiAgo(to));
    const stat = (l) => `тренировок ${l.length}, подходов ${l.flatMap(aiSets).length}, объём ${Math.round(l.flatMap(aiSets).reduce((s, x) => s + (x.weight || 0) * (x.reps || 0), 0))} кг`;
    const now = part(7, 0), old = state.history.filter((h) => h.date <= aiAgo(7)), rec = [], mus = {};
    for (const g of GROUPS) mus[g] = 0;
    for (const it of now.flatMap((h) => h.items || [])) {
      if (it.muscle in mus) mus[it.muscle] += (it.sets || []).length;
      const before = Math.max(0, ...old.flatMap((h) => h.items || []).filter((x) => x.exId === it.exId).map(itemBestE1RM));
      if (before && itemBestE1RM(it) > before && !rec.includes(it.name)) rec.push(it.name);
    }
    const low = Object.entries(mus).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([n, c]) => `${n} (${c})`);
    return `За 7 дней: ${stat(now)}.\nНеделей раньше: ${stat(part(14, 7))}.\nРекорды:${rec.map((x) => `\n- ${x}`).join("") || " нет"}\nМеньше всего подходов:${low.map((x) => `\n- ${x}`).join("")}`;
  }
  function aiStall() {
    const by = {};
    for (const h of sortedHistory()) for (const it of h.items || []) { const v = itemBestE1RM(it); if (v > 0) (by[it.name] ||= []).push({ v, t: (it.sets || []).map((x) => setShort(x)).join(", ") }); }
    return Object.entries(by).filter(([, l]) => l.length >= 4 && Math.max(...l.slice(0, 3).map((x) => x.v)) <= Math.max(...l.slice(3).map((x) => x.v))).slice(0, 6).map(([n, l]) => `${n}: ${l.slice(0, 3).map((x) => x.t).join(" / ")}`);
  }
  // готовые запросы считаются на устройстве: без сети и токенов. null = пусть отвечает ИИ
  // ── темп роста весов и прогноз рекордов ──
  const paceDay = (d) => Math.round(new Date(d.slice(0, 10) + "T12:00:00").getTime() / 864e5);
  const paceNum = (v) => (Math.round(v * 10) / 10).toLocaleString("ru-RU");
  const paceSign = (v) => `${v > 0.049 ? "+" : v < -0.049 ? "−" : ""}${paceNum(Math.abs(v))}`;
  const paceDate = (day) => new Date(day * 864e5).toLocaleDateString("ru-RU", { day: "numeric", month: "short", timeZone: "UTC" });
  const paceMedian = (l) => { const a = [...l].sort((x, y) => x - y), m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
  // Тейл — Сен: медиана наклонов всех пар, одна лёгкая тренировка не ломает темп
  function paceFit(pts, key) {
    const k = [];
    pts.forEach((a, i) => pts.slice(i + 1).forEach((b) => k.push((b[key] - a[key]) / (b.day - a.day) * 7)));
    const slope = paceMedian(k);
    return { slope, base: paceMedian(pts.map((p) => p[key] - slope * p.day / 7)) };
  }
  function paceData(exId) {
    const days = new Map();
    for (const h of sortedHistory()) for (const it of h.items || []) {
      if (it.exId !== exId || typeOf(it) !== "weight" || !it.sets?.length) continue;
      const e1 = itemBestE1RM(it), w = Math.max(0, ...it.sets.map((x) => Number(x.weight) || 0)), day = paceDay(h.date);
      if (!(e1 > 0 && w > 0)) continue;
      const old = days.get(day);
      days.set(day, { day, e1: Math.max(e1, old?.e1 || 0), w: Math.max(w, old?.w || 0) });
    }
    const all = [...days.values()].sort((a, b) => a.day - b.day);
    if (!all.length) return null;
    const end = all[all.length - 1].day;
    // последние 8 недель; если тренировок там мало, последние 8 тренировок
    let win = all.filter((p) => p.day > end - 56);
    if (win.length < 4) win = all.slice(-8);
    const top = Math.max(...all.map((p) => p.e1));
    const res = { all, top, topDay: all.find((p) => p.e1 === top).day, win, end, stale: paceDay(todayISO()) - end };
    if (win.length < 4 || end - win[0].day < 14) return res;
    res.e = paceFit(win, "e1"); res.w = paceFit(win, "w");
    return res;
  }
  // срок до цели: от текущего темпа до осторожного (60 % темпа)
  function paceWhen(d, goal) {
    if (goal <= d.top) return "уже по силам";
    if (!d.e || d.e.slope <= 0.05) return "срок не назвать";
    const fast = Math.max(1, Math.ceil((goal - d.top) / d.e.slope)), slow = Math.max(fast, Math.ceil((goal - d.top) / (d.e.slope * 0.6)));
    if (fast > 26) return "больше полугода";
    return `${fast}${slow > fast ? `–${Math.min(slow, 52)}` : ""} нед.`;
  }
  const paceGoals = (top, target) => { const first = (Math.floor(top / 5) + 1) * 5; return [...new Set([target > top ? target : 0, first, first + 5, first + 10].filter(Boolean))].sort((a, b) => a - b).slice(0, 3); };
  // все упражнения с расчётом темпа: сначала самый быстрый рост
  const paceAll = () => [...new Set(sortedHistory().flatMap((h) => h.items || []).map((i) => i.exId))]
    .map((id) => ({ ex: exById(id), d: paceData(id) })).filter((x) => x.ex && x.d?.e && x.d.stale <= 56 && !/гравитрон|с помощью|ассист/i.test(x.ex.name))
    .sort((a, b) => b.d.e.slope - a.d.e.slope);

  function paceText(item) {
    if (item?.all) {
      const l = paceAll();
      return l.length ? `Темп роста: все упражнения\n${l.map((x) => `• ${x.ex.name}: ${paceSign(x.d.e.slope)} кг в неделю, рекорд ${paceNum(x.d.top)} кг`).join("\n")}` : "Для темпа нужно от 4 тренировок упражнения за 2 недели и больше.";
    }
    if (/гравитрон|с помощью|ассист/i.test(item.name)) return `«${item.name}»: здесь вес помогает, а не нагружает, поэтому прогноз рекорда не строю.`;
    const d = paceData(item.exId);
    if (!d?.e) return `«${item.name}»: для прогноза нужно от 4 тренировок с весом за 2 недели и больше.`;
    return [`Темп роста: ${item.name}`, `Рекорд (расчётный максимум): ${paceNum(d.top)} кг`, `Расчётный максимум: ${paceSign(d.e.slope)} кг в неделю`, `Рабочий вес: ${paceSign(d.w.slope)} кг в неделю`,
      ...paceGoals(d.top, item.target).map((g) => `${g} кг: ${paceWhen(d, g)}`), item.target ? `Цель: ${item.target} кг` : ""].filter(Boolean).join("\n");
  }

  function paceChart(d) {
    const W = 300, H = 140, pts = d.all.filter((p) => p.day >= d.end - 112), x0 = pts[0].day, x1 = d.end + (d.e.slope > 0.05 ? 56 : 0);
    const now = d.e.base + d.e.slope * d.end / 7, at = (day, k) => now + d.e.slope * k * (day - d.end) / 7;
    const vals = [...pts.map((p) => p.e1), now, at(x1, 1)], lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.12 || 2;
    const x = (v) => (4 + (v - x0) / (x1 - x0 || 1) * (W - 8)).toFixed(1), y = (v) => (H - 4 - (v - lo + pad) / (hi - lo + pad * 2) * (H - 8)).toFixed(1);
    const line = pts.map((p, i) => `${i ? "L" : "M"}${x(p.day)} ${y(p.e1)}`).join("");
    const future = d.e.slope > 0.05 ? `<path class="pc-cone" d="M${x(d.end)} ${y(now)}L${x(x1)} ${y(at(x1, 1))}L${x(x1)} ${y(at(x1, 0.6))}Z"/><path class="pc-next" d="M${x(d.end)} ${y(now)}L${x(x1)} ${y(at(x1, 1))}"/><line class="pc-today" x1="${x(d.end)}" x2="${x(d.end)}" y1="0" y2="${H}"/>` : "";
    return `<svg class="pc-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="График расчётного максимума и прогноз">${future}<path class="pc-line" d="${line}"/>${pts.map((p) => `<circle cx="${x(p.day)}" cy="${y(p.e1)}" r="${p.e1 === d.top ? 4.5 : 2.5}"${p.e1 === d.top ? ' class="pc-top"' : ""}/>`).join("")}</svg>
      <div class="pc-axis"><span>${paceDate(x0)}</span><span>${future ? "пунктир — прогноз на 8 недель" : ""}</span><span>${paceDate(x1)}</span></div>`;
  }

  const paceTile = (label, value, note = "") => `<div class="pc-tile"><small>${label}</small><b>${value}</b>${note ? `<small>${note}</small>` : ""}</div>`;

  function paceCard(text) {
    const first = text.split("\n")[0], name = first.slice("Темп роста: ".length);
    if (name === "все упражнения") {
      const l = paceAll();
      if (!l.length) return esc(text);
      const up = l.filter((x) => x.d.e.slope > 0.05), down = l.filter((x) => x.d.e.slope < -0.05), max = Math.max(0.1, ...l.map((x) => Math.abs(x.d.e.slope)));
      return `<div class="pc"><strong>Темп роста по упражнениям</strong><div class="pc-grid pc-3">${paceTile("Растут", up.length)}${paceTile("Стоят", l.length - up.length - down.length)}${paceTile("Снижаются", down.length)}</div>
        ${l.slice(0, 8).map((x) => `<button type="button" class="pc-bar" data-hist="${esc(x.ex.id)}" data-as="forecast"><span><span>${esc(x.ex.name)}</span><b>${paceSign(x.d.e.slope)} кг/нед</b></span><i class="${x.d.e.slope < 0 ? "neg" : ""}" style="width:${Math.max(2, Math.abs(x.d.e.slope) / max * 100)}%"></i></button>`).join("")}
        <p class="pc-note">Нажмите на упражнение, чтобы увидеть график и сроки.</p></div>`;
    }
    const ex = state.exercises.find((e) => e.name === name), d = ex && paceData(ex.id);
    if (!d?.e) return esc(text);
    const target = Number(text.match(/\nЦель: (\d+) кг/)?.[1]) || 0, now = d.e.base + d.e.slope * d.end / 7;
    const in8 = d.e.slope > 0.05 ? Math.max(d.top, now + d.e.slope * 8) : 0;
    return `<div class="pc"><strong>${esc(name)}</strong>
      <div class="pc-grid">${paceTile("Рекорд 1ПМ", `${paceNum(d.top)} кг`, paceDate(d.topDay))}${paceTile("Через 8 недель", in8 ? `${paceNum(now + d.e.slope * 0.6 * 8 > d.top ? now + d.e.slope * 0.6 * 8 : d.top)}–${paceNum(in8)}` : "—", in8 ? "кг, прогноз" : "роста пока нет")}${paceTile("Темп 1ПМ", paceSign(d.e.slope), "кг в неделю")}${paceTile("Темп рабочего веса", paceSign(d.w.slope), "кг в неделю")}</div>
      ${paceChart(d)}
      <div class="pc-goals">${paceGoals(d.top, target).map((g) => `<div><b>${g} кг</b><span>${paceWhen(d, g)}</span></div>`).join("")}</div>
      <p class="pc-note">${d.stale > 21 ? `Последняя тренировка ${d.stale} дн. назад, прогноз мог устареть. ` : ""}Расчёт по ${d.win.length} последним тренировкам. Это оценка по формуле, а не гарантия.</p></div>`;
  }

  function aiLocal(kind, item) {
    if (kind === "least") return aiLeast();
    const hist = sortedHistory(), num = (v) => Math.round(v * 10) / 10;
    const done = (id) => hist.flatMap((h) => h.items || []).filter((x) => x.exId === id && x.sets?.length);
    const pick = (l) => l[Math.floor(Math.random() * l.length)];
    const assisted = (n) => /гравитрон|с помощью|ассист/i.test(n), step = (w) => (w < 20 ? 1 : 2.5);
    const dm = (d) => new Date(d.slice(0, 10) + "T12:00").toLocaleDateString("ru-RU", { day: "numeric", month: "long" });
    const lastSets = (id) => (done(id)[0]?.sets || []).filter((x) => !x.sec && x.reps > 0);
    if (kind === "workout") {
      const all = scoreSeries(), e = item?.date ? all.filter((x) => x.date.startsWith(item.date)).pop() : all[all.length - 1];
      if (!e) return "Тренировки с оценкой за эту дату не нашёл.";
      const h = hist.find((x) => x.date === e.date);
      const sets = workoutItems(h).map((it) => `• ${it.name || exById(it.exId)?.name}: ${it.sets.map((x) => x.sec ? `${x.sec} с` : `${x.weight || 0}×${x.reps}`).join(", ")}`).join("\n");
      return `Тренировка ${dm(e.date)}${h.title ? ` «${h.title}»` : ""}: ${num(e.value).toLocaleString("ru-RU")} из 10.\n\nПочему такая оценка:\n${(e.detail || []).sort((a, b) => a.score - b.score).map((x) => `• ${x.text}`).join("\n") || "• Пока не с чем сравнить."}\n\nПодходы:\n${sets}\n\nКак считается: каждое упражнение сравнивается с последними 10 тренировками с ним (обычный уровень — около 6,5), учитываются сила, объём, рекорды и тренд.\n${e.why.map((w) => `• ${w}`).join("\n")}`;
    }
    if (kind === "program") {
      const lines = item.exercises.map((id) => {
        const ex = exById(id), sets = lastSets(id);
        if (!ex) return "";
        if (!sets.length) return `${ex.name}: нет истории, подберите вес на 8–12 повторов`;
        const up = !assisted(ex.name) && Math.min(...sets.map((x) => x.reps)) >= 12 && Math.max(...sets.map((x) => x.reps)) <= 15;
        return `${ex.name}:\n` + sets.map((x, i) => { const w = x.weight || 0, u = up && w > 0; return `  ${i + 1}) ${u ? w + step(w) : w} кг × ${u ? 8 : x.reps + 1}`; }).join("\n");
      }).filter(Boolean);
      return `Веса по программе «${item.name}»:\n${lines.join("\n")}\n\nПравило: все подходы по 12–15 повторов — вес вверх, иначе +1 повтор.`;
    }
    if (kind === "plan") {
      const sets = lastSets(item.exId);
      if (!sets.length) return `«${item.name}»: пока нет подходов с повторами, план составить не из чего.`;
      let w = Math.max(...sets.map((x) => x.weight || 0));
      const work = sets.filter((x) => (x.weight || 0) === w), n = work.length;
      let r = Math.min(...work.map((x) => x.reps));
      const rows = [];
      for (let i = 1; i <= 6; i++) {
        if (r >= 12 && w > 0 && !assisted(item.name)) { w += step(w); r = 8; } else r += 1;
        rows.push(`Тренировка ${i}: ${n}×${r}${w ? ` по ${num(w)} кг` : ""}`);
      }
      return `План прогрессии «${item.name}»:\n${rows.join("\n")}\n\nНе получилось выполнить все повторы — повторите этот шаг.`;
    }
    const intro = { week: ["Вот ваша неделя.", "Смотрим на последние 7 дней.", "Коротко о неделе."], stall: ["Проверил динамику.", "Посмотрел, где рост остановился.", "Вот что с прогрессом."], review: ["Разобрал тренировки.", "Вот что видно по журналу.", "Сравнил с прошлыми разами."], weights: ["Вот рабочие веса.", "План по весам готов.", "Берите такие цифры."], today: ["Подобрал тренировку.", "Смотрю на восстановление.", "Вот что подходит сейчас."], history: ["Нашёл в журнале.", "Вот ваши результаты.", "Из истории тренировок."], short: ["Уложимся в полчаса.", "Короткий вариант готов.", "Времени мало, берём главное."], kbju: ["Смотрю дневник.", "Вот остаток на сегодня.", "Посчитал по дневнику."], trend: ["Посмотрел замеры.", "Вот тренд веса.", "Что с весом."], forecast: ["Прикинул темп.", "Вот прогноз.", "Посчитал по последним тренировкам."], swap: ["Есть чем заменить.", "Подобрал варианты.", "Вот похожие упражнения."] };
    const why = { week: "сравниваю подходы и объём за 7 дней с предыдущими.", stall: "беру упражнения с 4 и более тренировками и сравниваю 3 последние с прежними.", review: "расчётный максимум = вес × (1 + повторы / 30).", weights: "пока в подходах меньше 12 повторов, растят повторы, а не вес.", today: "выше всех та программа, чьи мышцы восстановлены лучше.", short: "около 8 минут на упражнение, сначала разные группы мышц.", kbju: "цель минус съеденное; продукты с большей долей белка (если белок набран, то углеводов) на калорию идут первыми.", trend: "прямая по замерам за 60 дней, разовые скачки сглажены.", forecast: "темп по расчётному максимуму за 10 последних тренировок. Это ориентир, а не обещание.", swap: "та же группа мышц, впереди то, что вы делали чаще." };
    const sign = (t) => `${pick(intro[kind])}\n${t}${why[kind] ? `\n\nПочему: ${why[kind]}` : ""}`;
    if (kind === "kbju") {
      if (state.settings.kbju === false) return null;
      if (!kb.data.set) return "Сначала задайте цель во вкладке КБЖУ, тогда посчитаю остаток.";
      const g = kGoal(todayISO()), a = kb.data.days[todayISO()] || [];
      const left = [g.k, g.p, g.f, g.c].map((v, i) => Math.round(v - kSum(a, i)));
      const head = `Цель: ${g.k} ккал, Б ${g.p}, Ж ${g.f}, У ${g.c}.\n` + ["Калории", "Белки", "Жиры", "Углеводы"].map((n, i) => `${n}: ${left[i] >= 0 ? `осталось ${left[i]}` : `сверх цели ${-left[i]}`}${i ? " г" : " ккал"}`).join("\n");
      if (left[0] < 50) return sign(`${head}\n\nКалории на сегодня набраны.`);
      const i = left[1] > 10 ? 1 : 3;
      const foods = Object.entries(kFoods()).map(([n, v]) => ({ n, v: v.slice(0, 4).map(Number) })).filter((f) => f.v[0] > 20 && f.v[i] >= 5).sort((x, y) => y.v[i] / y.v[0] - x.v[i] / x.v[0]);
      // порция: закрыть остаток, но не больше 300 г и не выйти за калории
      const list = foods.map((f) => ({ ...f, g: Math.floor(Math.min(300, Math.max(0, left[i]) / f.v[i] * 100, left[0] / f.v[0] * 100) / 10) * 10 })).filter((f) => f.g >= 30).slice(0, 3);
      if (!list.length) return sign(`${head}\n\nПодходящих продуктов в вашей базе не нашёл.`);
      return sign(`${head}\n\nЧем добрать (любой один вариант):\n` + list.map((f) => `• ${f.n}, ${f.g} г: ${Math.round(f.v[0] * f.g / 100)} ккал, ${i === 1 ? "белка" : "углеводов"} ${Math.round(f.v[i] * f.g / 100)} г`).join("\n") + "\n" + list.map((f) => `КБЖУ: ${f.n} | ${f.v.join(" | ")} | ${f.g}`).join("\n"));
    }
    // наклон прямой по точкам [дата, значение], в неделю
    const slope = (pts) => {
      const p = pts.map(([d, v]) => [new Date(d.slice(0, 10) + "T12:00:00").getTime() / 6048e5, v]);
      const mx = p.reduce((a, q) => a + q[0], 0) / p.length, my = p.reduce((a, q) => a + q[1], 0) / p.length;
      const den = p.reduce((a, q) => a + (q[0] - mx) ** 2, 0);
      return den ? p.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0) / den : 0;
    };
    const span = (pts) => pts.length ? (new Date(pts[pts.length - 1][0].slice(0, 10)) - new Date(pts[0][0].slice(0, 10))) / 864e5 : 0;
    if (kind === "trend") {
      const pts = (state.bodyLog || []).filter((b) => b.type === "weight" && b.date.slice(0, 10) >= aiAgo(60)).sort((a, b) => a.date.localeCompare(b.date)).map((b) => [b.date, Number(b.value)]);
      const dates = [...new Set(pts.map((q) => q[0].slice(0, 10)))];
      if (!pts.length) return sign("За последние 60 дней замеров веса нет. Добавьте их в замерах тела.");
      if (dates.length < 2) return sign(`Замеров веса: ${pts.length}, все за ${dateLabel(dates[0]).replace(/\.$/, "")}. Для тренда нужны замеры хотя бы за два разных дня: дата выбирается при добавлении замера.`);
      if (span(pts) < 7) { const first = pts[0][1], last = pts[pts.length - 1][1], d = last - first; return sign(`С ${dateLabel(dates[0])} по ${dateLabel(dates[dates.length - 1])}: было ${num(first)} кг, стало ${num(last)} кг (${d > 0 ? "+" : d < 0 ? "−" : ""}${num(Math.abs(d))} кг). Темп в неделю посчитаю, когда между замерами будет от 7 дней.`); }
      const k = slope(pts), dir = Math.abs(k) < 0.1 ? "держится на месте" : `${k > 0 ? "растёт" : "снижается"} примерно на ${num(Math.abs(k))} кг в неделю`;
      let food = "";
      const days = Object.keys(kb.data.days).filter((d) => d >= aiAgo(14) && d < todayISO() && kb.data.days[d].length);
      if (state.settings.kbju !== false && kb.data.set && days.length >= 4) {
        const avg = Math.round(days.reduce((a, d) => a + kSum(kb.data.days[d], 0), 0) / days.length);
        food = `\nПо дневнику за ${days.length} дн.: в среднем ${avg} ккал при цели ${kGoal(todayISO()).k}. Если записано не всё, цифра занижена.`;
      }
      return sign(`Вес: ${pts[0][1]} → ${pts[pts.length - 1][1]} кг за ${Math.round(span(pts))} дн., ${dir}.${food}`);
    }
    if (kind === "forecast") return paceText(item);
    if (kind === "week") {
      const low = Object.values(muscleRecoveryData()).sort((a, b) => b.pct - a.pct).slice(0, 2).map((m) => m.name);
      return sign(`${aiWeek()}\nСовет: сильнее всего восстановились ${low.join(" и ")}, их можно взять следующими.`);
    }
    if (kind === "stall") {
      const l = aiStall();
      return sign(l.length ? `Нет роста 3 тренировки:\n${l.map((v) => v.replace(":", " —")).join("\n")}\n\nЧто сделать: добавьте 1 повтор в первом подходе. Не выходит: снизьте вес на 10% и наберите на 2–3 повтора больше.` : "Застоя не нашёл: по упражнениям с 4 и более тренировками результат растёт.");
    }
    if (kind === "review") {
      if (!hist.length) return sign("История пока пустая, разбирать нечего.");
      const up = [], down = [], seen = new Set();
      for (const it of hist.slice(0, 5).flatMap((h) => h.items || [])) {
        if (seen.has(it.exId)) continue;
        seen.add(it.exId);
        const [a, b] = done(it.exId).map(itemBestE1RM);
        if (!a || !b) continue;
        const p = num((a / b - 1) * 100);
        if (p > 0.5) up.push(`${it.name} +${p}%`);
        else if (p < -2) down.push(`${it.name} ${p}%`);
      }
      return sign(`Последние тренировки против предыдущих (расчётный максимум):\nРастёт:${up.map((x) => `\n- ${x}`).join("") || " пока нет"}\n\nПросело:${down.map((x) => `\n- ${x}`).join("") || " ничего"}\n\n${down.length ? "Совет: в просевших повторите прошлый вес и доберите повторы." : "Совет: продолжайте в том же режиме."}\n\n${aiWeek()}`);
    }
    if (kind === "weights") {
      // следующая: идущая тренировка, иначе программа, которую дольше всех не делали
      const last = (p) => hist.find((h) => h.title === p.name)?.date || "";
      const aw = state.activeWorkout, prog = state.programs.filter((p) => p.exercises.some((id) => done(id).length)).sort((a, b) => last(a).localeCompare(last(b)))[0];
      const ids = aw?.items.length ? aw.items.map((it) => it.exId) : prog?.exercises || [];
      const lines = ids.map((id) => {
        const ex = exById(id), sets = (done(id)[0]?.sets || []).filter((x) => !x.sec && x.reps > 0);
        if (!ex || !sets.length) return "";
        const w = Math.max(...sets.map((x) => x.weight || 0)), work = sets.filter((x) => (x.weight || 0) === w);
        const min = Math.min(...work.map((x) => x.reps));
        // 12–15 повторов во всех рабочих подходах: вес вверх; иначе +1 повтор
        const heavier = w > 0 && min >= 12 && min <= 15 && !/гравитрон|с помощью|ассист/i.test(ex.name);
        const next = heavier ? w + (w < 20 ? 1 : 2.5) : w;
        return `${ex.name}: ${work.map((x) => `${next}×${heavier ? 8 : x.reps + 1}`).join(", ")}`;
      }).filter(Boolean);
      if (!lines.length) return null;
      return sign(`${aw?.items.length ? "Текущая тренировка" : `Следующая по очереди: «${prog.name}»`}\n${lines.join("\n")}\n\nПравило: 12–15 повторов во всех подходах, тогда вес растёт; иначе +1 повтор.`);
    }
    if (kind === "swap") {
      const used = new Set(state.activeWorkout?.items.map((v) => v.exId));
      const list = state.exercises.filter((v) => v.muscle === item.muscle && v.id !== item.exId && !used.has(v.id)).sort((a, b) => done(b.id).length - done(a.id).length).slice(0, 3);
      if (!list.length) return null;
      return sign(`Замены для «${item.name}» (та же группа мышц, сначала привычные):\n` + list.map((v) => `ЗАМЕНА: ${item.name} | ${v.name}`).join("\n"));
    }
    const ready = (p) => {
      const ms = p.exercises.map((id) => exById(id)?.muscle).filter(Boolean), r = muscleRecoveryData();
      return ms.length ? ms.reduce((a, m) => a + (r[m]?.pct ?? 100), 0) / ms.length : 0;
    };
    const lastDay = (p) => hist.find((h) => h.title === p.name)?.date || "";
    const best = () => state.programs.map((p) => ({ p, r: ready(p) })).filter((x) => x.r > 0).sort((a, b) => b.r - a.r || lastDay(a.p).localeCompare(lastDay(b.p)))[0];
    if (kind === "today") {
      const b = best();
      if (!b) return null;
      return sign(`Сегодня лучше «${b.p.name}»: мышцы восстановлены в среднем на ${Math.round(b.r)}%.\n${b.p.exercises.map((id) => exById(id)?.name).filter(Boolean).map((x) => `- ${x}`).join("\n")}${b.r < 60 ? "\nВосстановление низкое, можно взять день отдыха." : ""}`);
    }
    if (kind === "history") {
      const l = hist.flatMap((h) => (h.items || []).filter((x) => x.exId === item.exId && x.sets?.length).map((x) => ({ d: h.date.slice(0, 10), x }))), top = Math.max(0, ...l.map((v) => itemBestE1RM(v.x)));
      if (!l.length) return sign(`«${item.name}»: записей пока нет.`);
      return sign(`${item.name}\n${l.slice(0, 3).map((v) => `${dateLabel(v.d)} — ${v.x.sets.map((y) => setShort(y)).join(", ")}`).join("\n")}${top ? `\nРекорд (расчётный максимум): ${num(top)} кг.` : ""}`);
    }
    if (kind === "short") {
      const aw = state.activeWorkout, b = best();
      const fits = (e) => item?.half === "down" ? e.muscle === "Ноги" : !["Ноги", "Пресс"].includes(e.muscle);
    let all = (aw?.items.length ? aw.items.map((it) => it.exId) : b?.p.exercises || []).map(exById).filter((e) => e && fits(e));
    const own = all.length > 0; if (!own) all = state.exercises.filter(fits);
      if (!all.length) return null;
      // около 8 минут на упражнение; сначала по одному на каждую группу, порядок программы
      const first = all.filter((e, i) => all.findIndex((v) => v.muscle === e.muscle) === i);
      const pick = [...first, ...all.filter((e) => !first.includes(e))].slice(0, 4);
      return sign(`На 30 минут${aw?.items.length || !own || !b ? "" : ` из «${b.p.name}»`}, по 3 подхода:\n` + pick.map((e) => {
        const sets = (done(e.id)[0]?.sets || []).filter((x) => !x.sec && x.reps > 0).slice(-3);
        return sets.length ? `${e.name}: ${sets.map((x) => `${x.weight || 0}×${x.reps}`).join(", ")}` : e.name;
      }).join("\n") + pick.flatMap((e) => (done(e.id)[0]?.sets || []).filter((x) => !x.sec && x.reps > 0).slice(-3).map((x) => `\nПЛАН: ${e.name} | ${x.weight || 0} | ${x.reps}`)).join(""));
    }
    return null;
  }
  // конструктор программ: цель, дни, инвентарь, время
  const AI_GOALS = { mass: ["Масса", "3–4 подхода по 8–12"], power: ["Сила", "4–5 подходов по 3–6 в первых двух, дальше 3 по 6–8"], cut: ["Похудение", "3 подхода по 12–15, отдых 45–60 с; вес тела снижает в первую очередь дефицит калорий"] };
  function aiBuild(goal, days, place, min) {
    const full = [["Ноги", "Грудь", "Спина", "Плечи", "Пресс", "Бицепс"], ["Спина", "Ноги", "Плечи", "Грудь", "Трицепс", "Пресс"], ["Грудь", "Спина", "Ноги", "Бицепс", "Трицепс", "Пресс"]];
    const upper = ["Грудь", "Спина", "Плечи", "Спина", "Бицепс", "Трицепс"], lower = ["Ноги", "Ноги", "Пресс", "Ноги", "Ноги", "Пресс"];
    const plan = days === 4 ? [["Верх А", upper], ["Низ А", lower], ["Верх Б", upper], ["Низ Б", lower]]
      : days === 3 && goal === "mass" ? [["Жимы", ["Грудь", "Плечи", "Грудь", "Трицепс", "Плечи", "Трицепс"]], ["Тяги", ["Спина", "Спина", "Бицепс", "Спина", "Предплечье", "Бицепс"]], ["Ноги", lower]]
      : full.slice(0, days).map((m, i) => [`Всё тело ${"АБВ"[i]}`, m]);
    const count = {};
    for (const it of state.history.flatMap((h) => h.items || [])) count[it.exId] = (count[it.exId] || 0) + 1;
    // инвентарь в базе не записан, поэтому определяем по названию
    const fits = (e) => place === "gym" || (/гантел|отжиман|подтяг|планк|скручив|выпад|брусь|свой вес|подъ[её]м ног/i.test(e.name) && !/штанг|тренаж|блок|смит|гравитрон/i.test(e.name));
    const rank = (e) => (/жим|присед|тяга|подтяг/i.test(e.name) ? 100 : 0) + (goal === "power" && /штанг/i.test(e.name) ? 50 : 0) + Math.min(count[e.id] || 0, 40);
    const usedAll = new Set();
    return plan.map(([title, muscles]) => {
      const day = [];
      for (const m of muscles.slice(0, Math.max(2, Math.round(min / 15) + 2))) {
        const list = state.exercises.filter((e) => e.muscle === m && fits(e) && !day.includes(e)).sort((a, b) => usedAll.has(a.id) - usedAll.has(b.id) || rank(b) - rank(a));
        if (list[0]) { day.push(list[0]); usedAll.add(list[0].id); }
      }
      return { name: `${AI_GOALS[goal][0]}: ${title}`, list: day.map((e) => e.name) };
    }).filter((d) => d.list.length);
  }
  function aiBuildText(goal, days, place, min) {
    const plan = aiBuild(goal, days, place, min);
    if (!plan.length) return "Не нашёл в базе подходящих упражнений.";
    return `Программа готова: ${AI_GOALS[goal][0].toLowerCase()}, ${days} дн. в неделю, ${min} мин.\nПодходы: ${AI_GOALS[goal][1]}.\n\n` + plan.map((d) => `ПРОГРАММА: ${d.name} | ${d.list.join("; ")}`).join("\n") + "\nСохраните нужные дни кнопками ниже.";
  }
  // продукт из ответа ИИ в свою базу: значения можно поправить перед сохранением
  function aiSaveFood(f) {
    const d = document.createElement("dialog"), labels = ["Калории", "Белки", "Жиры", "Углеводы", "Порция, г"];
    d.className = "card ai-box";
    d.innerHTML = `<strong>Запомнить продукт (на 100 г)</strong><label class="small">Название<input data-n value="${esc(f.name)}"></label>` + [...f.v, f.g].map((v, i) => `<label class="small">${labels[i]}<input inputmode="decimal" data-v value="${v}"></label>`).join("") + `<label class="small"><input type="checkbox" data-est> Это оценка блюда, не этикетка</label><div class="small" data-warn></div><button class="btn mt-s" data-ok>Сохранить</button><button class="btn secondary mt-s" data-x>Отмена</button>`;
    const name = () => d.querySelector("[data-n]").value.trim().slice(0, 60) + (d.querySelector("[data-est]").checked ? " (оценка)" : "");
    const check = () => {
      const taken = !!kFoods()[name()];
      d.querySelector("[data-warn]").textContent = taken ? "Такое название уже есть. Замените значения или впишите другое имя." : "";
      d.querySelector("[data-ok]").textContent = taken ? "Заменить" : "Сохранить";
    };
    d.addEventListener("input", check);
    d.addEventListener("click", (e) => {
      e.stopPropagation();
      if (e.target.closest("[data-ok]")) {
        const n = name(), v = [...d.querySelectorAll("[data-v]")].map((x) => Math.max(0, parseNum(x.value) || 0));
        if (!d.querySelector("[data-n]").value.trim()) return;
        kb.data.hidden = kb.data.hidden.filter((x) => x !== n);
        kb.data.foods[n] = v;
        kSave(); d.close(); toast("Продукт сохранён");
      } else if (e.target.closest("[data-x]")) d.close();
    });
    d.addEventListener("close", () => d.remove());
    document.body.append(d); d.tabIndex = -1; d.showModal(); d.focus(); check();
  }
  // «творог 200 г»: находим продукты в базе; null = пусть отвечает ИИ
  function aiEat(t) {
    if (state.settings.kbju === false || t.length > 90 || /\?|сколько|можно|почему|чем |полезн|замен|трениров/i.test(t)) return null;
    const verb = /^(?:я\s+)?(добавь|добавить|съел[а]?|записать|запиши)(?:\s+в дневник)?\s+/i, asked = verb.test(t);
    const foods = Object.entries(kFoods()).map(([n, v]) => ({ n, v, s: aiStems(n.replace("(оценка)", "")) })).filter((f) => f.s.length);
    const out = [];
    const W = { один: 1, одно: 1, одну: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6 };
    for (const part of t.replace(verb, "").replace(/(^|\s)(один|одно|одну|два|две|три|четыре|пять|шесть)(?=\s)/gi, (s, a, w) => a + W[w.toLowerCase()]).split(/\s+и\s+|,\s+|\+/)) {
      const m = part.match(/(\d+(?:[.,]\d+)?)\s*(?:грамм[а-я]*|гр|г)(?![а-яё])/i), pc = part.match(/(\d+)\s*шт[а-я]*/i) || (!m && part.trim().match(/^(\d{1,2})(?=\s+[а-яё])/i)), words = aiStems(part.replace(m?.[0] || "", "").replace(pc?.[0] || "", ""));
      if (!words.length || (!m && !pc && !asked)) return null;
      // все слова сообщения должны быть в названии; точное название важнее похожих
      let hit = foods.filter((f) => words.every((w) => f.s.includes(w)));
      const exact = hit.filter((f) => aiNorm(f.n) === aiNorm(part.replace(m?.[0] || "", "").replace(pc?.[0] || "", "")));
      if (exact.length) hit = exact;
      if (!hit.length) return null;
      out.push(hit.slice(0, 5).map((f) => ({ name: f.n, v: f.v.slice(0, 4), g: m ? aiNum(m[1]) : (pc ? Number(pc[1]) : 1) * (f.v[4] || 100) })));
    }
    return out;
  }
  const aiEatText = (list) => "Нашёл в вашей базе. Проверьте граммы и добавьте в дневник.\n" + list.map((f) => `• ${f.name}, ${f.g} г: ${Math.round(f.v[0] * f.g / 100)} ккал`).join("\n") + "\n" + list.map((f) => `КБЖУ: ${f.name} | ${f.v.join(" | ")} | ${f.g}`).join("\n") + "";
  // синонимы и одна опечатка в слове длиной от 5 букв
  function aiClean(t) {
    const syn = { "жал": "жим", "жала": "жим", "жму": "жим", "пожму": "жим", "бенч": "жим лежа", "присед": "приседания", "качать": "тренировать", "покачать": "тренировать", "плато": "застой", "треня": "тренировка", "треню": "тренировку", "щас": "сейчас" };
    const vocab = ["итоги", "неделя", "неделю", "недели", "застой", "разбор", "разбери", "тренировки", "тренировку", "тренировка", "тренировать", "следующий", "следующую", "сегодня", "рекорд", "прошлый", "история", "сколько", "замени", "заменить", "замена", "времени", "минут", "быстрая", "короткая", "осталось", "добрать", "калорий", "калории", "белка", "белок", ...state.exercises.flatMap((e) => aiNorm(e.name).split(" "))].filter((w) => w.length > 4);
    const near = (a, b) => {
      if (Math.abs(a.length - b.length) > 1) return false;
      let i = 0;
      while (i < a.length && a[i] === b[i]) i++;
      const x = a.slice(i), y = b.slice(i);
      // замена, пропуск, лишняя или две переставленные буквы
      return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
    };
    return aiNorm(t).replace(/[?!:;]/g, " ").split(" ").filter(Boolean).map((w) => syn[w] || (w.length < 5 || vocab.includes(w) ? w : vocab.find((v) => near(w, v)) || w)).join(" ");
  }
  // набранный вопрос: считаем сами только при уверенном совпадении, иначе null и отвечает ИИ
  function aiAskLocal(t) {
    const s = t.toLowerCase().replace(/ё/g, "е");
    const exs = state.exercises.filter((v) => { const n = aiStems(v.name); return n.length && n.every((w) => aiStems(s).includes(w)); }).sort((a, b) => b.name.length - a.name.length)[0];
    if (/^(покажи |дай |какой |рассчитай )?(у меня |мой )?(темп (роста|увеличения|прибавки)( рабоч[а-я]+)?( веса| весов)?|прогноз(ы|ирование)?( моих)? рекордов)( по всем упражнениям)?[?.!]*$/.test(s.trim())) return ["forecast", { all: true }];
    if (/темп[а-я]* (роста|увеличения|прибавки)/.test(s) && exs && !/вес[а-я]* тела/.test(s)) return ["forecast", { exId: exs.id, name: exs.name }];
    if (/план.*прогресс|прогресс.*план/.test(s) && exs) return ["plan", { exId: exs.id, name: exs.name }];
    if (/вес/.test(s) && /программ|подход/.test(s)) {
      const words = (x) => x.toLowerCase().replace(/тт/g, "т").split(/[^a-zа-я]+/).filter((w) => w.length > 3).map((w) => w.slice(0, 4));
      const asked = words(s), best = state.programs.map((p) => ({ p, k: words(p.name).filter((w) => asked.includes(w)).length })).sort((a, b) => b.k - a.k)[0];
      if (best?.k) return ["program", best.p];
    }
    if (/(мышц|групп)[^.?!]*меньше всего|меньше всего[^.?!]*(мышц|трениру|кача)|отстающ[а-я]* (мышц|групп)/.test(s)) return ["least"];
    if (/(составь|подбери|дай)( мне)? тренировку|тренировк[ау] на сегодня/.test(s) && !/программ/.test(s)) return ["today"];
    if (/покажи[^.?!]*прогресс|(мой|как) прогресс/.test(s) && !exs) return ["review"];
    if (/оценк|разбор трениров|разбери трениров/.test(s)) {
      const months = ["янв", "фев", "мар", "апр", "ма[йя]", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"];
      const a = s.match(new RegExp(`(\\d{1,2}) (${months.join("|")})`)), b = s.match(/(\d{1,2})\.(\d{2})/);
      const day = Number(a?.[1] || b?.[1]), mon = a ? months.findIndex((m) => new RegExp("^" + m).test(a[2])) + 1 : Number(b?.[2]);
      let date = "";
      if (day && mon) { const md = `-${String(mon).padStart(2, "0")}-${String(day).padStart(2, "0")}`; date = sortedHistory().find((h) => h.date.slice(4, 10) === md)?.date.slice(0, 10) || "none"; }
      else { const v = s.match(/(\d)[,.](\d)/); if (v) date = scoreSeries().filter((x) => x.value === Number(v[1] + "." + v[2])).pop()?.date.slice(0, 10) || "none"; }
      return ["workout", { date }];
    }
    return null;
  }
  function aiIntent(t) {
    const own = aiAskLocal(t);
    if (own) return own;
    if (t.length > 70) return null;
    const q = aiClean(t);
    if (/почему|зачем|как |программ|состав|созда|боль|болит|травм| не (хочу|надо|могу)/.test(q + " ")) return null;
    const ex = state.exercises.filter((v) => { const n = aiStems(v.name); return n.length && n.every((w) => aiStems(q).includes(w)); }).sort((a, b) => b.name.length - a.name.length)[0];
    const item = ex && { exId: ex.id, name: ex.name, muscle: ex.muscle };
    if (/прогноз|когда/.test(q) && item) return ["forecast", { ...item, target: Number(q.match(/(?:^| )(\d{2,3})(?= |$)/)?.[1]) || 0 }];
    if (/замен/.test(q)) return item ? ["swap", item] : null;
    if (item) return /прошл|рекорд|истори|сколько/.test(q) && !/стоит|надо|нужно/.test(q) ? ["history", item] : null;
    const rules = [["trend", /(тренд|динамика|меняется|измен).*вес|вес тела/], ["kbju", /(кбжу|калори|ккал|белк|белок|углевод).*(остал|добрать|добить|доесть)|(остал|добрать|добить|доесть).*(кбжу|калори|ккал|белк|белок|углевод)/], ["week", /итог.*недел|недел.*итог|как прошла недел/], ["stall", /застой|не растет|нет прогресса/], ["review", /(разбор|разбери).*трениров/], ["weights", /(как|сколько).*вес.*(следующ|сегодня|брать|взять)|^веса? на /], ["today", /что (мне )?(сегодня |сейчас )?тренировать|(что|какая) .*тренировк[аиу] сегодня/], ["short", /мало времени|(коротк|быстр).*трениров|трениров.*(на )?(30|полчаса|20) ?мин|на полчаса/]];
    const hit = rules.find(([, re]) => re.test(q));
    return hit ? [hit[0]] : null;
  }
  // кнопки под ответом тренера
  function aiActions(x, i) {
    const done = x.done || {}, btn = (kind, label, extra = "") => done[kind + extra] || (kind === "food" && x.added) ? `<div class="muted small">✓ Готово</div>` : `<button class="btn sm mt-s" data-act="${kind}" data-i="${i}" data-n="${extra}">${label}</button>`;
    let html = "";
    const more = x.more && !done.more ? `<button class="ai-more" data-act="more" data-i="${i}" style="display:block;margin:6px 0 0 auto;padding:2px 0;background:none;border:0;color:inherit;opacity:.6;font-size:13px">Расширить ответ ›</button>` : "";
    const foods = state.settings.kbju !== false ? aiFoods(x.t) : [];
    if (foods.length) html += `<div class="ai-food">` + foods.map((f, n) => `${aiAsked(f.name, x.q) ? "" : `<div class="small">⚠️ Этого нет в вашем сообщении. Чтобы добавить, впишите граммы.</div>`}<div class="small">${esc(f.name)}. На 100 г: ккал ${f.v[0]} · Б ${f.v[1]} · Ж ${f.v[2]} · У ${f.v[3]}</div><input inputmode="decimal" value="${aiAsked(f.name, x.q) ? f.g : 0}" aria-label="Граммы">${foods.length > 1 ? `<button class="btn secondary sm mt-s" data-act="save" data-i="${i}" data-n="${n}">Запомнить продукт</button>` : ""}`).join("") + `<select aria-label="Приём пищи">${K_MEALS.map((n) => `<option${n === kMealNow() ? " selected" : ""}>${n}</option>`).join("")}</select><div class="ai-two">${btn("food", foods.length > 1 ? "Добавить всё" : "В дневник")}${foods.length === 1 ? `<button class="btn secondary sm mt-s" data-act="save" data-i="${i}" data-n="0">Запомнить продукт</button>` : ""}</div></div>`;
    const plan = aiPlan(x.t);
    const apply = plan.length ? `<div style="margin-top:14px;border-top:1px solid var(--line);padding-top:6px">${btn("plan", "Применить к тренировке")}</div>` : "";
    aiLines(x.t, "ЗАМЕНА").forEach((p, n) => { html += btn("swap", `Заменить на «${esc(p[1] || "")}»`, String(n)); });
    let prog = ""; aiLines(x.t, "ПРОГРАММА").forEach((p, n) => { prog += `<div class="small"><strong>${esc(p[0])}</strong>: ${esc(p[1] || "")}</div>` + btn("prog", "Сохранить в «Программы»", String(n)); });
    x.progHtml = prog + apply; return html + more;
  }
  function aiRun(x, el) {
    const kind = el.dataset.act, n = Number(el.dataset.n || 0);
    if (kind === "food") {
      const row = el.closest(".ai-food"), inputs = row.querySelectorAll("input");
      const list = aiFoods(x.t).map((f, k) => ({ f, g: parseNum(inputs[k].value || inputs[k].dataset.was) || 0 })).filter((r) => r.g > 0 && r.f.v.some((v) => v > 0));
      if (!list.length) { toast("Сначала сохраните КБЖУ продукта и укажите граммы"); return; }
      for (const { f, g } of list) (kb.data.days[todayISO()] ||= []).push({ meal: row.querySelector("select").value, name: `${f.name}, ${g} г`, g: 100, v: f.v.map((v) => Math.round(v * g / 10) / 10), quick: true });
      kSave();
    } else if (kind === "prog") {
      const p = aiLines(x.t, "ПРОГРАММА")[n], ids = [...new Set((p[1] || "").split(";").map((s) => aiEx(s)?.id).filter(Boolean))];
      if (!ids.length) { toast("Упражнения не найдены в базе"); return; }
      state.programs.push({ id: uid("p"), name: p[0].slice(0, 60), exercises: ids });
      const lost = p[1].split(";").filter((s) => s.trim() && !aiEx(s)).length;
      if (lost) toast(`Не найдено в базе: ${lost}`);
    } else if (kind === "swap") {
      const [from, to] = aiLines(x.t, "ЗАМЕНА")[n], aw = state.activeWorkout, ex = aiEx(to);
      const at = aw ? aw.items.findIndex((it) => aiNorm(it.name) === aiNorm(from)) : -1;
      if (!ex || at < 0 || aw.items.some((it) => it.exId === ex.id)) { toast("Не получилось заменить"); return; }
      const old = aw.items[at];
      // сделанные подходы не теряем: тогда новое упражнение встаёт следом
      if (old.sets.length || old.ss || aw.items.some((it) => it.ss === old.exId)) aw.items.splice(at + 1, 0, makeItem(ex)); else aw.items[at] = makeItem(ex);
    } else {
      const found = aiPlan(x.t);
      if (!found.length) { toast("Упражнения не найдены в базе"); return; }
      if (!state.activeWorkout) startWorkout(null);
      const items = state.activeWorkout.items;
      for (const { ex, sets } of found) {
        let it = items.find((v) => v.exId === ex.id);
        if (!it) items.push(it = makeItem(ex));
        it.draftSets = sets.map(([w, r]) => ({ w: String(w), r: String(r) }));
      }
    }
    (x.done ||= {})[kind + (el.dataset.n || "")] = true;
    saveState(); render();
  }
  // только данные подключения, без чата (Профиль → ИИ-Помощник)
  function aiSetup() {
    const c = aiCfg(), d = document.createElement("dialog");
    d.className = "card ai-box";
    d.innerHTML = `<div class="row-between"><strong>ИИ-Помощник: подключение</strong><button class="icon-btn" data-x aria-label="Закрыть">×</button></div><input data-c="url" placeholder="Адрес функции (https://…)" value="${esc(c.url || "")}"><input data-c="pass" type="password" placeholder="Пароль функции" value="${esc(c.pass || "")}"><input data-c="key" type="password" placeholder="Свой ключ GigaChat (необязательно)" value="${esc(c.key || "")}"><p class="muted small">Сохраняется на этом устройстве.</p>`;
    d.addEventListener("input", (e) => { const k = e.target.dataset.c; if (k) try { localStorage.setItem(AI_KEY, JSON.stringify({ ...aiCfg(), [k]: e.target.value.trim() })); } catch (_) {} });
    d.addEventListener("click", (e) => { e.stopPropagation(); if (e.target.closest("[data-x]")) d.close(); });
    d.addEventListener("close", () => { if (d.contains($("toast"))) document.body.append($("toast")); d.remove(); setTimeout(() => document.activeElement?.blur(), 0); });
    document.body.append(d); d.showModal();
  }
  function aiOpen() {
    if (document.querySelector(".ai-chat")) return;
    const d = document.createElement("dialog");
    let log = aiLoad().filter((x) => x && typeof x.t === "string"), busy = false, failed = null;
    d.className = "card ai-box ai-chat";
    d.innerHTML = `<header class="ai-head"><button class="ai-nav" data-x aria-label="Назад">‹</button><div class="ai-who"><strong>ИИ-Помощник</strong><small>GigaChat · может ошибаться</small></div><button class="ai-nav ai-trash" data-clear aria-label="Очистить чат"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5"/></svg></button></header>
      <div class="ai-log" aria-live="polite"></div>
      <div class="ai-quick"><button class="qq-head" data-menu aria-expanded="false"><span class="gt-sel-lbl">Быстрые вопросы</span><span class="gt-sel-chev">${chev("right")}</span></button><div class="ai-menu" hidden><button data-kind="workout">Разбор тренировки</button><button data-kind="program">Веса по программе</button><button data-kind="plan">План прогрессии</button>${state.settings.kbju !== false ? `<button data-kind="kbju">Что осталось по КБЖУ</button>` : ""}<button data-kind="today">Что тренировать сегодня</button><button data-kind="history">История упражнения</button><button data-kind="trend">Тренд веса тела</button><button data-kind="forecast">Темп роста и прогноз</button><button data-kind="short">Мало времени (30 мин)</button><button data-kind="review">Разбор тренировок</button><button data-kind="weights">Веса на следующий раз</button><button data-kind="swap">Заменить упражнение</button><button data-kind="prog">Программа под цель</button><button data-kind="week">Итоги недели</button><button data-kind="stall">Где застой</button></div></div>
      <div class="ai-send"><label class="ai-round" aria-label="Фото еды">+<input type="file" accept="image/*" hidden></label><textarea rows="1" placeholder="Сообщение" aria-label="Сообщение"></textarea><button class="ai-round go" data-send aria-label="Отправить">↑</button></div>`;
    d.querySelector(".ai-quick").addEventListener("touchmove", (e) => { const m = e.target.closest(".ai-menu"); if (e.cancelable && (!m || m.scrollHeight <= m.clientHeight + 1)) e.preventDefault(); }, { passive: false, capture: true });
    const pickers = () => d.querySelectorAll(".ai-log .ai-msg").forEach((msg) => {
      const opts = [...msg.querySelectorAll(":scope > button:is([data-run],[data-hist],[data-build],[data-mg],[data-pick],[data-swap],[data-own],[data-act=swap],[data-act=prog])")];
      if (!opts.length) return;
      const w = document.createElement("div");
      w.className = "gt-sel ai-pick";
      w.innerHTML = `<button type="button" class="gt-sel-head" aria-expanded="false"><span class="gt-sel-lbl">Выбрать</span><span class="gt-sel-right"><span class="gt-sel-chev">${chev("right")}</span></span></button><div class="gt-sel-panel"><div class="gt-sel-inner"><div class="gt-sel-list"></div></div></div>`;
      if (opts[0].dataset.act === "prog") msg.append(w); else opts[0].before(w);
      opts.forEach((b) => { const title = b.dataset.act === "prog" && b.previousElementSibling?.querySelector("strong"); if (title) b.textContent = `Сохранить «${title.textContent}»`; b.className = "gt-sel-opt"; w.querySelector(".gt-sel-list").append(b); });
      msg.querySelectorAll(":scope > br").forEach((x) => x.remove());
      w.firstElementChild.addEventListener("click", (ev) => {
        ev.stopPropagation();
        w.firstElementChild.setAttribute("aria-expanded", String(w.classList.toggle("open")));
      });
      enhanceSelects(msg);
    });
    d.addEventListener("click", (ev) => {
      const head = ev.target.closest(".ai-log .gt-sel-head");
      if (!head) return;
      const w = head.closest(".gt-sel"), list = w.querySelector(".gt-sel-list");
      setTimeout(() => {
        if (!w.classList.contains("open")) return;
        const rows = list.children, fifth = rows[4];
        list.style.maxHeight = fifth ? `${fifth.getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top + 6}px` : "none";
        setTimeout(() => {
          const over = w.getBoundingClientRect().bottom - d.querySelector(".ai-quick").getBoundingClientRect().top + 12;
          if (over > 0) d.querySelector(".ai-log").scrollBy({ top: over, behavior: "smooth" });
        }, 120);
      }, 380);
    }, true);
    new MutationObserver(pickers).observe(d, { childList: true, subtree: true });
    document.body.append(d); d.tabIndex = -1; d.showModal(); d.focus();
    document.documentElement.classList.add("ai-page");
    const box = d.querySelector(".ai-log"), area = d.querySelector("textarea");
    // закрытие с анимацией: окно уезжает вправо
    const leave = () => { if (d.classList.contains("leaving")) return; d.classList.add("leaving"); setTimeout(() => d.close(), 240); };
    const draw = (fresh) => {
      box.innerHTML = log.map((x, i) => {
        return `<div class="ai-msg${x.me ? " me" : ""}${fresh && i === log.length - 1 ? " in" : ""}">${x.as ? `<div class="muted small" style="margin-bottom:4px">Понял как: «${esc(x.as)}»</div>` : ""}${!x.me && /^Итоги: /.test(x.t) ? reportCard(x.t) : !x.me && /^Темп роста: /.test(x.t) ? paceCard(x.t) : esc(x.me ? x.t : x.t.replace(/\*\*|^#+ /gm, "").replace(/^\s*(КБЖУ|ПЛАН|ЗАМЕНА|ПРОГРАММА):.*\|.*$/gmi, "").replace(/\n\s*\n(\s*\n)+/g, "\n\n").trim())}${x.me ? "" : aiActions(x, i)}${!reportRef(x.t) && (x.sent || x.src) ? `<details class="muted small" style="margin-top:6px"><summary>Что отправлено</summary><div style="white-space:pre-wrap;user-select:text;-webkit-user-select:text">${x.sent ? `Отвечал ИИ. Ему отправлено:\n\n${esc(x.sent)}` : "Отвечало приложение по формуле, в ИИ ничего не отправлялось."}</div></details>` : ""}${x.me ? "" : x.progHtml || ""}</div>`;
      }).join("") || `<p class="muted small">Спросите о тренировках или еде.</p>`;
      if (busy) box.insertAdjacentHTML("beforeend", `<div class="ai-msg wait">Думаю…</div>`);
      if (failed) box.insertAdjacentHTML("beforeend", `<div class="ai-msg">${esc(failed.why)}<br><button class="btn sm mt-s" data-retry>Повторить</button></div>`);
      enhanceSelects(box);
      box.scrollTop = box.scrollHeight;
    };
    const push = (t, me) => { log.push({ t, me }); log = log.slice(-40); aiStore(log); draw(true); };
    const guarded = (shown, text) => {
      const g = aiGuard(text, log);
      if (!g) return false;
      failed = null; push(shown, true); push(g.t, false);
      if (g.pain) { log[log.length - 1].pain = true; aiStore(log); }
      return true;
    };
    const ask = async (shown, question, image, extra = "", again = false) => {
      const cfg = aiCfg();
      if (busy) return false;
      if (!extra && guarded(shown, image ? shown : question)) return true;
      if (!/^https:/.test(cfg.url || "")) {
        const food = extra.startsWith("КБЖУ-запрос") && question.match(/^КБЖУ (.+) (\d+(?:\.\d+)?) г$/);
        push(shown, true);
        push(food ? `«${food[1]}» нет в вашей базе, а ИИ не подключён. Нажмите «Запомнить продукт» и впишите значения с этикетки.\nКБЖУ: ${food[1]} | 0 | 0 | 0 | 0 | ${food[2]}` : "Подключите помощника: Профиль → «ИИ-Помощник».", false);
        if (food) { log[log.length - 1].q = shown; aiStore(log); draw(); }
        area.value = ""; return false; }
      busy = true; failed = null;
      if (again) draw(); else push(shown, true);
      const wide = extra.startsWith("Расчёт приложения");
      const foodQ = extra.startsWith("КБЖУ-запрос");
      const isProg = !wide && /(состав|созда|придума|сделай)[^.?!]*пр[ао]грамм/i.test(question);
      const isSwap = !wide && /замен/i.test(question);
      const isPlan = !wide && !isProg && !isSwap && /(^|[^а-яё])вес(а|ов)?([^а-яё]|$)|рабоч|на следующ|на завтраш/i.test(question);
      if (isPlan && !extra) extra = aiProgram(question) || "Программы пользователя: " + state.programs.map((p) => p.name).join("; ");
      if (isProg && !extra) extra = "Названия бери только из списка: " + state.exercises.map((e) => e.name).join("; ");
      if (!extra && !isPlan && !isProg) extra = aiKnown(question);
      let rule = wide ? "Не пересчитывай и не повторяй ответ. Перепроверь данные, дополни ответ и сделай детализированный анализ: подробно опиши каждый минус и каждый плюс. Если меняешь замену, пиши строкой ЗАМЕНА: старое | новое" : isProg ? "На каждый день напиши строку: ПРОГРАММА: название | упражнение; упражнение"
        : isSwap ? "Каждую замену напиши строкой: ЗАМЕНА: старое | новое"
        : isPlan ? "На каждое упражнение напиши только одну строку вида: Название: вес×повторы, вес×повторы, вес×повторы. Названия не меняй."
        : "";
      if (foodQ) rule = "";
      // вопрос, правило и данные идут первыми: функция обрезает длинный текст с конца
      // продолжение: уточнение или ответ на вопрос тренера; тогда берём 3 прошлые пары реплик
      const before = log.slice(0, -1), lastAi = [...before].reverse().find((x) => !x.me)?.t || "";
      const follow = wide || question.length < 25 || /\?|уточни|не хватает/i.test(lastAi) || /^\s*(а|и|тогда|почему|подробнее|еще|ещё)[\s,?]|(^|\s)(это|этот|эти|него|них|там)([\s,?.]|$)/i.test(question);
      // тема берётся из последней прошлой реплики, где она есть
      const prevQ = follow ? before.filter((x) => x.me).slice(-3).reverse().find((x) => Object.values(aiTopics(x.t)).some(Boolean))?.t || "" : "";
      const about = `${prevQ} ${question}`.replace(/(^|\s)(жму|жать)(?=\s|$)/gi, "$1жим"), topic = aiTopics(about), general = !topic.food && !topic.train && !topic.body;
      const byEx = aiExHistory(about), workouts = byEx ? "" : topic.train ? aiSummary(/разбор|разбер|прогресс|трениров/i.test(about) ? 10 : 5) : general ? aiSummary(3) : "";
      if (!rule) rule = [
        topic.train ? "Опирайся на данные тренировок ниже, называй упражнения и числа из них. Сначала ответь по тому, что есть, потом, если нужно, задай не больше одного вопроса." : "",
        topic.food ? "Еда: названия бери из сообщения. Для обычных продуктов сразу считай по средним значениям готового блюда и напиши, что принял; не переспрашивай вид и калорийность. Спрашивай только про незнакомые блюда и бренды или если нет веса. На каждое посчитанное блюдо добавь строку (на 100 г): КБЖУ: название | ккал | белки | жиры | углеводы | граммы" : "",
        general ? "Если вопрос непонятен, задай один уточняющий вопрос." : "",
      ].filter(Boolean).join(" ");
      const data = [
        aiContext(general ? { food: true } : topic),
        aiDetails(about),
        follow && before.length ? "Прошлые сообщения:\n" + before.slice(-6).map((x) => `${x.me ? "Я" : "Ты"}: ${x.t.slice(0, 400)}`).join("\n") : "",
        byEx ? "История упражнения:\n" + byEx : workouts ? "Тренировки:\n" + workouts : "",
      ].filter(Boolean).join("\n");
      if (!isPlan && !isProg && !isSwap) rule += " Перечни пиши списком: один пункт на строке, начиная с «- ».";
      const full = image ? question : `Ты тренер. Отвечай кратко по-русски, строго на вопрос. В словах возможны опечатки.
Вопрос: ${question.slice(0, 1500)}\n${rule}\n${extra}\n` + (isPlan || isProg ? `${aiContext({ train: true })}\n${aiDetails(isProg ? question + " прогресс" : "")}` : data);
      let answer, why = "";
      try {
        const r = await fetch(cfg.url, { method: "POST", headers: { "Content-Type": "application/json", "X-App-Password": cfg.pass || "", ...(cfg.key ? { "X-Giga-Key": cfg.key } : {}) }, body: JSON.stringify({ question: full, image }) });
        const j = await r.json();
        answer = r.ok && j.answer;
        if (!answer) why = j.error || j.errorMessage || "Пустой ответ";
      } catch (_) { why = "Нет связи с функцией. Проверьте интернет и адрес."; }
      busy = false;
      if (answer) { push(answer, false); log[log.length - 1].sent = image ? `Фото и текст: ${full}` : full; aiStore(log); draw(); if (!image) { log[log.length - 1].q = question; aiStore(log); draw(); } } else { failed = { why, args: [shown, question, image, extra, true] }; draw(); }
      return true;
    };
    const quick = (kind) => {
      const aw = state.activeWorkout;
      if (kind === "swap") {
        if (!aw?.items.length) { push("Сначала начните тренировку и добавьте упражнения.", false); return; }
        box.insertAdjacentHTML("beforeend", `<div class="ai-msg">Что заменить?${aw.items.map((it, n) => `<br><button class="btn secondary sm mt-s" data-swap="${n}">${esc(it.name)}</button>`).join("")}</div>`);
        box.scrollTop = box.scrollHeight;
      } else if (kind === "workout" || kind === "program") {
        const list = kind === "program" ? state.programs.map((p) => [p.id, p.name]) : sortedHistory().slice(0, 8).map((h) => [h.date.slice(0, 10), `${new Date(h.date.slice(0, 10) + "T12:00").toLocaleDateString("ru-RU")} ${h.title || ""}`]);
        if (!list.length) { push("Пока нечего выбрать.", false); return; }
        box.insertAdjacentHTML("beforeend", `<div class="ai-msg">${kind === "program" ? "Какая программа?" : "Какая тренировка?"}${list.map(([v, n]) => `<br><button class="btn secondary sm mt-s" data-run="${kind}" data-v="${esc(v)}">${esc(n)}</button>`).join("")}</div>`);
        box.scrollTop = box.scrollHeight;
      } else if (kind === "history" || kind === "forecast" || kind === "plan") {
        const list = aw?.items.length ? aw.items : [...new Map(sortedHistory().flatMap((h) => h.items || []).map((it) => [it.exId, it])).values()].slice(0, 8);
        if (!state.exercises.length) { push("Упражнений пока нет.", false); return; }
        box.insertAdjacentHTML("beforeend", `<div class="ai-msg">Какое упражнение?${kind === "forecast" ? `<br><button class="btn sm mt-s" data-pace-all>Все упражнения</button>` : ""}${list.map((it) => `<br><button class="btn secondary sm mt-s" data-hist="${esc(it.exId)}" data-as="${kind}">${esc(it.name)}</button>`).join("")}<br><select class="mt-s" data-other="${kind}" aria-label="Другое упражнение"><option value="">Другое упражнение…</option>${[...state.exercises].sort((a, b) => a.name.localeCompare(b.name, "ru")).map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join("")}</select></div>`);
        box.scrollTop = box.scrollHeight;
      } else if (kind === "prog") buildStep([]);
      else {
        if (kind === "short") { box.insertAdjacentHTML("beforeend", `<div class="ai-msg">Что тренируем за 30 минут?<br><button class="btn secondary sm mt-s" data-half="up">Верх</button><br><button class="btn secondary sm mt-s" data-half="down">Низ</button></div>`); box.scrollTop = box.scrollHeight; return; }
const title = { trend: "Тренд веса тела", kbju: "Что осталось по КБЖУ", today: "Что тренировать сегодня", short: "Тренировка на 30 минут", week: "Итоги недели", stall: "Где у меня застой?", review: "Разбор тренировок", weights: "Веса на следующий раз" }[kind];
        const t = aiLocal(kind);
        if (t) reply(title, t, kind === "weights" ? "Какие веса и повторы взять на следующей тренировке?" : title);
        else ask(title, "Какие веса и повторы взять на следующей тренировке?");
      }
    };
    const buildStep = (v) => {
      const steps = [["Какая цель?", Object.entries(AI_GOALS).map(([k, g]) => [k, g[0]])], ["Сколько дней в неделю?", [[2, "2"], [3, "3"], [4, "4"]]], ["Что есть из инвентаря?", [["gym", "Зал"], ["home", "Гантели и свой вес"]]], ["Сколько времени на тренировку?", [[30, "30 мин"], [45, "45 мин"], [60, "60 мин"], [60, "Неважно"]]]];
      const [title, list] = steps[v.length];
      box.querySelector("[data-wizard]")?.remove();
      box.insertAdjacentHTML("beforeend", `<div class="ai-msg" data-wizard>${title}${list.map(([k, n]) => `<br><button class="btn secondary sm mt-s" data-build="${[...v, k].join(",")}">${n}</button>`).join("")}${v.length ? "" : `<br><button class="btn secondary sm mt-s" data-own>Своя цель (ИИ)</button>`}${v.length === 3 ? `<div class="ai-min"><input inputmode="numeric" placeholder="Своё время, мин" aria-label="Своё время в минутах"><button class="btn sm" data-min="${v.join(",")}">Готово</button></div>` : ""}</div>`);
      box.scrollTop = box.scrollHeight;
    };
    const reply = (shown, t, q = shown) => { t ||= "Подходящих вариантов не нашлось."; failed = null; push(shown, true); draw();
      const l = d.querySelector(".ai-log"); l.insertAdjacentHTML("beforeend", `<div class="ai-msg wait" data-wait>Думаю…</div>`); l.scrollTop = l.scrollHeight;
      setTimeout(() => { push(t, false); log[log.length - 1].more = q; log[log.length - 1].src = "app"; aiStore(log); draw(); }, 1000 + Math.random() * 2000); };
    box.addEventListener("focusin", (e) => { const i = e.target.closest(".ai-food input"); if (i) { i.dataset.was = i.value; i.value = ""; } });
    box.addEventListener("focusout", (e) => { const i = e.target.closest(".ai-food input"); if (i && !i.value.trim()) i.value = i.dataset.was || ""; });
    box.addEventListener("change", (e) => {
      const el = e.target.closest("[data-other]"), ex = el && exById(el.value);
      if (!ex) return;
      const k = el.dataset.other;
      reply(`${{ forecast: "Прогноз", plan: "План прогрессии" }[k] || "История"}: ${ex.name}`, aiLocal(k, { exId: ex.id, name: ex.name, muscle: ex.muscle }) || "Для этого упражнения пока мало данных.");
    });
    d.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (e.target.closest("[data-x]")) { leave(); return; }
      if (e.target.closest("[data-clear]") && !busy) { log = []; aiStore(log); draw(); return; }
      const act = e.target.closest("[data-act]");
      if (act?.dataset.act === "more") {
        const x = log[Number(act.dataset.i)];
        if (x && !busy && await ask("Расширить ответ", x.more, undefined, `Расчёт приложения:\n${x.t.slice(0, 1200)}`) && !failed) { (x.done ||= {}).more = true; aiStore(log); draw(); }
        return;
      }
      if (act?.dataset.act === "save") { const f = aiFoods(log[Number(act.dataset.i)]?.t || "")[Number(act.dataset.n)]; if (f) aiSaveFood(f); return; }
      if (act) { const x = log[Number(act.dataset.i)]; if (x) { const k = act.dataset.act, key = k + (act.dataset.n || ""), label = act.textContent; aiRun(x, act); if ((k === "swap" || k === "prog") && x.done?.[key]) push(k === "prog" ? "Программа сохранена. Выбрать её можно при старте тренировки в списке программ." : `Заменил: ${label.replace("Заменить на", "в тренировке теперь")}. Если по старому упражнению уже были подходы, они остались, а новое стоит следом.`, false); aiStore(log); draw(); } return; }
      if (e.target.closest("[data-retry]") && failed) { ask(...failed.args); return; }
      if (e.target.closest("[data-own]")) { box.querySelector("[data-wizard]")?.remove(); area.value = "Составь программу тренировок. Цель: "; area.focus(); return; }
      const mb = e.target.closest("[data-min]");
      if (mb) {
        const [goal, days, place] = mb.dataset.min.split(","), min = Math.round(parseNum(mb.previousElementSibling.value) || 0);
        if (min < 10 || min > 240) { toast("Введите от 10 до 240 минут"); return; }
        push(mb.closest(".ai-msg").firstChild.textContent, false);
        reply(`Программа: ${AI_GOALS[goal][0]}, ${days} дн., ${min} мин`, aiBuildText(goal, Number(days), place, min), `Составь программу тренировок. Цель: ${AI_GOALS[goal][0]}, ${days} раза в неделю`);
        return;
      }
      const bb = e.target.closest("[data-build]");
      if (bb) {
        const [goal, days, place, min] = bb.dataset.build.split(",");
        const asked = bb.closest(".ai-msg").firstChild.textContent;
        push(asked, false);
        if (!min) { push(bb.textContent, true); buildStep(bb.dataset.build.split(",")); }
        else reply(`Программа: ${AI_GOALS[goal][0]}, ${days} дн., ${min} мин`, aiBuildText(goal, Number(days), place, Number(min)), `Составь программу тренировок. Цель: ${AI_GOALS[goal][0]}, ${days} раза в неделю`);
        return;
      }
      const mg = e.target.closest("[data-mg]");
      if (mg) {
        const used = {};
        state.history.forEach((h) => (h.items || []).forEach((it) => { used[it.exId] = (used[it.exId] || 0) + 1; }));
        const list = state.exercises.filter((x) => x.muscle === mg.dataset.mg).sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0));
        const g = mg.dataset.mg, found = list;
        push("На какую группу мышц?", false); push(g, true);
        box.insertAdjacentHTML("beforeend", `<div class="ai-msg">${esc(g)}: сначала те, что вы делаете чаще.${found.map((x) => `<br><button class="btn secondary sm mt-s" data-hist="${esc(x.id)}" data-as="history">${esc(x.name)}</button>`).join("") || "<br>Упражнений пока нет."}</div>`);
        box.scrollTop = box.scrollHeight;
        return;
      }
      const nx = e.target.closest("[data-nx]");
      if (nx) { const x = exById(nx.dataset.nx); if (x) { push(x.name, true); box.insertAdjacentHTML("beforeend", `<div class="ai-msg">«${esc(x.name)}»: что показать?${[["plan", "План прогрессии"], ["history", "История"], ["forecast", "Прогноз"], ["swap", "Замена"]].map(([k, n]) => `<br><button class="btn secondary sm mt-s" data-hist="${esc(x.id)}" data-as="${k}">${n}</button>`).join("")}</div>`); box.scrollTop = box.scrollHeight; } return; }
      const pk = e.target.closest("[data-pick]");
      if (pk) { const f = JSON.parse(pk.dataset.pick); reply(f.name, aiEatText([f])); return; }
      const run = e.target.closest("[data-run]");
      if (run) {
        const k = run.dataset.run, v = run.dataset.v;
        const it = k === "program" ? state.programs.find((p) => String(p.id) === v) : { date: v };
        if (it) reply(`${k === "program" ? "Веса по программе" : "Разбор тренировки"}: ${run.textContent}`, aiLocal(k, it));
        return;
      }
      if (e.target.closest("[data-pace-all]")) { reply("Темп роста: все упражнения", paceText({ all: true })); return; }
      const hb = e.target.closest("[data-hist]");
      if (hb) { const ex = exById(hb.dataset.hist), name = ex?.name || hb.textContent; reply(`${{ forecast: "Прогноз", plan: "План прогрессии", swap: "Замена" }[hb.dataset.as] || "История"}: ${name}`, aiLocal(hb.dataset.as, { exId: hb.dataset.hist, name, muscle: ex?.muscle }) || "Подходящих вариантов не нашлось."); return; }
      const hf = e.target.closest("[data-half]");
if (hf) { const t = `Тренировка на 30 минут: ${hf.dataset.half === "up" ? "верх" : "низ"}`; reply(t, aiLocal("short", { half: hf.dataset.half }) || "Нет подходящих упражнений."); return; }
const sw = e.target.closest("[data-swap]");
      if (sw) {
        const it = state.activeWorkout?.items[Number(sw.dataset.swap)];
        const local = it && aiLocal("swap", it);
        if (local) reply(`Замени: ${it.name}`, local, `Замени упражнение «${it.name}»`);
        else if (it) ask(`Замени: ${it.name}`, `Тренажёр занят. Предложи 2–3 замены для «${it.name}», каждую строкой ЗАМЕНА.`, undefined, "Выбирай только из: " + state.exercises.filter((v) => v.muscle === it.muscle && v.name !== it.name).map((v) => v.name).join("; "));
        return;
      }
      const menu = d.querySelector(".ai-menu"), toggle = d.querySelector("[data-menu]");
      menu.hidden = e.target.closest("[data-menu]") ? !menu.hidden : true;
      toggle.setAttribute("aria-expanded", String(!menu.hidden));
    d.querySelector(".ai-quick").classList.toggle("open", !menu.hidden);
      const q = e.target.closest("[data-q]");
      if (q) { if (aiAskLocal(q.dataset.q)?.[0] === "least") reply(q.dataset.q, aiLeast()); else ask(q.dataset.q, q.dataset.q); }
      const k = e.target.closest("[data-kind]");
      if (k && !busy) quick(k.dataset.kind);
      const gtAsk = (shown, title, fn) => { push(shown, true); box.insertAdjacentHTML("beforeend", `<div class="ai-msg" data-gt>${esc(title)}<br><button class="btn secondary sm mt-s" data-gt-ok="1">Да</button> <button class="btn secondary sm mt-s" data-gt-ok="0">Отмена</button></div>`); gtPending = { fn, until: Date.now() + 60000 }; area.value = ""; box.scrollTop = box.scrollHeight; };
    const yn = e.target.closest("[data-gt-ok]");
    if (yn) { const p = gtPending; gtPending = null; yn.closest("[data-gt]").remove(); if (yn.dataset.gtOk === "1" && p && Date.now() < p.until) p.fn(); else reply("Отмена", "Ничего не изменено."); return; }
    const t = area.value.trim();
    if (!e.target.closest("[data-send]") || !t || busy) return;
      const fm = t.match(/^(?:я\s+съела?|съела?|кбжу|калорийность|добавь|добавить|запиши)\s*[:\s]\s*(.+)$/i);
    if (fm && state.settings.kbju !== false && !/таймер|упражнен|программ|подход|жим|тяг|присед|\d\s*кг(?![а-яё])/i.test(t) && !/\s+и\s+|,\s|\+/.test(fm[1]) && !aiEat(t)) {
      const grams = parseNum(fm[1].match(/(\d+(?:[.,]\d+)?)\s*(?:г|гр|грамм[а-я]*)(?![а-яё])/i)?.[1]) || 100;
      const name = fm[1].replace(/\d+(?:[.,]\d+)?\s*(?:г|гр|грамм[а-я]*)(?![а-яё])/i, "").replace(/(^|\s)(в\s+кбжу|в\s+дневник|кбжу)(?=\s|$)/gi, " ").replace(/\s+/g, " ").trim();
      const norm = (s) => s.toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я0-9 ]/g, "").trim();
      const own = Object.entries(kFoods()).find(([n]) => norm(n) === norm(name));
      area.value = "";
      if (own) {
        const [n, v] = own;
        reply(t, `${n}, ${grams} г (из вашей базы): ${v.slice(0, 4).map((x) => Math.round(x * grams / 10) / 10).join(" / ")} (ккал / Б / Ж / У). Добавить в дневник или запомнить?\nКБЖУ: ${n} | ${v.slice(0, 4).join(" | ")} | ${grams}`, `${t} ${n} ${grams} г`);
        log[log.length - 1].more = ""; aiStore(log); draw();
      } else ask(t, `КБЖУ ${name} ${grams} г`, undefined, `КБЖУ-запрос. Не переспрашивай. Ответь одной строкой: КБЖУ: ${name} | ккал | белки | жиры | углеводы | ${grams} (значения на 100 г, средние для этого продукта)`);
      return;
    }
    if (guarded(t, t)) { area.value = ""; return; }
      const help = aiHelp(t); if (help) { gtPending = null; reply(t, help); area.value = ""; return; }
      const more = monthFollow(t, log); if (more) { gtPending = null; reply(t, more); area.value = ""; return; }
      const pace = aiAskLocal(t); if (pace?.[0] === "forecast") { gtPending = null; reply(t, aiLocal(...pace)); area.value = ""; return; }
      const prevGt = gtPending; gtPending = null;
      const gt = gtEngine(), gr = gt?.route(t);
      const gtShow = (r) => { const o = r.output; if (o?.ai) { ask(t, t).then((ok) => { if (ok) area.value = ""; }); return; } if (o?.guard) { guarded(t, "болит плечо"); area.value = ""; return; } if (o?.do) reply(t, o.do()); else if (o?.go) { leave(); setTab(o.go); if (o.say) flash(o.say); } else reply(t, o?.say || r.message || "Действие отменено."); area.value = ""; };
      if (gr && GymIntent.WRITE.has(gr.intentId)) {
        if (gr.status === "confirm") {
          if (gr.intentId === "EXR_009" && aiNorm(gr.params.name || "") !== aiNorm(gr.params.ex.name)) { reply(t, "Напишите название упражнения точно, как в списке."); area.value = ""; return; }
          const what = gr.intentId === "DAT_004" ? `Удалить тренировку за ${gr.params.date}?` : `Удалить упражнение «${gr.params.ex?.name}»?`;
          gtAsk(t, what, () => gtShow(gt.confirm(gr.token))); return;
        }
        if (gr.status === "clarify") { reply(t, gr.missing.includes("date") ? "Укажите дату, например: «удали тренировку за 12.12»." : "Уточните название упражнения."); area.value = ""; return; }
      }
      if (gr?.intentId === "REC_005" && guarded(t, "болит плечо")) { area.value = ""; return; }
      // для этих намерений прежние проверки отвечали не по теме, поэтому движок идёт первым
      const first = "TRN_005 TRN_009 PRG_005 PLN_008 MUS_002 MUS_007 STR_001 STR_006 REC_001 BOD_006 BOD_010 NUT_008 SUP_002 SUP_005 SYS_001 SYS_003 MUS_003 PRG_009 NUT_004 REC_003 SUP_001 SUP_002 SUP_003 SUP_004 SUP_005 NUT_010".split(" ");
      if (gr?.status === "ok" && first.includes(gr.intentId) && !(gr.intentId === "STR_001" && gr.params.ex)) { gtShow(gr); return; }
      if (gr?.typed && prevGt?.undo && Date.now() < prevGt.until) { prevGt.fn(); area.value = ""; return; }
      if (gr?.status === "info") { ask(t, t).then((ok) => { if (ok) area.value = ""; }); return; }
      if (gr?.status === "cancelled") { reply(t, "Хорошо, ничего не меняю."); area.value = ""; return; }
      // перевод свободной фразы, если движок сам не понял
      const aiC = aiCfg();
      if (/^https:/.test(aiC.url || "") && (!gr || gr.status === "fallback" || gr.status === "outside") && t.length < 160 && AI_HINT.test(t) && !AI_PAIN_RE.test(t)) {
        busy = true;
        const cmd = await aiTranslate(t, aiC);
        busy = false;
        const r2 = cmd && gtEngine()?.route(cmd);
        const local = cmd && (aiHelp(cmd) || (r2?.status === "ok" ? r2.output?.say : null));
        if (local) { push(t, true); push(local, false); Object.assign(log[log.length - 1], { as: cmd, src: "app", q: t, more: t }); aiStore(log); draw(); area.value = ""; return; }
      }
      const rest = aiRestSec(t);
      if (rest) {
        reply(t, `Таймер отдыха: ${clock(rest)}`); log[log.length - 1].more = ""; aiStore(log); draw();
        window.pvTimer(rest);
        area.value = ""; return;
      }
      const pickGroup = (g) => {
        const used = {};
        state.history.forEach((h) => (h.items || []).forEach((it) => { used[it.exId] = (used[it.exId] || 0) + 1; }));
        const list = state.exercises.filter((x) => x.muscle === g).sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0));
        box.insertAdjacentHTML("beforeend", `<div class="ai-msg">${list.length ? `${esc(g)}: сначала те, что вы делаете чаще. Нажмите, чтобы посмотреть историю.` : "В этой группе пока нет упражнений."}${list.map((x) => `<br><button class="btn secondary sm mt-s" data-hist="${esc(x.id)}" data-as="history">${esc(x.name)}</button>`).join("")}</div>`);
        box.scrollTop = box.scrollHeight;
      };
      const pm = t.match(/^(?:подбер|подобр)[а-яё]*\s+упражнени[ея](?:\s+на)?\s*:?\s*(.*)$/i);
      if (pm) {
        const w = pm[1].toLowerCase(), g = GROUPS.find((x) => w.includes(x.toLowerCase().slice(0, Math.max(3, x.length - 2))));
        push(t, true); area.value = "";
        const found = !g && pm[1].trim() ? pvFind(state.exercises, pm[1]).slice(0, 8) : [];
      if (g) pickGroup(g);
      else if (found.length) { box.insertAdjacentHTML("beforeend", `<div class="ai-msg">Нашёл по запросу «${esc(pm[1])}». Выберите, чтобы посмотреть историю.${found.map((x) => `<br><button class="btn secondary sm mt-s" data-hist="${esc(x.id)}" data-as="history">${esc(x.name)}</button>`).join("")}</div>`); box.scrollTop = box.scrollHeight; }
        else { box.insertAdjacentHTML("beforeend", `<div class="ai-msg">На какую группу мышц?${GROUPS.map((x) => `<br><button class="btn secondary sm mt-s" data-mg="${esc(x)}">${esc(x)}</button>`).join("")}</div>`); box.scrollTop = box.scrollHeight; }
        return;
      }
      const sm = t.match(/^замен[а-яё]*(?:\s+упражнени[ея])?\s*:?\s+(.+)$/i);
      if (sm && !/ на /.test(sm[1])) {
        // все совпадения: сначала те, что делали чаще, затем базовые
        const used = (x) => state.history.filter((w) => w.items.some((i) => i.exId === x.id)).length;
        const base = (x) => (/^(жим штанги лежа|приседания со штангой|становая тяга|подтягивания)$/i.test(x.name.replace(/ё/g, "е")) ? 1 : 0);
        const list = [...pvFind(state.exercises, sm[1])].sort((a, b) => used(b) - used(a) || base(b) - base(a) || a.name.localeCompare(b.name, "ru")).slice(0, 30);
        if (list.length === 1) { const x = list[0], r = aiLocal("swap", { exId: x.id, name: x.name, muscle: x.muscle }); if (r) { reply(t, r); area.value = ""; return; } }
        else if (list.length) {
          push(t, true); area.value = "";
          box.insertAdjacentHTML("beforeend", `<div class="ai-msg">Какое упражнение заменить?${list.map((x) => `<br><button class="btn secondary sm mt-s" data-hist="${esc(x.id)}" data-as="swap">${esc(x.name)}</button>`).join("")}</div>`);
          box.scrollTop = box.scrollHeight; return;
        }
      }
      const nl = t.toLowerCase().replace(/ё/g, "е");
      if (nl.length <= 100 && !/программ|боль|болит|травм|почему|зачем|техник|как (делать|правильно)|калори|белк|съел|кбжу|таймер/.test(nl)) {
        const ROWS = ["йцукенгшщзхъ", "фывапролджэ", "ячсмитьбю"], pos = {};
        ROWS.forEach((r, y) => [...r].forEach((c, x) => { pos[c] = [x + y * 0.5, y]; }));
        const near = (a, b) => pos[a] && pos[b] && Math.hypot(pos[a][0] - pos[b][0], pos[a][1] - pos[b][1]) < 1.6;
        // 1 ошибка: соседняя клавиша, пропуск, лишняя буква или перестановка
        const slip = (a, b) => {
          if (Math.abs(a.length - b.length) > 1) return false;
          let i = 0; while (i < a.length && a[i] === b[i]) i++;
          if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) ? near(a[i], b[i]) || a.length > 4 : a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
          return a.length > 3 && b.length > 3 && (a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1));
        };
        const vocab = ["план", "прогрессии", "прогрессия", "прогрессивный", "прогресс", "прогноз", "история", "рекорд", "прошлый", "результат", "заменить", "замени", "замена", "вместо", "подбери", "подбор", "упражнение", "упражнения", "прибавить", "увеличить", "силе", "накачать", "жим", "жима", "жиме", "тяга", "тяги", "бицепс", "трицепс", "грудь", "спина", "ноги", "плечи", "пресс", "предплечье", ...state.exercises.flatMap((e) => pvTok(`${e.name} ${e.tags || ""}`))];
        const stop = /^(хочу|мне|для|как|что|чем|дай|надо|нужно|покажи|сделай|построй|мой|моя|мои|все|еще|это|под|при|или)$/;
        const tok = pvTok(nl).map((w) => stop.test(w) || /^\d+$/.test(w) || w.length < 3 || vocab.includes(w) ? w : vocab.find((v) => v.length > 2 && slip(w, v)) || w);
        const q = tok.join(" ");
        const groups = { "Бицепс": /бицепс|бицух/, "Трицепс": /трицепс/, "Грудь": /груд/, "Спина": /спин|крылья/, "Ноги": /(^| )ног|квадр|бедр|ягодиц/, "Плечи": /плеч|дельт/, "Пресс": /(^| )пресс( |$|а)|живот/, "Предплечье": /предплеч/ };
        const group = GROUPS.find((g) => groups[g]?.test(q));
        let kind = [["swap", /замен|вместо|занят|альтернатив|аналог|поменя/], ["forecast", /темп|прогноз|когда (я )?(смогу|пожму|дойду|подниму|потяну)/], ["pick", /подбер|подбор|подобр|посоветуй|порекомендуй|поделать|накач|прокач|потренир|какие упражнени|^упражнени|упражнения$/], ["plan", /(^| )план( |$|а |у )|прогрессивн|прогрес+и[яюи]|прибавит|увеличит|нарастит|повысит|стать сильнее|в силе|добавить вес|поднять вес|растить вес/], ["history", /истори|прошл|рекорд|прогресс|результат|статистик|сколько|последн|максимум|что (я )?(делал|жал|тянул)|как (шел|шло|идет)/]].find(([, re]) => re.test(q))?.[0];
        const same = (w, x) => /^\d+$/.test(w) ? w === x : x.startsWith(w.length >= 4 ? w.slice(0, Math.max(3, w.length - 2)) : w);
        const words = tok.filter((w) => (w.length > 2 || /^\d+$/.test(w)) && !stop.test(w) && !/^(план|плана|плану|роста|рост|веса|вес)$|^(темп|увеличен|прибавк|прогресс|прогноз|истори|замен|вместо|упражнен|подбер|подбор|подобр|прибав|увелич|рекорд|прошл|результат|сил)/.test(w));
        const scored = state.exercises.map((e) => { const n = pvTok(`${e.name} ${e.tags || ""}`); return [e, words.filter((w) => n.some((x) => same(w, x))).length]; });
        const best = Math.max(0, ...scored.map((x) => x[1]));
        let list = best ? scored.filter((x) => x[1] === best).map((x) => x[0]) : [];
        const whole = list.filter((e) => pvTok(e.name).every((x) => words.some((w) => same(w, x))));
        if (whole.length === 1) list = whole;
        const titles = { plan: "План прогрессии", history: "История", forecast: "Прогноз", swap: "Замена" };
        const say = (html) => { push(t, true); area.value = ""; box.insertAdjacentHTML("beforeend", `<div class="ai-msg">${html}</div>`); box.scrollTop = box.scrollHeight; };
        const btns = (as, items, label) => items.slice(0, 8).map((x) => `<br><button class="btn secondary sm mt-s" data-hist="${esc(x.id)}" data-as="${as}">${esc(label || x.name)}</button>`).join("");
        if (group && !/курин|индейк|индюш|филе/.test(q) && (!kind || kind === "pick" || !list.length)) { push(t, true); area.value = ""; pickGroup(group); return; }
        if (kind && kind !== "pick") {
          if (list.length === 1) {
            const x = list[0], r = aiLocal(kind, { exId: x.id, name: x.name, muscle: x.muscle, target: Number(q.match(/(?:^| )(\d{2,3})(?= |$)/)?.[1]) || 0 });
            reply(t, r || `«${x.name}»: для этого пока мало данных.`); area.value = ""; return;
          }
          if (!list.length && !/сегодня|завтра|недел|трениров|вес тела/.test(q)) {
            const ids = [...new Set(sortedHistory().flatMap((h) => (h.items || []).map((it) => it.exId)))];
            list = ids.map(exById).filter(Boolean); if (!list.length) list = state.exercises;
          }
          if (list.length) { say(`${titles[kind]}: какое упражнение?${btns(kind, list)}`); return; }
        }
        if (!kind && words.length && best === words.length) {
          const all = (x) => Object.entries(titles).map(([k, n]) => btns(k, [x], n)).join("");
          say(list.length === 1 ? `«${esc(list[0].name)}»: что показать?${all(list[0])}` : `Какое упражнение?${list.slice(0, 8).map((x) => `<br><button class="btn secondary sm mt-s" data-nx="${esc(x.id)}">${esc(x.name)}</button>`).join("")}`); return;
        }
      }
      const setM = t.match(/^(?:подход(?:\s*\d+(?:[.:)]|(?=\s)))?\s*:?|\d+[.)](?=\s))\s*(\d+(?:[.,]\d+)?)\s*кг\s*(?:на|x|х|×)\s*(\d+)/i), aw0 = state.activeWorkout;
      if (setM && aw0) {
        const it = aw0.items.find((v) => v.exId === ui.chatEx) || aw0.items.find((v) => !v.sets.length || v.draftSets?.length) || aw0.items[aw0.items.length - 1];
        if (it && typeOf(it) === "weight") {
          const weight = parseNum(setM[1]), reps = Number(setM[2]);
          const set = { at: Date.now(), weight, reps, coeff: it.coeff, bw: 0 };
        it.sets.push(set); const draft = it.draftSets?.shift(); saveState(); render();
        push(t, true); push(`Записал: «${it.name}», подход ${it.sets.length}: ${weight} кг × ${reps}.`, false);
        box.insertAdjacentHTML("beforeend", `<div class="ai-msg" data-gt><button class="btn secondary sm" data-gt-ok="1">Отменить</button></div>`); box.scrollTop = box.scrollHeight;
        gtPending = { undo: true, until: Date.now() + 60000, fn: () => {
          const i = state.activeWorkout === aw0 ? it.sets.indexOf(set) : -1;
          if (i < 0) return reply("Отменить", "Этот подход уже нельзя отменить.");
          it.sets.splice(i, 1); if (draft) it.draftSets.unshift(draft); saveState(); render(); reply("Отменить", "Подход отменён.");
        } };
        area.value = ""; return;
      }
    }
    const to = t.match(/^замени\s+на\s+(.+)/i), from = to && [...log].reverse().map((m) => String(m.q || m.t || m.text || "").match(/^Замени: (.+)/)).find(Boolean);
      if (from && state.activeWorkout) {
        const aw = state.activeWorkout, key = (s) => aiStems(s).join(" "), ex = state.exercises.find((v) => key(v.name) === key(to[1]));
        const at = aw.items.findIndex((it) => aiNorm(it.name) === aiNorm(from[1]));
        if (ex && at >= 0 && !aw.items.some((it) => it.exId === ex.id)) {
          gtAsk(t, `Заменить на «${ex.name}»?`, () => { if (state.activeWorkout !== aw || aiNorm(aw.items[at]?.name) !== aiNorm(from[1])) return reply(t, "Тренировка изменилась, не заменял.");
          const old = aw.items[at];
          if (old.sets.length || old.ss || aw.items.some((it) => it.ss === old.exId)) aw.items.splice(at + 1, 0, makeItem(ex)); else aw.items[at] = makeItem(ex);
          ui.chatEx = ex.id; saveState(); render(); reply(t, `Готово, упражнение заменено на «${ex.name}». Записать подход? Например: «1. 10 кг на 30 раз».`); }); return;
        }
      }
      let found = aiIntent(t);
      if (!found && /рекорд|максимальн/i.test(t)) {
        const q = aiStems(t), n = (v) => sortedHistory().filter((s) => (s.items || []).some((i) => i.exId === v.id)).length;
        const v = state.exercises.filter((v) => aiStems(v.name).some((w) => q.includes(w))).sort((a, b) => aiStems(b.name).filter((w) => q.includes(w)).length - aiStems(a.name).filter((w) => q.includes(w)).length || n(b) - n(a))[0];
        if (v) found = ["history", { exId: v.id, name: v.name, muscle: v.muscle }];
      }
      if (found?.[0] === "short" && !found[1]?.half) {
        const half = /верх/i.test(t) ? "up" : /(^|\s)низ|ног/i.test(t) ? "down" : "";
        if (half) found = ["short", { half }];
        else { push(t, true); draw(); quick("short"); area.value = ""; return; }
      }
      const local = found && aiLocal(found[0], found[1]);
      if (local) { reply(t, local); area.value = ""; }
      else {
        const eat = aiEat(t);
        if (eat && eat.every((h) => h.length === 1)) { reply(t, aiEatText(eat.map((h) => h[0]))); area.value = ""; }
        else if (eat && eat.length === 1) {
          push(t, true); area.value = "";
          box.insertAdjacentHTML("beforeend", `<div class="ai-msg">Какой именно?${eat[0].map((f) => `<br><button class="btn secondary sm mt-s" data-pick="${esc(JSON.stringify(f))}">${esc(f.name)}</button>`).join("")}</div>`);
          box.scrollTop = box.scrollHeight;
        } else if (gr?.status === "ok") gtShow(gr);
      else if (await ask(t, t)) area.value = "";
      }
    });
    d.querySelector('[type="file"]').onchange = async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const img = await createImageBitmap(f), k = Math.min(1, 1280 / Math.max(img.width, img.height)), cv = document.createElement("canvas");
        cv.width = img.width * k; cv.height = img.height * k;
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        const note = area.value.trim(); area.value = "";
        ask(note ? `📷 ${note}` : "📷 Фото еды", "Если это этикетка, выпиши название и КБЖУ на 100 г. Если это еда, назови каждое блюдо и примерно оцени КБЖУ на 100 г и вес. Не выдумывай то, чего не видно." + (note ? ` Уточнение: ${note}.` : "") + " На каждое блюдо напиши отдельную строку: КБЖУ: название | ккал | белки | жиры | углеводы | граммы", cv.toDataURL("image/jpeg", 0.8).split(",")[1]);
      } catch (_) { push("Не удалось открыть фото.", false); }
      e.target.value = "";
    };
    // окно повторяет видимую область, чтобы поле ввода стояло сразу над клавиатурой
    const vv = window.visualViewport;
    const sy = window.scrollY;
    Object.assign(document.body.style, { position: "fixed", top: `-${sy}px`, left: "0", right: "0" });
    const fit = () => {
      if (!vv) return;
      const typing = document.activeElement === area;
      d.style.height = d.style.maxHeight = typing ? `${vv.height}px` : "100dvh";
      d.style.top = typing ? `${vv.offsetTop}px` : "0px"; d.style.bottom = "auto";
      d.classList.toggle("kb-open", document.activeElement === area || window.innerHeight - vv.height > 120);
      box.scrollTop = box.scrollHeight;
    };
    vv?.addEventListener("resize", fit); vv?.addEventListener("scroll", fit);
    area.addEventListener("focus", () => setTimeout(() => { window.scrollTo(0, 0); fit(); }, 300));
    area.addEventListener("focus", () => d.classList.add("kb-open"));
    area.addEventListener("blur", () => { d.classList.remove("kb-open"); d.style.top = "0px"; d.style.height = d.style.maxHeight = "100dvh"; window.scrollTo(0, 0); setTimeout(fit, 350); });
    // свайп слева направо закрывает чат
    let start = null;
    d.addEventListener("touchstart", (e) => { e.stopPropagation(); start = e.touches.length === 1 && e.touches[0].clientX < window.innerWidth * .35 && !e.target.closest("textarea, input, button, .ai-menu, .gt-sel") ? e.touches[0] : null; }, { passive: true });
    d.addEventListener("touchend", (e) => {
      e.stopPropagation();
      if (!start) return;
      const t = e.changedTouches[0], dx = t.clientX - start.clientX, dy = Math.abs(t.clientY - start.clientY);
      start = null;
      if (dx > 110 && dy < dx / 3) leave();
    });
    d.addEventListener("cancel", (e) => { e.preventDefault(); if (e.target !== d) { e.stopPropagation(); return; } leave(); });
    d.addEventListener("close", () => {
      vv?.removeEventListener("resize", fit); vv?.removeEventListener("scroll", fit);
      d.remove();
      document.documentElement.classList.remove("ai-page");
      Object.assign(document.body.style, { position: "", top: "", left: "", right: "" });
      window.scrollTo(0, sy);
      setTimeout(() => document.activeElement?.blur(), 0);
    });
    draw(); fit();
  }
  document.addEventListener("change", (e) => { if (e.target.matches("[data-hist-ex]")) { ui.histEx = e.target.value; render(); } });
document.addEventListener("click", (e) => { if (e.target.closest("[data-ai]")) aiOpen(); else if (e.target.closest("[data-ai-setup]")) aiSetup(); });

  const baseAddSet = addSet;
  addSet = function (i, k) {
    const it = state.activeWorkout?.items[i];
    if (!it) return;
    const n = it.sets.length;
    const best = state.history.flatMap((h) => (h.items || []).filter((x) => x.exId === it.exId)).reduce((m, x) => Math.max(m, itemBestE1RM(x)), itemBestE1RM(it));
    baseAddSet(i, k);
    const s = it.sets[n];
    if (s && best > 0 && setE1RM(s) > best + 0.001) { s.pr = true; flashAt = s.at; saveState(); render(); flashAt = 0; }
  };

  const baseFinish = finishWorkout;
  finishWorkout = function (auto) {
    const aw = state.activeWorkout, id = aw?.id;
    baseFinish(auto);
    const w = state.history[0];
    if (!id || w?.id !== id) return;
    const older = state.history.slice(1);
    const prev = older.find((h) => h.title === w.title);
    const records = w.items.map((it) => {
      const old = older.flatMap((h) => (h.items || []).filter((x) => x.exId === it.exId)).reduce((m, x) => Math.max(m, itemBestE1RM(x)), 0);
      const now = itemBestE1RM(it);
      return old > 0 && now > old + 0.001 ? `<div>🏆 ${esc(it.name)}: <strong>${fmt(now)} кг</strong> (было ${fmt(old)})</div>` : "";
    }).join("");
    const diff = (key, unit) => {
      if (!(prev?.[key] >= 0)) return "Сравнить пока не с чем";
      const d = w[key] - prev[key];
      return `К прошлому разу: ${d > 0 ? "+" : ""}${fmt(d)} ${unit}`;
    };
    const max = Math.max(w.tonnage, prev?.tonnage || 0) || 1;
    const bar = (t, v) => `<div class="label small">${t}: ${fmt(v)} кг</div><div class="progress-bar"><span style="width:${(v / max) * 100}%"></span></div>`;
    const card = (body) => `<section class="card">${body}</section>`;
    const el = document.createElement("div");
    el.className = "sum";
    el.innerHTML = `<h2>Тренировка завершена</h2>`
      + card(`<div class="label">Время, мин</div><div class="value" data-to="${w.durationMin}" data-ms="900"></div><div class="label small">${diff("durationMin", "мин")}</div>`)
      + card(`<div class="label">Тоннаж, кг</div><div class="value" data-to="${w.tonnage}" data-ms="1100"></div><div class="label small">${diff("tonnage", "кг")}</div>`)
      + card(`<div class="label">Подходы</div><div class="value">${w.items.reduce((a, it) => a + it.sets.length, 0)}</div><div class="label small">Упражнений: ${w.items.length}</div>`)
      + (records ? card(`<div class="label">Новые рекорды (1ПМ)</div>${records}`) : "")
      + (prev ? card(bar("Сегодня", w.tonnage) + bar("Прошлый раз", prev.tonnage || 0)) : "")
      + `<button class="btn" data-ok>Готово</button>` + (auto ? "" : `<button class="btn secondary mt-s" data-back>Вернуться назад (5)</button>`);
    document.body.append(el);
    let left = 5, timer = 0;
    const back = el.querySelector("[data-back]");
    const close = () => { clearInterval(timer); dismiss(el); };
    holdPicker(); // раскроется после «Готово»
    el.querySelector("[data-ok]").onclick = () => { close(); revealHome(); };
    if (back) {
      timer = setInterval(() => { if (--left > 0) back.textContent = `Вернуться назад (${left})`; else {
        clearInterval(timer);
        if (still()) return back.remove();
        back.inert = true;
        back.animate([{ height: back.offsetHeight + "px", opacity: 1, overflow: "hidden" }, { height: "0px", paddingTop: 0, paddingBottom: 0, marginTop: 0, opacity: 0, overflow: "hidden" }], { duration: GT_DUR_FAST, easing: GT_EASE, fill: "forwards" }).finished.finally(() => back.remove());
      } }, 1000);
      back.onclick = () => {
        close();
        if (state.activeWorkout) return;
        state.history = state.history.filter((x) => x.id !== id);
        state.activeWorkout = aw;
        ui.tab = "workout";
        saveState(); render();
      };
    }
    el.querySelectorAll("[data-to]").forEach((v) => { v.textContent = fmt(+v.dataset.to); if (!still()) fadeUp(v); });
    if (still()) return;
    el.querySelectorAll(".card").forEach((c, i) => c.animate([{ opacity: 0, transform: "scale(.85)" }, { opacity: 1, transform: "none" }], { duration: 450, delay: i * 80, easing: "cubic-bezier(.34,1.45,.5,1)", fill: "backwards" }));
    el.querySelectorAll(".progress-bar > span").forEach((s) => s.animate([{ width: "0%" }, { width: s.style.width }], { duration: 1000, delay: 330, easing: EASE91, fill: "backwards" }));
  };

  document.addEventListener("click", (e) => {
    const b = e.target.closest('[data-action="fold"]');
    if (!b) return;
    e.stopPropagation();
    const it = state.activeWorkout.items[+b.dataset.i], c = b.closest(".card");
    it.collapsed = !it.collapsed; saveState();
    const name = c.querySelector(".row-between>div:not(.ex-actions)"), top = () => name.getBoundingClientRect().top - c.getBoundingClientRect().top;
const from = top();
name.getAnimations().forEach((x) => x.cancel());
c.classList.toggle("folded", it.collapsed); c.querySelector(".acc").classList.toggle("closed", it.collapsed);
const shift = from - top();
if (shift && !still()) name.animate([{ transform: `translateY(${shift}px)` }, { transform: "none" }], { duration: 320, easing: "cubic-bezier(.25,.1,.25,1)" });
    b.setAttribute("aria-expanded", !it.collapsed); b.setAttribute("aria-label", it.collapsed ? "Развернуть" : "Свернуть");
  }, true);

  let doneFrom = null;
  addEventListener("click", (e) => {
    const b = e.target.closest('[data-action="prog-done"]');
    if (!b || still()) return;
    const c = b.closest(".card");
    doneFrom = { el: c.cloneNode(true), rect: c.getBoundingClientRect() };
    drawnTab = null;
  }, true);
  addEventListener("click", () => {
    if (!doneFrom) return;
    const { el, rect } = doneFrom; doneFrom = null;
    const card = $("view").querySelector(".card"), opts = { duration: GT_DUR, easing: GT_EASE };
    el.inert = true;
    el.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    Object.assign(el.style, { position: "fixed", left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px", margin: 0, overflow: "hidden", zIndex: 5 });
    document.body.append(el);
    el.animate([{ opacity: 1, transform: "none", height: rect.height + "px" }, { opacity: 0, transform: "translateY(-6px)", height: card.offsetHeight + "px" }], { ...opts, fill: "forwards" }).finished.finally(() => el.remove());
    card.animate([{ height: rect.height + "px", opacity: 0, overflow: "hidden" }, { height: card.offsetHeight + "px", opacity: 1, overflow: "hidden" }], opts);
  });

  let calSwipe = null;
  document.addEventListener("touchstart", (e) => { calSwipe = e.target.closest("[data-cal]") ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (!calSwipe) return;
    const dx = e.changedTouches[0].clientX - calSwipe.x, dy = e.changedTouches[0].clientY - calSwipe.y;
    calSwipe = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    $("view").querySelectorAll('[data-action="cal-nav"]')[dx < 0 ? 1 : 0]?.click();
    if (!still()) $("view").querySelector("[data-cal]")?.animate([{ opacity: 0, transform: `translateX(${dx < 0 ? 24 : -24}px)` }, { opacity: 1, transform: "none" }], { duration: 260, easing: GT_EASE });
  }, { passive: true });

  /* Разбивка тоннажа по группам мышц */
  const openTonnage = (e) => {
    if (!e.target.closest('[data-action="tonnage"]')) return;
    const el = document.createElement("div");
    el.className = "sum";
    el.innerHTML = `<div class="sum-head"><h2>Тоннаж за месяц</h2><button class="btn secondary sm" style="width:auto">${chev("left")} Назад</button></div><section class="card"><div class="label">Всего за месяц</div><div class="value">${fmt(monthStats().tonnage)} <span class="muted small">кг</span></div></section>${muscleBlock()}`;
    document.body.append(el);
    el.querySelector(".btn").onclick = () => dismiss(el);
    let x0, y0;
    el.addEventListener("touchstart", (t) => { x0 = t.touches[0].clientX; y0 = t.touches[0].clientY; }, { passive: true });
    el.addEventListener("touchend", (t) => { const dx = t.changedTouches[0].clientX - x0; if (dx > 60 && dx > Math.abs(t.changedTouches[0].clientY - y0) * 1.8) dismiss(el); }, { passive: true });
    if (still()) return;
    fadeUp(el);
    el.querySelectorAll('.progress-bar > span').forEach((s) => s.animate([{ width: "0%" }, { width: s.style.width }], { duration: 900, easing: EASE91, fill: "backwards" }));
  };
  document.addEventListener("click", openTonnage);

  /* Плавное добавление и удаление в программе */
  let progFrom = null;
  const editorCard = () => $("view").querySelector("#progName")?.closest(".card");
  const rowId = (r) => r.querySelector('[data-action="prog-del-ex"]')?.dataset.id;
  addEventListener("click", (e) => {
    const b = e.target.closest('[data-action="prog-add-ex"], [data-action="prog-del-ex"]');
    const card = b && editorCard();
    if (!card) return;
    const rect = card.getBoundingClientRect();
    progFrom = { rect, rows: new Map([...card.querySelectorAll(".ex-item")].map((r) => [rowId(r), { el: r.cloneNode(true), box: r.getBoundingClientRect() }])) };
    drawnTab = null; // отключаем старую анимацию, чтобы две не накладывались
  }, true);
  addEventListener("click", () => {
    if (!progFrom) return;
    const { rect, rows } = progFrom; progFrom = null;
    const card = editorCard(), now = card.getBoundingClientRect();
    // редактор выше экрана: держим библиотеку на месте
    if (rect.bottom < 0) { scrollBy({ top: now.height - rect.height, behavior: "instant" }); return; }
    if (still()) return;
    const opts = { duration: GT_DUR, easing: GT_EASE };
    card.animate([{ height: rect.height + "px", overflow: "hidden" }, { height: now.height + "px", overflow: "hidden" }], opts);
    card.querySelectorAll(".ex-item").forEach((r) => {
      const old = rows.get(rowId(r));
      rows.delete(rowId(r));
      if (!old) r.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], opts);
      else {
        const dy = old.box.top - rect.top - (r.getBoundingClientRect().top - now.top);
        if (Math.abs(dy) > 1) r.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], opts);
      }
    });
    rows.forEach(({ el, box }) => {
      el.inert = true;
      Object.assign(el.style, { position: "fixed", left: box.left + "px", top: box.top + "px", width: box.width + "px", margin: 0, pointerEvents: "none", zIndex: 5 });
      document.body.append(el);
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: GT_DUR_FAST, easing: GT_EASE, fill: "forwards" }).finished.finally(() => el.remove());
    });
  });

  /* Перетаскивание за ручку ≡ */
  document.addEventListener("touchstart", (e) => { if (e.target.closest(".grip")) e.stopPropagation(); }, true);
  document.addEventListener("pointerdown", (e) => {
    const handle = e.target.closest(".grip");
    if (!handle) return;
    e.preventDefault(); e.stopPropagation();
    const el = handle.closest("[data-sort]");
    if (!el || !el.parentElement) return;
    const list = [...el.parentElement.querySelectorAll(":scope > [data-sort]")];
    // на время переноса карточки сворачиваются: их легче двигать
    const top0 = el.getBoundingClientRect().top;
    document.body.classList.add("sorting");
    list.forEach((x) => { x.querySelector(".acc:not(.plan-acc)")?.classList.add("closed"); x.classList.add("folded"); });
    scrollBy({ top: el.getBoundingClientRect().top - top0, behavior: "instant" });
    const off = top0 - el.getBoundingClientRect().top;
    const from = list.indexOf(el), tops = list.map((x) => x.offsetTop), heights = list.map((x) => x.offsetHeight);
    const step = heights[from] + (parseFloat(getComputedStyle(el).marginBottom) || 0) + (parseFloat(getComputedStyle(el).marginTop) || 0);
    const y0 = e.clientY + scrollY;
    let to = from, y = e.clientY;
    const paint = () => {
      const dy = y + scrollY - y0 + off, mid = tops[from] + heights[from] / 2 + dy;
      to = list.filter((x, i) => i !== from && tops[i] + heights[i] / 2 < mid).length;
      el.style.transform = `translate3d(0,${dy}px,0) scale(1.02)`;
      list.forEach((x, i) => { if (i !== from) x.style.transform = i > from && i <= to ? `translateY(${-step}px)` : i < from && i >= to ? `translateY(${step}px)` : ""; });
    };
    let frame = 0, live = true;
    const tick = () => {
      if (!live) return;
      const v = y < 90 ? -7 : y > innerHeight - 110 ? 7 : 0;
      if (v) scrollBy({ top: v, behavior: "instant" });
      paint(); frame = requestAnimationFrame(tick);
    };
    list.forEach((x) => { if (x !== el) x.classList.add("shift"); });
    el.classList.add("lift"); tick();
    const pid = e.pointerId;
    const move = (ev) => { if (ev.pointerId === pid) y = ev.clientY; };
    const end = (ev) => {
      if (ev.pointerId !== pid) return;
      live = false; cancelAnimationFrame(frame);
      removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
      if (ev.type !== "pointerup") to = from;
      const dest = to > from ? tops[to] + heights[to] - heights[from] - tops[from] : tops[to] - tops[from];
      list.forEach((x, i) => { if (i !== from && to === from) x.style.transform = ""; });
      el.classList.add("shift"); el.style.transform = `translateY(${dest}px)`;
      setTimeout(commit, still() ? 0 : 240);
    };
    const commit = () => {
      const ids = list.map((x) => x.dataset.sort);
      ids.splice(to, 0, ...ids.splice(from, 1));
      const rank = (id) => ids.indexOf(id);
      if (ui.tab === "workout") state.activeWorkout?.items.sort((a, b) => rank(a.exId) - rank(b.exId));
      else if (!ui.editProg) state.programs.sort((a, b) => rank(a.id) - rank(b.id));
      else state.programs.find((p) => p.id === ui.editProg)?.exercises.sort((a, b) => rank(a) - rank(b));
      saveState();
      const id = el.dataset.sort, at = el.getBoundingClientRect().top;
      document.body.classList.remove("sorting");
      drawnTab = null; // без повторной анимации после отпускания
      render();
      const moved = $("view").querySelector(`[data-sort="${CSS.escape(id)}"]`);
      if (moved) scrollBy({ top: moved.getBoundingClientRect().top - at, behavior: "instant" });
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  }, true);

  /* ------------------------------- Запуск ------------------------------- */

  loadState();
  navigator.storage?.persist?.().catch(() => {}); // просим браузер не очищать данные
  if (!state.settings.seed95) {
    ["Грудь/Бицепс/Трицепс", "Спина/Плечи/Предплечья", "Ноги", "Верх"].forEach((name) => {
      if (!state.programs.some((p) => p.name === name)) state.programs.push({ id: uid("p"), name, exercises: [] });
    });
    state.settings.seed95 = true;
    saveState();
  }

  autoFinish();
  render();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});

})();
