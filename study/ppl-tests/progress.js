'use strict';

// Each reset is an independent record so offline resets from two devices can coexist.
// A late edit must not bring back a test that started before the reset.
const ExamProgress = (() => {
  function cutoffs(records) {
    const dates = new Map();
    for (const r of Object.values(records)) {
      if (r.kind === 'reset') dates.set(r.category, Math.max(dates.get(r.category) || 0, r.stamp));
    }
    return dates;
  }

  // The selection references existing questions. Keep only the attempt separate
  // so subject scores and the weekly exam summary count regular sessions once.
  const calculations = 'calculations';
  const selection = new Map([
    ['Provedeni a planovani letu', new Set([26,27,28,29,30,31,79,80,90,91,92,97,98])]
  ]);
  function calculationQuestions(questions) {
    return questions.filter(q => selection.get(q.category)?.has(Number(q.sourceNumber)));
  }
  function isAttempt(record) {
    return record?.kind === 'session' || record?.kind === calculations;
  }
  function attempts(records, category) {
    const kind = category === calculations ? calculations : 'session';
    return Object.values(records).filter(r => r.kind === kind);
  }

  function clean(record, dates, byId) {
    if (!dates.size || (!isAttempt(record) && record.kind !== 'legacy')) return record;
    // Keep only a deletion marker at the old key, including for previously imported data.
    const cleared = {kind: 'cleared', stamp: record.stamp};
    const all = dates.get('all');
    if (record.kind === 'legacy') {
      // v1 appended answers in contiguous blocks, one per history entry.
      if (all) return cleared;
      const source = record.answers || [], answers = [], history = [];
      const keep = a => a && !dates.has(byId.get(a.id)?.category);
      let offset = 0;
      for (const entry of record.history || []) {
        const end = offset + entry.total;
        const block = source.slice(offset, end).filter(keep);
        offset = end;
        answers.push(...block);
        if (block.length === entry.total) history.push(entry);
        else if (block.length) history.push({...entry, partial: true,
          total: block.length, correct: block.filter(a => a.ok).length});
      }
      answers.push(...source.slice(offset).filter(keep));
      if (answers.length === source.length && history.length === (record.history || []).length) return record;
      return answers.length || history.length ? {...record, answers, history} : cleared;
    }

    const started = record.createdAt ?? record.start ?? 0;
    if (all && started <= all) return cleared;
    if (record.kind === calculations)
      return started <= (dates.get(calculations) ?? -1) ? cleared : record;
    const removed = id => started <= (dates.get(byId.get(id)?.category) ?? -1);
    if ((all && dates.size === 1) || !record.ids.some(removed)) return record;
    const ids = [], answers = {}, order = {};
    let before = 0;
    record.ids.forEach((id, i) => {
      if (removed(id)) return;
      if (i < record.i) before++;
      if (record.answers?.[i]) answers[ids.length] = record.answers[i];
      if (record.optionOrder?.[id]) order[id] = record.optionOrder[id];
      ids.push(id);
    });
    if (!ids.length) return cleared;
    return {...record, ids, answers, optionOrder: order, partial: true, i: Math.min(before, ids.length - 1)};
  }

  // Keep the original edit stamp on cleaned rows. A newer copy of a mixed test
  // on another device may contain other subjects' answers that we must retain.
  function reconcile(records, pending, byId, incoming = [], remote = false) {
    let changed = false, reset = false;
    for (const [id, value] of incoming) {
      if (records[id] && records[id].stamp >= value.stamp) continue;
      records[id] = value;
      if (remote) delete pending[id];
      else pending[id] = value;
      if (value.kind === 'reset') reset = true;
      changed = true;
    }
    const dates = cutoffs(records);
    if (dates.size) {
      for (const [id, value] of Object.entries(records)) {
        const next = clean(value, dates, byId);
        if (next !== value) {
          records[id] = pending[id] = next;
          reset = changed = true;
        }
      }
      // A stale client can upload the original copy even after another device
      // acknowledged the reset. Scrub that copy too, even on equal timestamps.
      if (remote) for (const [id, value] of incoming) {
        if (clean(value, dates, byId) !== value) pending[id] = records[id];
      }
    }
    return {changed, reset};
  }

  return {cutoffs, reconcile, calculations, calculationQuestions, isAttempt, attempts};
})();
