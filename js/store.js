/*
 * store.js — camada de dados do app de rotina.
 *
 * Tudo fica no localStorage do proprio aparelho (nada sai do iPhone).
 * Expoe um objeto global `Store` com o estado e funcoes de manipulacao.
 * Sem dependencias externas.
 */
(function (global) {
  'use strict';

  var KEY = 'rotina.v1';

  // Dias da semana (segunda a domingo) — usados como chaves do objeto `week`.
  var WEEK_DAYS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'];
  var WEEK_LABELS = {
    seg: 'Segunda', ter: 'Terça', qua: 'Quarta', qui: 'Quinta',
    sex: 'Sexta', sab: 'Sábado', dom: 'Domingo'
  };

  // Paleta estilo Lembretes.
  var COLORS = ['blue', 'red', 'orange', 'green', 'purple'];

  // ----- utilidades -----

  function todayKey(d) {
    d = d || new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  // 0=domingo..6=sabado (getDay) -> chave da nossa semana (seg..dom)
  function weekKeyFromDate(d) {
    d = d || new Date();
    var map = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];
    return map[d.getDay()];
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function emptyState() {
    var week = {};
    WEEK_DAYS.forEach(function (k) { week[k] = []; });
    return {
      daily: [],          // { id, text, time, color, done }
      week: week,         // { seg: [{id,text,color}], ... }
      notes: [],          // { id, body, updated }
      history: {},        // { 'YYYY-MM-DD': { done, total } }
      lastActiveDate: todayKey()
    };
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // ----- persistencia -----

  var state;

  function load() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) {
        state = emptyState();
        seedIfEmpty();
        save();
      } else {
        state = Object.assign(emptyState(), JSON.parse(raw));
        // garante que todas as chaves de semana existam
        WEEK_DAYS.forEach(function (k) {
          if (!Array.isArray(state.week[k])) state.week[k] = [];
        });
      }
    } catch (e) {
      state = emptyState();
    }
    rollOverIfNewDay();
    return state;
  }

  function save() {
    try {
      global.localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      // armazenamento cheio ou indisponivel — ignora silenciosamente
    }
  }

  // Exemplos iniciais para o app nao abrir vazio na primeira vez.
  function seedIfEmpty() {
    state.daily = [
      { id: uid(), text: 'Beber água', time: '08:00', color: 'blue', done: false },
      { id: uid(), text: 'Exercício', time: '18:00', color: 'green', done: false },
      { id: uid(), text: 'Ler 10 páginas', time: '', color: 'orange', done: false }
    ];
    state.week.seg = [{ id: uid(), text: 'Planejar a semana', color: 'purple' }];
    state.week.sab = [{ id: uid(), text: 'Compras', color: 'red' }];
    state.notes = [
      { id: uid(), body: 'Bem-vindo!\nToque em + para criar suas notas.', updated: Date.now() }
    ];
  }

  // ----- reset diario -----

  // Se o dia mudou desde a ultima abertura, salva o resumo do dia anterior
  // no historico e desmarca todas as tarefas diarias.
  function rollOverIfNewDay(now) {
    var today = todayKey(now);
    if (state.lastActiveDate === today) return false;

    // snapshot do dia que passou (usa a data registrada, nao a de hoje)
    var total = state.daily.length;
    var done = state.daily.filter(function (t) { return t.done; }).length;
    if (total > 0 && state.lastActiveDate) {
      state.history[state.lastActiveDate] = { done: done, total: total };
    }

    // limpa marcacoes
    state.daily.forEach(function (t) { t.done = false; });
    state.lastActiveDate = today;
    save();
    return true;
  }

  // ----- CRUD: rotina diaria -----

  function addDaily(text, time, color) {
    if (!text || !text.trim()) return null;
    var item = {
      id: uid(), text: text.trim(), time: time || '',
      color: color || 'blue', done: false
    };
    state.daily.push(item);
    save();
    return item;
  }

  function toggleDaily(id) {
    var t = state.daily.find(function (x) { return x.id === id; });
    if (t) { t.done = !t.done; save(); }
    return t;
  }

  function updateDaily(id, fields) {
    var t = state.daily.find(function (x) { return x.id === id; });
    if (t) { Object.assign(t, fields); save(); }
    return t;
  }

  function removeDaily(id) {
    state.daily = state.daily.filter(function (x) { return x.id !== id; });
    save();
  }

  function dailyProgress() {
    var total = state.daily.length;
    var done = state.daily.filter(function (t) { return t.done; }).length;
    return { done: done, total: total };
  }

  // ----- CRUD: rotina semanal -----

  function addWeek(dayKey, text, color) {
    if (!state.week[dayKey]) return null;
    if (!text || !text.trim()) return null;
    var item = { id: uid(), text: text.trim(), color: color || 'blue' };
    state.week[dayKey].push(item);
    save();
    return item;
  }

  function updateWeek(dayKey, id, fields) {
    var list = state.week[dayKey] || [];
    var t = list.find(function (x) { return x.id === id; });
    if (t) { Object.assign(t, fields); save(); }
    return t;
  }

  function removeWeek(dayKey, id) {
    if (!state.week[dayKey]) return;
    state.week[dayKey] = state.week[dayKey].filter(function (x) { return x.id !== id; });
    save();
  }

  // ----- CRUD: notas livres -----

  function addNote(body) {
    var note = { id: uid(), body: body || '', updated: Date.now() };
    state.notes.unshift(note);
    save();
    return note;
  }

  function updateNote(id, body) {
    var n = state.notes.find(function (x) { return x.id === id; });
    if (n) { n.body = body; n.updated = Date.now(); save(); }
    return n;
  }

  function removeNote(id) {
    state.notes = state.notes.filter(function (x) { return x.id !== id; });
    save();
  }

  // ----- historico / progresso -----

  // Retorna os ultimos `n` dias (mais recente primeiro), incluindo hoje
  // (ao vivo, ainda nao salvo no historico).
  function recentHistory(n) {
    n = n || 30;
    var out = [];
    var base = new Date();
    for (var i = 0; i < n; i++) {
      var d = new Date(base);
      d.setDate(base.getDate() - i);
      var key = todayKey(d);
      var rec;
      if (i === 0) {
        rec = dailyProgress(); // hoje, ao vivo
      } else {
        rec = state.history[key] || null;
      }
      out.push({ date: key, record: rec });
    }
    return out;
  }

  // Streak = dias seguidos (a partir de hoje/ontem) com 100% concluido.
  function currentStreak() {
    var days = recentHistory(120);
    var streak = 0;
    for (var i = 0; i < days.length; i++) {
      var r = days[i].record;
      if (i === 0) {
        // hoje so conta se ja atingiu 100%; senao o streak comeca de ontem
        if (r && r.total > 0 && r.done === r.total) { streak++; }
        continue;
      }
      if (r && r.total > 0 && r.done === r.total) { streak++; }
      else { break; }
    }
    return streak;
  }

  // ----- API publica -----

  global.Store = {
    WEEK_DAYS: WEEK_DAYS,
    WEEK_LABELS: WEEK_LABELS,
    COLORS: COLORS,
    load: load,
    save: save,
    get state() { return state; },
    // helpers de data (uteis para a UI e testes)
    todayKey: todayKey,
    weekKeyFromDate: weekKeyFromDate,
    rollOverIfNewDay: rollOverIfNewDay,
    // daily
    addDaily: addDaily,
    toggleDaily: toggleDaily,
    updateDaily: updateDaily,
    removeDaily: removeDaily,
    dailyProgress: dailyProgress,
    // week
    addWeek: addWeek,
    updateWeek: updateWeek,
    removeWeek: removeWeek,
    // notes
    addNote: addNote,
    updateNote: updateNote,
    removeNote: removeNote,
    // history
    recentHistory: recentHistory,
    currentStreak: currentStreak
  };
})(typeof window !== 'undefined' ? window : this);
