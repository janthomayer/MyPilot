'use strict';

// Each connection belongs to exactly one signed-in session. Only IDs and
// answer indices are written to exam records, never the material itself.
const LawMaterials = (() => {
  function parse(payload) {
    if (!Array.isArray(payload?.questions) || !payload.questions.length)
      throw new Error('Empty supplement');
    return payload.questions.map((q, i) => {
      const n = i + 98;
      if (q.sourceNumber !== n || !q.question?.trim() || !q.explanation?.trim() ||
          !Array.isArray(q.options) || q.options.length !== 4 ||
          new Set(q.options.map(s => s.trim()).filter(Boolean)).size !== 4 ||
          !Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3 ||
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
    return {questions, map, close};
  }
  return {connect, parse};
})();
