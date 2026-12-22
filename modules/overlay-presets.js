export async function mount(container, ctx) {
  container.innerHTML = `
    <div class="card">
      <h2>🎞️ Starting & Ending Screen Presets</h2>
      <p>Filter Starting (1–75) or Ending (76–150) presets, edit text, and copy the Browser Source URL.</p>
      <div class="grid-2">
        <div>
          <label for="presetFilter">Scene Type</label>
          <select id="presetFilter">
            <option value="all">All (150)</option>
            <option value="starting">Starting Screens</option>
            <option value="ending">Ending Screens</option>
          </select>
        </div>
        <div>
          <label for="presetSearch">Search Preset</label>
          <input id="presetSearch" type="text" placeholder="e.g. Neon, Drift, #42" />
        </div>
      </div>
      <div id="presetGrid" style="display:grid; grid-template-columns:repeat(auto-fill,minmax(210px,1fr)); gap:10px; margin-top:6px;"></div>
    </div>
  `;

  let presets = [];
  try {
    const res = await fetch('overlays/presets.json', { cache: 'no-store' });
    if (res.ok) presets = await res.json();
  } catch {}

  if (!presets.length) {
    const styles = ['Amber Pulse', 'Dark Grid', 'Retro CRT', 'Speed Lines', 'Minimal Glass'];
    for (let i = 1; i <= 150; i++) {
      const type = i <= 75 ? 'starting' : 'ending';
      const style = styles[i % styles.length];
      const base = location.href.replace(/\/[^/]*$/, '/');
      presets.push({
        id: i,
        type,
        title: `${type === 'starting' ? 'Starting' : 'Ending'} #${i} — ${style}`,
        url: `${base}overlay-player.html?preset=${i}&type=${type}`
      });
    }
  }

  const grid = container.querySelector('#presetGrid');
  const filterEl = container.querySelector('#presetFilter');
  const searchEl = container.querySelector('#presetSearch');

  function render() {
    const typeVal = filterEl.value;
    const q = searchEl.value.trim().toLowerCase();
    const list = presets.filter(p =>
      (typeVal === 'all' || p.type === typeVal) &&
      (!q || p.title.toLowerCase().includes(q) || String(p.id).includes(q))
    ).slice(0, 36); // Mobile performance-നായി ആദ്യം 36 എണ്ണം കാണിക്കുന്നു

    grid.innerHTML = list.map(p => `
      <div class="music-item" style="flex-direction:column; align-items:flex-start;">
        <strong style="font-size:0.84rem;">${p.title}</strong>
        <span class="muted" style="font-size:0.72rem; word-break:break-all;">${p.url}</span>
        <div class="row" style="margin-top:6px; width:100%;">
          <button class="btn" data-copy="${p.url}">Copy URL</button>
          <button class="btn-secondary" data-apply="${p.id}">Use</button>
        </div>
      </div>
    `).join('') || `<p class="muted">No matching presets.</p>`;
  }

  grid.addEventListener('click', async (e) => {
    if (e.target.dataset.copy) {
      try {
        await navigator.clipboard.writeText(e.target.dataset.copy);
        e.target.textContent = 'Copied!';
        setTimeout(() => (e.target.textContent = 'Copy URL'), 1200);
      } catch {
        prompt('Copy URL:', e.target.dataset.copy);
      }
    }
    if (e.target.dataset.apply) {
      localStorage.setItem('ssh_active_preset', e.target.dataset.apply);
      ctx?.notify?.(`Applied preset #${e.target.dataset.apply} to Overlay Stack`);
    }
  });

  filterEl.addEventListener('change', render);
  searchEl.addEventListener('input', render);
  render();
}
