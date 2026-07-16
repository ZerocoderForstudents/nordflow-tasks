const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'nordflow.db');

class Database {
  constructor(sqlDb) {
    this._db = sqlDb;
  }

  exec(sql) {
    this._db.run(sql);
    this._save();
  }

  prepare(sql) {
    const db = this._db;
    const self = this;
    return {
      run(...params) {
        const flat = [];
        for (const p of params) {
          if (Array.isArray(p)) {
            flat.push(...p);
          } else {
            flat.push(p === undefined ? null : p);
          }
        }
        db.run(sql, flat);
        const changes = db.getRowsModified();
        let lastInsertRowid = 0;
        try {
          const r = db.exec('SELECT last_insert_rowid() as id');
          if (r.length > 0 && r[0].values.length > 0) {
            lastInsertRowid = r[0].values[0][0];
          }
        } catch (e) {}
        self._save();
        return { changes, lastInsertRowid };
      },
      get(...params) {
        const flat = [];
        for (const p of params) {
          if (Array.isArray(p)) {
            flat.push(...p);
          } else {
            flat.push(p === undefined ? null : p);
          }
        }
        const stmt = db.prepare(sql);
        try {
          if (flat.length > 0) stmt.bind(flat);
          if (stmt.step()) {
            const cols = stmt.getColumnNames();
            const values = stmt.get();
            const row = {};
            for (let i = 0; i < cols.length; i++) row[cols[i]] = values[i];
            return row;
          }
          return undefined;
        } finally {
          stmt.free();
        }
      },
      all(...params) {
        const flat = [];
        for (const p of params) {
          if (Array.isArray(p)) {
            flat.push(...p);
          } else {
            flat.push(p === undefined ? null : p);
          }
        }
        const stmt = db.prepare(sql);
        try {
          if (flat.length > 0) stmt.bind(flat);
          const rows = [];
          while (stmt.step()) {
            const cols = stmt.getColumnNames();
            const values = stmt.get();
            const row = {};
            for (let i = 0; i < cols.length; i++) row[cols[i]] = values[i];
            rows.push(row);
          }
          return rows;
        } finally {
          stmt.free();
        }
      }
    };
  }

  _save() {
    try {
      const data = this._db.export();
      fs.writeFileSync(DB_PATH, Buffer.from(data));
    } catch (e) {
      console.error('DB save error:', e);
    }
  }

  pragma(setting) {
    try {
      this._db.run('PRAGMA ' + setting);
    } catch (e) {}
  }
}

let db = null;

async function initDatabase() {
  const SQL = await initSqlJs();
  let sqlDb;
  if (fs.existsSync(DB_PATH)) {
    const buf = fs.readFileSync(DB_PATH);
    sqlDb = new SQL.Database(buf);
  } else {
    sqlDb = new SQL.Database();
  }
  db = new Database(sqlDb);
  db.pragma('foreign_keys = ON');
  return db;
}

function getDb() {
  return db;
}

module.exports = { initDatabase, getDb };
