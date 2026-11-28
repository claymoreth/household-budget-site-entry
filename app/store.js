// State + localStorage + every computed total.
// All views read totals from here, so a new transaction, an edited budget or
// a goal contribution moves every number on every page at once.
import { freshState, BILLS, DEBTS, MONTHS, CURRENT_MONTH, TODAY_DAY } from './data.js';
import { monthOf } from './format.js';

const KEY = 'ledger-house-v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const fresh = freshState();
      saveState(fresh); // persist the seed so reloads and probes see the same data
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.transactions) || !parsed.budgets || !Array.isArray(parsed.goals)) return freshState();
    return parsed;
  } catch {
    return freshState();
  }
}

export function saveState(state) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full/blocked: keep in-memory state */ }
}

export function resetState() {
  const fresh = freshState();
  saveState(fresh);
  return fresh;
}

export function monthTotals(state, month) {
  let income = 0, expense = 0;
  for (const t of state.transactions) {
    if (monthOf(t.date) !== month) continue;
    if (t.type === 'income') income += t.amount; else expense += t.amount;
  }
  income = Math.round(income * 100) / 100;
  expense = Math.round(expense * 100) / 100;
  return { income, expense, balance: Math.round((income - expense) * 100) / 100 };
}

export function totalsAllTime(state) {
  let income = 0, expense = 0;
  for (const t of state.transactions) {
    if (t.type === 'income') income += t.amount; else expense += t.amount;
  }
  return { income: Math.round(income * 100) / 100, expense: Math.round(expense * 100) / 100 };
}

export function spendingByCategory(state, month) {
  const out = {};
  for (const t of state.transactions) {
    if (t.type !== 'expense' || monthOf(t.date) !== month) continue;
    out[t.category] = Math.round(((out[t.category] || 0) + t.amount) * 100) / 100;
  }
  return out;
}

export function totalGoalsSaved(state) {
  return state.goals.reduce((s, g) => s + g.saved, 0);
}

// Cash that is not already earmarked for a savings goal.
export function availableCash(state) {
  const all = totalsAllTime(state);
  return Math.round((all.income - all.expense - totalGoalsSaved(state)) * 100) / 100;
}

export function savingsRate(state, month) {
  const t = monthTotals(state, month);
  if (t.income <= 0) return 0;
  return Math.round(((t.income - t.expense) / t.income) * 1000) / 10;
}

export function budgetStatus(state, month) {
  const spent = spendingByCategory(state, month);
  return Object.entries(state.budgets).map(([category, budget]) => {
    const used = spent[category] || 0;
    return { category, budget, used, remaining: Math.round((budget - used) * 100) / 100 };
  });
}

// ---- Bills ---------------------------------------------------------------

// Status of one bill in one month, read from that month's transactions.
// Current month only (Nov 2026, demo "today" = the 18th): a bill whose day
// has passed without a matching transaction is Overdue; a bill due later
// this month is Upcoming; a bill due on the 18th itself is Due today.
export function billStatus(state, month, bill) {
  const monthTx = state.transactions.filter(
    (t) => t.type === 'expense' && monthOf(t.date) === month && t.merchant === bill.merchant,
  );
  // Prefer the transaction on the bill's own due day (the recurring payment)
  // over a same-merchant variable purchase later in the month, so the paid
  // amount shown is the bill itself, not a coincidental purchase.
  const paidTx = monthTx.find((t) => Number(t.date.slice(8, 10)) === bill.day) || monthTx[0];
  if (paidTx) return { status: 'Paid', tx: paidTx, amount: paidTx.amount };
  if (month === CURRENT_MONTH) {
    if (bill.day < TODAY_DAY) return { status: 'Overdue', tx: null, amount: bill.amount };
    if (bill.day === TODAY_DAY) return { status: 'Due today', tx: null, amount: bill.amount };
    return { status: 'Upcoming', tx: null, amount: bill.amount };
  }
  return { status: 'Unpaid', tx: null, amount: bill.amount };
}

export function billsForMonth(state, month) {
  return BILLS.map((b) => ({ bill: b, ...billStatus(state, month, b) }));
}

export function billsSummary(state, month) {
  const rows = billsForMonth(state, month);
  const paid = rows.filter((r) => r.status === 'Paid');
  const unpaid = rows.filter((r) => r.status !== 'Paid');
  const round = (n) => Math.round(n * 100) / 100;
  return {
    rows,
    total: round(rows.reduce((s, r) => s + r.amount, 0)),
    paidTotal: round(paid.reduce((s, r) => s + r.amount, 0)),
    unpaidTotal: round(unpaid.reduce((s, r) => s + r.amount, 0)),
    paidCount: paid.length,
    unpaidCount: unpaid.length,
  };
}

// Bills falling due in the next 7 days from demo "today" (Nov 18–25).
export function billsDueThisWeek(state) {
  return billsForMonth(state, CURRENT_MONTH)
    .filter((r) => r.status !== 'Paid' && r.bill.day >= TODAY_DAY && r.bill.day <= TODAY_DAY + 7)
    .sort((a, b) => a.bill.day - b.bill.day);
}

// ---- Net worth & debts ----------------------------------------------------

// Total debt remaining at the start of a given month. The auto loan falls
// $320/month (one payment per month since January); the credit-card balance
// is treated as flat — it is a revolving balance, not an amortising loan.
export function totalDebtAt(month) {
  const idx = MONTHS.indexOf(month);
  const auto = Math.max(0, 11800 - 320 * idx);
  return Math.round((auto + 1240) * 100) / 100;
}

export function debtSchedule() {
  return DEBTS.map((d) => {
    const monthsLeft = Math.ceil(d.remainingNov / d.monthlyPayment);
    // Payoff month counted forward from November 2026.
    const y = 2026 + Math.floor((10 + monthsLeft) / 12);
    const mo = (10 + monthsLeft) % 12;
    const payoff = `${y}-${String(mo + 1).padStart(2, '0')}`;
    return { ...d, monthsLeft, payoff };
  });
}

export function totalDebtNow() {
  return DEBTS.reduce((s, d) => s + d.remainingNov, 0);
}

export function netWorth(state) {
  const all = totalsAllTime(state);
  const cash = Math.round((all.income - all.expense) * 100) / 100;
  const debts = totalDebtNow();
  return { cash, debts, netWorth: Math.round((cash - debts) * 100) / 100, earmarked: totalGoalsSaved(state) };
}

// Net worth at the end of each month: cumulative cash balance minus the
// debt balance at that month. Cash uses the live transaction list, so an
// added or deleted transaction moves the whole trend.
export function netWorthTrend(state) {
  let cumIncome = 0, cumExpense = 0;
  return MONTHS.map((m) => {
    const t = monthTotals(state, m);
    cumIncome += t.income;
    cumExpense += t.expense;
    const cash = Math.round((cumIncome - cumExpense) * 100) / 100;
    const debt = totalDebtAt(m);
    return { month: m, cash, debt, netWorth: Math.round((cash - debt) * 100) / 100 };
  });
}

// Total saved across all months = sum of the monthly balances.
export function totalSavedAllMonths(state) {
  return Math.round(MONTHS.reduce((s, m) => s + monthTotals(state, m).balance, 0) * 100) / 100;
}

// Average daily spend in a month over the demo's 18 elapsed days.
export function avgDailySpend(state, month) {
  const t = monthTotals(state, month);
  return Math.round((t.expense / TODAY_DAY) * 100) / 100;
}

// ---- Reports ---------------------------------------------------------------

export function topMerchants(state, limit = 10) {
  const sums = {};
  for (const t of state.transactions) {
    if (t.type !== 'expense') continue;
    sums[t.merchant] = Math.round(((sums[t.merchant] || 0) + t.amount) * 100) / 100;
  }
  return Object.entries(sums).sort((a, b) => b[1] - a[1]).slice(0, limit)
    .map(([merchant, amount]) => ({ merchant, amount }));
}

export function weekdayWeekend(state) {
  let weekday = 0, weekend = 0;
  for (const t of state.transactions) {
    if (t.type !== 'expense') continue;
    const d = new Date(`${t.date}T12:00:00`);
    const dow = d.getDay();
    if (dow === 0 || dow === 6) weekend += t.amount; else weekday += t.amount;
  }
  return {
    weekday: Math.round(weekday * 100) / 100,
    weekend: Math.round(weekend * 100) / 100,
  };
}

export function categoryMonthly(state, category) {
  return MONTHS.map((m) => {
    const spent = spendingByCategory(state, m);
    return { month: m, amount: spent[category] || 0 };
  });
}

export function topMerchantsForCategory(state, category, limit = 5) {
  const sums = {};
  for (const t of state.transactions) {
    if (t.type !== 'expense' || t.category !== category) continue;
    sums[t.merchant] = Math.round(((sums[t.merchant] || 0) + t.amount) * 100) / 100;
  }
  return Object.entries(sums).sort((a, b) => b[1] - a[1]).slice(0, limit)
    .map(([merchant, amount]) => ({ merchant, amount }));
}
