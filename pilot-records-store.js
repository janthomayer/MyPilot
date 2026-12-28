/* Data adapters for Pilot Records. The device archive never syncs to the cloud. */
(() => {
  'use strict';
  const types = {
    pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
    webp: 'image/webp', txt: 'text/plain',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  };
  const maxBytes = 25 * 1024 * 1024;
  const extensions = docs => Object.keys(types).filter(k => docs || !['txt', 'docx'].includes(k));
  function validate(file, docs, local) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!extensions(docs).includes(ext) && !(local && file.type.startsWith('image/')))
      throw Error('Nepodporovaný formát souboru „' + file.name + '“.');
    if (file.size > maxBytes) throw Error('Soubor „' + file.name + '“ překračuje 25 MB.');
    return ext;
  }

  function validity(expiry, unlimited, today) {
    if (unlimited) return ['Bez omezení', 'unlimited'];
    if (!expiry || !Number.isFinite(Date.parse(expiry))) return ['Platnost neuvedena', 'unknown'];
    const days = Math.round((Date.parse(expiry) - Date.parse(today)) / 86400000);
    if (days < 0) return ['Po platnosti', 'expired'];
    if (days <= 30) return [days === 0 ? 'Končí dnes' : days === 1 ? 'Končí zítra' : 'Končí do 30 dní', 'urgent'];
    if (days <= 60) return ['Končí do 60 dní', 'soon'];
    return ['Platné', 'valid'];
  }
  const changed = () => Error('Záznam byl mezitím změněn nebo odebrán. Zavři detail a obnov evidenci.');

  // Support both generations of the existing IndexedDB document format.
  function deviceArchive() {
    function run(mode, operation) {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open('mypilot-vault', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('documents', {keyPath: 'id'});
        req.onerror = () => reject(req.error);
        req.onblocked = () => reject(Error('Zavři ostatní karty MyPilot a opakuj akci.'));
        req.onsuccess = () => {
          const db = req.result;
          try {
            const tx = db.transaction('documents', mode);
            let result;
            tx.onabort = () => reject(tx.error || changed());
            tx.oncomplete = () => resolve(result);
            operation(tx.objectStore('documents'), v => { result = v; });
          } catch (e) { reject(e); }
          finally { db.close(); }
        };
      });
    }
    function mutate(row, write) {
      return run('readwrite', store => {
        if (!row) return write(store);
        const req = store.get(row.id);
        req.onsuccess = () => {
          const current = req.result;
          if (current?.kind !== 'licences' || current.updatedAt !== row.updatedAt)
            return store.transaction.abort();
          write(store);
        };
      });
    }
    return {
      local: true,
      async list() {
        const data = await run('readonly', (store, done) => {
          const req = store.getAll();
          req.onsuccess = () => done(req.result);
        });
        return data.filter(r => r.kind === 'licences').map(r => ({
          ...r, files: r.files || [],
          issued_at: r.issuedAt === undefined ? r.expiry : r.issuedAt,
          expiry: r.issuedAt === undefined ? r.due || r.expiry : r.expiry
        }));
      },
      async save(row, fields, keep, files) {
        files.forEach(f => validate(f, true, true));
        await mutate(row, store => store.put({
          id: row?.id || crypto.randomUUID(), kind: 'licences', title: fields.title,
          category: fields.category, issuedAt: fields.issued_at || '', expiry: fields.expiry || '',
          unlimited: fields.unlimited, files: [...keep, ...files], updatedAt: new Date().toISOString()
        }));
      },
      async remove(row) { await mutate(row, store => store.delete(row.id)); },
      async download(file) { return file; }
    };
  }

  function cloud(ctx, docs) {
    const db = ctx.client, uid = ctx.user.id;
    const table = docs ? 'mypilot_documents' : 'mypilot_qualifications';
    const bucket = () => db.storage.from('mypilot-private');
    function checkUser() {
      if (window.MyPilotCloud?.user?.id !== uid) throw Error('Přihlášení se změnilo. Otevři evidenci znovu.');
    }
    const owned = path => typeof path === 'string' && path.startsWith(uid + '/') &&
      !path.split('/').some(s => !s || s === '..' || s === '.');
    function scope(query) {
      query = query.eq('user_id', uid);
      return docs ? query.eq('kind', 'licences') : query;
    }
    function one(query, row) {
      query = scope(query).eq('id', row.id);
      if (row.updated_at) query = query.eq('updated_at', row.updated_at);
      return query;
    }
    async function clean(files) {
      if (!files.length) return '';
      try {
        checkUser();
        const paths = [...new Set(files.map(f => f.path))];
        if (!paths.every(owned)) throw Error('Neplatná cesta k příloze.');
        const {error} = await bucket().remove(paths);
        if (error) throw error;
        return '';
      } catch {
        return 'Některé soubory se z úložiště nepodařilo odstranit.';
      }
    }
    return {
      local: false,
      async list() {
        const rows = [];
        for (let offset = 0; ; offset += 200) {
          checkUser();
          const {data, error} = await scope(db.from(table).select('*'))
            .order('id').range(offset, offset + 199);
          if (error) throw error;
          rows.push(...data);
          if (data.length < 200) return rows;
        }
      },
      async save(row, fields, keep, files) {
        const uploads = [];
        const pending = files.map(file => ({file, ext: validate(file, docs, false)}));
        let sent = false;
        try {
          for (const {file, ext} of pending) {
            checkUser();
            const path = uid + (docs ? '/' : '/qualifications/') + crypto.randomUUID() + '.' + ext;
            const {error} = await bucket().upload(path, file, {contentType: types[ext], upsert: false});
            if (error) throw error;
            uploads.push({name: file.name, size: file.size, path, type: types[ext]});
          }
          checkUser();
          const payload = {...fields, user_id: uid, files: [...keep, ...uploads], updated_at: new Date().toISOString()};
          if (docs) payload.kind = 'licences';
          const query = row ? one(db.from(table).update(payload), row) : db.from(table).insert(payload);
          sent = true;
          const {data, error, status} = await query.select('id').maybeSingle();
          // On an ambiguous network failure, do not delete attachments that may already be linked.
          if (error && !status) throw Error('Spojení se přerušilo. Před dalším pokusem ověř uložení v evidenci.');
          if (error || !data) {
            sent = false;
            throw error || changed();
          }
        } catch (e) {
          const warning = sent ? '' : await clean(uploads);
          throw Error([e.message || 'Uložení selhalo.', warning].filter(Boolean).join(' '));
        }
        return clean((row?.files || []).filter(f => !keep.some(k => k.path === f.path)));
      },
      async remove(row) {
        checkUser();
        const {data, error} = await one(db.from(table).delete(), row).select('id').maybeSingle();
        if (error) throw error;
        if (!data) throw changed();
        return clean(row.files || []);
      },
      async download(file) {
        checkUser();
        if (!owned(file.path)) throw Error('Přílohu nelze otevřít.');
        const {data, error} = await bucket().download(file.path);
        if (error) throw error;
        checkUser();
        return data;
      }
    };
  }
  window.MyPilotRecordsStore = {cloud, deviceArchive, extensions, validity};
})();
