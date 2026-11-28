// Ledger House — router + event delegation. No network, no eval.
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.
import { CURRENT_MONTH, MONTHS, BILLS, TODAY } from './data.js';
import { loadState, saveState, resetState } from './store.js';
import { dashboard, transactions, budgets, goals, bills, networth, reports, notFound } from './views.js';

const app = document.getElementById('app');
let state = loadState();

const ui = {
  month: CURRENT_MONTH,
  editingId: null,
  formType: 'expense',
  editingBudget: null,
  txFilter: { month: CURRENT_MONTH, category: 'all', type: 'all', q: '', sort: 'date-desc' },
  compareA: CURRENT_MONTH,
  compareB: '2026-10',
  deepDive: 'Groceries',
  notice: '',
};

function route() {
  const hash = location.hash || '#/';
  if (hash.startsWith('#/transactions')) return 'transactions';
  if (hash.startsWith('#/budgets')) return 'budgets';
  if (hash.startsWith('#/goals')) return 'goals';
  if (hash.startsWith('#/bills')) return 'bills';
  if (hash.startsWith('#/net-worth')) return 'net-worth';
  if (hash.startsWith('#/reports')) return 'reports';
  if (hash === '#/' || hash === '' || hash === '#') return 'dashboard';
  return 'unknown';
}

function render() {
  window.__shotReady = false;
  const r = route();
  document.querySelectorAll('nav a').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === r);
  });
  let html = '';
  let title = 'Ledger House — Household Budget';
  if (r === 'dashboard') { html = dashboard(state, ui); title = 'Dashboard | Ledger House'; }
  else if (r === 'transactions') { html = transactions(state, ui); title = 'Transactions | Ledger House'; }
  else if (r === 'budgets') { html = budgets(state, ui); title = 'Budgets | Ledger House'; }
  else if (r === 'goals') { html = goals(state, ui); title = 'Savings Goals | Ledger House'; }
  else if (r === 'bills') { html = bills(state, ui); title = 'Bill Tracker | Ledger House'; }
  else if (r === 'net-worth') { html = networth(state, ui); title = 'Net Worth | Ledger House'; }
  else if (r === 'reports') { html = reports(state, ui); title = 'Reports | Ledger House'; }
  else { html = notFound(); title = 'Not found | Ledger House'; }
  document.title = title;
  app.innerHTML = (ui.notice ? `<p class="notice" role="status">${ui.notice}</p>` : '') + html;
  ui.notice = '';
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function setNotice(msg) { ui.notice = msg; }

function readForm(form) {
  const data = {};
  for (const el of form.elements) {
    if (el.name) data[el.name] = el.value;
  }
  return data;
}

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

document.addEventListener('change', (e) => {
  const el = e.target;
  const action = el.dataset.action;
  if (!action) return;
  if (action === 'month-switch') { ui.month = el.value; ui.txFilter.month = el.value; render(); }
  else if (action === 'filter-month') { ui.txFilter.month = el.value; render(); }
  else if (action === 'filter-category') { ui.txFilter.category = el.value; render(); }
  else if (action === 'filter-type') { ui.txFilter.type = el.value; render(); }
  else if (action === 'filter-sort') { ui.txFilter.sort = el.value; render(); }
  else if (action === 'compare-a') { ui.compareA = el.value; render(); }
  else if (action === 'compare-b') { ui.compareB = el.value; render(); }
  else if (action === 'deep-dive') { ui.deepDive = el.value; render(); }
  else if (action === 'tx-type') {
    ui.formType = el.value;
    // Swap the category options to match the chosen type without losing the rest of the form.
    const form = el.closest('form');
    const cat = form.querySelector('select[name="category"]');
    const { INCOME_CATEGORIES, EXPENSE_CATEGORIES } = { INCOME_CATEGORIES: ['Salary', 'Freelance', 'Other Income'], EXPENSE_CATEGORIES: ['Housing', 'Groceries', 'Utilities', 'Transport', 'Dining Out', 'Entertainment', 'Health', 'Clothing', 'Household', 'Subscriptions', 'Personal', 'Pets', 'Education'] };
    const cats = el.value === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    cat.innerHTML = cats.map((c) => `<option>${escHtml(c)}</option>`).join('');
  }
});

document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.dataset.action === 'filter-search') {
    ui.txFilter.q = el.value;
    // Re-rendering on every keystroke would lose focus, so only refresh the
    // table section in place.
    const pos = window.scrollY;
    const keep = document.activeElement === el;
    render();
    const next = document.querySelector('[data-action="filter-search"]');
    if (next && keep) { next.focus(); next.setSelectionRange(next.value.length, next.value.length); }
    window.scrollTo(0, pos);
  }
});

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  if (action === 'reset-demo') {
    state = resetState();
    ui.editingId = null; ui.editingBudget = null;
    ui.txFilter = { month: ui.month, category: 'all', type: 'all', q: '', sort: 'date-desc' };
    setNotice('Demo data has been reset to the original Marlow household figures.');
    render();
  } else if (action === 'edit-tx') {
    ui.editingId = Number(el.dataset.id);
    render();
    document.getElementById('tx-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else if (action === 'cancel-edit') {
    ui.editingId = null; render();
  } else if (action === 'delete-tx') {
    const id = Number(el.dataset.id);
    const t = state.transactions.find((x) => x.id === id);
    state.transactions = state.transactions.filter((x) => x.id !== id);
    if (ui.editingId === id) ui.editingId = null;
    saveState(state);
    setNotice(t ? `Deleted “${t.merchant}” (${t.type === 'income' ? '+' : '−'}$${t.amount.toFixed(2)}). Totals updated everywhere.` : 'Transaction deleted.');
    render();
  } else if (action === 'edit-budget') {
    ui.editingBudget = el.dataset.category; render();
  } else if (action === 'cancel-budget') {
    ui.editingBudget = null; render();
  } else if (action === 'pay-bill') {
    const bill = BILLS.find((b) => b.id === el.dataset.bill);
    if (bill) {
      const already = state.transactions.some(
        (t) => t.type === 'expense' && t.date.slice(0, 7) === ui.month && t.merchant === bill.merchant,
      );
      if (!already) {
        state.transactions.push({
          id: state.nextId++, date: TODAY, type: 'expense',
          category: bill.category, merchant: bill.merchant,
          note: `${bill.note || bill.name} — marked as paid`, amount: bill.amount,
        });
        state.transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
        saveState(state);
        ui.month = CURRENT_MONTH;
        setNotice(`Marked “${bill.merchant}” as paid — $${bill.amount.toFixed(2)} recorded on ${TODAY}. All totals updated.`);
      }
    }
    render();
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (!form.dataset || !form.dataset.form) return;
  e.preventDefault();
  const d = readForm(form);
  if (form.dataset.form === 'tx') {
    const amount = Math.round(Number(d.amount) * 100) / 100;
    if (!amount || amount <= 0 || !d.date || !d.merchant.trim()) return;
    if (ui.editingId) {
      const t = state.transactions.find((x) => x.id === ui.editingId);
      if (t) {
        Object.assign(t, { type: d.type, amount, date: d.date, category: d.category, merchant: d.merchant.trim(), note: (d.note || '').trim() });
        setNotice(`Updated “${t.merchant}” — ${t.type === 'income' ? '+' : '−'}$${amount.toFixed(2)}.`);
      }
      ui.editingId = null;
    } else {
      state.transactions.push({ id: state.nextId++, date: d.date, type: d.type, category: d.category, merchant: d.merchant.trim(), note: (d.note || '').trim(), amount });
      state.transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id));
      setNotice(`Added “${d.merchant}” — ${d.type === 'income' ? '+' : '−'}$${amount.toFixed(2)}. All totals updated.`);
    }
    ui.month = d.date.slice(0, 7);
    saveState(state);
    render();
  } else if (form.dataset.form === 'budget') {
    const amount = Math.round(Number(d.budget));
    if (Number.isFinite(amount) && amount >= 0) {
      state.budgets[form.dataset.category] = amount;
      saveState(state);
      setNotice(`Budget for ${form.dataset.category} set to $${amount.toLocaleString('en-US')} per month.`);
    }
    ui.editingBudget = null;
    render();
  } else if (form.dataset.form === 'contribute') {
    const amount = Math.round(Number(d.amount) * 100) / 100;
    const g = state.goals.find((x) => x.id === form.dataset.id);
    if (g && amount > 0) {
      g.saved = Math.round((g.saved + amount) * 100) / 100;
      saveState(state);
      setNotice(`Added $${amount.toFixed(2)} to “${g.name}” — now $${g.saved.toFixed(2)} of $${g.target.toLocaleString('en-US')}.`);
    }
    render();
  } else if (form.dataset.form === 'goal') {
    const target = Math.round(Number(d.target) * 100) / 100;
    const saved = Math.max(0, Math.round(Number(d.saved || 0) * 100) / 100);
    if (d.name.trim() && target > 0) {
      state.goals.push({ id: 'g' + Date.now(), name: d.name.trim(), target, saved: Math.min(saved, target), note: '' });
      saveState(state);
      setNotice(`Goal “${d.name.trim()}” created with a $${target.toLocaleString('en-US')} target.`);
    }
    render();
  }
});

window.addEventListener('hashchange', () => { ui.editingId = null; ui.editingBudget = null; render(); });
render();
