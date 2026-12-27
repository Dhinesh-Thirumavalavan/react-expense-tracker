import writeExcelFile from 'write-excel-file/universal-single-thread';
import { showDate, type Audit, type AuditTable, type Cell, type Settings } from './lib';

const bold = { fontWeight: 'bold' as const };
const WIDTH = { text: 24, date: 12, money: 16, int: 10 };

function cell(v: Cell, type: AuditTable['columns'][number][1], style = {}) {
  if (v === null || v === '') return null;
  if (type === 'money') return { value: (v as number) / 100, type: Number, format: '#,##0.00', ...style };
  if (type === 'int') return { value: v as number, type: Number, ...style };
  if (type === 'date') return { value: new Date(`${v}T00:00:00Z`), type: Date, format: 'dd-mm-yyyy', ...style };
  return { value: String(v), type: String, ...style };
}

/** One workbook with a sheet for each part of the audit report. Amounts are real numbers, so the auditor can add and filter them. */
export async function auditWorkbook(s: Settings, a: Audit) {
  const head = (title: string) => [[{ value: s.name, type: String, ...bold }], [{ value: `${title}, ${showDate(a.from)} to ${showDate(a.to)}`, type: String }], []];
  const lines = Math.max(a.receipts.length, a.payments.length);
  const account = [
    ...head('Receipts and payments account'),
    ['Receipts', 'Amount', 'Payments', 'Amount'].map((v) => ({ value: v, type: String, ...bold })),
    ...Array.from({ length: lines }, (_, i) => [a.receipts[i], a.payments[i]].flatMap((r) => [cell(r?.[0] ?? null, 'text'), cell(r?.[1] ?? null, 'money')])),
    [cell('Total', 'text', bold), cell(a.total, 'money', bold), cell('Total', 'text', bold), cell(a.total, 'money', bold)],
  ];
  const checks = [
    ...head('Points to check'),
    ['Result', 'Point', 'Details'].map((v) => ({ value: v, type: String, ...bold })),
    ...a.checks.map((c) => [cell(c.ok ? 'OK' : 'Check', 'text'), cell(c.title, 'text'), cell(c.detail, 'text')]),
  ];
  const file = writeExcelFile([
    { sheet: 'Receipts & payments', data: account, columns: [{ width: 34 }, { width: 18 }, { width: 34 }, { width: 18 }] },
    { sheet: 'Points to check', data: checks, columns: [{ width: 10 }, { width: 46 }, { width: 110 }] },
    ...a.tables.map((t) => ({
      sheet: t.title,
      stickyRowsCount: 4,
      columns: t.columns.map(([, type]) => ({ width: WIDTH[type] })),
      data: [
        ...head(t.title),
        t.columns.map(([label]) => ({ value: label, type: String, ...bold })),
        ...t.rows.map((r) => r.map((v, i) => cell(v, t.columns[i][1]))),
        ...(t.total ? [t.total.map((v, i) => cell(v, v === 'Total' ? 'text' : t.columns[i][1], bold))] : []),
      ],
    })),
  ]);
  return new Uint8Array(await file.toArrayBuffer());
}
