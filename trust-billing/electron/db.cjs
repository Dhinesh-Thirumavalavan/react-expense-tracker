// All data rules live here. No Electron imports, so it can be tested with plain Node.
const { DatabaseSync } = require('node:sqlite');
const { buildAudit } = require('./audit.cjs');
const defaultLogo = require('./default-logo.cjs');

const SCHEMA_VERSION = 2;

const DEFAULTS = {
  setupDone: false,
  name: 'Theemaikkum Nanmaisei Public Charitable Trust',
  nameTamil: 'தீமைக்கும் நன்மை செய்',
  address: '6/611A, Pudhuvettakudi Road, Paravai Village & Post, Kunnam Taluk, Perambalur District - 621717',
  phone: '9176713517',
  email: 'info@theemaikkumnanmaisei.org',
  regNo: '',
  pan: '',
  approvalNo: '',
  approvalFrom: '',
  approvalTo: '',
  receiptPrefix: 'TNS',
  logo: defaultLogo,
  lastBackup: '',
  purposes: ['General donation', 'Destitute home', 'Food (Annadhanam)', 'Medical help', 'Education', 'Blood donation camp', 'Tree planting', 'Other'],
  expenseCategories: ['Food & groceries', 'Medical', 'Salary & wages', 'Electricity & water', 'Rent & maintenance', 'Travel & fuel', 'Events & camps', 'Printing & stationery', 'Other'],
};

const MODES = ['Cash', 'UPI', 'Bank transfer', 'Cheque', 'DD', 'Card'];
// Money movements that are not donations or expenses. Needed for the books to match the bank passbook.
const CASHBOOK_KINDS = ['Cash deposited in bank', 'Cash withdrawn from bank', 'Bank interest', 'Other income'];
const DONATION_TYPES = ['Voluntary contribution', 'Corpus donation', 'Specific grant', 'CSR contribution'];
const ID_TYPES = ['', 'PAN', 'Aadhaar', 'Passport', 'Voter ID', 'Driving licence'];

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Indian financial year of an ISO date: 2026-12-27 -> 2026-27 */
function fyOf(date) {
  const [y, m] = date.split('-').map(Number);
  const start = m >= 4 ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

class UserError extends Error {}
const fail = (msg) => { throw new UserError(msg); };
const text = (v, max = 500) => String(v ?? '').trim().slice(0, max);
const like = (q) => `%${text(q).replace(/[\\%_]/g, '\\$&')}%`;

function checkDate(value) {
  const v = text(value);
  const d = new Date(`${v}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(+d) || d.toISOString().slice(0, 10) !== v) fail('Enter a valid date.');
  if (v > today()) fail('The date cannot be in the future.');
  return v;
}

/** "1,250.50" -> 125050 paise, without floating point. */
function toPaise(value, allowZero = false) {
  const v = text(value).replace(/,/g, '');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(v)) fail('Enter a valid amount.');
  const [r, p = ''] = v.split('.');
  const paise = Number(r) * 100 + Number(p.padEnd(2, '0'));
  if (paise <= 0 && !allowZero) fail('The amount must be more than zero.');
  return paise;
}

function checkId(type, number) {
  if (!ID_TYPES.includes(type)) fail('Choose a valid ID type.');
  const n = text(number, 40).toUpperCase().replace(/\s/g, '');
  if (!type) return n ? fail('Choose the ID type.') : '';
  if (!n) fail(`Enter the ${type} number, or leave the ID type blank.`);
  if (type === 'PAN' && !/^[A-Z]{5}\d{4}[A-Z]$/.test(n)) fail('PAN must look like ABCDE1234F.');
  if (type === 'Aadhaar' && !/^\d{12}$/.test(n)) fail('Aadhaar must have 12 digits.');
  return n;
}

function openDb(file) {
  const db = new DatabaseSync(file);
  try {
    const version = db.prepare('PRAGMA user_version').get().user_version;
    if (version > SCHEMA_VERSION) fail('This data was made by a newer version of the software. Please update the software.');
    db.exec('PRAGMA foreign_keys = ON; PRAGMA synchronous = FULL;');
    if (version < 1) {
      db.exec(`BEGIN;
        CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
        CREATE TABLE donors (
          id INTEGER PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL,
          address TEXT NOT NULL, id_type TEXT NOT NULL, id_number TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
        CREATE INDEX donors_phone ON donors(phone);
        -- Donor details are copied onto each receipt so an old receipt never changes.
        CREATE TABLE receipts (
          id INTEGER PRIMARY KEY, fy TEXT NOT NULL, seq INTEGER NOT NULL, number TEXT NOT NULL UNIQUE,
          date TEXT NOT NULL, donor_id INTEGER NOT NULL REFERENCES donors(id),
          name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL, address TEXT NOT NULL,
          id_type TEXT NOT NULL, id_number TEXT NOT NULL,
          kind TEXT NOT NULL CHECK (kind IN ('money','goods')),
          amount INTEGER NOT NULL CHECK (amount >= 0), items TEXT NOT NULL,
          mode TEXT NOT NULL, reference TEXT NOT NULL, purpose TEXT NOT NULL,
          donation_type TEXT NOT NULL, note TEXT NOT NULL,
          cancelled_at TEXT, cancel_reason TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE (fy, seq));
        CREATE INDEX receipts_date ON receipts(date);
        CREATE TABLE expenses (
          id INTEGER PRIMARY KEY, fy TEXT NOT NULL, seq INTEGER NOT NULL, number TEXT NOT NULL UNIQUE,
          date TEXT NOT NULL, paid_to TEXT NOT NULL, category TEXT NOT NULL,
          amount INTEGER NOT NULL CHECK (amount > 0), mode TEXT NOT NULL, reference TEXT NOT NULL, note TEXT NOT NULL,
          cancelled_at TEXT, cancel_reason TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE (fy, seq));
        CREATE INDEX expenses_date ON expenses(date);
        PRAGMA user_version = 1;
        COMMIT;`);
    }
    if (version < 2) {
      db.exec(`BEGIN;
        CREATE TABLE cashbook (
          id INTEGER PRIMARY KEY, fy TEXT NOT NULL, seq INTEGER NOT NULL, number TEXT NOT NULL UNIQUE,
          date TEXT NOT NULL, kind TEXT NOT NULL, account TEXT NOT NULL CHECK (account IN ('cash','bank')),
          amount INTEGER NOT NULL CHECK (amount > 0), reference TEXT NOT NULL, note TEXT NOT NULL,
          cancelled_at TEXT, cancel_reason TEXT,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE (fy, seq));
        CREATE TABLE openings (fy TEXT PRIMARY KEY, cash INTEGER NOT NULL, bank INTEGER NOT NULL);
        -- Every rupee in or out of cash and bank. Anything not paid in cash goes through the bank.
        CREATE VIEW ledger AS
          SELECT fy, date, number, name AS particulars, purpose AS head, reference,
            CASE mode WHEN 'Cash' THEN 'cash' ELSE 'bank' END AS account, amount AS came_in, 0 AS went_out
            FROM receipts WHERE kind = 'money' AND cancelled_at IS NULL
          UNION ALL SELECT fy, date, number, paid_to, category, reference, CASE mode WHEN 'Cash' THEN 'cash' ELSE 'bank' END, 0, amount
            FROM expenses WHERE cancelled_at IS NULL
          UNION ALL SELECT fy, date, number, kind, note, reference, account, amount, 0
            FROM cashbook WHERE cancelled_at IS NULL AND kind IN ('Bank interest', 'Other income')
          UNION ALL SELECT fy, date, number, kind, note, reference, 'cash', CASE kind WHEN 'Cash withdrawn from bank' THEN amount ELSE 0 END, CASE kind WHEN 'Cash deposited in bank' THEN amount ELSE 0 END
            FROM cashbook WHERE cancelled_at IS NULL AND kind LIKE 'Cash %'
          UNION ALL SELECT fy, date, number, kind, note, reference, 'bank', CASE kind WHEN 'Cash deposited in bank' THEN amount ELSE 0 END, CASE kind WHEN 'Cash withdrawn from bank' THEN amount ELSE 0 END
            FROM cashbook WHERE cancelled_at IS NULL AND kind LIKE 'Cash %';
        PRAGMA user_version = 2;
        COMMIT;`);
    }
  } catch (e) {
    db.close();
    throw e;
  }

  const all = (sql, ...a) => db.prepare(sql).all(...a).map((r) => ({ ...r }));
  const get = (sql, ...a) => { const r = db.prepare(sql).get(...a); return r ? { ...r } : null; };
  const run = (sql, ...a) => db.prepare(sql).run(...a);
  const tx = (fn) => {
    db.exec('BEGIN IMMEDIATE');
    try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
  };

  function getSettings() {
    const saved = Object.fromEntries(all('SELECT key, value FROM settings').map((r) => [r.key, JSON.parse(r.value)]));
    return { ...DEFAULTS, ...saved };
  }

  function saveSettings(input) {
    const s = {};
    for (const k of ['name', 'nameTamil', 'address', 'phone', 'email', 'regNo', 'approvalNo']) s[k] = text(input[k]);
    if (!s.name) fail('Enter the trust name.');
    if (!s.address) fail('Enter the trust address.');
    s.pan = input.pan ? checkId('PAN', input.pan) : '';
    s.receiptPrefix = text(input.receiptPrefix, 10).toUpperCase();
    if (!/^[A-Z0-9-]{1,10}$/.test(s.receiptPrefix)) fail('Receipt prefix can use only letters, numbers and hyphens.');
    for (const k of ['approvalFrom', 'approvalTo']) {
      s[k] = text(input[k]);
      if (s[k] && !/^\d{4}-\d{2}-\d{2}$/.test(s[k])) fail('Enter valid approval dates.');
    }
    if (s.approvalNo && (!s.approvalFrom || !s.approvalTo)) fail('Enter the approval start and end dates.');
    if (s.approvalFrom > s.approvalTo) fail('The approval end date is before its start date.');
    s.logo = String(input.logo ?? '');
    if (s.logo && (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s.logo) || s.logo.length > 2_000_000)) fail('The logo image could not be used.');
    for (const k of ['purposes', 'expenseCategories']) {
      s[k] = [...new Set((input[k] ?? []).map((x) => text(x, 60)).filter(Boolean))];
      if (!s[k].length) fail('Keep at least one donation purpose and one expense category.');
    }
    s.setupDone = true;
    tx(() => {
      for (const [k, v] of Object.entries(s)) run('INSERT INTO settings VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', k, JSON.stringify(v));
    });
    return getSettings();
  }

  // Numbers run without gaps inside a financial year. Entries are cancelled, never deleted.
  function nextNumber(table, date, prefix) {
    const fy = fyOf(date);
    const seq = get(`SELECT COALESCE(MAX(seq), 0) + 1 AS n FROM ${table} WHERE fy = ?`, fy).n;
    return { fy, seq, number: `${prefix}/${fy}/${String(seq).padStart(4, '0')}` };
  }

  function addReceipt(r) {
    const date = checkDate(r.date);
    const name = text(r.name, 120) || fail('Enter the donor name.');
    const phone = text(r.phone, 20).replace(/[\s-]/g, '');
    if (phone && !/^\+?\d{7,15}$/.test(phone)) fail('Enter a valid phone number.');
    const email = text(r.email, 120);
    const address = text(r.address, 300);
    const idType = text(r.idType);
    const idNumber = checkId(idType, r.idNumber);
    const goods = r.kind === 'goods';
    if (!goods && r.kind !== 'money') fail('Choose money or goods.');
    const items = goods ? text(r.items) || fail('Enter the items received.') : '';
    // The value of goods is optional and is never counted as money received.
    const amount = goods && !text(r.amount) ? 0 : toPaise(r.amount);
    const mode = goods ? 'Goods' : text(r.mode);
    if (!goods && !MODES.includes(mode)) fail('Choose how the money was paid.');
    const reference = goods ? '' : text(r.reference, 80);
    if (['Cheque', 'DD'].includes(mode) && !reference) fail(`Enter the ${mode} number.`);
    const purpose = text(r.purpose, 60) || fail('Choose the purpose.');
    const type = text(r.donationType);
    if (!DONATION_TYPES.includes(type)) fail('Choose the donation type.');

    return tx(() => {
      let donorId = Number(r.donorId) || 0;
      if (donorId && get('SELECT id FROM donors WHERE id = ?', donorId)) {
        run('UPDATE donors SET name=?, phone=?, email=?, address=?, id_type=?, id_number=? WHERE id=?', name, phone, email, address, idType, idNumber, donorId);
      } else {
        donorId = Number(run('INSERT INTO donors (name, phone, email, address, id_type, id_number) VALUES (?,?,?,?,?,?)', name, phone, email, address, idType, idNumber).lastInsertRowid);
      }
      const n = nextNumber('receipts', date, getSettings().receiptPrefix);
      const id = run(`INSERT INTO receipts (fy, seq, number, date, donor_id, name, phone, email, address, id_type, id_number,
        kind, amount, items, mode, reference, purpose, donation_type, note) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        n.fy, n.seq, n.number, date, donorId, name, phone, email, address, idType, idNumber,
        r.kind, amount, items, mode, reference, purpose, type, text(r.note)).lastInsertRowid;
      return getReceipt(Number(id));
    });
  }

  const getReceipt = (id) => get('SELECT * FROM receipts WHERE id = ?', id) ?? fail('Receipt not found.');

  function addExpense(e) {
    const date = checkDate(e.date);
    const paidTo = text(e.paidTo, 120) || fail('Enter who was paid.');
    const category = text(e.category, 60) || fail('Choose the category.');
    const amount = toPaise(e.amount);
    if (!MODES.includes(e.mode)) fail('Choose how it was paid.');
    return tx(() => {
      const n = nextNumber('expenses', date, 'EXP');
      const id = run('INSERT INTO expenses (fy, seq, number, date, paid_to, category, amount, mode, reference, note) VALUES (?,?,?,?,?,?,?,?,?,?)',
        n.fy, n.seq, n.number, date, paidTo, category, amount, e.mode, text(e.reference, 80), text(e.note)).lastInsertRowid;
      return get('SELECT * FROM expenses WHERE id = ?', Number(id));
    });
  }

  function addCashbook(c) {
    const date = checkDate(c.date);
    if (!CASHBOOK_KINDS.includes(c.kind)) fail('Choose the entry type.');
    const account = c.kind === 'Other income' ? c.account : 'bank';
    if (!['cash', 'bank'].includes(account)) fail('Choose cash or bank.');
    const amount = toPaise(c.amount);
    return tx(() => {
      const n = nextNumber('cashbook', date, 'CB');
      run('INSERT INTO cashbook (fy, seq, number, date, kind, account, amount, reference, note) VALUES (?,?,?,?,?,?,?,?,?)',
        n.fy, n.seq, n.number, date, c.kind, account, amount, text(c.reference, 80), text(c.note));
      return n.number;
    });
  }

  const listCashbook = (fy) => all('SELECT * FROM cashbook WHERE fy = ? ORDER BY date DESC, id DESC', fy);

  function saveOpening({ fy, cash, bank }) {
    if (!/^\d{4}-\d{2}$/.test(fy)) fail('Choose the year.');
    run('INSERT INTO openings VALUES (?,?,?) ON CONFLICT(fy) DO UPDATE SET cash = excluded.cash, bank = excluded.bank', fy, toPaise(cash || '0', true), toPaise(bank || '0', true));
    return true;
  }

  /** The balance typed in for this year, or the last typed balance carried forward through the years between. */
  function openingOf(fy) {
    const base = get('SELECT * FROM openings WHERE fy <= ? ORDER BY fy DESC LIMIT 1', fy);
    const moved = get(`SELECT COALESCE(SUM(CASE account WHEN 'cash' THEN came_in - went_out END), 0) AS cash,
      COALESCE(SUM(CASE account WHEN 'bank' THEN came_in - went_out END), 0) AS bank FROM ledger WHERE fy < ? AND fy >= ?`, fy, base?.fy ?? '');
    return { cash: (base?.cash ?? 0) + moved.cash, bank: (base?.bank ?? 0) + moved.bank, known: !!base, typed: base?.fy === fy };
  }

  function cancel({ table, id, reason }) {
    if (!['receipts', 'expenses', 'cashbook'].includes(table)) fail('Unknown entry.');
    const why = text(reason, 200) || fail('Enter the reason for cancelling.');
    const done = run(`UPDATE ${table} SET cancelled_at = CURRENT_TIMESTAMP, cancel_reason = ? WHERE id = ? AND cancelled_at IS NULL`, why, id);
    if (!done.changes) fail('This entry is already cancelled.');
    return true;
  }

  const listReceipts = ({ from = '', to = '9999', q = '', donorId = 0 } = {}) => all(
    `SELECT * FROM receipts WHERE date BETWEEN ? AND ? AND (? = 0 OR donor_id = ?)
     AND (name LIKE ? ESCAPE '\\' OR phone LIKE ? ESCAPE '\\' OR number LIKE ? ESCAPE '\\') ORDER BY date DESC, id DESC`,
    from, to || '9999', donorId, donorId, like(q), like(q), like(q));

  const listExpenses = ({ from = '', to = '9999', q = '' } = {}) => all(
    `SELECT * FROM expenses WHERE date BETWEEN ? AND ? AND (paid_to LIKE ? ESCAPE '\\' OR number LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\')
     ORDER BY date DESC, id DESC`, from, to || '9999', like(q), like(q), like(q));

  const listDonors = ({ q = '', limit = -1 } = {}) => all(
    `SELECT d.*, COUNT(r.id) AS receipts, COALESCE(SUM(CASE WHEN r.kind = 'money' THEN r.amount END), 0) AS total, MAX(r.date) AS last_date
     FROM donors d LEFT JOIN receipts r ON r.donor_id = d.id AND r.cancelled_at IS NULL
     WHERE d.name LIKE ? ESCAPE '\\' OR d.phone LIKE ? ESCAPE '\\' GROUP BY d.id ORDER BY d.name COLLATE NOCASE LIMIT ?`, like(q), like(q), limit);

  function summary({ from, to }) {
    const sum = (table, extra = '') => get(`SELECT COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count FROM ${table} WHERE cancelled_at IS NULL AND date BETWEEN ? AND ? ${extra}`, from, to);
    const group = (table, col, extra = '') => all(`SELECT ${col} AS label, SUM(amount) AS total, COUNT(*) AS count FROM ${table} WHERE cancelled_at IS NULL AND date BETWEEN ? AND ? ${extra} GROUP BY ${col} ORDER BY total DESC`, from, to);
    const money = "AND kind = 'money'";
    return {
      donations: sum('receipts', money), goods: sum('receipts', "AND kind = 'goods'"), expenses: sum('expenses'),
      byPurpose: group('receipts', 'purpose', money), byMode: group('receipts', 'mode', money), byCategory: group('expenses', 'category'),
    };
  }

  /** Money received in each month of a financial year that has any. */
  const monthly = (fy) => all(`SELECT substr(date, 1, 7) AS month, SUM(amount) AS total, COUNT(*) AS count FROM receipts
    WHERE fy = ? AND kind = 'money' AND cancelled_at IS NULL GROUP BY 1 ORDER BY 1`, fy);

  /** Working sheet for the yearly donor statement (Form 113, earlier 10BD). Money only, cancelled receipts left out. */
  const donorStatement = (fy) => all(
    `SELECT d.name, d.address, d.id_type, d.id_number, r.donation_type,
       CASE WHEN r.mode = 'Cash' THEN 'Cash' ELSE 'Electronic / cheque' END AS mode,
       SUM(r.amount) AS total, COUNT(*) AS receipts,
       SUM(CASE WHEN r.mode = 'Cash' AND r.amount > 200000 THEN r.amount ELSE 0 END) AS large_cash
     FROM receipts r JOIN donors d ON d.id = r.donor_id
     WHERE r.fy = ? AND r.kind = 'money' AND r.cancelled_at IS NULL
     GROUP BY d.id, r.donation_type, 6 ORDER BY d.name COLLATE NOCASE`, fy);

  return {
    getSettings, saveSettings, addReceipt, getReceipt, addExpense, addCashbook, listCashbook, saveOpening, openingOf, cancel, audit: (fy) => buildAudit({ all, openingOf }, fy), listReceipts, listExpenses, listDonors, summary, monthly, donorStatement,
    noteBackup: () => { run("INSERT INTO settings VALUES ('lastBackup', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", JSON.stringify(today())); },
    backupTo: (path) => { db.prepare('VACUUM INTO ?').run(path); },
    close: () => db.close(),
  };
}

/** Throws unless the file is a healthy copy of this software's data. */
function checkBackup(file) {
  let db;
  try {
    db = new DatabaseSync(file, { readOnly: true });
    const ok = db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok';
    const tables = db.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name IN ('settings','donors','receipts','expenses')").get().n;
    const version = db.prepare('PRAGMA user_version').get().user_version;
    if (!ok || tables !== 4 || version < 1) throw new Error('not ours');
    if (version > SCHEMA_VERSION) fail('This backup was made by a newer version of the software.');
  } catch (e) {
    if (e instanceof UserError) throw e;
    fail('This file is not a valid backup.');
  } finally {
    db?.close();
  }
}

const csvCell = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // stop Excel running text as a formula
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
// The BOM makes Excel show Tamil correctly.
const toCsv = (rows) => '\ufeff' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

const rupees = (p) => (p / 100).toFixed(2);
const EXPORTS = {
  receipts: (db, { from, to }) => [
    ['Receipt No', 'Date', 'Donor', 'Phone', 'Address', 'ID type', 'ID number', 'Money / Goods', 'Amount', 'Items', 'Mode', 'Reference', 'Purpose', 'Donation type', 'Note', 'Status', 'Cancel reason'],
    ...db.listReceipts({ from, to }).reverse().map((r) => [r.number, r.date, r.name, r.phone, r.address, r.id_type, r.id_number, r.kind, rupees(r.amount), r.items, r.mode, r.reference, r.purpose, r.donation_type, r.note, r.cancelled_at ? 'CANCELLED' : 'Active', r.cancel_reason]),
  ],
  expenses: (db, { from, to }) => [
    ['Voucher No', 'Date', 'Paid to', 'Category', 'Amount', 'Mode', 'Reference', 'Note', 'Status', 'Cancel reason'],
    ...db.listExpenses({ from, to }).reverse().map((e) => [e.number, e.date, e.paid_to, e.category, rupees(e.amount), e.mode, e.reference, e.note, e.cancelled_at ? 'CANCELLED' : 'Active', e.cancel_reason]),
  ],
  donorStatement: (db, { fy }) => [
    ['Donor', 'Address', 'ID type', 'ID number', 'Donation type', 'Mode', 'Total amount', 'Receipts', 'Of this, single cash gifts above 2000', 'Check'],
    ...db.donorStatement(fy).map((d) => [d.name, d.address, d.id_type, d.id_number, d.donation_type, d.mode, rupees(d.total), d.receipts, rupees(d.large_cash),
      [!d.id_number && 'ID missing', !d.address && 'Address missing', d.large_cash && 'Cash above 2000'].filter(Boolean).join('; ')]),
  ],
};

function exportCsv(db, type, filter) {
  if (!Object.hasOwn(EXPORTS, type)) fail('Unknown report.');
  return toCsv(EXPORTS[type](db, filter));
}

module.exports = { openDb, checkBackup, exportCsv, toCsv, fyOf, toPaise, today, UserError };
