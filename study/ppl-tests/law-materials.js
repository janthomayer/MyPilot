'use strict';

// Each connection belongs to exactly one signed-in session. Only IDs and
// answer indices are written to exam records, never the material itself.
const LawMaterials = (() => {
  function valid(q) {
    return q.question?.trim() && q.explanation?.trim() &&
      Array.isArray(q.options) && q.options.length === 4 &&
      new Set(q.options.map(s => s.trim()).filter(Boolean)).size === 4 &&
      Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < 4;
  }

  // The last printed number on each page also fixes the expected bank size.
  const subjects = {
    'Obecna znalost o letadle': {code:'AGK', ends:[5,10,15,20,25,30,35,40,45,50,55,60,65,70,74,79,83,88,93,98,103,108,113,118,123,128]},
    'Provedeni a planovani letu': {code:'PFP', ends:[5,9,14,19,24,29,34,38,43,48,53,58,63,67,71,76,80,85,90,94,97,101]},
    Komunikace: {key:'com-ucl-2020', code:'COM', ends:[5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,79,84,87]},
    'Letove zasady': {key:'pof-ucl-2021', code:'PFA', ends:Array.from({length:20},(_,i)=>5*(i+1))},
    'Provozni postupy': {key:'opr-ucl-2020', code:'OPR', ends:[4,9,14,19,24,29,34,38,42,47,52,57,60]}
  };

  // Reuse the subject's ID format so saved sessions and favorites stay valid.
  function mergeOfficial(base, payload) {
    if (!payload) return base;
    const {category, aircraft, sourceFile, id} = base[0];
    const {ends} = subjects[category];
    const prefix = id.replace(/p1-1$/, '');
    const items = payload.questions.map(q => {
      const n = q.sourceNumber;
      const page = ends.findIndex(last => n <= last) + 1;
      if (!valid(q) || !Number.isInteger(n) || !page || q.page !== page)
        throw new Error('Invalid question ' + category + ' ' + n);
      return {
        id: prefix + 'p' + page + '-' + n, category, aircraft, sourceFile,
        sourceNumber: n, page, question: q.question,
        options: q.options, correctIndex: q.correctIndex, explanation: q.explanation
      };
    });
    const merged = [...base,...items].sort((a,b) => a.sourceNumber - b.sourceNumber);
    if (merged.length !== ends[ends.length-1] || merged.some((q,i) => q.sourceNumber !== i+1))
      throw new Error('Incomplete bank for ' + category);
    return merged;
  }

  function parse(payload) {
    if (!Array.isArray(payload?.questions) || !payload.questions.length)
      throw new Error('Empty supplement');
    return payload.questions.map((q, i) => {
      const n = i + 98;
      if (q.sourceNumber !== n || !valid(q) ||
          (q.map && q.map !== 'AL-001') || (q.map && q.sign) ||
          (q.sign && !/^iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(q.sign)))
        throw new Error('Invalid law question ' + n);
      return {
        id: 'private-law-' + n, category: 'Pravo', aircraft: 'Letoun', supplement: true,
        sourceNumber: n, question: q.question, options: q.options, correctIndex: q.correctIndex,
        explanation: q.explanation, context: q.context, map: q.map,
        sign: q.sign ? 'data:image/png;base64,' + q.sign : null
      };
    });
  }

  function connect(db, user) {
    let closed = false, mapRequest, mapURL;
    const pending = new Set();
    async function read(key) {
      if (!user || closed) throw new Error('No active account');
      const controller = new AbortController();
      pending.add(controller);
      const timer = setTimeout(() => controller.abort(), key === 'alw-001' ? 35000 : 10000);
      try {
        const {data, error} = await db.from('mypilot_ppl_materials').select('payload')
          .eq('user_id', user).eq('material_key', key).abortSignal(controller.signal).maybeSingle();
        if (error || closed) throw error || new Error('Account changed');
        return data?.payload;
      } finally {
        clearTimeout(timer);
        pending.delete(controller);
      }
    }
    async function questions() {
      const payload = await read('law-supplement');
      return payload ? parse(payload) : [];
    }
    function map() {
      if (!mapRequest) mapRequest = read('alw-001').then(payload => {
        if (closed || !payload?.webp?.startsWith('UklGR')) throw new Error('Map unavailable');
        const bytes = Uint8Array.from(atob(payload.webp), ch => ch.charCodeAt(0));
        mapURL = URL.createObjectURL(new Blob([bytes], {type:'image/webp'}));
        return mapURL;
      }).catch(error => {
        mapRequest = null;
        throw error;
      });
      return mapRequest;
    }
    function close() {
      closed = true;
      for (const controller of pending) controller.abort();
      if (mapURL) URL.revokeObjectURL(mapURL);
      mapRequest = null;
    }
    async function official(base) {
      const {key} = subjects[base[0].category];
      return key ? mergeOfficial(base, await read(key)) : base;
    }
    return {questions, official, map, close};
  }
  return {connect, parse, mergeOfficial, subjects};
})();
