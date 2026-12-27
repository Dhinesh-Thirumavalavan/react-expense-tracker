const { app, BrowserWindow, dialog, ipcMain, Menu, session, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { openDb, checkBackup, exportCsv, today, UserError } = require('./db.cjs');

if (process.env.NANMAI_DATA_DIR) app.setPath('userData', process.env.NANMAI_DATA_DIR);

// Show dates as day/month/year on every computer.
app.commandLine.appendSwitch('lang', 'en-GB');

let win;
let db;
const dataFile = () => path.join(app.getPath('userData'), 'nanmai.db');
const backupDir = () => path.join(app.getPath('userData'), 'backups');
const stamp = () => new Date().toISOString().replace(/[-:]/g, '').slice(0, 15);

/** One automatic copy a day, newest 30 kept. */
function dailyBackup() {
  fs.mkdirSync(backupDir(), { recursive: true });
  const file = path.join(backupDir(), `auto-${today()}.db`);
  if (!fs.existsSync(file)) db.backupTo(file);
  const old = fs.readdirSync(backupDir()).filter((f) => /^auto-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort().slice(0, -30);
  for (const f of old) fs.unlinkSync(path.join(backupDir(), f));
}

async function saveAs(name, ext, label) {
  const r = await dialog.showSaveDialog(win, {
    defaultPath: path.join(app.getPath('documents'), name.replace(/[\\/:*?"<>|]/g, '-')),
    filters: [{ name: label, extensions: [ext] }],
  });
  return r.canceled ? null : r.filePath;
}

const api = {
  getSettings: () => db.getSettings(),
  saveSettings: (s) => db.saveSettings(s),
  addReceipt: (r) => db.addReceipt(r),
  addExpense: (e) => db.addExpense(e),
  cancel: (c) => db.cancel(c),
  listReceipts: (f) => db.listReceipts(f),
  listExpenses: (f) => db.listExpenses(f),
  listDonors: (f) => db.listDonors(f),
  summary: (f) => db.summary(f),
  addCashbook: (c) => db.addCashbook(c),
  listCashbook: (fy) => db.listCashbook(fy),
  openingOf: (fy) => db.openingOf(fy),
  saveOpening: (o) => db.saveOpening(o),
  audit: (fy) => db.audit(fy),
  monthly: (fy) => db.monthly(fy),

  print: () => new Promise((resolve, reject) => {
    win.webContents.print({ printBackground: true }, (ok, why) => {
      if (ok || /cancel/i.test(why)) resolve(ok);
      else reject(new UserError('Printing failed. Check that a printer is connected.'));
    });
  }),
  async pdf(name) {
    const file = await saveAs(`${name}.pdf`, 'pdf', 'PDF');
    if (!file) return null;
    fs.writeFileSync(file, await win.webContents.printToPDF({ printBackground: true, preferCSSPageSize: true }));
    return file;
  },
  async saveExcel({ name, bytes }) {
    const file = await saveAs(`${name}.xlsx`, 'xlsx', 'Excel workbook');
    if (!file) return null;
    fs.writeFileSync(file, Buffer.from(bytes));
    return file;
  },
  async exportCsv({ type, ...filter }) {
    const csv = exportCsv(db, type, filter);
    const file = await saveAs(`${type}-${filter.fy ?? `${filter.from}-to-${filter.to}`}.csv`, 'csv', 'Excel CSV');
    if (!file) return null;
    fs.writeFileSync(file, csv);
    return file;
  },
  async backup() {
    const file = await saveAs(`nanmai-backup-${today()}.db`, 'db', 'Backup');
    if (!file) return null;
    if (path.resolve(file) === path.resolve(dataFile())) throw new UserError('Choose a different place for the backup.');
    // Finish the new copy before replacing an older one.
    const tmp = `${file}.${stamp()}.tmp`;
    db.backupTo(tmp);
    fs.renameSync(tmp, file);
    db.noteBackup();
    return file;
  },
  async restore() {
    const pick = await dialog.showOpenDialog(win, { properties: ['openFile'], filters: [{ name: 'Backup', extensions: ['db'] }] });
    if (pick.canceled) return false;
    const source = pick.filePaths[0];
    if (path.resolve(source) === path.resolve(dataFile())) throw new UserError('This is the data already in use.');
    checkBackup(source);
    const ask = await dialog.showMessageBox(win, {
      type: 'warning', buttons: ['Keep current data', 'Restore backup'], defaultId: 0, cancelId: 0,
      message: 'Replace all current data with this backup?',
      detail: `${path.basename(source)}\n\nA copy of the current data will be saved first.`,
    });
    if (ask.response !== 1) return false;
    const safety = path.join(backupDir(), `before-restore-${stamp()}.db`);
    db.backupTo(safety);
    const incoming = `${dataFile()}.incoming`;
    fs.copyFileSync(source, incoming);
    db.close();
    try {
      fs.renameSync(incoming, dataFile());
      db = openDb(dataFile());
    } catch (e) {
      fs.copyFileSync(safety, dataFile());
      db = openDb(dataFile());
      throw e;
    }
    // Show the restored data. The page itself is not allowed to navigate, so reload from here.
    setImmediate(() => win.webContents.reload());
    return true;
  },
  openBackups: () => shell.openPath(backupDir()),
};

for (const [name, fn] of Object.entries(api)) {
  ipcMain.handle(name, async (event, arg) => {
    if (event.senderFrame !== win?.webContents.mainFrame) return { error: 'Not allowed.' };
    try {
      return { ok: await fn(arg) };
    } catch (e) {
      if (e instanceof UserError) return { error: e.message };
      console.error(e);
      return { error: `Something went wrong: ${e.message}` };
    }
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 820, minWidth: 980, minHeight: 640, show: false, backgroundColor: '#ffffff',
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, '../dist/index.html'));
}

// Two copies running together could confuse the user, so the second just focuses the first.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win?.isMinimized()) win.restore(); win?.focus(); });
  app.whenReady().then(() => {
    // This app is offline: stop Chromium downloading a spelling dictionary, and block any other web request.
    session.defaultSession.setSpellCheckerEnabled(false);
    session.defaultSession.setSpellCheckerLanguages([]);
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_, done) => done({ cancel: true }));
    if (app.isPackaged) Menu.setApplicationMenu(null);
    try {
      fs.mkdirSync(app.getPath('userData'), { recursive: true });
      db = openDb(dataFile());
    } catch (e) {
      dialog.showErrorBox('Data could not be opened', `${e.message}\n\nNothing was changed. Data file:\n${dataFile()}\n\nBackups:\n${backupDir()}`);
      app.quit();
      return;
    }
    try { dailyBackup(); } catch (e) { dialog.showErrorBox('Automatic backup failed', `${e.message}\n\nYou can keep working. Please take a backup from Settings.`); }
    createWindow();
  });
  app.on('window-all-closed', () => app.quit());
  app.on('quit', () => { try { db?.close(); } catch { /* already closed */ } });
}
