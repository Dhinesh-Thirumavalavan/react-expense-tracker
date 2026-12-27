// Builds the yearly books an auditor asks for, from saved entries only. Amounts are in paise.

const rs = (p) => '₹' + (p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
const sum = (rows, key) => rows.reduce((t, r) => t + r[key], 0);
const some = (list) => list.slice(0, 15).join(', ') + (list.length > 15 ? ` and ${list.length - 15} more` : '');
const maskId = (type, n) => (n ? `${type} ${type === 'Aadhaar' ? `XXXX XXXX ${n.slice(-4)}` : n}` : '');
const dmy = (d) => d.split('-').reverse().join('-');

function buildAudit({ all, openingOf }, fy) {
  const year = Number(fy.slice(0, 4));
  const from = `${year}-04-01`;
  const end = `${year + 1}-03-31`;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const complete = today > end;

  const receipts = all('SELECT * FROM receipts WHERE fy = ? ORDER BY seq', fy);
  const expenses = all('SELECT * FROM expenses WHERE fy = ? ORDER BY seq', fy);
  const cashbook = all('SELECT * FROM cashbook WHERE fy = ? ORDER BY seq', fy);
  const live = (r) => !r.cancelled_at;
  const money = receipts.filter((r) => live(r) && r.kind === 'money');
  const spent = expenses.filter(live);
  const income = cashbook.filter((c) => live(c) && !c.kind.startsWith('Cash '));
  const opening = openingOf(fy);

  // Money in is listed before money out on the same day, because the time of day is not recorded.
  const ledger = all('SELECT * FROM ledger WHERE fy = ? ORDER BY date, came_in = 0, number', fy);
  const book = (account) => {
    let balance = opening[account];
    const lines = ledger.filter((l) => l.account === account);
    const rows = [[from, '', 'Opening balance', '', '', null, null, balance]];
    const negative = new Set();
    lines.forEach((l, i) => {
      balance += l.came_in - l.went_out;
      if (balance < 0 && lines[i + 1]?.date !== l.date) negative.add(l.date);
      rows.push([l.date, l.number, l.particulars, l.head, l.reference, l.came_in || null, l.went_out || null, balance]);
    });
    return { rows, balance, negative: [...negative], total: ['', '', 'Total and closing balance', '', '', sum(lines, 'came_in'), sum(lines, 'went_out'), balance] };
  };
  const cash = book('cash');
  const bank = book('bank');

  const group = (rows, key) => {
    const m = new Map();
    for (const r of rows) m.set(r[key], (m.get(r[key]) ?? 0) + r.amount);
    return [...m].sort((a, b) => b[1] - a[1]);
  };
  const left = [['Opening cash in hand', opening.cash], ['Opening bank balance', opening.bank], ...group(money, 'donation_type'), ...group(income, 'kind')];
  const right = [...group(spent, 'category'), ['Closing cash in hand', cash.balance], ['Closing bank balance', bank.balance]];
  const total = left.reduce((t, r) => t + r[1], 0);
  if (total !== right.reduce((t, r) => t + r[1], 0)) throw new Error('The accounts do not balance. Please contact support.');

  let c = opening.cash, b = opening.bank;
  const months = Array.from({ length: 12 }, (_, i) => `${year + (i > 8 ? 1 : 0)}-${String(((i + 3) % 12) + 1).padStart(2, '0')}`)
    .filter((m) => m <= today.slice(0, 7))
    .map((m) => {
      const inMonth = (r) => r.date.startsWith(m);
      const lines = ledger.filter(inMonth);
      c += lines.reduce((t, l) => t + (l.account === 'cash' ? l.came_in - l.went_out : 0), 0);
      b += lines.reduce((t, l) => t + (l.account === 'bank' ? l.came_in - l.went_out : 0), 0);
      return [`${m.slice(5)}-${m.slice(0, 4)}`, sum(money.filter(inMonth), 'amount'), sum(income.filter(inMonth), 'amount'), sum(spent.filter(inMonth), 'amount'), c, b];
    });

  // Points an auditor is likely to raise, so the trust can fix or explain them first.
  const checks = [];
  const check = (bad, title, okText, badText) => checks.push({ ok: !bad, title, detail: bad ? badText : okText });
  const list = (rows) => some(rows.map((r) => r.number));
  const gap = [['receipt', receipts], ['voucher', expenses], ['cash book', cashbook]].filter(([, r]) => r.length && r.at(-1).seq !== r.length).map(([n]) => n);
  check(!opening.known, 'Opening balances', opening.typed ? 'Entered for this year.' : 'Carried forward from the earlier year.', 'Not entered, so they are taken as zero. Enter them under Cash & bank, or the closing balance will not match the passbook.');
  check(gap.length, 'Number order', 'No numbers are missing.', `Numbers are missing in: ${gap.join(', ')}.`);
  check(cash.negative.length, 'Cash balance', 'Cash never goes below zero.', `Cash in hand is below zero on ${some(cash.negative.map(dmy))}. An entry is missing or has the wrong date.`);
  check(bank.negative.length, 'Bank balance', 'Bank never goes below zero.', `Bank balance is below zero on ${some(bank.negative.map(dmy))}. Compare with the passbook.`);
  const noAddress = money.filter((r) => !r.address);
  check(noAddress.length, 'Donor address', 'Every donation has a donor address.', `Address missing on ${noAddress.length}: ${list(noAddress)}`);
  const noId = money.filter((r) => !r.id_number);
  check(noId.length, 'Donor PAN or other ID', 'Every donation has a donor ID.', `ID missing on ${noId.length}, total ${rs(sum(noId, 'amount'))}: ${list(noId)}`);
  const bigCash = money.filter((r) => r.mode === 'Cash' && r.amount > 200000);
  check(bigCash.length, 'Cash donations above ₹2,000', 'None.', `${bigCash.length} (no tax deduction for the donor): ${list(bigCash)}`);
  const hugeCash = all("SELECT date, name, SUM(amount) AS amount FROM receipts WHERE fy = ? AND cancelled_at IS NULL AND mode = 'Cash' GROUP BY date, donor_id HAVING SUM(amount) >= 20000000", fy);
  check(hugeCash.length, 'Cash of ₹2 lakh or more from one donor in a day', 'None.', some(hugeCash.map((r) => `${r.name} ${rs(r.amount)} on ${dmy(r.date)}`)));
  const cashPaid = all("SELECT date, paid_to, SUM(amount) AS amount FROM expenses WHERE fy = ? AND cancelled_at IS NULL AND mode = 'Cash' GROUP BY date, lower(paid_to) HAVING SUM(amount) > 1000000", fy);
  check(cashPaid.length, 'Cash paid above ₹10,000 to one person in a day', 'None.', `May not be accepted as money spent on charity: ${some(cashPaid.map((r) => `${r.paid_to} ${rs(r.amount)} on ${dmy(r.date)}`))}`);
  const noBill = spent.filter((e) => !e.reference);
  check(noBill.length, 'Bill numbers on expenses', 'Every expense has a bill or reference number.', `Missing on ${noBill.length}, total ${rs(sum(noBill, 'amount'))}. Keep the paper bills ready: ${list(noBill)}`);
  const twice = all("SELECT paid_to, reference FROM expenses WHERE fy = ? AND cancelled_at IS NULL AND reference <> '' GROUP BY lower(paid_to), lower(reference) HAVING COUNT(*) > 1", fy);
  check(twice.length, 'Same bill entered twice', 'None found.', some(twice.map((r) => `${r.paid_to}, bill ${r.reference}`)));

  const status = (r) => (r.cancelled_at ? 'Cancelled' : '');
  const amt = (r) => (r.cancelled_at ? null : r.amount);
  const bookColumns = [['Date', 'date'], ['Number', 'text'], ['Particulars', 'text'], ['For', 'text'], ['Reference', 'text'], ['In', 'money'], ['Out', 'money'], ['Balance', 'money']];
  const donors = new Map();
  for (const r of money) {
    const d = donors.get(r.donor_id) ?? { count: 0, cash: 0, bank: 0 };
    donors.set(r.donor_id, { ...d, name: r.name, address: r.address, id: maskId(r.id_type, r.id_number), count: d.count + 1, [r.mode === 'Cash' ? 'cash' : 'bank']: d[r.mode === 'Cash' ? 'cash' : 'bank'] + r.amount });
  }
  const donorRows = [...donors.values()].map((d) => [d.name, d.address, d.id, d.count, d.cash, d.bank, d.cash + d.bank]).sort((x, y) => y[6] - x[6]);
  const goods = receipts.filter((r) => r.kind === 'goods');
  const cancelled = [...receipts, ...expenses, ...cashbook].filter((r) => r.cancelled_at);
  const allMoney = receipts.filter((r) => r.kind === 'money');

  const tables = [
    { key: 'months', title: 'Month by month', columns: [['Month', 'text'], ['Donations', 'money'], ['Other income', 'money'], ['Expenses', 'money'], ['Cash at month end', 'money'], ['Bank at month end', 'money']], rows: months, total: ['Total', sum(money, 'amount'), sum(income, 'amount'), sum(spent, 'amount'), cash.balance, bank.balance] },
    { key: 'cash', title: 'Cash book', columns: bookColumns, rows: cash.rows, total: cash.total },
    { key: 'bank', title: 'Bank book', note: 'Every payment that was not in cash is shown here on its receipt or voucher date. The passbook date may differ.', columns: bookColumns, rows: bank.rows, total: bank.total },
    { key: 'donations', title: 'Donation register', note: 'Cancelled receipts stay in the list without an amount.', columns: [['Receipt', 'text'], ['Date', 'date'], ['Donor', 'text'], ['Address', 'text'], ['ID', 'text'], ['Purpose', 'text'], ['Type', 'text'], ['Mode', 'text'], ['Reference', 'text'], ['Status', 'text'], ['Amount', 'money']],
      rows: allMoney.map((r) => [r.number, r.date, r.name, r.address, maskId(r.id_type, r.id_number), r.purpose, r.donation_type, r.mode, r.reference, status(r), amt(r)]), total: ['Total', '', '', '', '', '', '', '', '', '', sum(money, 'amount')] },
    { key: 'expenses', title: 'Expense register', note: 'Cancelled vouchers stay in the list without an amount.', columns: [['Voucher', 'text'], ['Date', 'date'], ['Paid to', 'text'], ['Category', 'text'], ['Mode', 'text'], ['Bill / reference', 'text'], ['Note', 'text'], ['Status', 'text'], ['Amount', 'money']],
      rows: expenses.map((e) => [e.number, e.date, e.paid_to, e.category, e.mode, e.reference, e.note, status(e), amt(e)]), total: ['Total', '', '', '', '', '', '', '', sum(spent, 'amount')] },
    { key: 'donors', title: 'Donor totals', columns: [['Donor', 'text'], ['Address', 'text'], ['ID', 'text'], ['Receipts', 'int'], ['Cash', 'money'], ['Bank', 'money'], ['Total', 'money']],
      rows: donorRows, total: ['Total', '', '', money.length, money.filter((r) => r.mode === 'Cash').reduce((t, r) => t + r.amount, 0), money.filter((r) => r.mode !== 'Cash').reduce((t, r) => t + r.amount, 0), sum(money, 'amount')] },
    { key: 'goods', title: 'Goods received', note: 'Values are the trust’s own estimates and are not part of the accounts.', columns: [['Receipt', 'text'], ['Date', 'date'], ['Donor', 'text'], ['Address', 'text'], ['Items', 'text'], ['Purpose', 'text'], ['Status', 'text'], ['Approx. value', 'money']],
      rows: goods.map((r) => [r.number, r.date, r.name, r.address, r.items, r.purpose, status(r), amt(r) || null]) },
    { key: 'cancelled', title: 'Cancelled entries', columns: [['Number', 'text'], ['Date', 'date'], ['Name', 'text'], ['Reason', 'text'], ['Cancelled on', 'date'], ['Amount', 'money']],
      rows: cancelled.map((r) => [r.number, r.date, r.name ?? r.paid_to ?? r.kind, r.cancel_reason, r.cancelled_at.slice(0, 10), r.amount]) },
  ];
  return { fy, from, to: complete ? end : today, complete, receipts: left, payments: right, total, checks, tables };
}

module.exports = { buildAudit };
