export const OVERLAY_PRESETS = [
  { id: "force-field", name: "FORCE FIELD", theme: "animated", accent: "#2563eb" },
  { id: "blue-flare", name: "BLUE FLARE", theme: "animated", accent: "#0284c7" },
  { id: "red-flare", name: "RED FLARE", theme: "animated", accent: "#dc2626" },
  { id: "brave", name: "BRAVE", theme: "static", accent: "#18181b" }
];

export function renderOverlayPresets(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = OVERLAY_PRESETS.map(
    (p) => `
      <div class="ov-card ${p.theme === "animated" ? "ov-anim" : ""}">
        <div class="ov-thumb" style="background:${p.accent}">${p.name}</div>
        <div class="ov-meta"><strong>${p.name}</strong><span>${p.theme}</span></div>
      </div>
    `
  ).join("");
}
