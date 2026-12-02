// Standalone Windsor.ai analytics page. Talks only to the same-origin
// /api/windsor/* proxy, which holds the API key server-side.
const WANTED = ["instagram", "tiktok", "tiktok_organic", "youtube", "youtube_public"];

const statusEl = document.getElementById("windsor-status");
const connEl = document.getElementById("windsor-connectors");
const resultEl = document.getElementById("windsor-result");
const form = document.getElementById("windsor-form");
const connSel = document.getElementById("w-connector");

function status(html, ok) {
  statusEl.innerHTML = `<h3>Статус подключения</h3><p class="${ok ? "ok" : "err"}">${html}</p>`;
}

async function getJSON(url, opts) {
  const r = await fetch(url, opts);
  let body = null;
  try { body = await r.json(); } catch (e) { body = { error: await r.text().catch(() => "") }; }
  return { ok: r.ok, status: r.status, body };
}

async function loadConnectors() {
  status("Проверка подключения к Windsor.ai…", false);
  const r = await getJSON("/api/windsor/connectors");
  if (r.status === 401) {
    status("Ключ Windsor API не задан. Добавьте <code>WINDOR_API_KEY</code> в секреты приложения.", false);
    return;
  }
  if (!r.ok) {
    status(`Windsor ответил ошибкой (${r.status}): ${r.body?.error || ""} ${r.body?.detail || ""}`, false);
    return;
  }
  status("Подключение к Windsor.ai работает ✅", true);

  const data = r.body?.data || r.body || [];
  const list = Array.isArray(data) ? data : [];
  const connected = list.filter((c) => c.connected || c.accounts?.length);
  connSel.innerHTML = "";
  if (!connected.length) {
    connEl.innerHTML = "<h3>Подключённые источники</h3><p class='err'>Нет подключённых источников. Подключите Instagram/TikTok/YouTube в личном кабинете Windsor.ai.</p>";
    return;
  }
  const rows = connected.map((c) => {
    const id = c.connector || c.id || c.name;
    const acc = c.accounts?.length || 0;
    const hit = WANTED.includes(id) ? "★" : "";
    return `<tr><td>${hit} <code>${id}</code></td><td>${c.name || id}</td><td>${acc}</td><td>${(c.writes || []).length}</td></tr>`;
  }).join("");
  connEl.innerHTML = `<h3>Подключённые источники</h3><table class="tbl"><thead><tr><th>id</th><th>Название</th><th>Аккаунтов</th><th>Действий</th></tr></thead><tbody>${rows}</tbody></table>`;
  connected.forEach((c) => {
    const id = c.connector || c.id || c.name;
    const o = document.createElement("option");
    o.value = id; o.textContent = `${c.name || id} (${id})`;
    connSel.appendChild(o);
  });
  const wanted = connected.find((c) => WANTED.includes(c.connector || c.id));
  if (wanted) { connSel.value = wanted.connector || wanted.id; }
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  resultEl.innerHTML = "<p class='hint'>Запрос…</p>";
  const params = new URLSearchParams();
  params.set("connector", connSel.value);
  params.set("fields", document.getElementById("w-fields").value.trim());
  const df = document.getElementById("w-from").value;
  const dt = document.getElementById("w-to").value;
  if (df) params.set("date_from", df);
  if (dt) params.set("date_to", dt);
  const r = await getJSON("/api/windsor/data?" + params);
  if (!r.ok) {
    resultEl.innerHTML = `<p class='err'>Ошибка (${r.status}): ${r.body?.error || ""} ${r.body?.detail || ""}</p>`;
    return;
  }
  const res = r.body;
  if (res.status === "pending") {
    resultEl.innerHTML = `<p class='hint'>Запрос ещё выполняется (job ${res.job_id || ""}). Повторите запрос через ${res.poll_after_seconds || 30}s.</p>`;
    return;
  }
  const rows = Array.isArray(res.data) ? res.data : [];
  if (!rows.length) { resultEl.innerHTML = "<p class='hint'>Нет данных по заданным полям/датам.</p>"; return; }
  const cols = Object.keys(rows[0]);
  const head = cols.map((c) => `<th>${c}</th>`).join("");
  const body = rows.map((row) => `<tr>${cols.map((c) => `<td>${row[c] ?? ""}</td>`).join("")}</tr>`).join("");
  resultEl.innerHTML = `<p class='hint'>Строк: ${rows.length}${res.total_rows != null ? " / всего " + res.total_rows : ""}</p><div class="table-wrap"><table class="tbl"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
  if (res.note) resultEl.innerHTML += `<p class='hint'>${res.note}</p>`;
});

loadConnectors();
