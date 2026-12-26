
"use strict";

/* =========================================================
   ELITE JUNIOR SCHOOL–NYERO
   ARMS — OFFLINE RESULTS MANAGEMENT SYSTEM
   Complete JavaScript application
   ========================================================= */

/* 1. APPLICATION CONFIGURATION */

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


/* 2. DEFAULT DATABASE */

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
      {
        time: new Date().toLocaleString(),
        text: "Initialized offline database for Elite Junior School–Nyero."
      }
    ]
  };
}


/* 3. DATABASE VALIDATION AND STORAGE */

function isPlainObject(value) {
  return value !== null &&
    typeof value === "object" &&
    !Array.isArray(value);
}

function normaliseDB(data) {
  if (!isPlainObject(data)) {
    throw new Error("Invalid database.");
  }

  if (!Array.isArray(data.learners) ||
      !Array.isArray(data.exams)) {
    throw new Error("Invalid learner or examination records.");
  }

  const learners = data.learners.filter(l =>
    isPlainObject(l) &&
    typeof l.id === "string" &&
    typeof l.name === "string" &&
    CLASSES.includes(l.className) &&
    ["M", "F"].includes(l.gender)
  );

  const exams = data.exams.filter(e =>
    isPlainObject(e) &&
    typeof e.id === "string" &&
    Number.isInteger(Number(e.year)) &&
    typeof e.name === "string"
  );

  const marks = isPlainObject(data.marks) ? data.marks : {};
  const audit = Array.isArray(data.audit) ? data.audit : [];

  return {
    learners,
    exams,
    marks,
    audit: audit.slice(0, 100)
  };
}

function loadDB() {
  try {
    const raw = localStorage.getItem(DB_KEY);

    if (!raw) {
      const initialDB = createDefaultDB();

      try {
        localStorage.setItem(DB_KEY, JSON.stringify(initialDB));
      } catch (error) {
        console.warn("Initial database could not be saved:", error);
      }

      return initialDB;
    }

    return normaliseDB(JSON.parse(raw));

  } catch (error) {
    console.error("Database loading error:", error);
    return createDefaultDB();
  }
}

let db = loadDB();

function saveDB(auditText) {
  if (auditText) {
    db.audit.unshift({
      time: new Date().toLocaleString(),
      text: auditText
    });

    db.audit = db.audit.slice(0, 100);
  }

  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    return true;

  } catch (error) {
    console.error("Database saving failed:", error);

    alert(
      "Warning: Changes could not be saved to device storage. " +
      "Export a backup immediately."
    );

    return false;
  }
}


/* 4. SECURITY AND DISPLAY HELPERS */

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getElement(id) {
  const element = document.getElementById(id);

  if (!element) {
    throw new Error("Required HTML element missing: " + id);
  }

  return element;
}

function generateId(prefix) {
  return prefix + "-" +
    Date.now() + "-" +
    Math.random().toString(36).slice(2, 7);
}


/* 5. GRADING SYSTEM */

function gradeMark(mark, className) {
  if (
    mark === null ||
    mark === undefined ||
    mark === ""
  ) {
    return null;
  }

  const n = Number(mark);

  if (!Number.isFinite(n) || n < 0 || n > 100) {
    return null;
  }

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
  if (agg === null || agg === undefined) {
    return { label: "Div X", cls: "b-x" };
  }

  const rule = DIVISION_RULES.find(
    r => agg >= r.min && agg <= r.max
  );

  return rule
    ? { label: rule.label, cls: rule.cls }
    : { label: "Div X", cls: "b-x" };
}


/* 6. SUBJECT POSITIONS */

function computeSubjectPositions(rows, subjectKey) {
  const validScores = [
    ...new Set(
      rows
        .map(r => r.marks[subjectKey])
        .filter(v => v !== null && v !== undefined)
    )
  ].sort((a, b) => b - a);

  const positionMap = new Map();

  validScores.forEach((score, index) => {
    positionMap.set(score, index + 1);
  });

  return positionMap;
}


/* 7. CLASS RESULTS AND OVERALL RANKING */

function computeClassResults(examId, className) {
  const classLearners = db.learners.filter(
    learner => learner.className === className
  );

  const examMarks = db.marks[examId] || {};

  const rows = classLearners.map(learner => {
    const storedMarks = examMarks[learner.id] || {};

    const marks = {};

    SUBJECTS.forEach(subject => {
      const value = storedMarks[subject.key];

      marks[subject.key] =
        value === "" ||
        value === null ||
        value === undefined ||
        !Number.isFinite(Number(value)) ||
        Number(value) < 0 ||
        Number(value) > 100
          ? null
          : Number(value);
    });

    const grades = {};

    let complete = true;
    let total = 0;
    let agg = 0;

    SUBJECTS.forEach(subject => {
      const value = marks[subject.key];

      if (value === null) {
        complete = false;
        grades[subject.key] = null;
      } else {
        const grade = gradeMark(value, className);

        grades[subject.key] = grade;
        total += value;
        agg += grade.points;
      }
    });

    return {
      learner,
      marks,
      grades,
      complete,
      total: complete ? total : null,
      agg: complete ? agg : null,
      division: complete
        ? getDivision(agg)
        : { label: "Div X", cls: "b-x" },
      pos: "-"
    };
  });

  const completeRows = rows
    .filter(row => row.complete)
    .sort((a, b) => {
      if (a.agg !== b.agg) {
        return a.agg - b.agg;
      }

      return b.total - a.total;
    });

  completeRows.forEach((row, index) => {
    if (index === 0) {
      row.pos = 1;
      return;
    }

    const previous = completeRows[index - 1];

    if (
      row.agg === previous.agg &&
      row.total === previous.total
    ) {
      row.pos = previous.pos;
    } else {
      row.pos = index + 1;
    }
  });

  return rows;
}


/* 8. CENTRAL NAVIGATION SYSTEM */

function switchView(viewName) {
  const target = document.getElementById("view-" + viewName);

  if (!target) {
    console.error("Navigation destination not found:", viewName);
    return false;
  }

  document.querySelectorAll(".view").forEach(view => {
    view.classList.remove("active");
  });

  target.classList.add("active");

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.view === viewName
    );
  });

  renderAll();

  window.scrollTo({
    top: 0,
    behavior: "auto"
  });

  return true;
}


/* 9. EXAMINATION SELECTORS */

function getSelectedExamId(selectId) {
  const element = document.getElementById(selectId);

  if (element && element.value) {
    return element.value;
  }

  return db.exams.length ? db.exams[0].id : "";
}

function populateExamSelects() {
  const ids = [
    "marks-exam-select",
    "results-exam-select",
    "analytics-exam-select"
  ];

  ids.forEach(id => {
    const select = document.getElementById(id);

    if (!select) return;

    const previousValue = select.value;

    if (db.exams.length) {
      select.innerHTML = db.exams.map(exam => `
        <option value="${escapeHtml(exam.id)}">
          ${escapeHtml(exam.year)} — ${escapeHtml(exam.name)}
        </option>
      `).join("");
    } else {
      select.innerHTML = '<option value="">No Examinations</option>';
    }

    if (
      previousValue &&
      db.exams.some(exam => exam.id === previousValue)
    ) {
      select.value = previousValue;
    }
  });
}


/* 10. RENDER ALL APPLICATION SECTIONS */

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


/* 11. HEADER */

function renderHeaderBadge() {
  const badge = getElement("active-context-badge");

  const examId = getSelectedExamId("results-exam-select");

  const exam = db.exams.find(e => e.id === examId);

  badge.textContent = exam
    ? `${exam.year} • ${exam.name}`
    : "No Exam Selected";
}


/* 12. DASHBOARD */

function renderDashboard() {
  getElement("kpi-learners").textContent = db.learners.length;
  getElement("kpi-exams").textContent = db.exams.length;

  const examId = getSelectedExamId("results-exam-select");

  let div1Count = 0;

  if (examId) {
    CLASSES.forEach(className => {
      div1Count += computeClassResults(examId, className)
        .filter(row => row.division.label === "Div 1").length;
    });
  }

  getElement("kpi-div1").textContent = div1Count;
}


/* 13. LEARNER MANAGEMENT */

function renderLearners() {
  const query = getElement("learner-search")
    .value.trim().toLowerCase();

  const classFilter = getElement("learner-filter-class").value;

  const learners = db.learners
    .filter(learner =>
      (classFilter === "ALL" ||
       learner.className === classFilter) &&
      learner.name.toLowerCase().includes(query)
    )
    .sort((a, b) => a.name.localeCompare(b.name));

  const tbody = getElement("learners-tbody");

  tbody.innerHTML = learners.length
    ? learners.map((learner, index) => `
        <tr>
          <td>${index + 1}</td>
          <td>${escapeHtml(learner.name)}</td>
          <td>${escapeHtml(learner.className)}</td>
          <td>${escapeHtml(learner.gender)}</td>
          <td>
            <button
              class="btn btn-danger btn-sm"
              type="button"
              data-delete-learner="${escapeHtml(learner.id)}">
              Delete
            </button>
          </td>
        </tr>
      `).join("")
    : `
        <tr>
          <td colspan="5" class="muted-text">
            No learners found.
          </td>
        </tr>
      `;
}

function addLearner(event) {
  event.preventDefault();

  const name = getElement("learner-name").value.trim();
  const className = getElement("learner-class").value;
  const gender = getElement("learner-gender").value;
  const error = getElement("learner-error");

  if (!name) {
    error.textContent = "Enter learner full name.";
    return;
  }

  if (!CLASSES.includes(className)) {
    error.textContent = "Select a valid class.";
    return;
  }

  if (!["M", "F"].includes(gender)) {
    error.textContent = "Select a valid gender.";
    return;
  }

  const duplicate = db.learners.some(learner =>
    learner.name.toLowerCase() === name.toLowerCase() &&
    learner.className === className
  );

  if (duplicate) {
    error.textContent =
      `${name} is already registered in ${className}.`;
    return;
  }

  db.learners.push({
    id: generateId("L"),
    name,
    className,
    gender
  });

  saveDB(`Added learner: ${name} (${className}).`);

  error.textContent = "";
  getElement("form-learner").reset();

  renderAll();
}

function deleteLearner(id) {
  const learner = db.learners.find(l => l.id === id);

  if (!learner) return;

  if (!confirm(`Delete learner "${learner.name}"?`)) {
    return;
  }

  db.learners = db.learners.filter(l => l.id !== id);

  // Remove this learner's marks from all examinations.
  Object.keys(db.marks).forEach(examId => {
    if (db.marks[examId]) {
      delete db.marks[examId][id];
    }
  });

  saveDB(`Deleted learner: ${learner.name}.`);

  renderAll();
}


/* 14. EXAMINATION MANAGEMENT */

function renderExams() {
  const tbody = getElement("exams-tbody");

  tbody.innerHTML = db.exams.length
    ? db.exams.map(exam => `
        <tr>
          <td>${escapeHtml(exam.year)}</td>
          <td>${escapeHtml(exam.name)}</td>
          <td>
            <button
              class="btn btn-danger btn-sm"
              type="button"
              data-delete-exam="${escapeHtml(exam.id)}">
              Delete
            </button>
          </td>
        </tr>
      `).join("")
    : `
        <tr>
          <td colspan="3" class="muted-text">
            No examinations created yet.
          </td>
        </tr>
      `;
}

function addExam(event) {
  event.preventDefault();

  const year = Number(getElement("exam-year").value);
  const name = getElement("exam-name").value.trim();
  const error = getElement("exam-error");

  if (
    !Number.isInteger(year) ||
    year < 2020 ||
    year > 2040
  ) {
    error.textContent = "Enter a valid examination year.";
    return;
  }

  if (!name) {
    error.textContent = "Enter examination name.";
    return;
  }

  const duplicate = db.exams.some(exam =>
    exam.year === year &&
    exam.name.toLowerCase() === name.toLowerCase()
  );

  if (duplicate) {
    error.textContent =
      "This examination already exists for that year.";
    return;
  }

  db.exams.push({
    id: generateId("E"),
    year,
    name
  });

  saveDB(`Created examination: ${year} ${name}.`);

  error.textContent = "";
  getElement("exam-name").value = "";

  renderAll();
}

function deleteExam(id) {
  const exam = db.exams.find(e => e.id === id);

  if (!exam) return;

  if (!confirm(
    `Delete examination "${exam.year} ${exam.name}"?`
  )) {
    return;
  }

  db.exams = db.exams.filter(e => e.id !== id);

  delete db.marks[id];

  saveDB(`Deleted examination: ${exam.year} ${exam.name}.`);

  renderAll();
}


/* 15. RAW MARKS ENTRY */

function renderMarksEntry() {
  const examId = getSelectedExamId("marks-exam-select");

  const className = getElement("marks-class-select").value;
  const subjectKey = getElement("marks-subject-select").value;

  const tbody = getElement("marks-tbody");

  if (!examId) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" class="muted-text">
          Create an examination first.
        </td>
      </tr>
    `;
    return;
  }

  const rows = computeClassResults(examId, className)
    .sort((a, b) =>
      a.learner.name.localeCompare(b.learner.name)
    );

  const positionMap = computeSubjectPositions(rows, subjectKey);

  tbody.innerHTML = rows.length
    ? rows.map(row => {
        const value = row.marks[subjectKey];
        const grade = row.grades[subjectKey];

        const subjectPosition =
          value !== null
            ? positionMap.get(value)
            : "-";

        return `
          <tr>
            <td>${escapeHtml(row.learner.name)}</td>

            <td>
              <input
                type="number"
                class="mark-input"
                min="0"
                max="100"
                step="any"
                value="${value === null ? "" : value}"
                placeholder="-"
                data-exam-id="${escapeHtml(examId)}"
                data-learner-id="${escapeHtml(row.learner.id)}"
                data-subject-key="${escapeHtml(subjectKey)}"
                aria-label="Mark for ${escapeHtml(row.learner.name)}"
              />
            </td>

            <td>
              ${
                grade
                  ? `<span class="badge ${grade.cls}">${grade.code}</span>`
                  : '<span class="badge b-x">-</span>'
              }
            </td>

            <td><strong>${subjectPosition}</strong></td>
          </tr>
        `;
      }).join("")
    : `
        <tr>
          <td colspan="4" class="muted-text">
            No learners in ${escapeHtml(className)}.
          </td>
        </tr>
      `;
}

function handleMarkInput(input) {
  const examId = input.dataset.examId;
  const learnerId = input.dataset.learnerId;
  const subjectKey = input.dataset.subjectKey;

  const raw = input.value.trim();

  if (!SUBJECTS.some(s => s.key === subjectKey)) {
    input.classList.add("invalid");
    return;
  }

  if (
    !db.exams.some(e => e.id === examId) ||
    !db.learners.some(l => l.id === learnerId)
  ) {
    input.classList.add("invalid");
    return;
  }

  if (raw === "") {
    input.classList.remove("invalid");

    if (!db.marks[examId]) {
      db.marks[examId] = {};
    }

    if (!db.marks[examId][learnerId]) {
      db.marks[examId][learnerId] = {
        eng: null,
        math: null,
        sci: null,
        sst: null
      };
    }

    db.marks[examId][learnerId][subjectKey] = null;

    saveDB(
      `Cleared ${subjectKey.toUpperCase()} mark for learner ${learnerId}.`
    );

    renderAll();
    return;
  }

  const mark = Number(raw);

  if (
    !Number.isFinite(mark) ||
    mark < 0 ||
    mark > 100
  ) {
    input.classList.add("invalid");
    input.setCustomValidity("Enter a mark between 0 and 100.");
    input.reportValidity();
    return;
  }

  input.setCustomValidity("");
  input.classList.remove("invalid");

  if (!db.marks[examId]) {
    db.marks[examId] = {};
  }

  if (!db.marks[examId][learnerId]) {
    db.marks[examId][learnerId] = {
      eng: null,
      math: null,
      sci: null,
      sst: null
    };
  }

  db.marks[examId][learnerId][subjectKey] = mark;

  saveDB(
    `Updated ${subjectKey.toUpperCase()} to ${mark} for learner ${learnerId}.`
  );

  renderAll();
}


/* 16. RESULTS AND RANKING */

function formatCell(mark, grade) {
  if (mark === null || !grade) {
    return '<span class="muted-text">-</span>';
  }

  return `
    ${mark}
    <span class="badge ${grade.cls}">
      ${grade.code}
    </span>
  `;
}

function renderResults() {
  const examId = getSelectedExamId("results-exam-select");

  const className = getElement("results-class-select").value;
  const sortMode = getElement("results-sort-select").value;

  const tbody = getElement("results-tbody");

  if (!examId) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="muted-text">
          Select an examination to view results.
        </td>
      </tr>
    `;
    return;
  }

  const rows = computeClassResults(examId, className);

  if (sortMode === "name") {
    rows.sort((a, b) =>
      a.learner.name.localeCompare(b.learner.name)
    );

  } else if (sortMode === "total") {
    rows.sort((a, b) => {
      if (a.total === null && b.total === null) return 0;
      if (a.total === null) return 1;
      if (b.total === null) return -1;
      return b.total - a.total;
    });

  } else {
    rows.so
