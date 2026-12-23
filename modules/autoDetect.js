export const MODULE_RULES = [
  { group: "overlays", section: "animated", test: /(anim|flare|force|wave|motion|scene|hud|alert)/i },
  { group: "overlays", section: "static", test: /(overlay|widget|frame|border|obs)/i },
  { group: "chatbot", section: "commands", test: /(bot|chat|cmd|command|spam|quote|timer|counter)/i },
  { group: "revenue", section: "tips", test: /(tip|rev|merch|pay|stripe|donor)/i }
];

export function autoDetectModule(name, explicitGroup = "auto", explicitSection = "auto") {
  const text = String(name || "").trim();
  let group = explicitGroup;
  let section = explicitSection;

  if (group === "auto") {
    const hit = MODULE_RULES.find((r) => r.test.test(text));
    group = hit ? hit.group : "other";
    if (section === "auto") section = hit ? hit.section : "custom";
  } else if (section === "auto") {
    section = group === "overlays" ? "animated" : "custom";
  }

  return { group, section };
}

export function mountAutoModules(modules, { onSelect, onRemove }) {
  const slots = {
    overlays: document.getElementById("nav-dyn-overlays"),
    chatbot: document.getElementById("nav-dyn-chatbot"),
    revenue: document.getElementById("nav-dyn-revenue"),
    other: document.getElementById("nav-dyn-other")
  };
  Object.values(slots).forEach((el) => { if (el) el.innerHTML = ""; });

  const animatedGrid = document.getElementById("gallery-animated-grid");
  const staticGrid = document.getElementById("gallery-static-grid");
  if (animatedGrid) animatedGrid.innerHTML = "";
  if (staticGrid) staticGrid.innerHTML = "";

  const main = document.getElementById("views-container");
  document.querySelectorAll(".dyn-module-view").forEach((el) => el.remove());

  for (const mod of modules) {
    const targetSlot = slots[mod.group] || slots.other;
    if (targetSlot) {
      const btn = document.createElement("button");
      btn.className = "nav-btn nav-sub";
      btn.innerHTML = `<span>${mod.icon} ${mod.name}</span><span class="pill">${mod.section}</span>`;
      btn.addEventListener("click", () => onSelect(mod.id));
      targetSlot.appendChild(btn);
    }

    if (mod.group === "overlays") {
      const card = document.createElement("div");
      card.className = mod.section === "animated" ? "ov-card ov-anim" : "ov-card";
      card.innerHTML = `<div class="ov-thumb">${mod.icon} ${mod.name}</div><div class="ov-meta"><strong>${mod.name}</strong><span class="muted">${mod.section}</span></div>`;
      card.addEventListener("click", () => onSelect(mod.id));
      if (mod.section === "animated" && animatedGrid) animatedGrid.appendChild(card);
      else if (staticGrid) staticGrid.appendChild(card);
    }

    if (main) {
      const sec = document.createElement("section");
      sec.id = `view-${mod.id}`;
      sec.className = "view dyn-module-view";
      sec.innerHTML = `
        <div class="card stack">
          <div class="row-between">
            <strong>${mod.icon} ${mod.name}</strong>
            <button class="btn btn-sm" data-remove="${mod.id}">Delete</button>
          </div>
          <div class="muted">Auto-detected: ${mod.group} / ${mod.section}</div>
          <pre class="code-box">${mod.code || "Module ready."}</pre>
        </div>
      `;
      sec.querySelector("[data-remove]")?.addEventListener("click", () => onRemove(mod.id));
      main.appendChild(sec);
    }
  }
}
