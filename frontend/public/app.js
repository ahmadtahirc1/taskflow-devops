// TaskFlow - frontend logic (plain JavaScript, talks to the Express API)
const list = document.getElementById("task-list");
const empty = document.getElementById("empty-state");
const form = document.getElementById("task-form");
const statusEl = document.getElementById("form-status");

function renderTask(t, { prepend = false } = {}) {
  const li = document.createElement("li");
  li.className = "task-item" + (t.done ? " done" : "");
  li.dataset.id = t.id;
  li.innerHTML = `
    <input type="checkbox" class="task-check" aria-label="Mark done" />
    <div class="task-body">
      <div class="task-title"></div>
      <div class="task-meta"></div>
    </div>
    <span class="priority"></span>
    <button class="delete-btn" type="button">Delete</button>`;
  li.querySelector(".task-title").textContent = t.title;
  li.querySelector(".task-meta").textContent = t.course + (t.due_date ? " · due " + t.due_date : "");
  const pr = li.querySelector(".priority");
  pr.textContent = t.priority;
  pr.classList.add(t.priority);

  const check = li.querySelector(".task-check");
  check.checked = t.done;
  check.addEventListener("change", async () => {
    const res = await fetch("/api/tasks/" + t.id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ done: check.checked }),
    });
    if (res.ok) li.classList.toggle("done", (t.done = check.checked));
    else check.checked = !check.checked;
    updateCounts();
    applyFilter();
  });
  li.querySelector(".delete-btn").addEventListener("click", async () => {
    await fetch("/api/tasks/" + t.id, { method: "DELETE" });
    li.remove();
    updateCounts();
  });
  prepend ? list.prepend(li) : list.append(li);
}

function updateCounts() {
  const all = list.children.length;
  const done = list.querySelectorAll(".task-item.done").length;
  document.getElementById("open-count").textContent = all - done;
  document.getElementById("done-count").textContent = done;
  empty.hidden = all > 0;
}

async function loadInfo() {
  try {
    const info = await (await fetch("/api/info")).json();
    document.getElementById("instance-id").textContent = info.host;
  } catch {
    document.getElementById("instance-id").textContent = "unknown";
  }
}

async function loadTasks() {
  const tasks = await (await fetch("/api/tasks")).json();
  list.innerHTML = "";
  tasks.forEach((t) => renderTask(t));
  updateCounts();
  list.dataset.loaded = "true"; // the tests wait for this
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  statusEl.className = "status";
  statusEl.textContent = "Saving…";
  const body = Object.fromEntries(new FormData(form));
  const res = await fetch("/api/tasks", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    statusEl.className = "status error";
    statusEl.textContent = "Could not save task.";
    return;
  }
  // Show the saved row returned by the API (no second request needed)
  renderTask(await res.json(), { prepend: true });
  updateCounts();
  form.reset();
  applyFilter();
  statusEl.textContent = "Task added.";
});

// ----- Search and All / Open / Done filter -----
let filter = "all";
const search = document.getElementById("search");

function applyFilter() {
  for (const li of list.children) {
    const text = li.querySelector(".task-body").textContent;
    li.hidden = !matches(text, li.classList.contains("done"), search.value, filter);
  }
}

search.addEventListener("input", applyFilter);
document.querySelectorAll(".filter").forEach((button) => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    document.querySelectorAll(".filter").forEach((b) => b.classList.toggle("active", b === button));
    applyFilter();
  });
});

// ----- Tasks / Dashboard tabs -----
async function loadStats() {
  const stats = await (await fetch("/api/stats")).json();
  for (const key of ["total", "open", "done", "overdue"]) {
    document.getElementById("stat-" + key).textContent = stats[key];
  }
  const rows = document.getElementById("course-rows");
  rows.innerHTML = "";
  for (const course of stats.courses) {
    const tr = rows.insertRow();
    for (const value of [course.course, course.done, course.total]) {
      tr.insertCell().textContent = value;
    }
  }
}

function showView(name) {
  for (const view of ["tasks", "dashboard"]) {
    document.getElementById("view-" + view).hidden = view !== name;
    document.getElementById("tab-" + view).classList.toggle("active", view === name);
  }
  if (name === "dashboard") loadStats();
}

document.getElementById("tab-tasks").addEventListener("click", () => showView("tasks"));
document.getElementById("tab-dashboard").addEventListener("click", () => showView("dashboard"));

loadInfo();
loadTasks();
