/* Pilot Records: the wallet and the training portfolio share one detail/editor. */
(() => {
  'use strict';
  const store = window.MyPilotRecordsStore;
  const groups = [['ga', 'GA / PPL'], ['ull', 'ULL'], ['general', 'Společné / ostatní']];
  const categories = [
    ['aircraft', 'Aircraft Qualifications', 'Typy letadel a provozní výcvik', 'plane'],
    ['rating', 'Ratings & Privileges', 'Kvalifikace a oprávnění', 'award'],
    ['theory', 'Training & Certificates', 'Teoretický výcvik', 'book'],
    ['exam', 'Examinations', 'Letecké zkoušky', 'exam'],
    ['other', 'Other Certificates', 'Další osvědčení', 'file']
  ];
  const paths = {
    wallet: 'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v12a2 2 0 0 0 2 2h15V8m0 4h-5v4h5',
    award: 'M18 9a6 6 0 1 1-12 0 6 6 0 1 1 12 0M8 14l-2 8 6-3 6 3-2-8M10 9l1.5 1.5L14.5 7',
    plane: 'M12 2c1 0 1.6 1.2 1.6 3v4l8.4 5v2l-8.4-2.8v5l2.4 2V22l-4-1-4 1v-1.8l2.4-2v-5L2 16v-2l8.4-5V5c0-1.8.6-3 1.6-3Z',
    medical: 'M12 21C9 18 2 14 2 8.5a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 5.5-7 9.5-10 12.5ZM4 12h4l2-4 3 8 2-4h5',
    radio: 'M12 10a2 2 0 1 1 0-4 2 2 0 1 1 0 4Zm0 0-4 12m4-12 4 12M9 18h6M7.5 4a6 6 0 0 0 0 8m9-8a6 6 0 0 1 0 8M4.5 1.5a10 10 0 0 0 0 13m15-13a10 10 0 0 1 0 13',
    shield: 'M12 2 3.5 5v6c0 5 3.5 9 8.5 11 5-2 8.5-6 8.5-11V5L12 2ZM8 12l3 3 5-6',
    file: 'M5 2h9l5 5v15H5ZM14 2v6h5M8 12h8m-8 4h6',
    book: 'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1Zm0 0v14',
    exam: 'M9 4H5v18h14V4h-4M9 2h6v4H9Zm-1 11 3 3 5-6',
    arrow: 'm9 6 6 6-6 6', close: 'M6 6l12 12M6 18 18 6', plus: 'M12 5v14M5 12h14',
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
    clip: 'm20 11-8.5 8.5a6 6 0 0 1-8.5-8.5l8-8a4 4 0 0 1 5.7 5.7l-8 8a2 2 0 0 1-2.8-2.8L13 7',
    calendar: 'M3 5h18v16H3ZM7 3v4m10-4v4M3 10h18m-14 5h4',
    download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
    edit: 'M4 16 17 3l4 4L8 20l-5 1 1-5Zm10-10 4 4',
    trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7'
  };
  function el(tag, parent, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    if (parent) parent.append(n);
    return n;
  }
  function icon(parent, name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg'), path = document.createElementNS(ns, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'pr-icon');
    svg.setAttribute('aria-hidden', 'true');
    path.setAttribute('d', paths[name]);
    svg.append(path);
    parent.append(svg);
  }
  function button(parent, label, action, cls = '', glyph) {
    const b = el('button', parent, cls);
    b.type = 'button';
    if (glyph) icon(b, glyph);
    if (label) el('span', b, '', label);
    b.onclick = action;
    return b;
  }
  function field(parent, label, type, value, options) {
    const wrap = el('label', parent);
    const caption = el('span', wrap, '', label);
    const input = el(options ? 'select' : type === 'textarea' ? 'textarea' : 'input', wrap);
    if (options) options.forEach(([key, text]) => input.add(new Option(text, key)));
    else if (type !== 'textarea') input.type = type;
    if (type === 'checkbox') input.checked = !!value;
    else if (type !== 'file') input.value = value ?? '';
    return {input, caption, wrap};
  }
  const today = () => new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Prague'}).format(new Date());
  const date = value => value ? value.split('-').reverse().join('.') : 'Neuvedeno';
  const hours = n => Number(n).toLocaleString('cs-CZ', {maximumFractionDigits: 2}) + ' h';
  const groupOf = r => groups.some(([key]) => key === r.aviation_group) ? r.aviation_group : 'general';
  const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const titleOrder = (a, b) => a.title.localeCompare(b.title, 'cs');
  function documentIcon(row) {
    const s = normalize(row.title + ' ' + row.category);
    if (/medical|zdravotni|lekarsk/.test(s)) return 'medical';
    if (/radio|\b[ov]fl\b|telefonni/.test(s)) return 'radio';
    if (/pojist|insurance/.test(s)) return 'shield';
    if (/pilot|prukaz|licen|\bull\b|\bppl\b/.test(s)) return 'plane';
    return 'file';
  }
  function status(parent, row, docs) {
    const [label, tone] = row.status === 'planned' ? ['Plánováno', 'planned']
      : !docs && !row.expires_on ? ['Získáno', 'valid']
      : store.validity(docs ? row.expiry : row.expires_on, docs && row.unlimited, today());
    el('span', parent, 'pr-badge pr-' + tone, label);
  }
  function paperclip(parent, row) {
    if (!row.files?.length) return;
    const count = el('span', parent, 'pr-attachments-count');
    icon(count, 'clip');
    el('span', count, '', String(row.files.length));
    count.setAttribute('aria-label', 'Počet příloh ' + row.files.length);
  }

  let current = null;
  const oldVault = window.documentVault;
  window.documentVault = (root, kind, scope, options) => {
    if (kind !== 'licences') return oldVault(root, kind, scope, options);
    return mount(root, options?.tab, options?.record);
  };
  window.MyPilotOpenQualifications = () => {
    if (!current?.host.isConnected) return false;
    current.choose('qualifications');
    return true;
  };
  window.addEventListener('mypilot-cloud-ready', () => {
    if (!current?.host.isConnected || current.uid === window.MyPilotCloud?.user?.id) return;
    mount(current.root, current.tab);
  });

  function mount(root, initialTab, focusId) {
    current?.dispose();
    const ctx = window.MyPilotCloud, uid = ctx?.user?.id;
    const host = el('section', null, 'pr-shell');
    root.replaceChildren(host);
    const local = store.deviceArchive();
    const cloudDocs = uid ? store.cloud(ctx, true) : null;
    const cloudQuals = uid ? store.cloud(ctx, false) : null;
    const state = {host, root, uid, tab: initialTab === 'qualifications' ? 'qualifications' : 'licences', choose, dispose};
    current = state;
    const alive = () => current === state && host.isConnected && uid === window.MyPilotCloud?.user?.id;
    const docs = () => state.tab === 'licences';
    const sources = {licences: cloudDocs || local, qualifications: cloudQuals};
    const caches = new Map();
    let group = '', query = '', plannedOpen = false, saving = false;
    const header = el('div', host, 'pr-top');
    el('h2', header, '', 'Pilot Records');
    const add = button(header, 'Přidat', () => editor(null), 'pr-primary', 'plus');
    const tabs = el('div', host, 'pr-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'Pilotní evidence');
    const labels = [['licences', 'Licence a dokumenty', 'wallet'], ['qualifications', 'Kvalifikace a osvědčení', 'award']];
    const tabButtons = labels.map(([key, label, glyph], i) => {
      const tab = button(tabs, label, () => choose(key), 'pr-tab', glyph);
      tab.id = 'pr-tab-' + key;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', 'pr-content');
      tab.onkeydown = e => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const dest = e.key === 'Home' ? 0 : e.key === 'End' ? 1 : 1-i;
        choose(labels[dest][0]);
        tabButtons[dest].tab.focus();
      };
      return {tab, count: el('span', tab, 'pr-count', '…')};
    });
    const panel = el('div', host, 'pr-panel');
    panel.id = 'pr-content';
    panel.setAttribute('role', 'tabpanel');
    const notice = el('p', panel, 'pr-notice');
    notice.setAttribute('role', 'status');
    const controls = el('div', panel, 'pr-controls');
    const body = el('div', panel, 'pr-body');
    const foot = el('div', panel, 'pr-foot');
    const dialog = el('dialog', host, 'pr-dialog');
    dialog.setAttribute('aria-labelledby', 'pr-title');
    const urls = new Set();
    const observer = new MutationObserver(() => { if (!host.isConnected) dispose(); });
    observer.observe(root, {childList: true});
    function release() {
      urls.forEach(url => URL.revokeObjectURL(url));
      urls.clear();
    }
    function dispose() {
      observer.disconnect();
      if (current === state) current = null;
      if (dialog.open) dialog.close();
      release();
    }
    dialog.oncancel = e => { if (saving) e.preventDefault(); };
    dialog.onclose = () => { if (!dialog.open) { release(); dialog.replaceChildren(); } };
    dialog.onclick = e => {
      if (e.target !== dialog || saving) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    };
    const close = () => { if (!saving) dialog.close(); };
    function sheet(title) {
      release();
      dialog.replaceChildren();
      const top = el('div', dialog, 'pr-dialog-top');
      el('h3', top, '', title).id = 'pr-title';
      const x = button(top, '', close, 'pr-close', 'close');
      x.setAttribute('aria-label', 'Zavřít');
      const main = el('div', dialog, 'pr-dialog-main');
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      x.focus({preventScroll: true});
      return main;
    }
    function choose(key) {
      if (saving || dialog.open || !alive()) return;
      state.tab = key;
      notice.textContent = '';
      draw();
    }
    async function load(source) {
      if (!source) return;
      const entry = {loading: true};
      caches.set(source, entry);
      draw(source);
      try { entry.rows = await source.list(); }
      catch { entry.error = true; }
      entry.loading = false;
      if (alive() && caches.get(source) === entry) {
        draw(source);
        if (focusId && source === sources[state.tab]) {
          const selected = entry.rows?.find(item => item.id === focusId);
          focusId = null;
          if (selected) detail(selected);
        }
      }
    }
    function draw(changedSource) {
      if (!alive()) return;
      const source = sources[state.tab], cache = caches.get(source);
      add.disabled = !cache?.rows;
      add.setAttribute('aria-label', docs() ? 'Přidat doklad' : 'Přidat kvalifikaci nebo osvědčení');
      labels.forEach(([key], i) => {
        const {tab, count} = tabButtons[i], info = caches.get(sources[key]);
        tab.setAttribute('aria-selected', String(state.tab === key));
        tab.tabIndex = state.tab === key ? 0 : -1;
        const total = key === 'qualifications' ? info?.rows?.filter(r => r.status === 'completed').length : info?.rows?.length;
        count.textContent = total != null ? String(total) : info?.loading ? '…' : '–';
        if (key === 'qualifications') count.setAttribute('aria-label', 'Získané kvalifikace a osvědčení ' + count.textContent);
      });
      if (changedSource && changedSource !== source) return;
      panel.setAttribute('aria-labelledby', 'pr-tab-' + state.tab);
      controls.replaceChildren(); body.replaceChildren(); foot.replaceChildren();
      if (docs()) {
        if (source.local) el('span', controls, 'pr-local', 'Lokální archiv tohoto zařízení');
        if (uid) button(foot, source.local ? 'Zpět k soukromým dokladům' : 'Lokální archiv zařízení', () => {
          sources.licences = source.local ? cloudDocs : local;
          notice.textContent = '';
          load(sources.licences);
        }, 'pr-link');
      }
      if (!source) { empty('Pro zobrazení kvalifikací se přihlas k MyPilot Cloud.'); return; }
      if (cache?.error) { empty('Evidenci se nepodařilo načíst.'); button(body, 'Zkusit znovu', () => load(source)); return; }
      if (!cache?.rows) { empty('Načítám záznamy…'); return; }
      if (docs()) wallet(cache.rows);
      else portfolio(cache.rows);
    }
    function empty(text) {
      el('p', body, 'pr-empty', text).setAttribute('role', 'status');
    }
    function wallet(rows) {
      if (!rows.length) { empty('Zatím nemáš uložené žádné doklady.'); return; }
      const grid = el('div', body, 'pr-wallet');
      const rank = r => ['plane','medical','radio','shield','file'].indexOf(documentIcon(r));
      for (const row of [...rows].sort((a,b) => rank(a)-rank(b) || titleOrder(a,b))) {
        const glyph = documentIcon(row);
        const card = button(grid, '', () => detail(row), 'pr-card pr-kind-' + glyph);
        const top = el('span', card, 'pr-card-top');
        icon(el('span', top, 'pr-emblem'), glyph);
        status(top, row, true);
        const name = el('span', card, 'pr-card-name');
        el('b', name, '', row.title);
        if (row.category && row.category !== row.title) el('small', name, '', row.category);
        const bottom = el('span', card, 'pr-card-bottom');
        const issued = el('span', bottom, 'pr-date');
        el('small', issued, '', 'Vystaveno'); el('b', issued, '', date(row.issued_at));
        const expiry = el('span', bottom, 'pr-date');
        el('small', expiry, '', 'Platnost do'); el('b', expiry, '', row.unlimited ? 'Bez omezení' : date(row.expiry));
        paperclip(bottom, row);
        icon(el('span', bottom, 'pr-detail-arrow'), 'arrow');
        card.setAttribute('aria-label', [row.title, row.category, top.textContent,
          'Vystaveno ' + date(row.issued_at), !row.unlimited && row.expiry && 'Platnost do ' + date(row.expiry),
          row.files?.length && 'Počet příloh ' + row.files.length, 'Zobrazit detail'].filter(Boolean).join(', '));
      }
    }

    function portfolio(rows) {
      const filter = el('div', controls, 'pr-filter');
      filter.setAttribute('role', 'group');
      filter.setAttribute('aria-label', 'Druh létání');
      const choices = [['', 'Vše'], ...groups.filter(([key]) => key !== 'general' || rows.some(r => groupOf(r) === key))];
      if (!choices.some(([key]) => group === key)) group = '';
      const buttons = choices.map(([key, label]) => {
        const b = button(filter, label, () => { group = key; list(); }, 'pr-filter-' + (key || 'all'));
        return {key, b};
      });
      const searchBox = el('label', controls, 'pr-search');
      icon(searchBox, 'search');
      const search = el('input', searchBox);
      search.type = 'search'; search.placeholder = 'Hledat v evidenci'; search.value = query;
      search.setAttribute('aria-label', search.placeholder);
      search.oninput = () => { query = search.value; list(); };
      function list() {
        body.replaceChildren();
        buttons.forEach(({key,b}) => b.setAttribute('aria-pressed', String(group === key)));
        const term = normalize(query.trim());
        const visible = rows.filter(r => (!group || groupOf(r) === group) &&
          (!term || normalize([r.title, r.issuer, r.notes, r.aviation_group, date(r.event_date),
            ...(categories.find(([key]) => key === r.category)?.slice(1,3) || [])].join(' ')).includes(term)));
        if (!visible.length) { empty(rows.length ? 'Výběru neodpovídá žádný záznam.' : 'Zatím nemáš žádné záznamy.'); return; }
        const complete = visible.filter(r => r.status === 'completed');
        for (const [area, label] of groups) {
          const members = complete.filter(r => groupOf(r) === area);
          if (!members.length) continue;
          const section = el('section', body, 'pr-group pr-area-' + area);
          const head = el('h3', section, 'pr-group-title', label);
          el('span', head, 'pr-count', String(members.length));
          for (const [key, name, cs, glyph] of categories) {
            const subset = members.filter(r => r.category === key);
            if (!subset.length) continue;
            const block = el('div', section, 'pr-category');
            const title = el('h4', block);
            icon(title, glyph);
            el('span', title, '', name).lang = 'en';
            title.title = cs;
            subset.sort((a,b) => b.event_date.localeCompare(a.event_date) || titleOrder(a,b))
              .forEach(r => portfolioRow(block, r));
          }
        }
        const plans = visible.filter(r => r.status === 'planned').sort((a,b) => a.event_date.localeCompare(b.event_date));
        if (plans.length) {
          const box = el('details', body, 'pr-plans');
          const summary = el('summary', box);
          icon(summary, 'calendar');
          el('span', summary, '', plans.every(r => r.category === 'exam') ? 'Plánované zkoušky' : 'Plánované zkoušky a výcviky');
          el('span', summary, 'pr-count', String(plans.length));
          icon(el('span', summary, 'pr-disclosure'), 'arrow');
          box.open = plannedOpen || !!term;
          box.ontoggle = () => { if (box.isConnected && !term) plannedOpen = box.open; };
          plans.forEach(r => portfolioRow(box, r));
        }
      }
      list();
    }
    function portfolioRow(parent, row) {
      const btn = button(parent, '', () => detail(row), 'pr-row');
      const label = el('span', btn, 'pr-row-copy');
      el('b', label, '', row.title);
      const extras = [];
      if (row.status === 'planned') extras.push(groups.find(([key]) => groupOf(row) === key)[1]);
      if (row.issuer) extras.push(row.issuer);
      if (row.notes && /^Letiště: /i.test(row.notes)) extras.push(row.notes.split('\n')[0].slice(9));
      if (extras.length) el('small', label, '', extras.join(' · '));
      if (row.expires_on && row.status !== 'planned' && store.validity(row.expires_on, false, today())[1] !== 'valid') status(label, row, false);
      const end = el('span', btn, 'pr-row-end');
      paperclip(end, row);
      el('time', end, '', date(row.event_date)).dateTime = row.event_date;
      icon(end, 'arrow');
    }
    function detail(row) {
      const isDoc = docs(), source = sources[state.tab];
      const main = sheet(row.title);
      const header = el('div', main, 'pr-detail-head');
      const kind = isDoc ? row.category : categories.find(([key]) => key === row.category)?.[2];
      if (kind) el('b', header, '', kind);
      status(header, row, isDoc);
      const facts = el('dl', main, 'pr-facts');
      const fact = (name, value) => {
        const cell = el('div', facts);
        el('dt', cell, '', name);
        el('dd', cell, '', value);
      };
      if (isDoc) {
        fact('Vystaveno', date(row.issued_at));
        fact('Platnost do', row.unlimited ? 'Bez omezení' : date(row.expiry));
      } else {
        fact('Druh létání', groups.find(([key]) => key === groupOf(row))[1]);
        fact(row.status === 'planned' ? 'Plánovaný termín' : 'Datum získání', date(row.event_date));
        if (row.expires_on) fact('Platnost do', date(row.expires_on));
        if (row.training_hours != null) fact('Rozsah výcviku', hours(row.training_hours));
        if (row.issuer) fact(row.category === 'exam' ? 'Zkoušející / organizace' : 'Vydavatel', row.issuer);
        if (row.notes) el('p', main, 'pr-notes', row.notes);
      }
      if (row.files?.length) {
        const files = el('div', main, 'pr-files');
        el('h4', files, '', 'Přílohy');
        row.files.forEach(f => attachment(files, f, source));
      }
      const message = el('p', main, 'pr-error');
      message.setAttribute('role', 'alert');
      const actions = el('div', main, 'pr-actions');
      button(actions, 'Smazat', async () => {
        if (saving || !alive() || !confirm('Smazat „' + row.title + '“ včetně příloh?')) return;
        await commit(() => source.remove(row), message, 'Záznam smazán.');
      }, 'pr-delete', 'trash');
      button(actions, 'Upravit', () => editor(row), 'pr-primary', 'edit');
    }
    function attachment(files, file, source) {
      const item = el('div', files, 'pr-file');
      const line = el('div', item, 'pr-file-line');
      icon(line, 'clip');
      el('span', line, '', file.name);
      const message = el('small', item, 'pr-error');
      message.setAttribute('role', 'alert');
      let url;
      async function getURL(btn) {
        if (url) return url;
        btn.disabled = true; message.textContent = '';
        try {
          const blob = await source.download(file);
          if (!alive() || !dialog.open || !item.isConnected) return;
          url = URL.createObjectURL(blob);
          urls.add(url);
          return url;
        } catch { message.textContent = 'Soubor nelze načíst. Zkus to znovu.'; }
        finally { btn.disabled = false; }
      }
      if (/^image\/(jpeg|png|webp|gif)$/i.test(file.type)) {
        const preview = button(line, 'Náhled', async () => {
          const href = await getURL(preview);
          if (!href) return;
          const image = el('img', item, 'pr-preview');
          image.alt = file.name; image.src = href;
          image.onerror = () => { message.textContent = 'Náhled není k dispozici. Soubor můžeš stáhnout.'; image.remove(); };
          preview.remove();
        }, 'pr-link');
      }
      const download = button(line, '', async () => {
        const href = await getURL(download);
        if (!href) return;
        const a = el('a', item);
        a.href = href; a.download = file.name; a.click(); a.remove();
      }, 'pr-download', 'download');
      download.setAttribute('aria-label', 'Stáhnout ' + file.name);
      download.title = 'Stáhnout';
    }
    async function commit(operation, message, success, after) {
      if (saving || !alive()) return;
      const source = sources[state.tab];
      saving = true;
      const enabled = Array.from(dialog.querySelectorAll('button:enabled,input:enabled,select:enabled,textarea:enabled'));
      enabled.forEach(c => { c.disabled = true; });
      message.textContent = 'Ukládám…';
      try {
        const warning = await operation();
        if (!alive()) return;
        after?.();
        dialog.close();
        notice.textContent = warning ? success + ' ' + warning : success;
        await load(source);
      } catch (e) {
        if (alive()) message.textContent = e.message || 'Změnu se nepodařilo uložit.';
      } finally {
        enabled.forEach(c => { c.disabled = false; });
        saving = false;
      }
    }

    function editor(row) {
      const isDoc = docs(), source = sources[state.tab];
      const main = sheet(isDoc ? (row ? 'Upravit doklad' : 'Přidat doklad') :
        (row ? 'Upravit záznam' : 'Přidat kvalifikaci nebo osvědčení'));
      const form = el('form', main, 'pr-form');
      const title = field(form, 'Název', 'text', row?.title).input;
      title.required = true;
      if (!isDoc) title.maxLength = 250;
      let values;
      if (isDoc) {
        if (source.local) el('small', form, 'pr-local', 'Uloží se pouze do tohoto zařízení.');
        const kind = field(form, 'Druh dokladu', 'text', row?.category).input;
        kind.required = !source.local;
        const dates = el('div', form, 'pr-pair');
        const issued = field(dates, 'Vystavení průkazu', 'date', row?.issued_at).input;
        const expiry = field(dates, 'Platnost do', 'date', row?.expiry).input;
        const unlimited = field(form, 'Neomezená platnost', 'checkbox', row?.unlimited);
        unlimited.wrap.className = 'pr-checkbox';
        const limits = () => { expiry.disabled = unlimited.input.checked; expiry.min = issued.value; };
        issued.onchange = unlimited.input.onchange = limits;
        limits();
        values = () => ({
          category: kind.value.trim(), issued_at: issued.value || null, unlimited: unlimited.input.checked,
          expiry: unlimited.input.checked ? null : expiry.value || null
        });
      } else {
        const area = field(form, 'Druh létání', 'select', row ? groupOf(row) : group,
          [['', 'Vyber druh létání'], ...groups]).input;
        area.required = true;
        const category = field(form, 'Kategorie', 'select', row?.category || '',
          [['', 'Vyber kategorii'], ...categories.map(([key, , name]) => [key, name])]).input;
        category.required = true;
        const pair = el('div', form, 'pr-pair');
        const stage = field(pair, 'Stav', 'select', row?.status || 'completed',
          [['completed', 'Získáno / absolvováno'], ['planned', 'Plánováno']]).input;
        const event = field(pair, 'Datum získání', 'date', row?.event_date || today());
        event.input.required = true;
        const optional = el('div', form, 'pr-pair');
        const expiry = field(optional, 'Platnost do (volitelné)', 'date', row?.expires_on).input;
        const amount = field(optional, 'Hodiny výcviku (volitelné)', 'number', row?.training_hours).input;
        amount.step = '0.01'; amount.min = '0'; amount.max = '999999.99';
        const issuer = field(form, 'Vydavatel / organizace', 'text', row?.issuer);
        const notes = field(form, 'Poznámky', 'textarea', row?.notes).input;
        notes.rows = 3;
        const sync = () => {
          event.caption.textContent = stage.value === 'planned' ? 'Plánovaný termín' : 'Datum získání / absolvování';
          expiry.min = event.input.value;
          issuer.caption.textContent = category.value === 'exam' ? 'Zkoušející / organizace' : 'Vydavatel / organizace';
        };
        stage.onchange = category.onchange = event.input.onchange = sync;
        sync();
        values = () => ({
          aviation_group: area.value, category: category.value, status: stage.value,
          event_date: event.input.value, expires_on: expiry.value || null,
          training_hours: amount.value === '' ? null : amount.valueAsNumber,
          issuer: issuer.input.value.trim(), notes: notes.value.trim()
        });
      }
      const retained = [...(row?.files || [])];
      const saved = el('div', form, 'pr-saved');
      function drawSaved() {
        saved.replaceChildren();
        retained.forEach((f, index) => {
          const line = el('div', saved, 'pr-file-line');
          icon(line, 'clip'); el('span', line, '', f.name);
          button(line, 'Odebrat', () => { retained.splice(index, 1); drawSaved(); }, 'pr-link');
        });
      }
      drawSaved();
      const upload = field(form, 'Přílohy', 'file');
      upload.input.multiple = true;
      upload.input.accept = store.extensions(isDoc).map(k => '.' + k).join(',') + (source.local ? ',image/*' : '');
      el('small', upload.wrap, '', (isDoc ? 'PDF, obrázky, TXT, DOCX' : 'PDF, JPG, PNG, WEBP') + ' · max. 25 MB na soubor');
      const message = el('p', form, 'pr-error');
      message.setAttribute('role', 'alert');
      const actions = el('div', form, 'pr-actions');
      button(actions, 'Zrušit', () => row ? detail(row) : close());
      const save = el('button', actions, 'pr-primary', 'Uložit');
      save.type = 'submit';
      form.onsubmit = async ev => {
        ev.preventDefault();
        const fields = {...values(), title: title.value.trim()};
        if (!fields.title || (!fields.category && !source.local)) {
          message.textContent = 'Doplň název a druh záznamu.'; return;
        }
        const files = Array.from(upload.input.files);
        await commit(() => source.save(row, fields, retained, files), message, 'Uloženo.', () => {
          if (isDoc) return;
          if (group && group !== fields.aviation_group) group = fields.aviation_group;
          query = ''; plannedOpen = fields.status === 'planned';
        });
      };
      title.focus({preventScroll: true});
    }
    draw();
    load(sources.licences);
    load(sources.qualifications);
  }
})();
