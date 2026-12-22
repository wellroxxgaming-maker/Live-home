(async function initOwnerGate() {
  // Static GitHub Pages-ൽ യഥാർത്ഥ സുരക്ഷയ്ക്ക് ഒരു ചെറിയ Cloudflare Worker / API endpoint
  // വഴി verified token ചെക്ക് ചെയ്യുകയാണ് നല്ലത്.
  const ownerSlot = document.getElementById('ownerDrawerSlot');
  const ownerMount = document.getElementById('ownerPanelMount');
  if (!ownerSlot || !ownerMount) return;

  const sessionToken = sessionStorage.getItem('ssh_owner_verified_token');
  if (!sessionToken) return; // സാധാരണ യൂസർമാർക്ക് ഇവിടെ നിന്ന് തിരിച്ചു പോകും (DOM-ൽ ഒന്നും വരില്ല)

  const header = document.createElement('div');
  header.className = 'muted';
  header.style.cssText = 'font-size:0.75rem; margin-top:12px;';
  header.textContent = 'OWNER CONTROLS';

  const btn = document.createElement('button');
  btn.className = 'nav-item';
  btn.textContent = '🛡️ Owner Admin Panel';
  btn.addEventListener('click', () => {
    ownerMount.innerHTML = `
      <section class="section active" id="sec-owner">
        <div class="card">
          <h2>🛡️ Owner Admin Panel</h2>
          <p>Only mounted when owner session is verified. Manage feature flags, monetization advisor mode, and repo modules here.</p>
          <div class="row">
            <button class="btn" onclick="location.reload()">Reload Manifest Modules</button>
            <button class="btn-danger" onclick="sessionStorage.removeItem('ssh_owner_verified_token'); location.reload();">Lock Owner Mode</button>
          </div>
        </div>
      </section>
    `;
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    document.getElementById('sec-owner').classList.add('active');
    document.getElementById('sideDrawer').classList.remove('open');
    document.getElementById('drawerBackdrop').classList.remove('open');
  });

  ownerSlot.appendChild(header);
  ownerSlot.appendChild(btn);
})();
