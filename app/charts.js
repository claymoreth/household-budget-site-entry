// Hand-drawn SVG charts — no libraries, no network.
import { money0, esc } from './format.js';

export function barChart(items, opts = {}) {
  // items: [{label, value, color}]
  const width = opts.width || 560;
  const height = opts.height || 260;
  const max = Math.max(1, ...items.map((i) => i.value));
  const barW = Math.floor((width - 20) / items.length);
  const bw = Math.min(44, barW - 14);
  let bars = '';
  items.forEach((it, i) => {
    const h = Math.max(2, Math.round((it.value / max) * (height - 70)));
    const x = 10 + i * barW + (barW - bw) / 2;
    const y = height - 44 - h;
    bars += `<rect x="${x}" y="${y}" width="${bw}" height="${h}" rx="4" fill="${it.color || '#1e4d3b'}">`
      + `<title>${esc(it.label)}: ${money0(it.value)}</title></rect>`
      + `<text x="${x + bw / 2}" y="${y - 6}" text-anchor="middle" font-size="11" fill="#1c1a17">${money0(it.value)}</text>`
      + `<text x="${x + bw / 2}" y="${height - 28}" text-anchor="middle" font-size="11" fill="#6b655c">${esc(it.label)}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Bar chart of spending by category" style="display:block">${bars}`
    + `<line x1="0" y1="${height - 44}" x2="${width}" y2="${height - 44}" stroke="#e3ddd0" stroke-width="1"/></svg>`;
}

export function groupedBarChart(months, income, expense, opts = {}) {
  // months: ['Jun',...], income/expense: parallel arrays of numbers.
  const width = opts.width || 560;
  const height = opts.height || 260;
  const max = Math.max(1, ...income, ...expense);
  const groupW = Math.floor((width - 20) / months.length);
  const bw = Math.min(26, (groupW - 20) / 2);
  let out = '';
  months.forEach((label, i) => {
    const cx = 10 + i * groupW + groupW / 2;
    const hi = Math.max(2, Math.round((income[i] / max) * (height - 70)));
    const he = Math.max(2, Math.round((expense[i] / max) * (height - 70)));
    out += `<rect x="${cx - bw - 3}" y="${height - 44 - hi}" width="${bw}" height="${hi}" rx="3" fill="#1e4d3b"><title>${esc(label)} income: ${money0(income[i])}</title></rect>`
      + `<rect x="${cx + 3}" y="${height - 44 - he}" width="${bw}" height="${he}" rx="3" fill="#c9a227"><title>${esc(label)} spending: ${money0(expense[i])}</title></rect>`
      + `<text x="${cx}" y="${height - 28}" text-anchor="middle" font-size="11" fill="#6b655c">${esc(label)}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Income versus spending by month" style="display:block">${out}`
    + `<line x1="0" y1="${height - 44}" x2="${width}" y2="${height - 44}" stroke="#e3ddd0" stroke-width="1"/></svg>`;
}

export function lineChart(items, opts = {}) {
  // items: [{label, value}] — a single line with dots and value labels.
  const width = opts.width || 560;
  const height = opts.height || 240;
  const values = items.map((i) => i.value);
  const min = opts.min !== undefined ? opts.min : Math.min(0, ...values);
  const max = Math.max(1, ...values);
  const span = Math.max(1, max - min);
  const padL = 8, padR = 8, top = 26, base = height - 34;
  const x = (i) => padL + (i * (width - padL - padR)) / Math.max(1, items.length - 1);
  const y = (v) => top + (1 - (v - min) / span) * (base - top);
  const fmt = opts.format || money0;
  const color = opts.color || '#1e4d3b';
  let pts = '';
  let dots = '';
  items.forEach((it, i) => {
    pts += `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(it.value).toFixed(1)} `;
    dots += `<circle cx="${x(i)}" cy="${y(it.value)}" r="4" fill="${color}"><title>${esc(it.label)}: ${fmt(it.value)}</title></circle>`
      + `<text x="${x(i)}" y="${y(it.value) - 9}" text-anchor="middle" font-size="10" fill="#1c1a17">${fmt(it.value)}</text>`
      + `<text x="${x(i)}" y="${height - 16}" text-anchor="middle" font-size="11" fill="#6b655c">${esc(it.label)}</text>`;
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${esc(opts.aria || 'Line chart')}" style="display:block">`
    + `<line x1="0" y1="${base}" x2="${width}" y2="${base}" stroke="#e3ddd0" stroke-width="1"/>`
    + `<path d="${pts}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${dots}</svg>`;
}

export function donutChart(items, opts = {}) {
  // items: [{label, value, color}] — slices with a centre total.
  const size = opts.size || 240;
  const total = items.reduce((s, i) => s + i.value, 0);
  const cx = size / 2, cy = size / 2, r = size / 2 - 14, stroke = 34;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  let slices = '';
  for (const it of items) {
    if (total <= 0 || it.value <= 0) continue;
    const frac = it.value / total;
    const len = Math.max(0, frac * circ - 2);
    slices += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${it.color}" stroke-width="${stroke}" `
      + `stroke-dasharray="${len.toFixed(1)} ${(circ - len).toFixed(1)}" stroke-dashoffset="${(-offset).toFixed(1)}">`
      + `<title>${esc(it.label)}: ${money0(it.value)}</title></circle>`;
    offset += frac * circ;
  }
  const inner = total > 0
    ? `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="22" font-weight="700" fill="#1c1a17" font-family="Georgia, 'Times New Roman', serif">${money0(total)}</text>`
      + `<text x="${cx}" y="${cy + 18}" text-anchor="middle" font-size="11" fill="#6b655c">spent this month</text>`
    : `<text x="${cx}" y="${cy}" text-anchor="middle" font-size="13" fill="#6b655c">No spending yet</text>`;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Spending breakdown donut chart" style="display:block;margin:0 auto"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#efe9dc" stroke-width="${stroke}"/>${slices}${inner}</svg>`;
}
