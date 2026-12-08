export const uid = () => crypto.randomUUID();
export const unique = a => [...new Set(a)];
export function compare(a, b) { const A = unique(a), B = unique(b), union = unique([...A, ...B]), same = A.filter(c => B.includes(c)); return { intersection: same, onlyA: A.filter(c => !B.includes(c)), onlyB: B.filter(c => !A.includes(c)), exact: A.length === B.length && same.length === A.length, jaccard: union.length ? same.length / union.length : null }; }
export function sentences(s) { return [...s.matchAll(/[^.!?。！？]+(?:[.!?。！？]+(?=\s|$)|[。！？]|$)\s*/gu)].map(m => m[0].trim()).filter(Boolean); }
export function span(s, q) { const i = s.indexOf(q); if (!q || i < 0)
    return null; return { quote: q, start: [...s.slice(0, i)].length, end: [...s.slice(0, i + q.length)].length }; }
export function checkRun(r, s, book) { if (!r || r.status !== 'valid' || r.book !== book.version || r.segment !== s.id || !book.codes.some(c => c.id === r.code) && r.code !== 'NONE')
    return false; if (!Array.isArray(r.span) || r.span.length !== 2 || !r.span.every(Number.isInteger) || typeof r.quote !== 'string' || !r.quote || !r.rationale || !r.alternative)
    return false; const [start, end] = r.span, text = [...s.text[0]]; return start >= 0 && end > start && end <= text.length && text.slice(start, end).join('') === r.quote; }
export function fresh(documents, book) { return { schema: 1, id: uid(), documents: structuredClone(documents), books: [structuredClone(book)], draftBook: null, records: [], notebook: {}, privacy: {}, events: [], seq: 0 }; }
export function event(s, type, detail = {}) { s.events.push({ sequence: ++s.seq, time: new Date().toISOString(), type, ...detail }); }
export function auditRows(s, runs) { return s.records.filter(r => r.final).map(r => { const run = runs.find(x => x.id === r.run), candidate = run?.code === 'NONE' ? [] : run ? [run.code] : null; return { id: r.id, segment: r.segment, mode: r.mode, book: r.book, initial: r.initial.codes, final: r.final.codes, source: run?.source || 'human_only', candidate, revision: compare(r.initial.codes, r.final.codes), agreement: candidate ? compare(candidate, r.final.codes) : null, decision: r.final.decision }; }); }
export function csv(rows) { return rows.map(row => row.map(x => { let v = typeof x === 'string' ? x : JSON.stringify(x ?? ''); if (/^[=+@\-\t\r]/.test(v))
    v = "'" + v; return '"' + v.replaceAll('"', '""') + '"'; }).join(',')).join('\r\n'); }
export function redact(s, terms) { return unique(terms.filter(Boolean)).sort((a, b) => b.length - a.length).reduce((v, t) => v.split(t).join('[…]'), s); }
