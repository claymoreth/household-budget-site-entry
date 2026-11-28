// The seven views. Every number comes from store.js totals over the same
// transaction list, so dashboard, budgets and reports can never disagree.
import { MONTHS, CURRENT_MONTH, EXPENSE_CATEGORIES, INCOME_CATEGORIES, ALL_CATEGORIES, CATEGORY_COLORS, BILLS, DEBTS, TODAY } from './data.js';
import { money, money0, monthLabel, monthShort, formatDate, pct, esc } from './format.js';
import {
  monthTotals, spendingByCategory, budgetStatus, savingsRate, totalGoalsSaved,
  availableCash, totalsAllTime, billsForMonth, billsSummary, billsDueThisWeek,
  netWorth, netWorthTrend, totalSavedAllMonths, avgDailySpend, debtSchedule,
  totalDebtNow, topMerchants, weekdayWeekend, categoryMonthly, topMerchantsForCategory,
} from './store.js';
import { barChart, groupedBarChart, donutChart, lineChart } from './charts.js';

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

function pill(status) {
  const cls = { Paid: 'paid', Upcoming: 'upcoming', Overdue: 'overdue', 'Due today': 'due-today', Unpaid: 'unpaid' }[status] || 'upcoming';
  return `<span class="pill ${cls}">${esc(status)}</span>`;
}

function deltaLine(now, prev, suffix = '%') {
  if (!prev) return '<span class="muted">— no previous month</span>';
  const d = Math.round(((now - prev) / Math.abs(prev)) * 1000) / 10;
  const cls = d > 0 ? 'up' : d < 0 ? 'down' : '';
  const arrow = d > 0 ? '▲' : d < 0 ? '▼' : '—';
  return `<span class="delta ${cls}">${arrow} ${Math.abs(d)}${suffix} vs last month</span>`;
}

function sectionHead(eyebrow, title, sub) {
  return `<div class="section-head"><p class="eyebrow">${esc(eyebrow)}</p><h2>${esc(title)}</h2>${sub ? `<p class="muted small">${sub}</p>` : ''}</div>`;
}

export function dashboard(state, ui) {
  const m = ui.month;
  const t = monthTotals(state, m);
  const rate = savingsRate(state, m);
  const spent = spendingByCategory(state, m);
  const topCats = Object.entries(spent).sort((a, b) => b[1] - a[1]).slice(0, 7);
  const recent = [...state.transactions].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 8);
  const budgets = budgetStatus(state, m).sort((a, b) => (b.used / b.budget) - (a.used / a.budget)).slice(0, 4);
  const avail = availableCash(state);
  const txCount = state.transactions.filter((x) => x.date.slice(0, 7) === m).length;
  const nw = netWorth(state);
  const totalSaved = totalSavedAllMonths(state);
  const daily = avgDailySpend(state, m);
  const dueWeek = billsDueThisWeek(state);
  const dueWeekTotal = dueWeek.reduce((s, r) => s + r.amount, 0);
  const idx = MONTHS.indexOf(m);
  const prev = idx > 0 ? monthTotals(state, MONTHS[idx - 1]) : null;
  const prevRate = idx > 0 ? savingsRate(state, MONTHS[idx - 1]) : null;
  const income11 = MONTHS.map((mo) => monthTotals(state, mo).income);
  const expense11 = MONTHS.map((mo) => monthTotals(state, mo).expense);
  const rates11 = MONTHS.map((mo) => savingsRate(state, mo));
  const upcoming = billsForMonth(state, m)
    .filter((r) => r.status !== 'Paid')
    .sort((a, b) => a.bill.day - b.bill.day)
    .slice(0, 5);
  const biggest = topCats[0];
  const insights = [];
  if (biggest) insights.push(`Biggest spend in ${monthLabel(m)}: ${biggest[0]} at ${money(biggest[1])} — ${pct(biggest[1], t.expense)}% of all spending.`);
  if (prev) insights.push(`Spending is ${t.expense > prev.expense ? 'up' : 'down'} ${money(Math.abs(t.expense - prev.expense))} vs ${monthLabel(MONTHS[idx - 1])}, while income is ${t.income > prev.income ? 'up' : 'down'} ${money(Math.abs(t.income - prev.income))}.`);
  const over = budgetStatus(state, m).filter((b) => b.remaining < 0);
  insights.push(over.length ? `${over.length} categor${over.length === 1 ? 'y is' : 'ies are'} over budget this month: ${over.map((b) => b.category).join(', ')}.`
    : `Every budget is on track this month — no category is over its limit.`);
  insights.push(`At ${money(daily)} a day, a full 30-day month at this pace would reach ${money(daily * 30)} of spending.`);
  insights.push(`Net worth is ${money(nw.netWorth)} — ${money(nw.cash)} cash on hand against ${money(nw.debts)} of debt.`);

  return `
  <section class="page-head">
    <div><p class="eyebrow">The Marlow Household · ${state.transactions.length} transactions · Jan – Nov 2026</p>
    <h1>Good evening, Marlows</h1>
    <p class="lede">Your household at a glance — every figure below is calculated live from your ${txCount} transactions in ${monthLabel(m)}.</p></div>
    ${monthSelect(m, 'month-switch')}
  </section>

  <section class="stat-grid" aria-label="Monthly summary">
    <article class="card stat"><span class="stat-label">Income</span><span class="stat-value">${money(t.income)}</span><span class="stat-sub">Maya &amp; Jordan + freelance</span></article>
    <article class="card stat"><span class="stat-label">Spending</span><span class="stat-value">${money(t.expense)}</span><span class="stat-sub">${txCount} transactions</span></article>
    <article class="card stat"><span class="stat-label">Left over</span><span class="stat-value">${money(t.balance)}</span><span class="stat-sub">income minus spending</span></article>
    <article class="card stat"><span class="stat-label">Savings rate</span><span class="stat-value">${rate}%</span><span class="stat-sub">${rate >= 20 ? 'On track — above the 20% rule of thumb' : 'Below the 20% rule of thumb'}</span></article>
  </section>

  <section class="kpi-row" aria-label="Household position">
    <article class="card stat"><span class="stat-label">Net worth</span><span class="stat-value">${money(nw.netWorth)}</span><span class="stat-sub">cash ${money0(nw.cash)} − debts ${money0(nw.debts)}</span></article>
    <article class="card stat"><span class="stat-label">Total saved · Jan–Nov</span><span class="stat-value">${money(totalSaved)}</span><span class="stat-sub">sum of all 11 monthly balances</span></article>
    <article class="card stat"><span class="stat-label">Avg daily spend</span><span class="stat-value">${money(daily)}</span><span class="stat-sub">${monthLabel(m)} spending ÷ 18 days so far</span></article>
    <article class="card stat"><span class="stat-label">Bills due this week</span><span class="stat-value">${dueWeek.length} · ${money0(dueWeekTotal)}</span><span class="stat-sub">due Nov 18–25, unpaid</span></article>
  </section>

  ${prev ? `<section class="card compare-strip" aria-label="This month versus last month">
    <span class="eyebrow">This month vs ${monthLabel(MONTHS[idx - 1])}</span>
    <div class="compare-cells">
      <span>Income <strong>${money(t.income)}</strong> ${deltaLine(t.income, prev.income)}</span>
      <span>Spending <strong>${money(t.expense)}</strong> ${deltaLine(t.expense, prev.expense)}</span>
      <span>Savings rate <strong>${rate}%</strong> <span class="delta ${rate - prevRate > 0 ? 'up' : rate - prevRate < 0 ? 'down' : ''}">${rate - prevRate > 0 ? '▲' : rate - prevRate < 0 ? '▼' : '—'} ${Math.abs(Math.round((rate - prevRate) * 10) / 10)} pts vs last month</span></span>
    </div>
  </section>` : ''}

  <section class="grid-2">
    <article class="card">
      ${sectionHead('Eleven months', 'Income vs spending', 'January – November 2026 · green income, gold spending')}
      ${groupedBarChart(MONTHS.map((mo) => monthShort(mo)), income11, expense11)}
      <p class="muted small">Savings rate by month: ${rates11.map((r, i) => `${monthShort(MONTHS[i])} ${r}%`).join(' · ')}</p>
    </article>
    <article class="card">
      ${sectionHead('This month', 'Spending by category', `${monthLabel(m)} · ${money0(t.expense)} total`)}
      ${topCats.length ? barChart(topCats.map(([label, value]) => ({ label: label.length > 11 ? label.slice(0, 10) + '…' : label, value, color: CATEGORY_COLORS[label] || '#1e4d3b' }))) : '<p class="muted">No spending recorded this month yet.</p>'}
      <p class="muted small">Housing is fixed rent; the rest is where choices live.</p>
    </article>
  </section>

  <section class="grid-2">
    <article class="card">
      ${sectionHead('Bills', 'Upcoming bills', `As of ${formatDate(TODAY)} · unpaid first, nearest due date first`)}
      ${upcoming.length ? `<ul class="bill-list">${upcoming.map((r) => `<li><span class="tx-main"><strong>${esc(r.bill.merchant)}</strong><small>${esc(r.bill.category)} · due ${monthShort(m)} ${r.bill.day}</small></span>${pill(r.status)}<span class="tx-amt">${r.bill.approximate ? '~' : ''}${money(r.bill.amount)}</span></li>`).join('')}</ul>` : '<p class="muted">Every bill this month is paid.</p>'}
      <a class="btn ghost" href="#/bills">Track all bills →</a>
    </article>
    <article class="card">
      ${sectionHead('Insights', 'What the numbers say', 'Generated automatically from your transactions')}
      <ul class="insights">${insights.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    </article>
  </section>

  <section class="grid-2">
    <article class="card">
      ${sectionHead('Recent', 'Recent activity', 'Latest 8 transactions across all months')}
      <ul class="tx-list">${recent.map((x) => `
        <li><span class="tx-dot" style="background:${CATEGORY_COLORS[x.category] || '#1e4d3b'}"></span>
        <span class="tx-main"><strong>${esc(x.merchant)}</strong><small>${esc(x.category)} · ${formatDate(x.date)}</small></span>
        <span class="tx-amt ${x.type}">${x.type === 'income' ? '+' : '−'}${money(x.amount)}</span></li>`).join('')}
      </ul>
      <a class="btn ghost" href="#/transactions">See all transactions →</a>
    </article>
    <article class="card">
      ${sectionHead('Watch list', 'Budget watch', 'Closest to — or over — the limit')}
      ${budgets.map((b) => `<div class="budget-row"><div class="budget-top"><span>${esc(b.category)}</span><span>${money0(b.used)} of ${money0(b.budget)}</span></div>${progressBar(b.used, b.budget)}<small class="${b.remaining < 0 ? 'over-text' : 'muted'}">${b.remaining < 0 ? money0(-b.remaining) + ' over budget' : money0(b.remaining) + ' left'}</small></div>`).join('')}
      <a class="btn ghost" href="#/budgets">Manage all budgets →</a>
    </article>
  </section>

  <section class="grid-2">
    <article class="card">
      ${sectionHead('Goals', 'Savings goals', `${money0(totalGoalsSaved(state))} saved across ${state.goals.length} goals · ${money0(avail)} available cash`)}
      ${state.goals.slice(0, 3).map((g) => `<div class="budget-row"><div class="budget-top"><span>${esc(g.name)}</span><span>${money0(g.saved)} of ${money0(g.target)}</span></div>${progressBar(g.saved, g.target)}<small class="muted">${pct(g.saved, g.target)}% · ${g.saved >= g.target ? 'Goal reached 🎉' : money0(g.target - g.saved) + ' to go'}</small></div>`).join('')}
      <a class="btn ghost" href="#/goals">View all ${state.goals.length} goals →</a>
    </article>
    <article class="card">
      ${sectionHead('Position', 'Net worth at a glance', 'Cash on hand minus what the household owes')}
      <p class="goal-amount"><span class="big">${money(nw.netWorth)}</span> <span class="muted">net worth</span></p>
      <p class="muted small">Assets ${money(nw.cash)} (cash) · ${money(nw.earmarked)} of it earmarked for goals · Debts ${money(nw.debts)} (${DEBTS.map((d) => d.kind).join(' + ')})</p>
      <a class="btn ghost" href="#/net-worth">Net worth &amp; debt payoff →</a>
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
  <section class="page-head"><div><p class="eyebrow">${state.transactions.length} transactions · Jan – Nov 2026</p><h1>Transactions</h1>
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
  <section class="page-head"><div><p class="eyebrow">13 categories · monthly limits</p><h1>Budgets</h1>
  <p class="lede">Monthly spending limits for ${monthLabel(m)}. ${over.length ? `${over.length} categor${over.length === 1 ? 'y is' : 'ies are'} over budget.` : 'Every category is within budget this month.'}</p></div>
  ${monthSelect(m, 'month-switch')}</section>
  <section class="stat-grid">
    <article class="card stat"><span class="stat-label">Total budgeted</span><span class="stat-value">${money(totalBudget)}</span></article>
    <article class="card stat"><span class="stat-label">Total spent</span><span class="stat-value">${money(totalUsed)}</span></article>
    <article class="card stat"><span class="stat-label">Remaining</span><span class="stat-value">${money(totalBudget - totalUsed)}</span><span class="stat-sub">${pct(totalUsed, totalBudget)}% of budget used</span></article>
    <article class="card stat"><span class="stat-label">Over budget</span><span class="stat-value">${over.length} categor${over.length === 1 ? 'y' : 'ies'}</span><span class="stat-sub">${over.length ? over.map((r) => r.category).join(', ') : 'None this month'}</span></article>
  </section>
  <section class="card">
    ${sectionHead('By category', 'Budgets by category', 'Tap Edit budget to change a monthly limit — totals update everywhere.')}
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
  <section class="page-head"><div><p class="eyebrow">${state.goals.length} goals · ${money0(total)} saved in total</p><h1>Savings goals</h1>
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

export function bills(state, ui) {
  const m = ui.month;
  const s = billsSummary(state, m);
  const rows = [...s.rows].sort((a, b) => a.bill.day - b.bill.day);
  return `
  <section class="page-head"><div><p class="eyebrow">${BILLS.length} recurring bills · status read from ${monthLabel(m)} transactions</p><h1>Bill tracker</h1>
  <p class="lede">Every recurring bill, and whether the month's transactions show it as paid. Demo “today” is ${formatDate(TODAY)} — a bill whose day has passed unpaid is overdue. Mark as paid adds a real transaction dated ${formatDate(TODAY)}.</p></div>
  ${monthSelect(m, 'month-switch')}</section>
  <section class="stat-grid">
    <article class="card stat"><span class="stat-label">Total bills · ${monthShort(m)}</span><span class="stat-value">${money(s.total)}</span><span class="stat-sub">${s.rows.length} bills</span></article>
    <article class="card stat"><span class="stat-label">Paid</span><span class="stat-value">${money(s.paidTotal)}</span><span class="stat-sub">${s.paidCount} of ${s.rows.length} bills</span></article>
    <article class="card stat"><span class="stat-label">Still to pay</span><span class="stat-value">${money(s.unpaidTotal)}</span><span class="stat-sub">${s.unpaidCount} bill${s.unpaidCount === 1 ? '' : 's'} left</span></article>
    <article class="card stat"><span class="stat-label">Overdue</span><span class="stat-value">${s.rows.filter((r) => r.status === 'Overdue').length}</span><span class="stat-sub">${s.rows.filter((r) => r.status === 'Overdue').map((r) => r.bill.name).join(', ') || 'Nothing overdue'}</span></article>
  </section>
  <section class="card table-card">
    ${sectionHead('All bills', 'Bills for ' + monthLabel(m), '“Paid” means a matching transaction exists in this month. Amounts marked ~ are approximate — the paid amount is the real transaction.')}
    <table class="tx-table"><thead><tr><th>Due</th><th>Bill</th><th>Category</th><th class="num">Amount</th><th>Status</th><th></th></tr></thead><tbody>
    ${rows.map((r) => `<tr>
      <td>${monthShort(m)} ${r.bill.day}</td>
      <td><strong>${esc(r.bill.merchant)}</strong><br><small class="muted">${esc(r.bill.note || r.bill.name)}</small></td>
      <td><span class="chip" style="border-color:${CATEGORY_COLORS[r.bill.category] || '#1e4d3b'}">${esc(r.bill.category)}</span></td>
      <td class="num">${r.bill.approximate && r.status !== 'Paid' ? '~' : ''}${money(r.status === 'Paid' ? r.amount : r.bill.amount)}</td>
      <td>${pill(r.status)}${r.tx ? `<br><small class="muted">paid ${formatDate(r.tx.date)}</small>` : ''}</td>
      <td class="row-actions">${r.status === 'Paid' ? '<span class="muted small">✓ Paid</span>' : `<button class="btn small primary" data-action="pay-bill" data-bill="${r.bill.id}">Mark as paid</button>`}</td>
    </tr>`).join('')}
    </tbody></table>
  </section>`;
}

export function networth(state, ui) {
  const nw = netWorth(state);
  const trend = netWorthTrend(state);
  const schedule = debtSchedule();
  const totalDebt = totalDebtNow();
  return `
  <section class="page-head"><div><p class="eyebrow">Assets minus debts · Jan – Nov 2026</p><h1>Net worth &amp; debt payoff</h1>
  <p class="lede">Cash on hand is the all-time balance of every transaction; debts are the scheduled balances. Payoff dates are a schedule — paying $320 a month on the auto loan and the $45 minimum on the card — not transactions.</p></div></section>
  <section class="card networth-hero">
    <span class="stat-label">Net worth · November 2026</span>
    <p class="networth-big">${money(nw.netWorth)}</p>
    <p class="muted">${money(nw.cash)} cash on hand − ${money(nw.debts)} debts · ${money(nw.earmarked)} of the cash is earmarked for savings goals</p>
  </section>
  <section class="grid-2">
    <article class="card">
      ${sectionHead('Assets', 'What the household holds', 'Cash is income minus spending over all 11 months.')}
      <div class="budget-row"><div class="budget-top"><span>Cash on hand</span><span><strong>${money(nw.cash)}</strong></span></div><small class="muted">All-time balance, Jan – Nov 2026</small></div>
      <div class="budget-row"><div class="budget-top"><span>Earmarked in savings goals</span><span><strong>${money(nw.earmarked)}</strong></span></div><small class="muted">${state.goals.length} goals — this money is set aside, not free to spend</small></div>
      <div class="budget-row"><div class="budget-top"><span>Free cash (cash − earmarked)</span><span><strong>${money(availableCash(state))}</strong></span></div><small class="muted">Available for new goals or extra debt payments</small></div>
    </article>
    <article class="card">
      ${sectionHead('Debts', 'What the household owes', `${money(totalDebt)} total · scheduled balances`)}
      ${schedule.map((d) => `<div class="budget-row"><div class="budget-top"><span><strong>${esc(d.name)}</strong></span><span><strong>${money(d.remainingNov)}</strong></span></div>${progressBar(d.original - d.remainingNov, d.original)}<small class="muted">${money(d.monthlyPayment)}/month · ${d.monthsLeft} payments left · debt-free ${d.payoff.slice(0, 4)}-${d.payoff.slice(5)} (scheduled)</small></div>`).join('')}
    </article>
  </section>
  <section class="card">
    ${sectionHead('Eleven months', 'Net worth trend', 'Cumulative cash balance minus the debt balance each month — the auto loan falls $320 a month.')}
    ${lineChart(trend.map((t) => ({ label: monthShort(t.month), value: t.netWorth })), { aria: 'Net worth by month', color: '#1e4d3b' })}
    <p class="muted small">Net worth grew from ${money(trend[0].netWorth)} in January to ${money(trend[trend.length - 1].netWorth)} in November.</p>
  </section>
  <section class="card table-card">
    ${sectionHead('Payoff plan', 'Debt payoff schedule', 'Scheduled, not transacted — these payments have not been made yet.')}
    <table class="tx-table"><thead><tr><th>Debt</th><th class="num">Balance</th><th class="num">Monthly payment</th><th class="num">Payments left</th><th>Debt-free (scheduled)</th></tr></thead><tbody>
    ${schedule.map((d) => `<tr><td><strong>${esc(d.name)}</strong><br><small class="muted">${esc(d.note || '')}</small></td><td class="num">${money(d.remainingNov)}</td><td class="num">${money(d.monthlyPayment)}</td><td class="num">${d.monthsLeft}</td><td>${d.payoff.slice(0, 4)}-${d.payoff.slice(5)}</td></tr>`).join('')}
    </tbody></table>
  </section>`;
}

export function reports(state, ui) {
  const m = ui.month;
  const spent = spendingByCategory(state, m);
  const cats = Object.entries(spent).sort((a, b) => b[1] - a[1]);
  const totalSpent = cats.reduce((s, [, v]) => s + v, 0);
  const income11 = MONTHS.map((mo) => monthTotals(state, mo).income);
  const expense11 = MONTHS.map((mo) => monthTotals(state, mo).expense);
  const rates = MONTHS.map((mo) => ({ month: mo, rate: savingsRate(state, mo) }));
  const best = [...rates].sort((a, b) => b.rate - a.rate)[0];
  const worst = [...rates].sort((a, b) => a.rate - b.rate)[0];
  const biggest = cats[0];
  const avgSpend = Math.round(expense11.reduce((s, v) => s + v, 0) / expense11.length);
  const income = monthTotals(state, m).income;

  // Monthly comparison A vs B.
  const a = ui.compareA || CURRENT_MONTH;
  const b = ui.compareB || '2026-10';
  const ta = monthTotals(state, a);
  const tb = monthTotals(state, b);
  const ra = savingsRate(state, a);
  const rb = savingsRate(state, b);
  const topA = Object.entries(spendingByCategory(state, a)).sort((x, y) => y[1] - x[1]).slice(0, 3);
  const topB = Object.entries(spendingByCategory(state, b)).sort((x, y) => y[1] - x[1]).slice(0, 3);
  const cmpRow = (label, va, vb, fmt) => {
    const d = vb ? Math.round(((va - vb) / vb) * 1000) / 10 : 0;
    return `<tr><td>${label}</td><td class="num">${fmt(va)}</td><td class="num">${fmt(vb)}</td><td class="num ${d > 0 ? 'up-text' : d < 0 ? 'down-text' : ''}">${d > 0 ? '+' : ''}${d}%</td></tr>`;
  };

  // Category deep-dive.
  const diveCat = ui.deepDive || 'Groceries';
  const diveTrend = categoryMonthly(state, diveCat);
  const diveMerchants = topMerchantsForCategory(state, diveCat);
  const diveTx = state.transactions
    .filter((t) => t.type === 'expense' && t.category === diveCat && t.date.slice(0, 7) === m)
    .sort((x, y) => (x.date < y.date ? 1 : -1));

  // Top merchants + weekday/weekend.
  const top10 = topMerchants(state, 10);
  const top10Max = Math.max(1, ...top10.map((x) => x.amount));
  const ww = weekdayWeekend(state);
  const wwTotal = ww.weekday + ww.weekend;

  const insights = [];
  if (biggest) insights.push(`Biggest category in ${monthLabel(m)}: ${biggest[0]} at ${money(biggest[1])} — ${pct(biggest[1], totalSpent)}% of all spending. Housing (rent) is fixed, so the flexible lever is ${cats.find(([c]) => c !== 'Housing')?.[0] || 'groceries'}.`);
  if (best) insights.push(`Most frugal month: ${monthLabel(best.month)} with a ${best.rate}% savings rate.`);
  if (worst && worst.month !== best.month) insights.push(`Tightest month: ${monthLabel(worst.month)} with a ${worst.rate}% savings rate.`);
  insights.push(`Average monthly spending over the last 11 months: ${money0(avgSpend)}. ${monthLabel(m)} spending of ${money0(totalSpent)} is ${totalSpent > avgSpend ? 'above' : 'below'} that average.`);
  insights.push(`Income in ${monthLabel(m)} was ${money0(income)} against ${money0(totalSpent)} of spending — a ${savingsRate(state, m)}% savings rate.`);
  if (top10[0]) insights.push(`Most-paid merchant all year: ${top10[0].merchant} at ${money(top10[0].amount)} — ${pct(top10[0].amount, totalsAllTime(state).expense)}% of all spending since January.`);
  insights.push(`Weekday spending (${money0(ww.weekday)}) is ${ww.weekday > ww.weekend ? 'higher' : 'lower'} than weekend spending (${money0(ww.weekend)}) — ${pct(ww.weekend, wwTotal)}% of spending lands on Saturdays and Sundays.`);
  const nwTrend = netWorthTrend(state);
  insights.push(`Net worth rose from ${money(nwTrend[0].netWorth)} in January to ${money(nwTrend[nwTrend.length - 1].netWorth)} in November — ${money(nwTrend[nwTrend.length - 1].netWorth - nwTrend[0].netWorth)} in eleven months.`);

  return `
  <section class="page-head"><div><p class="eyebrow">Eleven months · Jan – Nov 2026 · ${state.transactions.length} transactions</p><h1>Reports</h1>
  <p class="lede">Eleven months of the Marlow household, January – November 2026.</p></div>
  ${monthSelect(m, 'month-switch')}</section>

  <section class="grid-2">
    <article class="card">
      ${sectionHead('Eleven months', 'Income vs spending', 'Green income, gold spending')}
      <p class="muted small"><span class="legend-dot" style="background:#1e4d3b"></span> Income &nbsp; <span class="legend-dot" style="background:#c9a227"></span> Spending</p>
      ${groupedBarChart(MONTHS.map((mo) => monthShort(mo)), income11, expense11)}
    </article>
    <article class="card">
      ${sectionHead('This month', 'Where the money went', monthLabel(m))}
      ${cats.length ? donutChart(cats.map(([label, value]) => ({ label, value, color: CATEGORY_COLORS[label] || '#1e4d3b' }))) : '<p class="muted">No spending this month.</p>'}
      <ul class="legend">${cats.map(([label, value]) => `<li><span class="legend-dot" style="background:${CATEGORY_COLORS[label] || '#1e4d3b'}"></span>${esc(label)} — ${money0(value)} (${pct(value, totalSpent)}%)</li>`).join('')}</ul>
    </article>
  </section>

  <section class="card">
    ${sectionHead('Compare', 'Monthly comparison', 'Pick any two months — the table shows income, spending, savings rate and the top 3 categories for each.')}
    <div class="filters">
      <label>Month A <select data-action="compare-a">${MONTHS.map((mo) => `<option value="${mo}"${mo === a ? ' selected' : ''}>${monthLabel(mo)}</option>`).join('')}</select></label>
      <label>Month B <select data-action="compare-b">${MONTHS.map((mo) => `<option value="${mo}"${mo === b ? ' selected' : ''}>${monthLabel(mo)}</option>`).join('')}</select></label>
    </div>
    <div class="table-card"><table class="tx-table compare-table"><thead><tr><th></th><th class="num">${monthLabel(a)}</th><th class="num">${monthLabel(b)}</th><th class="num">Δ (A vs B)</th></tr></thead><tbody>
      ${cmpRow('Income', ta.income, tb.income, money)}
      ${cmpRow('Spending', ta.expense, tb.expense, money)}
      ${cmpRow('Left over', ta.balance, tb.balance, money)}
      <tr><td>Savings rate</td><td class="num">${ra}%</td><td class="num">${rb}%</td><td class="num">${ra - rb > 0 ? '+' : ''}${Math.round((ra - rb) * 10) / 10} pts</td></tr>
      <tr><td>Top category</td><td class="num">${topA[0] ? `${esc(topA[0][0])} ${money0(topA[0][1])}` : '—'}</td><td class="num">${topB[0] ? `${esc(topB[0][0])} ${money0(topB[0][1])}` : '—'}</td><td class="num">—</td></tr>
      <tr><td>2nd category</td><td class="num">${topA[1] ? `${esc(topA[1][0])} ${money0(topA[1][1])}` : '—'}</td><td class="num">${topB[1] ? `${esc(topB[1][0])} ${money0(topB[1][1])}` : '—'}</td><td class="num">—</td></tr>
      <tr><td>3rd category</td><td class="num">${topA[2] ? `${esc(topA[2][0])} ${money0(topA[2][1])}` : '—'}</td><td class="num">${topB[2] ? `${esc(topB[2][0])} ${money0(topB[2][1])}` : '—'}</td><td class="num">—</td></tr>
    </tbody></table></div>
  </section>

  <section class="grid-2">
    <article class="card">
      ${sectionHead('Deep-dive', 'Category deep-dive', 'Monthly trend, top merchants and this month’s transactions for one category.')}
      <label class="month-switch">Category <select data-action="deep-dive" aria-label="Choose category">${EXPENSE_CATEGORIES.map((c) => `<option${c === diveCat ? ' selected' : ''}>${c}</option>`).join('')}</select></label>
      ${barChart(diveTrend.map((d) => ({ label: monthShort(d.month), value: d.amount, color: CATEGORY_COLORS[diveCat] || '#1e4d3b' })))}
      <p class="muted small">Top merchants in ${esc(diveCat)} (all-time): ${diveMerchants.map((x) => `${esc(x.merchant)} ${money0(x.amount)}`).join(' · ') || '—'}</p>
      <p class="muted small">${diveTx.length} ${esc(diveCat)} transaction${diveTx.length === 1 ? '' : 's'} in ${monthLabel(m)} — ${money0(diveTx.reduce((s, t) => s + t.amount, 0))} total.</p>
    </article>
    <article class="card">
      ${sectionHead('Eleven months', 'Savings rate trend', 'Saved ÷ income, month by month')}
      ${lineChart(rates.map((r) => ({ label: monthShort(r.month), value: r.rate })), { aria: 'Savings rate by month', color: '#c9a227', format: (v) => `${v}%` })}
      <p class="muted small">Best: ${monthLabel(best.month)} ${best.rate}% · Tightest: ${monthLabel(worst.month)} ${worst.rate}%</p>
    </article>
  </section>

  <section class="grid-2">
    <article class="card">
      ${sectionHead('All-time', 'Top merchants', 'By total spending, January – November 2026')}
      <ul class="merchant-bars">${top10.map((x) => `<li><span class="merchant-name">${esc(x.merchant)}</span><span class="merchant-bar"><span style="width:${Math.round((x.amount / top10Max) * 100)}%"></span></span><span class="merchant-amt">${money0(x.amount)}</span></li>`).join('')}</ul>
    </article>
    <article class="card">
      ${sectionHead('Habits', 'Weekday vs weekend', 'All spending since January, split by the day it happened')}
      <div class="stat-grid two" style="margin-bottom:0.75rem">
        <div class="stat"><span class="stat-label">Weekdays</span><span class="stat-value" style="font-size:1.5rem">${money(ww.weekday)}</span><span class="stat-sub">${pct(ww.weekday, wwTotal)}% of spending</span></div>
        <div class="stat"><span class="stat-label">Weekends</span><span class="stat-value" style="font-size:1.5rem">${money(ww.weekend)}</span><span class="stat-sub">${pct(ww.weekend, wwTotal)}% of spending</span></div>
      </div>
      <div class="bar" style="height:14px"><span class="ok" style="width:${pct(ww.weekday, wwTotal)}%"></span></div>
      <p class="muted small">Green = weekday share. Weekend spending is ${money(ww.weekend)} of ${money(wwTotal)} total.</p>
    </article>
  </section>

  <section class="card">
    ${sectionHead('Insights', 'What the numbers say', `${insights.length} findings, computed from the same transactions`)}
    <ul class="insights">${insights.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
    <div class="table-card"><table class="tx-table"><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Spending</th><th class="num">Saved</th><th class="num">Savings rate</th></tr></thead><tbody>
    ${MONTHS.map((mo) => { const t = monthTotals(state, mo); return `<tr><td>${monthLabel(mo)}</td><td class="num">${money(t.income)}</td><td class="num">${money(t.expense)}</td><td class="num">${money(t.balance)}</td><td class="num">${savingsRate(state, mo)}%</td></tr>`; }).join('')}
    </tbody></table></div>
  </section>`;
}

export function notFound() {
  return `<section class="card"><h1>Page not found</h1><p class="muted">That page does not exist. <a href="#/">Back to the dashboard</a>.</p></section>`;
}
