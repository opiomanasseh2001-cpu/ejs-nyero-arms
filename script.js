const DB_KEY = "ejs_nyero_arms_v1";
const SUBJECTS = [
  { key: "eng", label: "English", short: "ENG" },
  { key: "math", label: "Mathematics", short: "MATH" },
  { key: "sci", label: "Science", short: "SCI" },
  { key: "sst", label: "SST with RE", short: "SST" }
];
const CLASSES = ["P4", "P5", "P6", "P7"];

const DIVISION_RULES = [
  { min: 4, max: 12, label: "Div 1", cls: "b-d" },
  { min: 13, max: 23, label: "Div 2", cls: "b-c" },
  { min: 24, max: 29, label: "Div 3", cls: "b-p" },
  { min: 30, max: 34, label: "Div 4", cls: "b-p" },
  { min: 35, max: 36, label: "U", cls: "b-f" }
];

function createDefaultDB() {
  return {
    learners: [
      { id: "L-1", name: "Okello Brian", className: "P6", gender: "M" },
      { id: "L-2", name: "Akol Grace", className: "P6", gender: "F" },
      { id: "L-3", name: "Opolot Samuel", className: "P6", gender: "M" },
      { id: "L-4", name: "Among Sarah", className: "P6", gender: "F" }
    ],
    exams: [
      { id: "E-1", year: 2026, name: "Beginning of Year Exam" }
    ],
    marks: {
      "E-1": {
        "L-1": { eng: 84, math: 91, sci: 80, sst: 78 },
        "L-2": { eng: 92, math: 88, sci: 85, sst: 82 },
        "L-3": { eng: 84, math: 91, sci: 80, sst: 78 },
        "L-4": { eng: 72, math: null, sci: 65, sst: 60 }
      }
    },
    audit: [
      { time: new Date().toLocaleString(), text: "Initialized offline database for Elite Junior School–Nyero." }
    ]
  };
}

let db = loadDB();

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return createDefaultDB();
    const parsed = JSON.parse(raw);
    return {
      learners: Array.isArray(parsed.learners) ? parsed.learners : [],
      exams: Array.isArray(parsed.exams) ? parsed.exams : [],
      marks: parsed.marks && typeof parsed.marks === "object" ? parsed.marks : {},
      audit: Array.isArray(parsed.audit) ? parsed.audit : []
    };
  } catch {
    return createDefaultDB();
  }
}

function saveDB(auditText) {
  if (auditText) {
    db.audit.unshift({ time: new Date().toLocaleString(), text: auditText });
    db.audit = db.audit.slice(0, 100);
  }
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch {
    // Storage full or blocked
  }
}

function gradeMark(mark, className) {
  if (mark === null || mark === undefined || mark === "") return null;
  const n = Number(mark);
  if (Number.isNaN(n)) return null;

  if (className === "P7") {
    if (n >= 95) return { code: "D1", points: 1, cls: "b-d" };
    if (n >= 80) return { code: "D2", points: 2, cls: "b-d" };
  } else {
    if (n >= 90) return { code: "D1", points: 1, cls: "b-d" };
    if (n >= 80) return { code: "D2", points: 2, cls: "b-d" };
  }

  if (n >= 70) return { code: "C3", points: 3, cls: "b-c" };
  if (n >= 60) return { code: "C4", points: 4, cls: "b-c" };
  if (n >= 55) return { code: "C5", points: 5, cls: "b-c" };
  if (n >= 50) return { code: "C6", points: 6, cls: "b-c" };
  if (n >= 45) return { code: "P7", points: 7, cls: "b-p" };
  if (n >= 31) return { code: "P8", points: 8, cls: "b-p" };
  return { code: "F9", points: 9, cls: "b-f" };
}

function getDivision(agg) {
  if (agg === null || agg === undefined) return { label: "Div X", cls: "b-x" };
  const rule = DIVISION_RULES.find((r) => agg >= r.min && agg <= r.max);
  return rule ? { label: rule.label, cls: rule.cls } : { label: "Div X", cls: "b-x" };
}

function computeSubjectPositions(rows, subjectKey) {
  const validScores = [
    ...new Set(
      rows
        .map((r) => r.marks[subjectKey])
        .filter((v) => v !== null && v !== undefined)
    ),
  ].sort((a, b) => b - a);

  const map = new Map();
  validScores.forEach((score, idx) => map.set(score, idx + 1));
  return map;
}

}

function computeClassResults(examId, className) {
  const classLearners = db.learners.filter((l) => l.className === className);
  const examMarks = db.marks[examId] || {};

  const rows = classLearners.map((learner) => {
    const m = examMarks[learner.id] || {};
    const marks = {
      eng: m.eng === "" || m.eng === undefined || m.eng === null ? null : Number(m.eng),
      math: m.math === "" || m.math === undefined || m.math === null ? null : Number(m.math),
      sci: m.sci === "" || m.sci === undefined || m.sci === null ? null : Number(m.sci),
      sst: m.sst === "" || m.sst === undefined || m.sst === null ? null : Number(m.sst)
    };

    const grades = {};
    let complete = true;
    let total = 0;
    let agg = 0;

    for (const s of SUBJECTS) {
      const val = marks[s.key];
      if (val === null) {
        complete = false;
        grades[s.key] = null;
      } else {
        const g = gradeMark(val, className);
        grades[s.key] = g;
        total += val;
        agg += g.points;
      }
    }

    return {
      learner,
      marks,
      grades,
      complete,
      total: complete ? total : null,
      agg: complete ? agg : null,
      division: complete ? getDivision(agg) : { label: "Div X", cls: "b-x" },
      pos: "-"
    };
  });

  const completeRows = rows
    .filter((r) => r.complete)
    .sort((a, b) => {
      if (a.agg !== b.agg) return a.agg - b.agg;
      return b.total - a.total;
    });

  let currentPos = 0;
  completeRows.forEach((row, idx) => {
    if (idx === 0) {
      currentPos = 1;
    } else {
      const prev = completeRows[idx - 1];
      if (row.agg === prev.agg && row.total === prev.total) {
        row.pos = prev.pos;
      } else {
        currentPos = idx + 1;
        row.pos = currentPos;
      }
    }
  });

  return rows;
}

function switchView(viewName) {
  document.querySelectorAll(".view").forEach((v) => v.classList.remove("active"));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === viewName);
  });
  renderAll();
}

function getSelectedExamId(selectId) {
  const el = document.getElementById(selectId);
  if (el && el.value) return el.value;
  return db.exams[0] ? db.exams[0].id : "";
}

function populateExamSelects() {
  const ids = ["marks-exam-select", "results-exam-select", "analytics-exam-select"];
  ids.forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML = db.exams.length
      ? db.exams.map((e) => `<option value="${e.id}">${e.year} — ${e.name}</option>`).join("")
      : `<option value="">No Examinations</option>`;
    if (prev && db.exams.some((e) => e.id === prev)) {
      sel.value = prev;
    }
  });
}

function renderAll() {
  populateExamSelects();
  renderHeaderBadge();
  renderDashboard();
  renderLearners();
  renderExams();
  renderMarksEntry();
  renderResults();
  renderAnalytics();
  renderAudit();
}

function renderHeaderBadge() {
  const badge = document.getElementById("active-context-badge");
  const examId = getSelectedExamId("results-exam-select");
  const exam = db.exams.find((e) => e.id === examId);
  badge.textContent = exam ? `${exam.year} • ${exam.name}` : "No Exam Selected";
}

function renderDashboard() {
  document.getElementById("kpi-learners").textContent = db.learners.length;
  document.getElementById("kpi-exams").textContent = db.exams.length;

  const examId = getSelectedExamId("results-exam-select");
  let div1Count = 0;
  if (examId) {
    for (const cls of CLASSES) {
      div1Count += computeClassResults(examId, cls).filter((r) => r.division.label === "Div 1").length;
    }
  }
  document.getElementById("kpi-div1").textContent = div1Count;
}

function renderLearners() {
  const q = (document.getElementById("learner-search").value || "").trim().toLowerCase();
  const clsFilter = document.getElementById("learner-filter-class").value;

  const list = db.learners
    .filter((l) => (clsFilter === "ALL" || l.className === clsFilter) && l.name.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));

  const tbody = document.getElementById("learners-tbody");
  tbody.innerHTML = list.length
    ? list.map((l, i) => `
      <tr>
        <td>${i + 1}</td>
        <td>${escapeHtml(l.name)}</td>
        <td>${l.className}</td>
        <td>${l.gender}</td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteLearner('${l.id}')">Delete</button></td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" class="muted-text">No learners found.</td></tr>`;
}

function renderExams() {
  const tbody = document.getElementById("exams-tbody");
  tbody.innerHTML = db.exams.length
    ? db.exams.map((e) => `
      <tr>
        <td>${e.year}</td>
        <td>${escapeHtml(e.name)}</td>
        <td><button class="btn btn-danger btn-sm" onclick="deleteExam('${e.id}')">Delete</button></td>
      </tr>
    `).join("")
    : `<tr><td colspan="3" class="muted-text">No examinations created yet.</td></tr>`;
}

function renderMarksEntry() {
  const examId = getSelectedExamId("marks-exam-select");
  const className = document.getElementById("marks-class-select").value;
  const subjectKey = document.getElementById("marks-subject-select").value;
  const tbody = document.getElementById("marks-tbody");

  if (!examId) {
    tbody.innerHTML = `<tr><td colspan="4" class="muted-text">Create an examination first.</td></tr>`;
    return;
  }

  const rows = computeClassResults(examId, className).sort((a, b) => a.learner.name.localeCompare(b.learner.name));
  const posMap = computeSubjectPositions(rows, subjectKey);

  tbody.innerHTML = rows.length
    ? rows.map((r) => {
      const val = r.marks[subjectKey];
      const g = r.grades[subjectKey];
      const subjPos = val !== null ? posMap.get(val) : "-";
      return `
        <tr>
          <td>${escapeHtml(r.learner.name)}</td>
          <td>
            <input
              type="number"
              class="mark-input"
              min="0"
              max="100"
              value="${val === null ? "" : val}"
              placeholder="-"
              oninput="handleMarkInput('${examId}', '${r.learner.id}', '${subjectKey}', this)"
            />
          </td>
          <td>${g ? `<span class="badge ${g.cls}">${g.code}</span>` : `<span class="badge b-x">-</span>`}</td>
          <td><strong>${subjPos}</strong></td>
        </tr>
      `;
    }).join("")
    : `<tr><td colspan="4" class="muted-text">No learners in ${className}.</td></tr>`;
}

function handleMarkInput(examId, learnerId, subjectKey, inputEl) {
  const raw = inputEl.value.trim();
  if (!db.marks[examId]) db.marks[examId] = {};
  if (!db.marks[examId][learnerId]) db.marks[examId][learnerId] = { eng: null, math: null, sci: null, sst: null };

  if (raw === "") {
    inputEl.classList.remove("invalid");
    db.marks[examId][learnerId][subjectKey] = null;
    saveDB(`Cleared ${subjectKey.toUpperCase()} mark for learner ${learnerId}`);
    renderDashboard();
    renderResults();
    renderAnalytics();
    return;
  }

  const num = Number(raw);
  if (Number.isNaN(num) || num < 0 || num > 100) {
    inputEl.classList.add("invalid");
    return;
  }

  inputEl.classList.remove("invalid");
  db.marks[examId][learnerId][subjectKey] = num;
  saveDB(`Updated ${subjectKey.toUpperCase()} to ${num} for learner ${learnerId}`);
  renderDashboard();
  renderResults();
  renderAnalytics();
}

function renderResults() {
  const examId = getSelectedExamId("results-exam-select");
  const className = document.getElementById("results-class-select").value;
  const sortMode = document.getElementById("results-sort-select").value;
  const tbody = document.getElementById("results-tbody");

  if (!examId) {
    tbody.innerHTML = `<tr><td colspan="9" class="muted-text">Select an examination to view results.</td></tr>`;
    return;
  }

  let rows = computeClassResults(examId, className);

  if (sortMode === "name") {
    rows.sort((a, b) => a.learner.name.localeCompare(b.learner.name));
  } else if (sortMode === "total") {
    rows.sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
  } else {
    rows.sort((a, b) => {
      if (a.pos === "-" && b.pos === "-") return a.learner.name.localeCompare(b.learner.name);
      if (a.pos === "-") return 1;
      if (b.pos === "-") return -1;
      return a.pos - b.pos;
    });
  }

  tbody.innerHTML = rows.length
    ? rows.map((r) => `
      <tr>
        <td><strong>${r.pos}</strong></td>
        <td>${escapeHtml(r.learner.name)}</td>
        <td>${formatCell(r.marks.eng, r.grades.eng)}</td>
        <td>${formatCell(r.marks.math, r.grades.math)}</td>
        <td>${formatCell(r.marks.sci, r.grades.sci)}</td>
        <td>${formatCell(r.marks.sst, r.grades.sst)}</td>
        <td><strong>${r.total !== null ? r.total : "-"}</strong></td>
        <td><strong>${r.agg !== null ? r.agg : "-"}</strong></td>
        <td><span class="badge ${r.division.cls}">${r.division.label}</span></td>
      </tr>
    `).join("")
    : `<tr><td colspan="9" class="muted-text">No learners in ${className}.</td></tr>`;
}

function formatCell(mark, grade) {
  if (mark === null || !grade) return `<span class="muted-text">-</span>`;
  return `${mark} <span class="badge ${grade.cls}">${grade.code}</span>`;
}

function renderAnalytics() {
  const examId = getSelectedExamId("analytics-exam-select");
  const className = document.getElementById("analytics-class-select").value;
  const summaryEl = document.getElementById("analytics-summary");
  const tbody = document.getElementById("analytics-tbody");

  if (!examId) {
    summaryEl.innerHTML = "";
    tbody.innerHTML = `<tr><td colspan="5" class="muted-text">No examination selected.</td></tr>`;
    return;
  }

  const rows = computeClassResults(examId, className);
  const complete = rows.filter((r) => r.complete);
  const avgTotal = complete.length
    ? (complete.reduce((sum, r) => sum + r.total, 0) / complete.length).toFixed(1)
    : "-";
  const avgAgg = complete.length
    ? (complete.reduce((sum, r) => sum + r.agg, 0) / complete.length).toFixed(1)
    : "-";

  summaryEl.innerHTML = `
    <div class="card kpi"><span class="kpi-label">Class Size</span><strong class="kpi-value">${rows.length}</strong></div>
    <div class="card kpi"><span class="kpi-label">Complete</span><strong class="kpi-value">${complete.length}</strong></div>
    <div class="card kpi"><span class="kpi-label">Avg Total /400</span><strong class="kpi-value">${avgTotal}</strong></div>
    <div class="card kpi"><span class="kpi-label">Avg Aggregate</span><strong class="kpi-value">${avgAgg}</strong></div>
  `;

  tbody.innerHTML = SUBJECTS.map((s) => {
    const vals = rows.map((r) => r.marks[s.key]).filter((v) => v !== null);
    const avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : "-";
    const high = vals.length ? Math.max(...vals) : "-";
    const low = vals.length ? Math.min(...vals) : "-";
    return `
      <tr>
        <td>${s.label}</td>
        <td>${vals.length}</td>
        <td>${avg}</td>
        <td>${high}</td>
        <td>${low}</td>
      </tr>
    `;
  }).join("");
}

function renderAudit() {
  const el = document.getElementById("audit-log");
  el.innerHTML = db.audit.length
    ? db.audit.map((a) => `
      <div class="audit-item">
        <div>${escapeHtml(a.text)}</div>
        <span class="audit-time">${escapeHtml(a.time)}</span>
      </div>
    `).join("")
    : `<p class="muted-text">No history recorded yet.</p>`;
}

function deleteLearner(id) {
  const learner = db.learners.find((l) => l.id === id);
  if (!learner) return;
  if (!confirm(`Delete learner "${learner.name}"?`)) return;
  db.learners = db.learners.filter((l) => l.id !== id);
  saveDB(`Deleted learner: ${learner.name}`);
  renderAll();
}

function deleteExam(id) {
  const exam = db.exams.find((e) => e.id === id);
  if (!exam) return;
  if (!confirm(`Delete examination "${exam.year} ${exam.name}"?`)) return;
  db.exams = db.exams.filter((e) => e.id !== id);
  delete db.marks[id];
  saveDB(`Deleted exam: ${exam.year} ${exam.name}`);
  renderAll();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

document.querySelectorAll("[data-goto]").forEach((btn) => {
  btn.addEventListener("click", () => switchView(btn.dataset.goto));
});

document.getElementById("form-learner").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("learner-name").value.trim();
  const className = document.getElementById("learner-class").value;
  const gender = document.getElementById("learner-gender").value;
  const errEl = document.getElementById("learner-error");

  if (!name) {
    errEl.textContent = "Enter learner full name.";
    return;
  }

  const duplicate = db.learners.some(
    (l) => l.name.toLowerCase() === name.toLowerCase() && l.className === className
  );
  if (duplicate) {
    errEl.textContent = `${name} is already registered in ${className}.`;
    return;
  }

  errEl.textContent = "";
  db.learners.push({ id: `L-${Date.now()}`, name, className, gender });
  saveDB(`Added learner: ${name} (${className})`);
  e.target.reset();
  renderAll();
});

document.getElementById("form-exam").addEventListener("submit", (e) => {
  e.preventDefault();
  const year = Number(document.getElementById("exam-year").value);
  const name = document.getElementById("exam-name").value.trim();
  const errEl = document.getElementById("exam-error");

  if (!name) {
    errEl.textContent = "Enter examination name.";
    return;
  }
  errEl.textContent = "";
  db.exams.push({ id: `E-${Date.now()}`, year, name });
  saveDB(`Created exam: ${year} ${name}`);
  document.getElementById("exam-name").value = "";
  renderAll();
});

["learner-search", "learner-filter-class"].forEach((id) => {
  document.getElementById(id).addEventListener("input", renderLearners);
  document.getElementById(id).addEventListener("change", renderLearners);
});

["marks-exam-select", "marks-class-select", "marks-subject-select"].forEach((id) => {
  document.getElementById(id).addEventListener("change", renderMarksEntry);
});

["results-exam-select", "results-class-select", "results-sort-select"].forEach((id) => {
  document.getElementById(id).addEventListener("change", () => {
    renderHeaderBadge();
    renderDashboard();
    renderResults();
  });
});

["analytics-exam-select", "analytics-class-select"].forEach((id) => {
  document.getElementById(id).addEventListener("change", renderAnalytics);
});

document.getElementById("btn-export-backup").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ejs-nyero-arms-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

document.getElementById("input-import-backup").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!Array.isArray(parsed.learners) || !Array.isArray(parsed.exams)) {
        alert("Invalid backup file.");
        return;
      }
      db = {
        learners: parsed.learners,
        exams: parsed.exams,
        marks: parsed.marks || {},
        audit: parsed.audit || []
      };
      saveDB(`Restored backup from ${file.name}`);
      renderAll();
      alert("Backup restored.");
    } catch {
      alert("Could not read backup file.");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
});

document.getElementById("btn-clear-all").addEventListener("click", () => {
  if (!confirm("Reset ALL learners, exams, marks, and history on this device?")) return;
  db = createDefaultDB();
  saveDB("Reset all local data to defaults
