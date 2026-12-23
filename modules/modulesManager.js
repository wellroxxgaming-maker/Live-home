import { autoDetectModule, mountAutoModules } from "./autoDetect.js";

const STORAGE_KEY = "chh_modules_v1";

export class ModulesManager {
  constructor({ onSelectView, onToast } = {}) {
    this.onSelectView = onSelectView || (() => {});
    this.onToast = onToast || (() => {});
    this.modules = this.load();
  }

  load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.modules));
  }

  add({ name, icon = "🧩", group = "auto", section = "auto", code = "" }) {
    const cleanName = String(name || "").trim();
    if (!cleanName) {
      this.onToast("Enter a module name");
      return null;
    }

    const detected = autoDetectModule(cleanName, group, section);
    const item = {
      id: `mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      icon: String(icon || "🧩").trim(),
      group: detected.group,
      section: detected.section,
      code: String(code || ""),
      enabled: true,
      createdAt: new Date().toISOString()
    };

    this.modules.push(item);
    this.save();
    this.render();
    this.onToast(`Added ${item.icon} ${item.name} → ${item.group}/${item.section}`);
    return item;
  }

  toggle(id) {
    this.modules = this.modules.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m));
    this.save();
    this.render();
  }

  remove(id) {
    this.modules = this.modules.filter((m) => m.id !== id);
    this.save();
    this.render();
    this.onSelectView("bot-modules");
    this.onToast("Module removed");
  }

  exportJson() {
    const blob = new Blob([JSON.stringify(this.modules, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "creator-home-hub-modules.json";
    a.click();
    URL.revokeObjectURL(url);
    this.onToast("Exported modules JSON");
  }

  importJson(file, callback) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || "[]"));
        if (!Array.isArray(parsed)) throw new Error("Invalid format");
        this.modules = parsed;
        this.save();
        this.render();
        this.onToast(`Imported ${parsed.length} modules`);
        callback?.(null, parsed);
      } catch (err) {
        this.onToast("Invalid JSON file");
        callback?.(err);
      }
    };
    reader.readAsText(file);
  }

  render() {
    mountAutoModules(this.modules, {
      onSelect: (id) => this.onSelectView(id),
      onRemove: (id) => this.remove(id)
    });

    const listEl = document.getElementById("modules-list");
    if (!listEl) return;

    if (!this.modules.length) {
      listEl.innerHTML = `<div class="muted">No modules added yet. Add an overlay or chatbot module above.</div>`;
      return;
    }

    listEl.innerHTML = this.modules
      .map(
        (m) => `
        <div class="scope-row">
          <div>
            <strong>${m.icon} ${m.name}</strong>
            <span class="muted">(${m.group} / ${m.section})</span>
          </div>
          <div class="row">
            <button class="btn btn-sm" data-open="${m.id}">Open</button>
            <button class="btn btn-sm" data-toggle="${m.id}">${m.enabled ? "ON" : "OFF"}</button>
            <button class="btn btn-sm" data-del="${m.id}">Delete</button>
          </div>
        </div>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-open]").forEach((btn) =>
      btn.addEventListener("click", () => this.onSelectView(btn.dataset.open))
    );
    listEl.querySelectorAll("[data-toggle]").forEach((btn) =>
      btn.addEventListener("click", () => this.toggle(btn.dataset.toggle))
    );
    listEl.querySelectorAll("[data-del]").forEach((btn) =>
      btn.addEventListener("click", () => this.remove(btn.dataset.del))
    );
  }
}
.
