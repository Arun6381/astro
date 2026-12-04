import { adminDenied } from '../../lib/auth.js';

export const dynamic = 'force-dynamic';

const page = [
  "<!doctype html><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Bookings</title>",
  "<style>body{font:15px system-ui;margin:16px}.w{overflow-x:auto}table{border-collapse:collapse}td,th{border:1px solid #ccc;padding:6px 10px;text-align:left}.cancelled{color:#999;text-decoration:line-through}</style>",
  "<h1>Upcoming bookings</h1><div class=\"w\"><table id=\"t\"></table></div>",
  "<script>",
  "const cols = ['date','time','name','mobile','email','address','dob','service','ref','notify','status'];",
  "async function load() {",
  "  const rows = await (await fetch('/api/admin/bookings')).json();",
  "  const t = document.getElementById('t'); t.replaceChildren();",
  "  const head = t.insertRow(); [...cols, ''].forEach(c => head.appendChild(document.createElement('th')).textContent = c);",
  "  rows.forEach(r => {",
  "    const tr = t.insertRow(); tr.className = r.status;",
  "    cols.forEach(c => tr.insertCell().textContent = typeof r[c] === 'object' && r[c] ? JSON.stringify(r[c]) : r[c] || '');",
  "    const cell = tr.insertCell();",
  "    if (r.status === 'confirmed') {",
  "      const b = cell.appendChild(document.createElement('button')); b.textContent = 'Cancel';",
  "      b.onclick = async () => {",
  "        if (!confirm('Cancel this booking and free the slot? The customer is not messaged automatically.')) return;",
  "        await fetch(`/api/admin/bookings/${r.id}/cancel`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });",
  "        load();",
  "      };",
  "    }",
  "  });",
  "}",
  "load();",
  "</script>",
  ""
].join('\n');

export async function GET(request) {
  return (await adminDenied(request)) || new Response(page, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
}
