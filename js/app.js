/*
 * app.js — lógica da interface. Renderiza as 4 telas e trata eventos.
 * Depende de `Store` (js/store.js).
 */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  Store.load();

  var SCREEN_TITLES = { today: 'Hoje', week: 'Semana', notes: 'Notas', progress: 'Progresso' };
  var current = 'today';
  var selectedWeekDay = Store.weekKeyFromDate(); // começa no dia de hoje

  // ------- helpers de render -------

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function pct(done, total) { return total > 0 ? Math.round((done / total) * 100) : 0; }

  // ------- navegação entre telas -------

  function showScreen(name) {
    current = name;
    $$('.screen').forEach(function (s) { s.classList.remove('is-active'); });
    $('#screen-' + name).classList.add('is-active');
    $$('.tab').forEach(function (t) {
      t.classList.toggle('is-active', t.dataset.screen === name);
    });
    $('#screen-title').textContent = SCREEN_TITLES[name];
    // botão + só faz sentido em Hoje, Semana e Notas
    $('#btn-add').style.visibility = (name === 'progress') ? 'hidden' : 'visible';
    render();
  }

  // ------- render: HOJE -------

  function renderToday() {
    var dateStr = new Date().toLocaleDateString('pt-BR', {
      weekday: 'long', day: 'numeric', month: 'long'
    });
    $('#today-date').textContent = dateStr;

    var list = $('#today-list');
    list.innerHTML = '';
    var daily = Store.state.daily;

    daily.forEach(function (t) {
      var li = el('li', 'row-item c-' + t.color);
      var check = el('button', 'check' + (t.done ? ' done' : ''));
      check.setAttribute('aria-label', 'Concluir');
      check.addEventListener('click', function () {
        Store.toggleDaily(t.id);
        renderToday();
      });

      var main = el('div', 'item-main');
      var text = el('span', 'item-text' + (t.done ? ' done' : ''));
      text.textContent = t.text;
      main.appendChild(text);
      if (t.time) {
        var time = el('span', 'item-time');
        time.textContent = t.time;
        main.appendChild(time);
      }
      // toque no texto edita
      main.addEventListener('click', function () { openItemModal('daily', t); });

      var del = el('button', 'del-btn', '&times;');
      del.addEventListener('click', function () {
        Store.removeDaily(t.id);
        renderToday();
      });

      li.appendChild(check);
      li.appendChild(main);
      li.appendChild(del);
      list.appendChild(li);
    });

    $('#today-empty').classList.toggle('hidden', daily.length > 0);

    var p = Store.dailyProgress();
    $('#progress-label').textContent = p.done + ' de ' + p.total + ' concluídas';
    $('#progress-pct').textContent = pct(p.done, p.total) + '%';
    $('#progress-bar').style.width = pct(p.done, p.total) + '%';
  }

  // ------- render: SEMANA -------

  function renderWeekDays() {
    var wrap = $('#week-days');
    wrap.innerHTML = '';
    Store.WEEK_DAYS.forEach(function (k) {
      var chip = el('button', 'day-chip' + (k === selectedWeekDay ? ' is-active' : ''));
      chip.textContent = Store.WEEK_LABELS[k].slice(0, 3);
      chip.addEventListener('click', function () {
        selectedWeekDay = k;
        renderWeek();
      });
      wrap.appendChild(chip);
    });
  }

  function renderWeek() {
    renderWeekDays();
    var list = $('#week-list');
    list.innerHTML = '';
    var items = Store.state.week[selectedWeekDay] || [];

    items.forEach(function (t) {
      var li = el('li', 'row-item c-' + t.color);
      li.appendChild(el('span', 'dot'));
      var main = el('div', 'item-main');
      var text = el('span', 'item-text');
      text.textContent = t.text;
      main.appendChild(text);
      main.addEventListener('click', function () { openItemModal('week', t); });

      var del = el('button', 'del-btn', '&times;');
      del.addEventListener('click', function () {
        Store.removeWeek(selectedWeekDay, t.id);
        renderWeek();
      });

      li.appendChild(main);
      li.appendChild(del);
      list.appendChild(li);
    });

    $('#week-empty').classList.toggle('hidden', items.length > 0);
  }

  // ------- render: NOTAS -------

  function noteTitle(body) {
    var first = (body || '').split('\n')[0].trim();
    return first || 'Nova nota';
  }
  function noteSub(body) {
    var lines = (body || '').split('\n');
    var rest = lines.slice(1).join(' ').trim();
    return rest || 'Sem texto adicional';
  }

  function renderNotes() {
    var list = $('#notes-list');
    list.innerHTML = '';
    var notes = Store.state.notes;

    notes.forEach(function (n) {
      var li = el('li', 'row-item');
      var main = el('div', 'item-main');
      var title = el('span', 'note-title');
      title.textContent = noteTitle(n.body);
      var sub = el('span', 'note-sub');
      sub.textContent = noteSub(n.body);
      main.appendChild(title);
      main.appendChild(sub);
      main.addEventListener('click', function () { openNoteEditor(n.id); });
      li.appendChild(main);
      list.appendChild(li);
    });

    $('#notes-empty').classList.toggle('hidden', notes.length > 0);
  }

  // ------- render: PROGRESSO -------

  function renderProgress() {
    var days = Store.recentHistory(30);
    var withData = days.filter(function (d) { return d.record && d.record.total > 0; });

    // média dos dias com dados
    var avg = 0;
    if (withData.length) {
      var sum = withData.reduce(function (a, d) { return a + pct(d.record.done, d.record.total); }, 0);
      avg = Math.round(sum / withData.length);
    }
    var today = Store.dailyProgress();

    $('#stat-streak').textContent = Store.currentStreak();
    $('#stat-today').textContent = pct(today.done, today.total) + '%';
    $('#stat-avg').textContent = avg + '%';

    var list = $('#history-list');
    list.innerHTML = '';
    withData.forEach(function (d) {
      var p = pct(d.record.done, d.record.total);
      var li = el('li', 'row-item');
      var date = el('span', 'hist-date');
      date.textContent = formatShortDate(d.date);
      var barWrap = el('div', 'hist-bar-wrap');
      var bar = el('div', 'hist-bar');
      bar.style.width = p + '%';
      barWrap.appendChild(bar);
      var pctEl = el('span', 'hist-pct');
      pctEl.textContent = p + '%';
      li.appendChild(date);
      li.appendChild(barWrap);
      li.appendChild(pctEl);
      list.appendChild(li);
    });

    $('#history-empty').classList.toggle('hidden', withData.length > 0);
  }

  function formatShortDate(key) {
    var parts = key.split('-');
    var d = new Date(parts[0], parts[1] - 1, parts[2]);
    if (key === Store.todayKey()) return 'Hoje';
    return d.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
  }

  function render() {
    if (current === 'today') renderToday();
    else if (current === 'week') renderWeek();
    else if (current === 'notes') renderNotes();
    else if (current === 'progress') renderProgress();
  }

  // ------- modal de item (tarefa diária / item da semana) -------

  var modalMode = null;   // 'daily' | 'week'
  var editingItem = null; // item existente ou null (novo)
  var modalColor = 'blue';

  function buildColorSwatches(container) {
    container.innerHTML = '';
    Store.COLORS.forEach(function (c) {
      var s = el('button', 'swatch c-' + c + (c === modalColor ? ' sel' : ''));
      s.style.background = 'var(--' + c + ')';
      s.addEventListener('click', function () {
        modalColor = c;
        $$('.swatch', container).forEach(function (x) { x.classList.remove('sel'); });
        s.classList.add('sel');
      });
      container.appendChild(s);
    });
  }

  function openItemModal(mode, item) {
    modalMode = mode;
    editingItem = item || null;
    modalColor = item ? item.color : 'blue';

    $('#item-modal-title').textContent = item
      ? 'Editar'
      : (mode === 'daily' ? 'Nova tarefa' : 'Novo item');
    $('#item-text').value = item ? item.text : '';
    $('#item-time-row').style.display = (mode === 'daily') ? 'flex' : 'none';
    $('#item-time').value = (item && item.time) ? item.time : '';
    buildColorSwatches($('#item-colors'));

    $('#item-modal').classList.remove('hidden');
    setTimeout(function () { $('#item-text').focus(); }, 50);
  }

  function closeItemModal() {
    $('#item-modal').classList.add('hidden');
    modalMode = null;
    editingItem = null;
  }

  function saveItemModal() {
    var text = $('#item-text').value.trim();
    if (!text) { $('#item-text').focus(); return; }
    var time = $('#item-time').value;

    if (modalMode === 'daily') {
      if (editingItem) Store.updateDaily(editingItem.id, { text: text, time: time, color: modalColor });
      else Store.addDaily(text, time, modalColor);
    } else {
      if (editingItem) Store.updateWeek(selectedWeekDay, editingItem.id, { text: text, color: modalColor });
      else Store.addWeek(selectedWeekDay, text, modalColor);
    }
    closeItemModal();
    render();
  }

  // ------- editor de nota -------

  var editingNoteId = null;

  function openNoteEditor(id) {
    editingNoteId = id;
    var note = Store.state.notes.find(function (n) { return n.id === id; });
    $('#note-body').value = note ? note.body : '';
    $('#note-editor').classList.remove('hidden');
    setTimeout(function () { $('#note-body').focus(); }, 50);
  }

  function saveAndCloseNote() {
    if (editingNoteId != null) {
      var body = $('#note-body').value;
      // se ficou totalmente vazia, remove
      if (!body.trim()) Store.removeNote(editingNoteId);
      else Store.updateNote(editingNoteId, body);
    }
    editingNoteId = null;
    $('#note-editor').classList.add('hidden');
    renderNotes();
  }

  function deleteCurrentNote() {
    if (editingNoteId != null) Store.removeNote(editingNoteId);
    editingNoteId = null;
    $('#note-editor').classList.add('hidden');
    renderNotes();
  }

  // ------- botão + contextual -------

  function onAdd() {
    if (current === 'today') openItemModal('daily', null);
    else if (current === 'week') openItemModal('week', null);
    else if (current === 'notes') {
      var n = Store.addNote('');
      renderNotes();
      openNoteEditor(n.id);
    }
  }

  // ------- ligação de eventos -------

  function bind() {
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () { showScreen(t.dataset.screen); });
    });
    $('#btn-add').addEventListener('click', onAdd);

    $('#item-cancel').addEventListener('click', closeItemModal);
    $('#item-save').addEventListener('click', saveItemModal);
    $('#item-modal').addEventListener('click', function (e) {
      if (e.target === $('#item-modal')) closeItemModal();
    });
    $('#item-text').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') saveItemModal();
    });

    $('#note-back').addEventListener('click', saveAndCloseNote);
    $('#note-delete').addEventListener('click', deleteCurrentNote);

    // se voltar ao app depois de meia-noite, aplica o reset do dia
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        if (Store.rollOverIfNewDay()) render();
      }
    });
  }

  bind();
  showScreen('today');

  // ------- registro do service worker (offline) -------
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('service-worker.js').catch(function () { /* ok sem SW */ });
    });
  }
})();
