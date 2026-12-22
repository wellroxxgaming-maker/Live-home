export function mount(container) {
  container.innerHTML = `
    <style>
      @keyframes popBounce {
        0% { transform: translateY(28px) scale(0.75); opacity: 0; }
        60% { transform: translateY(-8px) scale(1.05); opacity: 1; }
        100% { transform: translateY(0) scale(1); opacity: 1; }
      }
      .bounce-badge {
        display: inline-flex; align-items: center; gap: 10px;
        padding: 12px 18px; border-radius: 999px;
        background: linear-gradient(135deg, #f5b301, #ff5722);
        color: #111; font-weight: 800; animation: popBounce 0.55s ease both;
      }
    </style>
    <div class="card">
      <h2>📲 Social Bounce & Sub Alerts</h2>
      <p>Trigger pop-up/bounce alerts for Instagram follows or new subscribers.</p>
      <div class="grid-2">
        <div>
          <label for="alertHandle">Handle / Name</label>
          <input id="alertHandle" type="text" value="@georgu_nex" />
        </div>
        <div>
          <label for="alertAnim">Animation Style</label>
          <select id="alertAnim">
            <option value="bounce">Pop & Bounce</option>
            <option value="slide">Slide Up</option>
          </select>
        </div>
      </div>
      <div class="row">
        <button class="btn" id="triggerIgBtn">Test Follow on Instagram</button>
        <button class="btn-secondary" id="triggerSubBtn">Test Subscriber Alert</button>
      </div>
      <div id="alertStage" style="min-height:76px; display:grid; place-items:center; background:var(--bg); border:1px dashed var(--border); border-radius:12px;">
        <span class="muted">Alert preview stage</span>
      </div>
    </div>
  `;

  const stage = container.querySelector('#alertStage');
  const showAlert = (prefix, colorBg) => {
    const handle = container.querySelector('#alertHandle').value.trim() || 'Viewer';
    stage.innerHTML = '';
    const el = document.createElement('div');
    el.className = 'bounce-badge';
    if (colorBg) el.style.background = colorBg;
    el.textContent = `${prefix} ${handle}`;
    stage.appendChild(el);
  };

  container.querySelector('#triggerIgBtn').addEventListener('click', () =>
    showAlert('Follow on Instagram •', 'linear-gradient(135deg, #f58529, #dd2a7b)')
  );
  container.querySelector('#triggerSubBtn').addEventListener('click', () =>
    showAlert('NEW SUBSCRIBER •', 'linear-gradient(135deg, #f5b301, #22c55e)')
  );
}
