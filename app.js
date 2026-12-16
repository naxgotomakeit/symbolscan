import * as pdfjs from "./vendor/pdf.min.mjs";
import { example } from "./demo.js";
pdfjs.GlobalWorkerOptions.workerSrc = "./vendor/pdf.worker.min.mjs";
const $ = (id) => document.getElementById(id),
  plan = $("plan"),
  overlay = $("overlay"),
  desk = $("desk");
const colors = [
  "#1261ed",
  "#dc4b14",
  "#00846e",
  "#882ed3",
  "#bc196a",
  "#416b03",
];
let doc,
  page = 1,
  templates = [],
  results = null,
  zoom = 1,
  start,
  busy = false,
  sample = false;
const tell = (text) => ($("state").textContent = text);
const accepted = () => results?.filter((r) => !r.skip) || [];
const tracker = (event) => {
  if (
    location.hostname !== "naxgotomakeit.github.io" ||
    navigator.doNotTrack === "1" ||
    navigator.globalPrivacyControl
  )
    return;
  fetch("https://abacus.jasoncameron.dev/hit/nax-symbolscan-v1/" + event, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    keepalive: true,
  }).catch(() => {});
};
tracker("web");
async function run(action) {
  if (busy) return;
  busy = true;
  start = null;
  document.body.classList.add("busy");
  document.querySelectorAll("button,input").forEach((b) => (b.disabled = true));
  try {
    await action();
  } catch (e) {
    tell(e.message || "Could not process this drawing. Try an unlocked PDF.");
  } finally {
    busy = false;
    document.body.classList.remove("busy");
    document
      .querySelectorAll("button,input")
      .forEach((b) => (b.disabled = false));
    sync();
  }
}
async function render(n) {
  const p = await doc.getPage(n),
    base = p.getViewport({ scale: 1 });
  const viewport = p.getViewport({
    scale: Math.min(2, 3200 / Math.max(base.width, base.height)),
  });
  const c = document.createElement("canvas");
  c.width = Math.ceil(viewport.width);
  c.height = Math.ceil(viewport.height);
  await p.render({ canvasContext: c.getContext("2d"), viewport }).promise;
  p.cleanup();
  return c;
}
function fit() {
  const pad = parseFloat(getComputedStyle(desk).padding) * 2;
  $("paper").style.width =
    Math.floor(
      Math.min(
        desk.clientWidth - pad,
        ((desk.clientHeight - pad) * plan.width) / plan.height,
      ) * zoom,
    ) + "px";
  $("zoom").textContent = Math.round(100 * zoom) + "%";
}
new ResizeObserver(fit).observe(desk);
async function show(n) {
  const c = await render(n);
  page = n;
  plan.width = overlay.width = c.width;
  plan.height = overlay.height = c.height;
  plan.getContext("2d").drawImage(c, 0, 0);
  fit();
  paint();
  $("page").textContent = n + " / " + doc.numPages;
}
function paint() {
  const ctx = overlay.getContext("2d");
  ctx.clearRect(0, 0, overlay.width, overlay.height);
  for (const r of results || [])
    if (r.page === page) {
      ctx.strokeStyle = r.skip ? "#777" : colors[r.id];
      ctx.lineWidth = 3;
      ctx.setLineDash(r.skip ? [6, 4] : []);
      ctx.fillStyle = ctx.strokeStyle + "20";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
  ctx.setLineDash([]);
}
function binary(c, x = 0, y = 0, w = c.width, h = c.height) {
  const pixels = c.getContext("2d").getImageData(x, y, w, h).data,
    bits = new Uint8Array(w * h);
  for (let i = 0; i < bits.length; i++)
    bits[i] =
      pixels[i * 4] + pixels[i * 4 + 1] + pixels[i * 4 + 2] < 570 ? 1 : 0;
  return bits;
}
function add(x, y, w, h, name) {
  if (templates.length >= 6)
    return tell("Limit of six templates. Remove one first.");
  if (w < 8 || h < 8 || w * h > 90000)
    return tell("Select one symbol, between 8 × 8 and 300 × 300 pixels.");
  const bits = binary(plan, x, y, w, h),
    ink = bits.reduce((a, b) => a + b, 0);
  if (ink < 10 || ink > w * h * 0.94)
    return tell("Choose a symbol with visible lines and some white space.");
  const thumb = document.createElement("canvas");
  thumb.width = w;
  thumb.height = h;
  thumb.getContext("2d").drawImage(plan, x, y, w, h, 0, 0, w, h);
  templates.push({
    bits,
    w,
    h,
    thumb,
    name: name || "Symbol " + (templates.length + 1),
  });
  resetResults();
  list();
  tell("Template added. Scan all pages to count matches.");
}
function resetResults() {
  results = null;
  paint();
  sync();
}
function list() {
  $("list").replaceChildren();
  templates.forEach((t, id) => {
    const row = document.createElement("div"),
      input = document.createElement("input"),
      remove = document.createElement("button");
    row.className = "row item";
    row.style.borderColor = colors[id];
    input.value = t.name;
    input.maxLength = 40;
    input.setAttribute("aria-label", "Template " + (id + 1) + " name");
    input.oninput = () => (t.name = input.value.trim() || "Symbol " + (id + 1));
    remove.textContent = "×";
    remove.className = "remove";
    remove.title = "Remove template";
    remove.onclick = () => {
      templates.splice(id, 1);
      resetResults();
      list();
      tell("Template removed.");
    };
    row.append(t.thumb, input, remove);
    $("list").append(row);
  });
}
function sync() {
  $("prev").disabled = page <= 1;
  $("next").disabled = !doc || page >= doc.numPages;
  $("scan").disabled = !templates.length;
  $("clear").disabled = !templates.length;
  const rows = accepted();
  $("pdf").disabled = $("csv").disabled = !rows.length;
  $("undo").hidden = !results?.some((r) => r.skip);
  $("total").textContent = results ? rows.length + " matches" : "—";
  $("counts").replaceChildren();
  if (results)
    for (let i = 1; i <= doc.numPages; i++) {
      const b = document.createElement("button");
      b.textContent = "Page " + i;
      const count = document.createElement("span");
      count.textContent = rows.filter((r) => r.page === i).length;
      b.append(count);
      if (i === page) b.className = "current";
      b.onclick = () => run(() => show(i));
      $("counts").append(b);
    }
}
const point = (e) => {
  const r = overlay.getBoundingClientRect();
  return [
    Math.max(
      0,
      Math.min(
        plan.width,
        Math.round(((e.clientX - r.left) * plan.width) / r.width),
      ),
    ),
    Math.max(
      0,
      Math.min(
        plan.height,
        Math.round(((e.clientY - r.top) * plan.height) / r.height),
      ),
    ),
  ];
};
overlay.onpointerdown = (e) => {
  if (!busy && doc && e.isPrimary) {
    overlay.setPointerCapture(e.pointerId);
    start = point(e);
  }
};
overlay.onpointermove = (e) => {
  if (!start || !e.isPrimary) return;
  const [x, y] = point(e),
    ctx = overlay.getContext("2d");
  paint();
  ctx.strokeStyle = "#1561ff";
  ctx.lineWidth = 3;
  ctx.strokeRect(...start, x - start[0], y - start[1]);
};
overlay.onpointercancel = () => {
  start = null;
  paint();
};
overlay.onpointerup = (e) => {
  if (!start || !e.isPrimary) return;
  const [x, y] = point(e),
    [a, b] = start;
  start = null;
  paint();
  if (Math.hypot(x - a, y - b) < 7) {
    const r = results?.find(
      (r) =>
        r.page === page &&
        x >= r.x &&
        y >= r.y &&
        x <= r.x + r.w &&
        y <= r.y + r.h,
    );
    if (r) {
      r.skip = !r.skip;
      paint();
      sync();
      tell(
        r.skip
          ? "Excluded from exports. Click again to restore."
          : "Match restored.",
      );
    } else tell("Drag a box around a symbol to select it.");
  } else add(Math.min(a, x), Math.min(b, y), Math.abs(a - x), Math.abs(b - y));
};
async function scan() {
  const worker = new Worker("./matcher.js"),
    found = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      tell("Scanning page " + i + " of " + doc.numPages + "…");
      const c = i === page ? plan : await render(i),
        data = binary(c);
      const rows = await new Promise((resolve, reject) => {
        worker.onmessage = (e) =>
          e.data.error ? reject(Error(e.data.error)) : resolve(e.data);
        worker.onerror = () => reject(Error("Scan failed. Please reload."));
        worker.postMessage(
          {
            data,
            W: c.width,
            H: c.height,
            templates: templates.map(({ w, h, bits }) => ({ w, h, bits })),
            limit: $("threshold").value / 100,
          },
          [data.buffer],
        );
      });
      found.push(...rows.map((r) => ({ ...r, page: i })));
    }
    results = found;
    paint();
    tell(
      found.length
        ? "Scan complete. Click a box to exclude or restore a match."
        : "No matches. Lower the similarity and scan again.",
    );
    if (!sample) tracker("scan");
  } finally {
    worker.terminate();
  }
}
async function load(file) {
  tell("Opening PDF…");
  const data = file
    ? new Uint8Array(await file.arrayBuffer())
    : await example();
  const next = await pdfjs.getDocument({
    data,
    isEvalSupported: false,
    useWasm: false,
    useSystemFonts: true,
    maxImageSize: 40000000,
  }).promise;
  const old = doc;
  doc = next;
  try {
    await show(1);
  } catch (e) {
    doc = old;
    next.destroy();
    throw e;
  }
  old?.destroy();
  sample = !file;
  zoom = 1;
  fit();
  templates = [];
  list();
  resetResults();
  $("filename").textContent = file?.name || "Sample lighting plan";
  $("threshold").value = 78;
  $("value").textContent = "78%";
  tell("Drag a box around a symbol to begin.");
  if (sample) {
    add(256, 400, 80, 80, "Ceiling light");
    await scan();
  }
}
$("open").onclick = () => $("file").click();
$("file").onchange = (e) => {
  const f = e.target.files[0];
  if (f) run(() => load(f));
  e.target.value = "";
};
$("demo").onclick = () => run(() => load());
$("prev").onclick = () => run(() => show(page - 1));
$("next").onclick = () => run(() => show(page + 1));
$("plus").onclick = () => {
  zoom = Math.min(6, zoom + 0.5);
  fit();
};
$("minus").onclick = () => {
  zoom = Math.max(0.5, zoom - 0.5);
  fit();
};
$("zoom").onclick = () => {
  zoom = 1;
  fit();
};
$("clear").onclick = () => {
  templates = [];
  list();
  resetResults();
  tell("Drag around a symbol to start.");
};
$("undo").onclick = () => {
  results.forEach((r) => (r.skip = false));
  paint();
  sync();
  tell("All matches restored.");
};
$("threshold").oninput = (e) => {
  $("value").textContent = e.target.value + "%";
  resetResults();
  tell("Scan again to apply this similarity.");
};
$("scan").onclick = () => run(scan);
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  if (!sample) tracker("export");
}
$("csv").onclick = () => {
  const rows = accepted().map((r) => {
    const label = templates[r.id].name
      .replace(/^[=+@-]/, "'$&")
      .replaceAll('"', '""');
    return [
      r.page,
      r.id + 1,
      '"' + label + '"',
      r.x,
      r.y,
      r.w,
      r.h,
      r.score.toFixed(4),
    ].join(",");
  });
  download(
    new Blob(
      [
        "\uFEFFpage,template_id,label,x_px,y_px,width_px,height_px,similarity\r\n" +
          rows.join("\r\n"),
      ],
      { type: "text/csv" },
    ),
    "symbols.csv",
  );
};
$("pdf").onclick = () =>
  run(async () => {
    const out = await PDFLib.PDFDocument.create(),
      rows = accepted();
    for (let i = 1; i <= doc.numPages; i++) {
      tell("Building marked PDF · " + i + " / " + doc.numPages);
      const c = await render(i),
        ctx = c.getContext("2d");
      for (const r of rows)
        if (r.page === i) {
          ctx.strokeStyle = colors[r.id];
          ctx.lineWidth = 3;
          ctx.strokeRect(r.x, r.y, r.w, r.h);
          ctx.fillStyle = ctx.strokeStyle;
          ctx.font = "bold 18px sans-serif";
          ctx.fillText(String(r.id + 1), r.x + r.w + 3, r.y + 16);
        }
      const img = await out.embedJpg(c.toDataURL("image/jpeg", 0.94));
      const v = (await doc.getPage(i)).getViewport({ scale: 1 });
      out
        .addPage([v.width, v.height])
        .drawImage(img, { x: 0, y: 0, width: v.width, height: v.height });
    }
    download(
      new Blob([await out.save()], { type: "application/pdf" }),
      "marked.pdf",
    );
    tell("Marked PDF ready. Pages are flattened images.");
  });
run(() => load());
