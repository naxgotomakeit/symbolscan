// The URL takes precedence so shared links always open in the requested language.
const url = new URL(location.href);
let preference;
try {
  preference = localStorage.getItem("symbolscan-language");
} catch {}
let lang =
  [url.searchParams.get("lang"), preference].find(
    (v) => v === "zh" || v === "en",
  ) || (navigator.language.startsWith("zh") ? "zh" : "en");
export const tr = (en, zh) => (lang === "zh" ? zh : en);
const toggle = document.getElementById("language");
const labels = [...document.querySelectorAll("[data-zh]")].map((el) => {
  const attr = el.hasAttribute("aria-label")
    ? "aria-label"
    : el.tagName === "META"
      ? "content"
      : null;
  return { el, attr, en: attr ? el.getAttribute(attr) : el.textContent };
});
function update() {
  document.documentElement.lang = tr("en", "zh-CN");
  toggle.textContent = tr("中文", "English");
  toggle.lang = tr("zh-CN", "en");
  for (const { el, attr, en } of labels) {
    const value = tr(en, el.dataset.zh);
    if (attr) el.setAttribute(attr, value);
    else el.textContent = value;
  }
  for (const a of document.querySelectorAll("a[data-local]")) {
    const dest = new URL(a.href);
    dest.searchParams.set("lang", lang);
    a.href = dest.href;
  }
}
toggle.onclick = () => {
  lang = tr("zh", "en");
  try {
    localStorage.setItem("symbolscan-language", lang);
  } catch {}
  url.searchParams.set("lang", lang);
  history.replaceState(null, "", url);
  update();
  document.dispatchEvent(new Event("localechange"));
};
update();
