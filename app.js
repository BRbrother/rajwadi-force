
/* =========================================
   RAJWADI FORCE - COMMAND CENTER v0.2
   Supabase + GitHub Pages
   Task Management V2
========================================= */

// 1. SUPABASE CONFIGURATION
const SUPABASE_URL = "https://qsfrmpmmkwnhdbiujasg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_IxZTC4moKKbMD_7GZ9jkIg_UH71Z-l2";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

// 2. APP DATA
let businesses = [];
let employees = [];
let tasks = [];
let leads = [];
let approvals = [];
let currentSession = null;

const $ = (id) => document.getElementById(id);

const TASK_STATUSES = [
  { value: "draft", label: "Draft" },
  { value: "pending_approval", label: "Pending Approval" },
  { value: "approved", label: "Approved" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" }
];

const TASK_PRIORITIES = [
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
  { value: "urgent", label: "Urgent" }
];

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function showMessage(element, message, type = "") {
  if (!element) return;
  element.textContent = message;
  element.className = "message " + type;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
}

function toLocalDateTime(value) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000
  );

  return local.toISOString().slice(0, 16);
}

function statusLabel(value) {
  return TASK_STATUSES.find(item => item.value === value)?.label || value;
}

function priorityLabel(value) {
  return TASK_PRIORITIES.find(item => item.value === value)?.label || value;
}

function selectOptions(items, selectedValue, includeEmpty = false) {
  let html = includeEmpty
    ? '<option value="">Unassigned</option>'
    : "";

  html += items.map(item => `
    <option value="${escapeHTML(item.value)}"
      ${item.value === selectedValue ? "selected" : ""}>
      ${escapeHTML(item.label)}
    </option>
  `).join("");

  return html;
}

// 3. TASK MANAGEMENT STYLING
function addTaskStyles() {
  if ($("rfTaskStyles")) return;

  const style = document.createElement("style");
  style.id = "rfTaskStyles";

  style.textContent = `
    .rf-task-extra {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      margin: 16px 0;
    }

    .rf-field {
      display: flex;
      flex-direction: column;
      gap: 7px;
      min-width: 0;
    }

    .rf-field label {
      font-size: 12px;
      color: #c9ad70;
      font-weight: 600;
    }

    .rf-field input,
    .rf-field select,
    .rf-field textarea,
    .rf-task-card input,
    .rf-task-card select,
    .rf-task-card textarea {
      width: 100%;
      min-width: 0;
      box-sizing: border-box;
      padding: 10px;
      border: 1px solid #55472b;
      border-radius: 7px;
      background: #171717;
      color: #fff;
      font: inherit;
    }

    .rf-task-card {
      border: 1px solid #55472b;
      border-radius: 12px;
      padding: 16px;
      margin-bottom: 14px;
      background: rgba(255,255,255,0.025);
    }

    .rf-task-card h3 {
      margin: 0 0 7px;
      color: #e9c66b;
    }

    .rf-task-card p {
      color: #aaa;
      white-space: pre-wrap;
    }

    .rf-task-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-top: 14px;
    }

    .rf-task-save {
      margin-top: 14px;
      padding: 11px 18px;
      border: 0;
      border-radius: 7px;
      background: #d6ad4c;
      color: #111;
      font-weight: 700;
      cursor: pointer;
    }

    .rf-task-save:disabled {
      opacity: .5;
      cursor: wait;
    }

    .rf-task-progress {
      font-size: 12px;
      color: #d6ad4c;
    }

    .rf-task-note {
      font-size: 12px;
      color: #aaa;
      margin-top: 8px;
    }

    @media(max-width:600px) {
      .rf-task-extra,
      .rf-task-grid {
        grid-template-columns: 1fr;
      }
    }
  `;

  document.head.appendChild(style);
}

// 4. ADD TASK FORM FIELDS WITHOUT CHANGING HTML
function setupTaskForm() {
  const form = $("taskForm");

  if (!form || $("rfTaskExtra")) return;

  const extra = document.createElement("div");
  extra.id = "rfTaskExtra";
  extra.className = "rf-task-extra";

  extra.innerHTML = `
    <div class="rf-field">
      <label for="taskStatus">Task Status</label>
      <select id="taskStatus">
        ${selectOptions(TASK_STATUSES, "pending_approval")}
      </select>
    </div>

    <div class="rf-field">
      <label for="taskPriority">Priority</label>
      <select id="taskPriority">
        ${selectOptions(TASK_PRIORITIES, "medium")}
      </select>
    </div>

    <div class="rf-field">
      <label for="taskAssignee">Assign AI Employee</label>
      <select id="taskAssignee">
        <option value="">Unassigned</option>
      </select>
    </div>

    <div class="rf-field">
      <label for="taskDueAt">Deadline</label>
      <input id="taskDueAt" type="datetime-local">
    </div>
  `;

  const submitButton = form.querySelector(
    'button[type="submit"], button:not([type])'
  );

  if (submitButton) {
    form.insertBefore(extra, submitButton);
  } else {
    form.appendChild(extra);
  }
}

// 5. LOGIN SCREENS
function showLogin() {
  $("loginScreen").classList.remove("hidden");
  $("appScreen").classList.add("hidden");
}

function showApplication() {
  $("loginScreen").classList.add("hidden");
  $("appScreen").classList.remove("hidden");
}

// 6. LOGIN
$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = $("email").value.trim();
  const password = $("password").value;

  const button = $("loginForm").querySelector("button");

  button.disabled = true;
  button.textContent = "SIGNING IN...";

  showMessage($("loginMessage"), "");

  const { error } = await db.auth.signInWithPassword({
    email,
    password
  });

  button.disabled = false;
  button.textContent = "SIGN IN";

  if (error) {
    showMessage($("loginMessage"), error.message, "error");
  }
});

// 7. AUTHENTICATION STATE
db.auth.onAuthStateChange((event, session) => {
  setTimeout(async () => {
    currentSession = session;

    if (session) {
      showApplication();
      await loadDashboard();
    } else {
      showLogin();
    }
  }, 0);
});

// 8. SIGN OUT
$("logoutButton").addEventListener("click", async () => {
  const { error } = await db.auth.signOut();

  if (error) {
    showMessage($("globalMessage"), error.message, "error");
  }
});

// 9. PAGE NAVIGATION
function openPage(page) {
  document.querySelectorAll(".page-section").forEach(section => {
    section.classList.add("hidden");
  });

  const selectedPage = $("page-" + page);

  if (!selectedPage) return;

  selectedPage.classList.remove("hidden");

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const titles = {
    overview: "Command Overview",
    businesses: "Business Portfolio",
    employees: "AI Workforce",
    tasks: "Task Management",
    leads: "Leads & CRM",
    approvals: "Approval Centre"
  };

  $("pageTitle").textContent = titles[page] || "Command Center";
}

$("navigation").addEventListener("click", (event) => {
  const button = event.target.closest("[data-page]");
  if (button) openPage(button.dataset.page);
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-go]");
  if (button) openPage(button.dataset.go);
});

$("refreshButton").addEventListener("click", loadDashboard);

// 10. LOAD ALL SUPABASE DATA
async function loadDashboard() {
  if (!currentSession) return;

  showMessage($("globalMessage"), "Synchronizing database...");

  const results = await Promise.all([
    db.from("businesses")
      .select("id,name,slug")
      .order("name"),

    db.from("ai_employees")
      .select("id,name,designation,department,status")
      .order("id"),

    db.from("tasks")
      .select(`
        id,title,description,business_id,status,created_at,
        assigned_employee_id,priority,due_at,progress,
        completion_report,updated_at
      `)
      .order("created_at", { ascending: false }),

    db.from("leads")
      .select("id,business_id,buyer_name,contact_email,contact_phone,stage,source,created_at")
      .order("created_at", { ascending: false }),

    db.from("approvals")
      .select("id,business_id,action_type,summary,decision,created_at")
      .order("created_at", { ascending: false })
  ]);

  const names = [
    "Businesses",
    "AI Employees",
    "Tasks",
    "Leads",
    "Approvals"
  ];

  const errors = results
    .map((result, index) =>
      result.error
        ? names[index] + ": " + result.error.message
        : null
    )
    .filter(Boolean);

  if (errors.length) {
    showMessage(
      $("globalMessage"),
      "Database error: " + errors.join(" | "),
      "error"
    );
    return;
  }

  businesses = results[0].data || [];
  employees = results[1].data || [];
  tasks = results[2].data || [];
  leads = results[3].data || [];
  approvals = results[4].data || [];

  renderDashboard();

  showMessage(
    $("globalMessage"),
    "Database synchronized successfully.",
    "success"
  );
}

// 11. DASHBOARD COUNTERS
function renderDashboard() {
  $("businessCount").textContent = businesses.length;
  $("employeeCount").textContent = employees.length;
  $("taskCount").textContent = tasks.length;
  $("leadCount").textContent = leads.length;
  $("workforceTotal").textContent = employees.length;

  renderBusinessList();
  renderBusinessGrid();
  renderEmployeeGrid();
  renderTaskTable();
  renderRecentTasks();
  renderLeadTable();
  renderApprovalTable();
  populateBusinessSelect();
  populateEmployeeSelect();
}

// 12. BUSINESS FUNCTIONS
function businessSymbol(name) {
  const words = String(name || "").trim().split(/\s+/);

  return words
    .map(word => word[0] || "")
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function renderBusinessList() {
  $("overviewBusinesses").innerHTML = businesses.length
    ? businesses.map(business => `
        <div class="business-item">
          <div class="business-symbol">
            ${escapeHTML(businessSymbol(business.name))}
          </div>
          <div>
            <strong>${escapeHTML(business.name)}</strong>
            <small>${escapeHTML(business.slug)}</small>
          </div>
        </div>
      `).join("")
    : "<p class='muted'>No businesses available.</p>";
}

function renderBusinessGrid() {
  $("businessGrid").innerHTML = businesses.length
    ? businesses.map(business => `
        <article class="business-card">
          <div class="business-symbol">
            ${escapeHTML(businessSymbol(business.name))}
          </div>
          <h4>${escapeHTML(business.name)}</h4>
          <p>${escapeHTML(business.slug)}</p>
          <span class="status-pill">REGISTERED</span>
        </article>
      `).join("")
    : "<p class='muted'>No businesses found.</p>";
}

// 13. AI EMPLOYEE DIRECTORY
function renderEmployeeGrid() {
  $("employeeGrid").innerHTML = employees.length
    ? employees.map(employee => `
        <article class="employee-card">
          <span class="employee-id">${escapeHTML(employee.id)}</span>
          <h4>${escapeHTML(employee.name)}</h4>
          <p>${escapeHTML(employee.designation)}</p>
          <p>Department: ${escapeHTML(employee.department)}</p>
          <span class="status-pill">${escapeHTML(employee.status)}</span>
        </article>
      `).join("")
    : "<p class='muted'>No AI employees found.</p>";
}

// 14. BUSINESS AND EMPLOYEE DROPDOWNS
function businessName(id) {
  const business = businesses.find(item => item.id === id);
  return business ? business.name : "Unknown business";
}

function employeeName(id) {
  const employee = employees.find(item => String(item.id) === String(id));

  return employee
    ? employee.name + " (" + employee.id + ")"
    : "Unassigned";
}

function populateBusinessSelect() {
  $("taskBusiness").innerHTML =
    '<option value="">Select business</option>' +
    businesses.map(business => `
      <option value="${escapeHTML(business.id)}">
        ${escapeHTML(business.name)}
      </option>
    `).join("");
}

function populateEmployeeSelect() {
  const select = $("taskAssignee");
  if (!select) return;

  const previousValue = select.value;

  select.innerHTML =
    '<option value="">Unassigned</option>' +
    employees.map(employee => `
      <option value="${escapeHTML(employee.id)}">
        ${escapeHTML(employee.id)} - ${escapeHTML(employee.name)}
      </option>
    `).join("");

  if (employees.some(item => String(item.id) === previousValue)) {
    select.value = previousValue;
  }
}

function employeeOptions(selectedId) {
  return `
    <option value="">Unassigned</option>
    ${employees.map(employee => `
      <option value="${escapeHTML(employee.id)}"
        ${String(employee.id) === String(selectedId || "") ? "selected" : ""}>
        ${escapeHTML(employee.id)} - ${escapeHTML(employee.name)}
      </option>
    `).join("")}
  `;
}

// 15. TASK TABLE AND MANAGEMENT CONTROLS
function renderTaskTable() {
  const container = $("taskTable");

  container.innerHTML = tasks.length
    ? tasks.map(task => `
        <article class="rf-task-card" data-task-card="${escapeHTML(task.id)}">

          <h3>${escapeHTML(task.title)}</h3>

          <div class="rf-task-note">
            Business: ${escapeHTML(businessName(task.business_id))}
          </div>

          <p>${escapeHTML(task.description || "No description provided.")}</p>

          <div class="rf-task-grid">

            <div class="rf-field">
              <label>Status</label>
              <select data-field="status">
                ${selectOptions(TASK_STATUSES, task.status)}
              </select>
            </div>

            <div class="rf-field">
              <label>Priority</label>
              <select data-field="priority">
                ${selectOptions(TASK_PRIORITIES, task.priority || "medium")}
              </select>
            </div>

            <div class="rf-field">
              <label>Assigned AI Employee</label>
              <select data-field="assigned_employee_id">
                ${employeeOptions(task.assigned_employee_id)}
              </select>
            </div>

            <div class="rf-field">
              <label>Deadline</label>
              <input
                type="datetime-local"
                data-field="due_at"
                value="${escapeHTML(toLocalDateTime(task.due_at))}">
            </div>

            <div class="rf-field">
              <label>Progress (0–100%)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="1"
                data-field="progress"
                value="${Number(task.progress || 0)}">
            </div>

            <div class="rf-field">
              <label>Completion Report</label>
              <textarea
                rows="2"
                data-field="completion_report"
                placeholder="Write completion report...">${escapeHTML(task.completion_report || "")}</textarea>
            </div>

          </div>

          <div class="rf-task-note">
            Created: ${formatDate(task.created_at)}
            · Assigned: ${escapeHTML(employeeName(task.assigned_employee_id))}
          </div>

          <div class="rf-task-progress">
            Current progress: ${Number(task.progress || 0)}%
          </div>

          <button
            type="button"
            class="rf-task-save"
            data-save-task="${escapeHTML(task.id)}">
            SAVE TASK UPDATES
          </button>

        </article>
      `).join("")
    : "<p class='muted'>No tasks created yet.</p>";
}

// 16. SAVE TASK UPDATES
$("taskTable").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-save-task]");
  if (!button) return;

  if (!currentSession?.user?.id) {
    showMessage($("globalMessage"), "Please sign in again.", "error");
    return;
  }

  const taskId = button.dataset.saveTask;
  const card = button.closest("[data-task-card]");

  if (!card) return;

  const getValue = (field) =>
    card.querySelector(`[data-field="${field}"]`)?.value ?? "";

  const status = getValue("status");
  const priority = getValue("priority");
  const assignedEmployee = getValue("assigned_employee_id");
  const dueAt = getValue("due_at");
  let progress = Number(getValue("progress"));
  const completionReport = getValue("completion_report").trim();

  if (!TASK_STATUSES.some(item => item.value === status)) {
    showMessage($("globalMessage"), "Invalid task status.", "error");
    return;
  }

  if (!TASK_PRIORITIES.some(item => item.value === priority)) {
    showMessage($("globalMessage"), "Invalid priority.", "error");
    return;
  }

  if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
    showMessage($("globalMessage"), "Progress must be between 0 and 100.", "error");
    return;
  }

  if (status === "completed") {
    progress = 100;
  }

  const updateData = {
    status,
    priority,
    assigned_employee_id: assignedEmployee || null,
    due_at: dueAt ? new Date(dueAt).toISOString() : null,
    progress,
    completion_report: completionReport || null,
    updated_at: new Date().toISOString()
  };

  button.disabled = true;
  button.textContent = "SAVING...";

  const { error } = await db
    .from("tasks")
    .update(updateData)
    .eq("id", taskId);

  button.disabled = false;
  button.textContent = "SAVE TASK UPDATES";

  if (error) {
    showMessage($("globalMessage"), error.message, "error");
    return;
  }

  showMessage(
    $("globalMessage"),
    "Task updated successfully.",
    "success"
  );

  await loadDashboard();
  openPage("tasks");
});

// 17. RECENT TASKS
function renderRecentTasks() {
  const recent = tasks.slice(0, 5);

  $("recentTasks").innerHTML = recent.length
    ? `<table>
        <thead>
          <tr>
            <th>Task</th>
            <th>Business</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${recent.map(task => `
            <tr>
              <td>${escapeHTML(task.title)}</td>
              <td>${escapeHTML(businessName(task.business_id))}</td>
              <td>
                <span class="status-pill">
                  ${escapeHTML(statusLabel(task.status))}
                </span>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>`
    : "<p class='muted'>No recent tasks.</p>";
}

// 18. CREATE TASK
$("taskForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentSession?.user?.id) {
    showMessage($("globalMessage"), "Please sign in again.", "error");
    return;
  }

  const businessId = $("taskBusiness").value;
  const title = $("taskTitle").value.trim();
  const description = $("taskDescription").value.trim();

  const status = $("taskStatus")?.value || "pending_approval";
  const priority = $("taskPriority")?.value || "medium";
  const assignedEmployee = $("taskAssignee")?.value || "";
  const dueAt = $("taskDueAt")?.value || "";

  if (!businessId || !title) {
    showMessage(
      $("globalMessage"),
      "Business and title are required.",
      "error"
    );
    return;
  }

  const button = $("taskForm").querySelector(
    'button[type="submit"], button:not([type])'
  );

  if (button) {
    button.disabled = true;
    button.textContent = "CREATING...";
  }

  const insertData = {
    business_id: businessId,
    title,
    description: description || null,
    created_by: currentSession.user.id,
    status,
    priority,
    assigned_employee_id: assignedEmployee || null,
    due_at: dueAt ? new Date(dueAt).toISOString() : null,
    progress: 0,
    completion_report: null
  };

  const { error } = await db
    .from("tasks")
    .insert(insertData);

  if (button) {
    button.disabled = false;
    button.textContent = "CREATE TASK";
  }

  if (error) {
    showMessage($("globalMessage"), error.message, "error");
    return;
  }

  $("taskForm").reset();

  if ($("taskStatus")) $("taskStatus").value = "pending_approval";
  if ($("taskPriority")) $("taskPriority").value = "medium";

  showMessage(
    $("globalMessage"),
    "Task created successfully.",
    "success"
  );

  await loadDashboard();
  openPage("tasks");
});

// 19. LEADS TABLE
function renderLeadTable() {
  $("leadTable").innerHTML = leads.length
    ? `<table>
        <thead>
          <tr>
            <th>Buyer</th>
            <th>Business</th>
            <th>Contact</th>
            <th>Stage</th>
          </tr>
        </thead>
        <tbody>
          ${leads.map(lead => `
            <tr>
              <td>${escapeHTML(lead.buyer_name || "Unnamed buyer")}</td>
              <td>${escapeHTML(businessName(lead.business_id))}</td>
              <td>${escapeHTML(lead.contact_email || lead.contact_phone || "—")}</td>
              <td>
                <span class="status-pill">
                  ${escapeHTML(lead.stage)}
                </span>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>`
    : "<p class='muted'>No leads recorded yet.</p>";
}

// 20. APPROVALS TABLE



function renderApprovalTable() {
  const container = $("approvalTable");

  const pendingTaskList = tasks.filter(task => task.status === "pending_approval");






  const pendingHTML = pendingTaskList.length > 0
    ? pendingTaskList.map(task => `
        <article class="rf-task-card"
          data-approval-card="${escapeHTML(task.id)}">

          <h3>${escapeHTML(task.title)}</h3>

          <p>
            Business: ${escapeHTML(businessName(task.business_id))}
          </p>

          <p>
            ${escapeHTML(task.description || "No description provided.")}
          </p>

          <div class="rf-task-note">
            Priority: ${escapeHTML(priorityLabel(task.priority || "medium"))}
            <br>
            Assigned: ${escapeHTML(employeeName(task.assigned_employee_id))}
            <br>
            Created: ${formatDate(task.created_at)}
          </div>

          <div class="rf-task-grid">
            <button type="button"
              class="rf-task-save"
              data-approval-action="approve"
              data-task-id="${escapeHTML(task.id)}">
              ✓ APPROVE TASK
            </button>

            <button type="button"
              class="rf-task-save"
              style="background:#8b3030;color:white"
              data-approval-action="reject"
              data-task-id="${escapeHTML(task.id)}">
              ✕ REJECT TASK
            </button>
          </div>
        </article>
      `).join("")
    : "<p class='muted'>No tasks waiting for approval.</p>";

  const historyHTML = (approvals || []).length > 0
    ? approvals.map(item => `
        <tr>
          <td>${escapeHTML(item.action_type)}</td>
          <td>${escapeHTML(businessName(item.business_id))}</td>
          <td>${escapeHTML(item.summary)}</td>
          <td>${escapeHTML(item.decision)}</td>
        </tr>
      `).join("")
    : `<tr><td colspan="4">No approval records.</td></tr>`;

  container.innerHTML = `
    <h3>Pending Founder Approvals (${pendingTaskList.length})</h3>

    ${pendingHTML}

    <hr>

    <h3>Approval History</h3>

    <table>
      <thead>
        <tr>
          <th>Action</th>
          <th>Business</th>
          <th>Summary</th>
          <th>Decision</th>
        </tr>
      </thead>
      <tbody>${historyHTML}</tbody>
    </table>
  `;
}


$("approvalTable").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-approval-action]");
  if (!button) return;

  if (!currentSession?.user?.id) {
    showMessage($("globalMessage"), "Please sign in again.", "error");
    return;
  }

  const taskId = button.dataset.taskId;
  const action = button.dataset.approvalAction;

  const task = (tasks || []).find(item => item.id === taskId);

  if (!task) {
    showMessage($("globalMessage"), "Task not found.", "error");
    return;
  }

  const decision = action === "approve" ? "approved" : "rejected";
  const newStatus = action === "approve" ? "approved" : "cancelled";

  const remarks = prompt(
    "Founder Remarks (optional):",
    ""
  );

  if (remarks === null) return;

  const confirmation = action === "approve"
    ? "Are you sure you want to approve this task?"
    : "Are you sure you want to reject this task?";

  if (!confirm(confirmation)) return;

  button.disabled = true;
  button.textContent = "PROCESSING...";

  const decidedAt = new Date().toISOString();

  // STEP 1: Save approval decision record

  const { data: approvalRecord, error: approvalError } = await db
    .from("approvals")
    .insert({
      business_id: task.business_id,
      task_id: task.id,
      action_type: action === "approve"
        ? "task_approval"
        : "task_rejection",
      summary: task.title,
      requested_by: task.created_by || null,
      decision: decision,
      decided_by: currentSession.user.id,
      decided_at: decidedAt,
      founder_remarks: remarks.trim() || null
    })
    .select("id")
    .single();

  if (approvalError) {
    button.disabled = false;
    button.textContent = action === "approve"
      ? "✓ APPROVE TASK"
      : "✕ REJECT TASK";

    showMessage(
      $("globalMessage"),
      "Approval record failed: " + approvalError.message,
      "error"
    );
    return;
  }

  // STEP 2: Update original task

  const { data, error } = await db
    .from("tasks")
    .update({
      status: newStatus,
      updated_at: decidedAt
    })
    .eq("id", taskId)
    .eq("status", "pending_approval")
    .select("id");

  if (error || !data || data.length === 0) {

    // Remove incomplete approval record
    const { error: cleanupError } = await db
      .from("approvals")
      .delete()
      .eq("id", approvalRecord.id);

    button.disabled = false;
    button.textContent = action === "approve"
      ? "✓ APPROVE TASK"
      : "✕ REJECT TASK";

    let message = error
      ? "Task update failed: " + error.message
      : "Task was already processed or could not be updated.";

    if (cleanupError) {
      message += " Approval cleanup also failed: " + cleanupError.message;
    }

    showMessage($("globalMessage"), message, "error");

    await loadDashboard();
    openPage("approvals");
    return;
  }

  // STEP 3: Refresh dashboard and history

  showMessage(
    $("globalMessage"),
    action === "approve"
      ? "Task approved. Approval record saved successfully."
      : "Task rejected. Approval record saved successfully.",
    "success"
  );

  await loadDashboard();
  openPage("approvals");
});



// 21. INITIALIZE
addTaskStyles();
setupTaskForm();

console.log("RAJWADI FORCE Command Center v0.2 initialized.");
