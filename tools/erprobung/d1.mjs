// Cloudflare's database D1 as far as viz3/planer/erprobung/dienst/dienst.js uses it, on the sqlite of Node (both speak the same SQL): for the tests and for trying things out here
import { DatabaseSync } from 'node:sqlite';
export function d1(datei = ':memory:') {
  const db = new DatabaseSync(datei);
  const satz = (sql, W = []) => {
    // (?1 … ?n may come more than once: sqlite takes them by number)
    const f = art => {
      const s = db.prepare(sql);
      if (art === 'run') {
        const r = s.run(...W);
        return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
      }
      return s.all(...W).map(z => ({ ...z }));
    };
    return {
      bind: (...v) => satz(sql, v),
      run: async () => f('run'),
      all: async () => ({ success: true, results: f('all') }),
      first: async () => f('all')[0] || null,
      sofort: () => f('run'),
    };
  };
  return {
    prepare: satz,
    async batch(L) {
      db.exec('BEGIN');
      try {
        const R = L.map(s => s.sofort());
        db.exec('COMMIT');
        return R;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    roh: db,
  };
}
