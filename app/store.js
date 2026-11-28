// State + localStorage + every computed total.
// All views read totals from here, so a new transaction, an edited budget or
// a goal contribution moves every number on every page at once.
import { freshState } from './data.js';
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
