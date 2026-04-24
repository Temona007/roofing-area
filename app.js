/**
 * Slope factor for roof pitch expressed as rise per 12" run (e.g. 6 => 6:12).
 * Surface area ≈ plan_area * slopeFactor(rise)
 */
function slopeFactor(risePer12) {
  const r = Number(risePer12);
  if (!Number.isFinite(r) || r < 0) return 1;
  return Math.sqrt(1 + (r / 12) ** 2);
}

function formatNum(n, decimals = 2) {
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  });
}

/** Demo roof sections (plan sq ft + rise:12) — in-memory only */
const DEMO_SECTIONS = [
  { label: "Main rectangle", planSqFt: 1200, rise: 6 },
  { label: "Garage", planSqFt: 400, rise: 4 },
  { label: "Dormer (plan)", planSqFt: 80, rise: 10 },
];

const tbody = document.getElementById("sections-body");
const template = document.getElementById("row-template");
const totalPlanEl = document.getElementById("total-plan");
const totalSurfaceEl = document.getElementById("total-surface");
const totalBundlesEl = document.getElementById("total-bundles");

function parsePositive(n) {
  const x = Number(n);
  return Number.isFinite(x) && x >= 0 ? x : NaN;
}

function rowSurface(planSqFt, rise) {
  const p = parsePositive(planSqFt);
  const factor = slopeFactor(rise);
  if (!Number.isFinite(p)) return NaN;
  return p * factor;
}

function recalcTable() {
  let planSum = 0;
  let surfaceSum = 0;

  tbody.querySelectorAll(".section-row").forEach((row) => {
    const areaIn = row.querySelector(".cell-area");
    const riseIn = row.querySelector(".cell-rise");
    const surfCell = row.querySelector(".cell-surface");

    const plan = parsePositive(areaIn?.value);
    const rise = Number(riseIn?.value);
    const riseOk = Number.isFinite(rise) && rise >= 0 ? rise : 0;

    if (Number.isFinite(plan)) {
      planSum += plan;
      const surf = plan * slopeFactor(riseOk);
      surfaceSum += surf;
      surfCell.textContent = formatNum(surf);
    } else {
      surfCell.textContent = "—";
    }
  });

  totalPlanEl.textContent = formatNum(planSum);
  totalSurfaceEl.textContent = formatNum(surfaceSum);

  const bundles = surfaceSum > 0 ? Math.ceil(surfaceSum / 100) * 3 : 0;
  totalBundlesEl.textContent = surfaceSum > 0 ? String(bundles) : "0";
}

function addRow(data = {}) {
  const frag = template.content.cloneNode(true);
  const tr = frag.querySelector("tr");
  tr.querySelector(".cell-label").value = data.label ?? "";
  if (data.planSqFt != null) tr.querySelector(".cell-area").value = data.planSqFt;
  if (data.rise != null) tr.querySelector(".cell-rise").value = data.rise;

  tr.querySelector(".remove-row").addEventListener("click", () => {
    tr.style.opacity = "0";
    tr.style.transform = "translateX(8px)";
    setTimeout(() => {
      tr.remove();
      recalcTable();
    }, 180);
  });

  ["cell-area", "cell-rise"].forEach((cls) => {
    tr.querySelector(`.${cls}`).addEventListener("input", recalcTable);
  });

  tbody.appendChild(tr);
  recalcTable();
}

document.getElementById("btn-add-row").addEventListener("click", () => addRow());

document.getElementById("btn-demo").addEventListener("click", () => {
  tbody.innerHTML = "";
  DEMO_SECTIONS.forEach((s) => addRow(s));
});

/* Quick calculator */
const qLen = document.getElementById("q-length");
const qWid = document.getElementById("q-width");
const qRise = document.getElementById("q-rise");
const qResult = document.getElementById("q-result");

function renderQuickResult(plan, surface, factor, rise) {
  qResult.classList.remove("is-visible");
  void qResult.offsetWidth;

  qResult.innerHTML = `
    <div class="result-grid">
      <div class="result-item">
        <span>Plan area</span>
        <strong>${formatNum(plan)}</strong>
        <span class="sub">sq ft</span>
      </div>
      <div class="result-item">
        <span>Surface area</span>
        <strong>${formatNum(surface)}</strong>
        <span class="sub">sq ft @ ${rise}:12</span>
      </div>
      <div class="result-item">
        <span>Slope factor</span>
        <strong>${formatNum(factor, 3)}</strong>
        <span class="sub">√(1 + (rise/12)²)</span>
      </div>
    </div>
  `;
  qResult.classList.add("is-visible");
}

document.getElementById("q-calculate").addEventListener("click", () => {
  const L = parsePositive(qLen.value);
  const W = parsePositive(qWid.value);
  const rise = Number(qRise.value);
  const riseOk = Number.isFinite(rise) && rise >= 0 ? rise : 0;

  if (!Number.isFinite(L) || !Number.isFinite(W)) {
    qResult.innerHTML = `<p class="hint" style="margin:0;color:var(--danger)">Enter valid length and width (feet).</p>`;
    qResult.classList.add("is-visible");
    return;
  }

  const plan = L * W;
  const factor = slopeFactor(riseOk);
  const surface = plan * factor;
  renderQuickResult(plan, surface, factor, riseOk);
});

[qLen, qWid, qRise].forEach((el) => {
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter") document.getElementById("q-calculate").click();
  });
});

/* Initial state: one empty row + optional auto-demo could go here; keep one row for UX */
addRow({ label: "Section 1", planSqFt: "", rise: 6 });
