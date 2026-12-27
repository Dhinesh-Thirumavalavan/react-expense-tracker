// Stands in for node:sqlite so the demo runs the real rules in electron/db.cjs inside a browser.
import initSqlJs from 'sql.js/dist/sql-asm.js';

const SQL = await initSqlJs();

export class DatabaseSync {
  #db = new SQL.Database();
  exec(sql) { this.#db.exec(sql); }
  close() { this.#db.close(); }
  prepare(sql) {
    const all = (...args) => {
      const st = this.#db.prepare(sql);
      try {
        st.bind(args);
        const rows = [];
        while (st.step()) rows.push(st.getAsObject());
        return rows;
      } finally { st.free(); }
    };
    return {
      all,
      get: (...args) => all(...args)[0],
      run: (...args) => {
        this.#db.run(sql, args);
        const changes = this.#db.getRowsModified();
        return { changes, lastInsertRowid: this.#db.exec('SELECT last_insert_rowid()')[0].values[0][0] };
      },
    };
  }
}
