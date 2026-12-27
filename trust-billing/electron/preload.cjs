const { contextBridge, ipcRenderer } = require('electron');

const names = ['getSettings', 'saveSettings', 'addReceipt', 'addExpense', 'cancel', 'listReceipts', 'listExpenses', 'listDonors',
  'summary', 'monthly', 'addCashbook', 'listCashbook', 'openingOf', 'saveOpening', 'audit', 'saveExcel', 'print', 'pdf', 'exportCsv', 'backup', 'restore', 'openBackups'];
contextBridge.exposeInMainWorld('api', Object.fromEntries(names.map((n) => [n, (arg) => ipcRenderer.invoke(n, arg)])));
