  /* Единый стандарт плавности анимаций GymTrack (автоматически применяется ко всем JS/WAAPI анимациям) */
  const GT_EASE = "cubic-bezier(0.4, 0, 0.2, 1)";
  const GT_DUR = 450;
  // номер версии берётся из адреса app.js?v=…, тот же, что на заставке
  const APP_VER = document.currentScript?.src.split("?v=")[1] || "24.7";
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
  const TAB_TITLES = { workout: "Тренировка", home: "Главная", programs: "Упражнения", progress: "Аналитика", records: "Рекорды", profile: "Профиль", history: "История тренировок", session: "Тренировка за день", pick: "Выбор упражнения", food: "КБЖУ", foods: "Продукты", body: "Изменения тела", muscles: "Схема мышц" };
  const SCREENS = ["home", "programs", "workout", "progress", "profile", "history", "session", "records", "pick", "food", "foods", "body", "muscles"]; // history — отдельный экран, без своей вкладки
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
        { strokeDashoffset: 0, stroke: "#30d158" },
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
      const tip = `${fmt(p.value)} · ${shortDate(p.date)}`;
      svg += `<circle class="dot" data-tip="${esc(tip)}" cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="3.5"/>`;
    });
    svg += `<text x="${padL}" y="${H - 6}">${shortDate(points[0].date)}</text>`;
    if (points.length > 1) svg += `<text x="${W - padR}" y="${H - 6}" text-anchor="end">${shortDate(points[points.length - 1].date)}</text>`;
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
    const green = "rgba(48, 209, 88, 0.45)";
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
        ${lastSet(it) ? `<button class="btn secondary sm" data-action="repeat" data-i="${i}">Повторить ${esc(setShort(lastSet(it), isBody))}</button>` : ""}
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
    return `<div class="oh">
      <div class="oh-glass oh-head">
        <div class="oh-title">${nav(-1, "left", "Предыдущее упражнение")}<div><strong>${esc(it.name)}</strong>${hint ? `<span class="pill">${hint}</span>` : ""}</div>${nav(1, "right", "Следующее упражнение")}</div>
        <div class="oh-row"><span class="muted">Подход ${it.sets.length + 1} · упр. ${n + 1}/${list.length}</span>${oneSwitch()}</div>
        ${prev ? `<div class="oh-prev">(${esc(dateLabel(prev.date))}) ${esc(prev.sets.map((s) => setShort(s, isBody)).join(", "))}</div>` : ""}</div>
      <div class="oh-glass">${sets || `<div class="oh-set muted">Пока нет подходов</div>`}</div>
      <div class="oh-wheels">${wheel("w", isBody || isTime ? "+ вес, кг" : "вес, кг", wheelVals(ui.one.w, 1, 300))}${wheel("r", isTime ? "секунды" : "повторения", wheelVals(ui.one.r, repStep(it), isTime ? 600 : 100))}</div>
      <div class="oh-chips">${chip("w", -0.5)}${chip("w", 0.5)}${chip("r", -repStep(it))}${chip("r", repStep(it))}</div>
      <div class="oh-chips"><button class="btn secondary" data-action="repeat" data-i="${i}" aria-label="Повторить прошлый подход" ${rep ? "" : "disabled"}>↻ повторить подход</button><button class="btn secondary" data-action="repeat-prev" data-i="${i}" aria-label="Повторить подход прошлой тренировки" ${prev ? "" : "disabled"}>↻ прошлая тренировка</button></div>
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
    offerUndo(it, before);
  }
  // в режиме одной руки только что записанный подход можно отменить из уведомления
  function offerUndo(it, before) {
    const set = it.sets[before];
    if (ui.oneHand && set) toast(`Подход записан: ${setShort(set, typeOf(it) === "bodyweight")}`, "Отменить", () => { const j = it.sets.indexOf(set); if (j >= 0) it.sets.splice(j, 1); });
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

    return `${startCard}${picker}
      <div class="row-2">
        <section class="card tappable" data-action="goto" data-tab="history"><div class="label">Последняя тренировка</div><strong>${last ? dateLabel(last.date) : "Пока нет"}</strong><div class="muted small">${last ? esc(last.title) : ""}</div></section>
        <section class="card"><div class="label">Тренировок за месяц</div><div class="value">${monthStats().count}</div></section>
      </div>
      ${goalsCard}`;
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

    return `<section class="card">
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
    const hist = sortedHistory().filter((h) => !ui.histDate || h.date === ui.histDate);
    const histHtml = hist.length
      ? hist.map((h) => {
          return `<div class="ex-item" style="display:block">
            <div class="row-between" style="align-items:center;cursor:pointer" data-action="ses-open" data-id="${esc(h.id)}">
              <div><strong>${dateLabel(h.date)}, ${esc(h.title)}</strong>
                <div>${h.durationMin ? `${h.durationMin} мин` : "не указано"}</div>
                <div class="label" style="margin:2px 0 0">упражнений: ${(h.items || []).length}, подходов: ${h.setsCount}</div></div>
              <div class="trend-up" style="font-weight:700;white-space:nowrap">${h.tonnage ? fmt(h.tonnage) + " кг" : (h.items || []).reduce((a, it) => a + it.sets.reduce((b, x) => b + (x.sec || 0), 0), 0) + " с"}</div>
            </div>
            </div>`;
        }).join("")
      : `<p class="empty">${ui.histDate ? "За эту дату тренировок нет" : "Записей пока нет"}</p>`;

    return `<button class="btn secondary sm" data-action="goto" data-tab="${parentTab()}" style="margin-bottom:12px">${chev("left")} Назад</button>
      <section class="card" data-cal>${calendarBlock()}</section>
      <section class="card"><div class="set-title">История тренировок</div>${histHtml}</section>`;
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

  const MANNEQUIN_FRONT = "data:image/webp;base64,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";
  const MANNEQUIN_BACK = "data:image/webp;base64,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";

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
      const paint = loadMode() ? `fill="#2fbf5b" style="fill-opacity:${ton ? (0.3 + 0.7 * ton / top).toFixed(2) : 0}"` : `fill="${look.color}"`;
      return `${clip}<path class="m-fill${!loadMode() && look.pct < 50 ? " hot" : ""}" ${paint} ${part.clip ? `clip-path="url(#${part.clip})"` : ""} data-muscle="${n}" d="${d}"/>`;
    }).join("")).join("");
    const rings = paths.map(([n, d]) => `<path class="m-ring${n === selName ? " sel" : ""}" data-ring="${n}" d="${d}"/>`).join("");
    const w = isFront ? 271 : 270;
    const lit = paths.filter(([n]) => !loadMode() || data[n]?.tonnage).map(([, d]) => `<path d="${d}"/>`).join("");
    return `<div class="muscle-stage"><svg class="muscle-svg" viewBox="${vb}" role="img" aria-label="Схема мышц ${isFront ? "спереди" : "сзади"}">
      <defs>
        <image id="mImg" href="${imgHref}" width="${w}" height="720" preserveAspectRatio="xMidYMid meet"/>
        <filter id="mLight" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="1.75"/><feFuncG type="linear" slope="1.75"/><feFuncB type="linear" slope="1.75"/></feComponentTransfer></filter>
        <filter id="mLightOn" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="2.3"/><feFuncG type="linear" slope="2.3"/><feFuncB type="linear" slope="2.3"/></feComponentTransfer></filter>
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
        ? `<span><b style="color:#2fbf5b;opacity:.35">●</b> меньше</span><span><b style="color:#2fbf5b">●</b> больше тоннаж за месяц</span>`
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
    return profileBody(lib("programs", "Упражнения", `Всего: ${state.exercises.length}`) + (state.settings.kbju === false ? "" : lib("foods", "Продукты", `Всего: ${Object.keys(kFoods()).length}`))) + `<p class="muted small" style="text-align:center">v${APP_VER} | 27.12.26</p>`;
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
        <select id="stTheme" data-setting="theme">${[["graphite", "Полуночный графит"], ["dark", "Тёмный изумруд"], ["ios", "Тёмная"], ["light", "Светлая"], ["system", "Системная"]].map(([k, v]) => `<option value="${k}" ${state.settings.theme === k ? "selected" : ""}>${v}</option>`).join("")}</select>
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
    const t = state.settings.theme;
    const light = t === "light" || (t === "system" && !darkQuery.matches);
    const root = document.documentElement;
    root.dataset.theme = t === "graphite" || t === "dark" ? t : light ? "light" : "ios";
    const [fav, touch] = ICONS[light ? "light" : "dark"];
    document.querySelectorAll('link[rel="icon"]').forEach((l) => { if (l.getAttribute("href") !== fav) l.href = fav; });
    const at = document.querySelector('link[rel="apple-touch-icon"]');
    if (at && at.getAttribute("href") !== touch) at.href = touch;
    root.dataset.animations = state.settings.animations === false ? "off" : "on";
    root.dataset.glass = state.settings.liquidGlass === false ? "off" : "on";
    document.querySelector('meta[name="theme-color"]').content = t === "graphite" ? "#000000" : light ? "#f2f2f7" : "#000000";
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
  const parentTab = () => ui.back[ui.tab] || (ui.tab === "programs" || ui.tab === "foods" ? "profile" : ui.tab === "records" || ui.tab === "body" || ui.tab === "muscles" ? "progress" : ui.tab === "pick" ? "workout" : ui.tab === "history" ? ui.from || "home" : "home");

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
      map.set(key, { el: card, rect, folded: !!card.dataset.folded });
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
        [...now.el.children].forEach((c) => c.animate([{ opacity: 0 }, { opacity: 1 }], SOFT));
        if (now.folded) { // старое содержимое гаснет, пока карточка сворачивается
          const layer = document.createElement("div");
          layer.inert = true;
          layer.innerHTML = old.el.innerHTML;
          layer.querySelectorAll("[id], [data-key]").forEach((n) => { n.removeAttribute("id"); n.removeAttribute("data-key"); });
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
  function resetFilters() { Object.assign(ui, { search: "", muscle: "all", recSearch: "" }); }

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
    if (still()) return;
    wrap.appendChild(old);
    const opts = { duration: 380, easing: "cubic-bezier(0.32, 0.72, 0, 1)" };
    wrap.animate([{ height: from + "px" }, { height: next.offsetHeight + "px" }], opts);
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
  const kFrames = [[{ backgroundColor: "transparent", backdropFilter: "blur(0px)", webkitBackdropFilter: "blur(0px)" }, {}], [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }]];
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
        card.querySelector(".acc").classList.toggle("closed", !on);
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
    if (ui.tab !== filterTab) { resetFilters(); filterTab = ui.tab; }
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
    resetFilters();
    const changed = ui.tab !== tab;
    if (changed && ui.tab === "foods") { kb.q = ""; kb.cat = ""; }
    if (changed && ui.tab === "workout" && !ui.oneHand && state.activeWorkout) ui.scroll.workout = { id: state.activeWorkout.id, y: window.scrollY };
    if (changed) { ui.oneHand = false; ui.oneId = null; }
    if (changed) Object.assign(ui, { search: "", muscle: "all", recSearch: "", histDate: "", calMonth: "", metric: "score", progEx: null });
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
        offerUndo(it, before);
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
    if (right && back) back.click(); else kClose();
  }, { passive: true, capture: true });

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
    if (kind === "forecast") {
      const all = hist.flatMap((h) => (h.items || []).filter((x) => x.exId === item.exId && x.sets?.length).map((x) => [h.date, itemBestE1RM(x)])).filter((p) => p[1] > 0);
      const last = all.slice(0, 10).reverse();
      if (last.length < 4 || span(last) < 14) return sign(`«${item.name}»: для прогноза нужно от 4 тренировок за 2 недели и больше.`);
      const top = Math.max(...all.map((p) => p[1])), k = slope(last);
      const goal = item.target > top ? item.target : (Math.floor(top / 5) + 1) * 5;
      const head = `${item.name}: рекорд (расчётный максимум) ${num(top)} кг.`;
      if (item.target && item.target <= top) return sign(`${head}\n${item.target} кг вам уже по расчёту по силам.`);
      if (k <= 0.05) return sign(`${head}\nРоста за последние тренировки нет, поэтому срок не назвать.`);
      const weeks = Math.max(1, Math.ceil((goal - top) / k));
      return sign(`${head}\nТемп: +${num(k)} кг в неделю.\n${goal} кг: ${weeks > 26 ? "дальше чем через полгода, так далеко прогноз ненадёжен" : `примерно через ${weeks} нед.`}`);
    }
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
      <div class="ai-quick"><button class="qq-head" data-menu aria-expanded="false"><span class="gt-sel-lbl">Быстрые вопросы</span><span class="gt-sel-chev">${chev("right")}</span></button><div class="ai-menu" hidden><button data-kind="workout">Разбор тренировки</button><button data-kind="program">Веса по программе</button><button data-kind="plan">План прогрессии</button>${state.settings.kbju !== false ? `<button data-kind="kbju">Что осталось по КБЖУ</button>` : ""}<button data-kind="today">Что тренировать сегодня</button><button data-kind="history">История упражнения</button><button data-kind="trend">Тренд веса тела</button><button data-kind="forecast">Прогноз рекорда</button><button data-kind="short">Мало времени (30 мин)</button><button data-kind="review">Разбор тренировок</button><button data-kind="weights">Веса на следующий раз</button><button data-kind="swap">Заменить упражнение</button><button data-kind="prog">Программа под цель</button><button data-kind="week">Итоги недели</button><button data-kind="stall">Где застой</button></div></div>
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
        return `<div class="ai-msg${x.me ? " me" : ""}${fresh && i === log.length - 1 ? " in" : ""}">${esc(x.me ? x.t : x.t.replace(/\*\*|^#+ /gm, "").replace(/^\s*(КБЖУ|ПЛАН|ЗАМЕНА|ПРОГРАММА):.*\|.*$/gmi, "").replace(/\n\s*\n(\s*\n)+/g, "\n\n").trim())}${x.me ? "" : aiActions(x, i)}${x.sent || x.src ? `<details class="muted small" style="margin-top:6px"><summary>Что отправлено</summary><div style="white-space:pre-wrap;user-select:text;-webkit-user-select:text">${x.sent ? `Отвечал ИИ. Ему отправлено:\n\n${esc(x.sent)}` : "Отвечало приложение по формуле, в ИИ ничего не отправлялось."}</div></details>` : ""}${x.me ? "" : x.progHtml || ""}</div>`;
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
        box.insertAdjacentHTML("beforeend", `<div class="ai-msg">Какое упражнение?${list.map((it) => `<br><button class="btn secondary sm mt-s" data-hist="${esc(it.exId)}" data-as="${kind}">${esc(it.name)}</button>`).join("")}<br><select class="mt-s" data-other="${kind}" aria-label="Другое упражнение"><option value="">Другое упражнение…</option>${[...state.exercises].sort((a, b) => a.name.localeCompare(b.name, "ru")).map((v) => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join("")}</select></div>`);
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
        const list = pvFind(state.exercises, sm[1]).slice(0, 6);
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
        let kind = [["swap", /замен|вместо|занят|альтернатив|аналог|поменя/], ["forecast", /прогноз|когда (я )?(смогу|пожму|дойду|подниму|потяну)/], ["pick", /подбер|подбор|подобр|посоветуй|порекомендуй|поделать|накач|прокач|потренир|какие упражнени|^упражнени|упражнения$/], ["plan", /(^| )план( |$|а |у )|прогрессивн|прогрес+и[яюи]|прибавит|увеличит|нарастит|повысит|стать сильнее|в силе|добавить вес|поднять вес|растить вес/], ["history", /истори|прошл|рекорд|прогресс|результат|статистик|сколько|последн|максимум|что (я )?(делал|жал|тянул)|как (шел|шло|идет)/]].find(([, re]) => re.test(q))?.[0];
        const same = (w, x) => /^\d+$/.test(w) ? w === x : x.startsWith(w.length >= 4 ? w.slice(0, Math.max(3, w.length - 2)) : w);
        const words = tok.filter((w) => (w.length > 2 || /^\d+$/.test(w)) && !stop.test(w) && !/^(план|плана|плану)$|^(прогресс|прогноз|истори|замен|вместо|упражнен|подбер|подбор|подобр|прибав|увелич|рекорд|прошл|результат|сил)/.test(w));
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
      d.style.height = d.style.maxHeight = `${vv.height}px`;
      d.style.top = `${vv.offsetTop}px`; d.style.bottom = "auto";
      d.classList.toggle("kb-open", document.activeElement === area || window.innerHeight - vv.height > 120);
      box.scrollTop = box.scrollHeight;
    };
    vv?.addEventListener("resize", fit); vv?.addEventListener("scroll", fit);
    area.addEventListener("focus", () => setTimeout(() => { window.scrollTo(0, 0); fit(); }, 300));
    area.addEventListener("focus", () => d.classList.add("kb-open"));
    area.addEventListener("blur", () => { d.classList.remove("kb-open"); d.style.top = "0px"; d.style.height = d.style.maxHeight = `${window.innerHeight}px`; setTimeout(fit, 350); });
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
    c.classList.toggle("folded", it.collapsed); c.querySelector(".acc").classList.toggle("closed", it.collapsed);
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

