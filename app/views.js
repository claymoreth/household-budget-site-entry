// The five views. Every number comes from store.js totals over the same
// transaction list, so dashboard, budgets and reports can never disagree.
import { MONTHS, CURRENT_MONTH, EXPENSE_CATEGORIES, INCOME_CATEGORIES, ALL_CATEGORIES, CATEGORY_COLORS } from './data.js';
import { money, money0, monthLabel, monthShort, formatDate, pct, esc } from './format.js';
import { monthTotals, spendingByCategory, budgetStatus, savingsRate, totalGoalsSaved, availableCash, totalsAllTime } from './store.js';
import { barChart, groupedBarChart, donutChart } from './charts.js';

export function monthSelect(current, action) {
  return `<label class="month-switch">Month <select data-action="${action}" aria-label="Choose month">`
    + MONTHS.map((m) => `<option value="${m}"${m === current ? ' selected' : ''}>${monthLabel(m)}</option>`).join('')
    + `</select></label>`;
}

function progressBar(used, total, tone) {
  const p = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  const cls = tone || (p > 100 ? 'over' : p > 85 ? 'warn' : 'ok');
  return `<div class="bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><span class="${cls}" style="width:${Math.min(100, p)}%"></span></div>`;
}

export function dashboard(state, ui) {
  const m = ui.month;
  const t = monthTotals(state, m);
  const rate = savingsRate(state, m);
  const spent = spendingByCategory(state, m);
  const topCats = Object.entries(spent).sort((a, b) => b[1] - a[1]).slice(0, 7);
  const recent = [...state.transactions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);
  const budgets = budgetStatus(state, m).sort((a, b) => (b.used / b.budget) - (a.used / a.budget)).slice(0, 4);
  const avail = availableCash(state);
  const txCount = state.transactions.filter((x) => x.date.slice(0, 7) === m).length;

  return `
  <section class="page-head">
    <div><h1>Good evening, Marlows</h1>
    <p class="lede">Your household at a glance — every figure below is calculated live from your ${txCount} transactions in ${monthLabel(m)}.</p></div>
    ${monthSelect(m, 'month-switch')}
  </section>

  <section class="stat-grid" aria-label="Monthly summary">
    <article class="card stat"><span class="stat-label">Income</span><span class="stat-value">${money(t.income)}</span><span class="stat-sub">Maya &amp; Jordan + freelance</span></article>
    <article class="card stat"><span class="stat-label">Spending</span><span class="stat-value">${money(t.expense)}</span><span class="stat-sub">${txCount} transactions</span></article>
    <article class="card stat"><span class="stat-label">Left over</span><span class="stat-value">${money(t.balance)}</span><span class="stat-sub">income minus spending</span></article>
    <article class="card stat"><span class="stat-label">Savings rate</span><span class="stat-value">${rate}%</span><span class="stat-sub">${rate >= 20 ? 'On track — above the 20% rule of thumb' : 'Below the 20% rule of thumb'}</span></article>
  </section>

  <section class="grid-2">
    <article class="card">
      <h2>Spending by category</h2>
      <p class="muted">${monthLabel(m)} · ${money0(t.expense)} total</p>
      ${topCats.length ? barChart(topCats.map(([label, value]) => ({ label: label.length > 11 ? label.slice(0, 10) + '…' : label, value, color: CATEGORY_COLORS[label] || '#1e4d3b' }))) : '<p class="muted">No spending recorded this month yet.</p>'}
      <p class="muted small">Housing is fixed rent; the rest is where choices live.</p>
    </article>
    <article class="card">
      <h2>Recent transactions</h2>
      <ul class="tx-list">${recent.map((x) => `
        <li><span class="tx-dot" style="background:${CATEGORY_COLORS[x.category] || '#1e4d3b'}"></span>
        <span class="tx-main"><strong>${esc(x.merchant)}</strong><small>${esc(x.category)} · ${formatDate(x.date)}</small></span>
        <span class="tx-amt ${x.type}">${x.type === 'income' ? '+' : '−'}${money(x.amount)}</span></li>`).join('')}
      </ul>
      <a class="btn ghost" href="#/transactions">See all transactions →</a>
    </article>
  </section>

  <section class="grid-2">
    <article class="card">
      <h2>Budget watch</h2>
      ${budgets.map((b) => `<div class="budget-row"><div class="budget-top"><span>${esc(b.category)}</span><span>${money0(b.used)} of ${money0(b.budget)}</span></div>${progressBar(b.used, b.budget)}<small class="${b.remaining < 0 ? 'over-text' : 'muted'}">${b.remaining < 0 ? money0(-b.remaining) + ' over budget' : money0(b.remaining) + ' left'}</small></div>`).join('')}
      <a class="btn ghost" href="#/budgets">Manage all budgets →</a>
    </article>
    <article class="card">
      <h2>Savings goals</h2>
      <p class="muted">${money0(totalGoalsSaved(state))} saved across ${state.goals.length} goals · ${money0(avail)} available cash</p>
      ${state.goals.map((g) => `<div class="budget-row"><div class="budget-top"><span>${esc(g.name)}</span><span>${money0(g.saved)} of ${money0(g.target)}</span></div>${progressBar(g.saved, g.target)}<small class="muted">${pct(g.saved, g.target)}% · ${g.saved >= g.target ? 'Goal reached 🎉' : money0(g.target - g.saved) + ' to go'}</small></div>`).join('')}
      <a class="btn ghost" href="#/goals">View goals →</a>
    </article>
  </section>`;
}

function txForm(state, ui) {
  const e = ui.editingId ? state.transactions.find((t) => t.id === ui.editingId) : null;
  const type = e ? e.type : (ui.formType || 'expense');
  const cats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return `<form class="card form-card" data-form="tx" id="tx-form">
    <h2>${e ? 'Edit transaction' : 'Add a transaction'}</h2>
    <div class="form-grid">
      <label>Type
        <select name="type" data-action="tx-type">${['expense', 'income'].map((t) => `<option value="${t}"${t === type ? ' selected' : ''}>${t === 'expense' ? 'Expense' : 'Income'}</option>`).join('')}</select>
      </label>
      <label>Amount (USD)
        <input name="amount" type="number" min="0.01" step="0.01" required value="${e ? e.amount : ''}" placeholder="0.00">
      </label>
      <label>Date
        <input name="date" type="date" required value="${e ? e.date : ui.month + '-15'}">
      </label>
      <label>Category
        <select name="category">${cats.map((c) => `<option${e && e.category === c ? ' selected' : ''}>${c}</option>`).join('')}</select>
      </label>
      <label class="wide">Merchant / source
        <input name="merchant" type="text" required maxlength="80" value="${e ? esc(e.merchant) : ''}" placeholder="e.g. GreenMart Groceries">
      </label>
      <label class="wide">Note (optional)
        <input name="note" type="text" maxlength="120" value="${e ? esc(e.note || '') : ''}" placeholder="e.g. Weekly shop">
      </label>
    </div>
    <div class="form-actions">
      <button class="btn primary" type="submit">${e ? 'Save changes' : 'Add transaction'}</button>
      ${e ? '<button class="btn ghost" type="button" data-action="cancel-edit">Cancel</button>' : ''}
    </div>
  </form>`;
}

export function transactions(state, ui) {
  const f = ui.txFilter;
  let list = state.transactions.filter((t) => {
    if (f.month !== 'all' && t.date.slice(0, 7) !== f.month) return false;
    if (f.category !== 'all' && t.category !== f.category) return false;
    if (f.type !== 'all' && t.type !== f.type) return false;
    if (f.q) {
      const q = f.q.toLowerCase();
      if (!(t.merchant.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q) || t.category.toLowerCase().includes(q))) return false;
    }
    return true;
  });
  list.sort((a, b) => {
    if (f.sort === 'amount-desc') return b.amount - a.amount;
    if (f.sort === 'amount-asc') return a.amount - b.amount;
    if (f.sort === 'date-asc') return a.date < b.date ? -1 : 1;
    return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id;
  });
  const inc = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const exp = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  return `
  <section class="page-head"><div><h1>Transactions</h1>
  <p class="lede">${list.length} shown · ${money(inc)} in, ${money(exp)} out · net ${money(inc - exp)}</p></div></section>
  ${txForm(state, ui)}
  <section class="card filters" aria-label="Filter transactions">
    <label>Month <select data-action="filter-month">
      <option value="all"${f.month === 'all' ? ' selected' : ''}>All months</option>
      ${MONTHS.map((m) => `<option value="${m}"${f.month === m ? ' selected' : ''}>${monthLabel(m)}</option>`).join('')}
    </select></label>
    <label>Category <select data-action="filter-category">
      <option value="all">All categories</option>
      ${ALL_CATEGORIES.map((c) => `<option${f.category === c ? ' selected' : ''}>${c}</option>`).join('')}
    </select></label>
    <label>Type <select data-action="filter-type">
      <option value="all">Income &amp; expenses</option>
      <option value="income"${f.type === 'income' ? ' selected' : ''}>Income</option>
      <option value="expense"${f.type === 'expense' ? ' selected' : ''}>Expenses</option>
    </select></label>
    <label>Search <input type="search" data-action="filter-search" value="${esc(f.q)}" placeholder="Merchant or note…"></label>
    <label>Sort <select data-action="filter-sort">
      <option value="date-desc"${f.sort === 'date-desc' ? ' selected' : ''}>Newest first</option>
      <option value="date-asc"${f.sort === 'date-asc' ? ' selected' : ''}>Oldest first</option>
      <option value="amount-desc"${f.sort === 'amount-desc' ? ' selected' : ''}>Largest amount</option>
      <option value="amount-asc"${f.sort === 'amount-asc' ? ' selected' : ''}>Smallest amount</option>
    </select></label>
  </section>
  <section class="card table-card">
    ${list.length ? `<table class="tx-table"><thead><tr><th>Date</th><th>Merchant</th><th>Category</th><th class="num">Amount</th><th><span class="visually-hidden">Actions</span></th></tr></thead><tbody>
    ${list.map((t) => `<tr>
      <td>${formatDate(t.date)}</td>
      <td><strong>${esc(t.merchant)}</strong>${t.note ? `<br><small class="muted">${esc(t.note)}</small>` : ''}</td>
      <td><span class="chip" style="border-color:${CATEGORY_COLORS[t.category] || '#1e4d3b'}">${esc(t.category)}</span></td>
      <td class="num ${t.type}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td>
      <td class="row-actions"><button class="btn small" data-action="edit-tx" data-id="${t.id}">Edit</button> <button class="btn small danger" data-action="delete-tx" data-id="${t.id}">Delete</button></td>
    </tr>`).join('')}</tbody></table>` : '<p class="muted">No transactions match these filters. Try clearing the search or choosing another month.</p>'}
  </section>`;
}

export function budgets(state, ui) {
  const m = ui.month;
  const rows = budgetStatus(state, m);
  const totalBudget = rows.reduce((s, r) => s + r.budget, 0);
  const totalUsed = rows.reduce((s, r) => s + r.used, 0);
  const over = rows.filter((r) => r.remaining < 0);
  return `
  <section class="page-head"><div><h1>Budgets</h1>
  <p class="lede">Monthly spending limits for ${monthLabel(m)}. ${over.length ? `${over.length} categor${over.length === 1 ? 'y is' : 'ies are'} over budget.` : 'Every category is within budget this month.'}</p></div>
  ${monthSelect(m, 'month-switch')}</section>
  <section class="stat-grid">
    <article class="card stat"><span class="stat-label">Total budgeted</span><span class="stat-value">${money(totalBudget)}</span></article>
    <article class="card stat"><span class="stat-label">Total spent</span><span class="stat-value">${money(totalUsed)}</span></article>
    <article class="card stat"><span class="stat-label">Remaining</span><span class="stat-value">${money(totalBudget - totalUsed)}</span><span class="stat-sub">${pct(totalUsed, totalBudget)}% of budget used</span></article>
  </section>
  <section class="card">
    <h2>Budgets by category</h2>
    ${rows.map((r) => {
      const editing = ui.editingBudget === r.category;
      return `<div class="budget-row big">
        <div class="budget-top"><span><strong>${esc(r.category)}</strong></span>
        <span>${money0(r.used)} of ${money0(r.budget)} · ${pct(r.used, r.budget)}%</span></div>
        ${progressBar(r.used, r.budget)}
        <div class="budget-foot"><small class="${r.remaining < 0 ? 'over-text' : 'muted'}">${r.remaining < 0 ? money0(-r.remaining) + ' over budget' : money0(r.remaining) + ' left'}</small>
        ${editing
          ? `<form class="inline-form" data-form="budget" data-category="${esc(r.category)}"><label>New monthly budget <input type="number" name="budget" min="0" step="1" required value="${r.budget}"></label><button class="btn small primary" type="submit">Save</button><button class="btn small ghost" type="button" data-action="cancel-budget">Cancel</button></form>`
          : `<button class="btn small" data-action="edit-budget" data-category="${esc(r.category)}">Edit budget</button>`}
        </div></div>`;
    }).join('')}
  </section>`;
}

export function goals(state, ui) {
  const avail = availableCash(state);
  const total = totalGoalsSaved(state);
  return `
  <section class="page-head"><div><h1>Savings goals</h1>
  <p class="lede">${money0(total)} saved in total · ${money0(avail)} available cash (all-time balance minus money already set aside for goals).</p></div></section>
  <section class="goal-grid">
    ${state.goals.map((g) => {
      const done = g.saved >= g.target;
      return `<article class="card goal-card">
        <h2>${esc(g.name)}</h2><p class="muted">${esc(g.note || '')}</p>
        <p class="goal-amount"><span class="big">${money0(g.saved)}</span> <span class="muted">of ${money0(g.target)}</span></p>
        ${progressBar(g.saved, g.target)}
        <p class="muted small">${pct(g.saved, g.target)}% · ${done ? 'Goal reached 🎉' : money0(g.target - g.saved) + ' to go'}</p>
        ${done ? '' : `<form class="inline-form" data-form="contribute" data-id="${g.id}">
          <label>Add funds (USD) <input type="number" name="amount" min="1" step="1" required placeholder="50"></label>
          <button class="btn small primary" type="submit">Add funds</button></form>
        <p class="muted small">Contributions come out of your available cash (${money0(avail)}).</p>`}
      </article>`;
    }).join('')}
  </section>
  <section class="card form-card"><h2>Add a new goal</h2>
    <form data-form="goal"><div class="form-grid">
      <label class="wide">Goal name <input name="name" type="text" required maxlength="60" placeholder="e.g. New sofa"></label>
      <label>Target amount (USD) <input name="target" type="number" min="1" step="1" required placeholder="1000"></label>
      <label>Already saved (USD) <input name="saved" type="number" min="0" step="1" value="0"></label>
    </div><div class="form-actions"><button class="btn primary" type="submit">Create goal</button></div></form>
  </section>`;
}

export function reports(state, ui) {
  const m = ui.month;
  const spent = spendingByCategory(state, m);
  const cats = Object.entries(spent).sort((a, b) => b[1] - a[1]);
  const totalSpent = cats.reduce((s, [, v]) => s + v, 0);
  const income6 = MONTHS.map((mo) => monthTotals(state, mo).income);
  const expense6 = MONTHS.map((mo) => monthTotals(state, mo).expense);
  const rates = MONTHS.map((mo) => ({ month: mo, rate: savingsRate(state, mo) }));
  const best = [...rates].sort((a, b) => b.rate - a.rate)[0];
  const worst = [...rates].sort((a, b) => a.rate - b.rate)[0];
  const biggest = cats[0];
  const avgSpend = Math.round(expense6.reduce((s, v) => s + v, 0) / expense6.length);
  const insights = [];
  if (biggest) insights.push(`Biggest category in ${monthLabel(m)}: ${biggest[0]} at ${money(biggest[1])} — ${pct(biggest[1], totalSpent)}% of all spending. Housing (rent) is fixed, so the flexible lever is ${cats.find(([c]) => c !== 'Housing')?.[0] || 'groceries'}.`);
  if (best) insights.push(`Most frugal month: ${monthLabel(best.month)} with a ${best.rate}% savings rate.`);
  if (worst && worst.month !== best.month) insights.push(`Tightest month: ${monthLabel(worst.month)} with a ${worst.rate}% savings rate.`);
  insights.push(`Average monthly spending over the last 6 months: ${money0(avgSpend)}. ${monthLabel(m)} spending of ${money0(totalSpent)} is ${totalSpent > avgSpend ? 'above' : 'below'} that average.`);
  const income = monthTotals(state, m).income;
  insights.push(`Income in ${monthLabel(m)} was ${money0(income)} against ${money0(totalSpent)} of spending — a ${savingsRate(state, m)}% savings rate.`);

  return `
  <section class="page-head"><div><h1>Reports</h1>
  <p class="lede">Six months of the Marlow household, June – November 2026.</p></div>
  ${monthSelect(m, 'month-switch')}</section>
  <section class="grid-2">
    <article class="card">
      <h2>Income vs spending — 6 months</h2>
      <p class="muted small"><span class="legend-dot" style="background:#1e4d3b"></span> Income &nbsp; <span class="legend-dot" style="background:#c9a227"></span> Spending</p>
      ${groupedBarChart(MONTHS.map((mo) => monthShort(mo)), income6, expense6)}
    </article>
    <article class="card">
      <h2>Where the money went — ${monthLabel(m)}</h2>
      ${cats.length ? donutChart(cats.map(([label, value]) => ({ label, value, color: CATEGORY_COLORS[label] || '#1e4d3b' }))) : '<p class="muted">No spending this month.</p>'}
      <ul class="legend">${cats.map(([label, value]) => `<li><span class="legend-dot" style="background:${CATEGORY_COLORS[label] || '#1e4d3b'}"></span>${esc(label)} — ${money0(value)} (${pct(value, totalSpent)}%)</li>`).join('')}</ul>
    </article>
  </section>
  <section class="card">
    <h2>What the numbers say</h2>
    <ul class="insights">${insights.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    <div class="table-card"><table class="tx-table"><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spending</th><th class="num">Saved</th><th class="num">Savings rate</th></tr></thead><tbody>
    ${MONTHS.map((mo) => { const t = monthTotals(state, mo); return `<tr><td>${monthLabel(mo)}</td><td class="num">${money(t.income)}</td><td class="num">${money(t.expense)}</td><td class="num">${money(t.balance)}</td><td class="num">${savingsRate(state, mo)}%</td></tr>`; }).join('')}
    </tbody></table></div>
  </section>`;
}

export function notFound() {
  return `<section class="card"><h1>Page not found</h1><p class="muted">That page does not exist. <a href="#/">Back to the dashboard</a>.</p></section>`;
}
