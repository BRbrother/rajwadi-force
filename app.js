
/* =========================================
   RAJWADI FORCE - COMMAND CENTER v0.3
   Supabase + GitHub Pages
   Task Management V2
   CRM + Follow-up Tracker V1
========================================= */

// 1. SUPABASE CONFIGURATION
const SUPABASE_URL = "https://qsfrmpmmkwnhdbiujasg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_IxZTC4moKKbMD_7GZ9jkIg_UH71Z-l2";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

// 2. APP DATA
let leadBusinessFilter = "all";
let leadFollowUpFilter = "all";

const LEAD_STAGES = [
  { value: "new", label: "New" },
  { value: "qualified", label: "Qualified" },
  { value: "contacted", label: "Contacted" },
  { value: "quotation", label: "Quotation" },
  { value: "won", label: "Won" },
  { value: "lost", label: "Lost" }
];

const LEAD_CONSENT = [
  { value: "unknown", label: "Unknown" },
  { value: "consented", label: "Consented" },
  { value: "opted_out", label: "Opted Out" },
  { value: "not_required", label: "Not Required" }
];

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

// FOLLOW-UP DATE CLASSIFICATION
function getLeadFollowUpBucket(value) {
  if (!value) return "no_date";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "no_date";
  }

  const now = new Date();

  const todayStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);

  const sevenDayBoundary = new Date(todayStart);
  sevenDayBoundary.setDate(sevenDayBoundary.getDate() + 7);

  if (date < todayStart) return "overdue";
  if (date < tomorrowStart) return "today";
  if (date < sevenDayBoundary) return "upcoming";

  return "later";
}

function followUpLabel(bucket) {
  const labels = {
    overdue: "OVERDUE",
    today: "DUE TODAY",
    upcoming: "UPCOMING",
    later: "LATER",
    no_date: "NO FOLLOW-UP"
  };

  return labels[bucket] || "NO FOLLOW-UP";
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

    .rf-followup-stats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
      margin: 16px 0 22px;
    }

    .rf-followup-stat {
      border: 1px solid #55472b;
      border-radius: 10px;
      padding: 14px;
      background: rgba(255,255,255,0.025);
      min-width: 0;
    }

    .rf-followup-stat small {
      display: block;
      color: #aaa;
      font-size: 11px;
      margin-bottom: 7px;
    }

    .rf-followup-stat strong {
      color: #e9c66b;
      font-size: 24px;
    }

    .rf-followup-filters {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      margin-bottom: 20px;
    }

    .rf-followup-status {
      display: inline-block;
      padding: 5px 9px;
      margin: 5px 0;
      border-radius: 5px;
      border: 1px solid #806b3d;
      color: #e9c66b;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: .4px;
    }

    .rf-record-contact {
      margin: 14px 0 0 8px;
      padding: 11px 18px;
      border: 1px solid #806b3d;
      border-radius: 7px;
      background: transparent;
      color: #e9c66b;
      font-weight: 700;
      cursor: pointer;
    }

    .rf-record-contact:disabled {
      opacity: .5;
      cursor: wait;
    }

    @media(max-width:600px) {
      .rf-task-extra,
      .rf-task-grid,
      .rf-followup-filters {
        grid-template-columns: 1fr;
      }

      .rf-followup-stats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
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
      .select(`
        id,
        business_id,
        buyer_name,
        company_name,
        contact_email,
        contact_phone,
        source,
        consent_status,
        stage,
        assigned_employee_id,
        deal_value,
        next_follow_up,
        last_contacted_at,
        lead_notes,
        created_at,
        updated_at
      `)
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

// 19. LEADS TABLE + FOLLOW-UP TRACKER
function renderLeadTable() {
  const container = $("leadTable");
  if (!container) return;

  const followUpCounts = {
    overdue: 0,
    today: 0,
    upcoming: 0,
    no_date: 0
  };

  leads.forEach(lead => {
    const bucket = getLeadFollowUpBucket(lead.next_follow_up);

    if (Object.prototype.hasOwnProperty.call(followUpCounts, bucket)) {
      followUpCounts[bucket]++;
    }
  });

  let filteredLeads = leadBusinessFilter === "all"
    ? [...leads]
    : leads.filter(lead => lead.business_id === leadBusinessFilter);

  if (leadFollowUpFilter !== "all") {
    filteredLeads = filteredLeads.filter(lead => {
      const bucket = getLeadFollowUpBucket(lead.next_follow_up);

      if (leadFollowUpFilter === "next7") {
        return bucket === "upcoming";
      }

      return bucket === leadFollowUpFilter;
    });
  }

  const businessOptions = businesses.map(business => `
    <option value="${escapeHTML(business.id)}">
      ${escapeHTML(business.name)}
    </option>
  `).join("");

  const leadCards = filteredLeads.length
    ? filteredLeads.map(lead => {
      const followUpBucket = getLeadFollowUpBucket(lead.next_follow_up);

      return `
      <article class="rf-task-card" data-lead-card="${escapeHTML(lead.id)}">

        <h3>${escapeHTML(lead.buyer_name || "Unnamed Buyer")}</h3>

        <p>
          Business: ${escapeHTML(businessName(lead.business_id))}
        </p>

        <span class="rf-followup-status">
          ${escapeHTML(followUpLabel(followUpBucket))}
        </span>

        <div class="rf-task-grid">

          <div class="rf-field">
            <label>Buyer Name</label>
            <input data-lead-field="buyer_name"
              value="${escapeHTML(lead.buyer_name || "")}">
          </div>

          <div class="rf-field">
            <label>Company Name</label>
            <input data-lead-field="company_name"
              value="${escapeHTML(lead.company_name || "")}">
          </div>

          <div class="rf-field">
            <label>Email</label>
            <input type="email"
              data-lead-field="contact_email"
              value="${escapeHTML(lead.contact_email || "")}">
          </div>

          <div class="rf-field">
            <label>Phone</label>
            <input data-lead-field="contact_phone"
              value="${escapeHTML(lead.contact_phone || "")}">
          </div>

          <div class="rf-field">
            <label>Lead Source</label>
            <input data-lead-field="source"
              value="${escapeHTML(lead.source || "")}">
          </div>

          <div class="rf-field">
            <label>Sales Stage</label>
            <select data-lead-field="stage">
              ${selectOptions(LEAD_STAGES, lead.stage)}
            </select>
          </div>

          <div class="rf-field">
            <label>Assign AI Employee</label>
            <select data-lead-field="assigned_employee_id">
              ${employeeOptions(lead.assigned_employee_id)}
            </select>
          </div>

          <div class="rf-field">
            <label>Consent Status</label>
            <select data-lead-field="consent_status">
              ${selectOptions(LEAD_CONSENT, lead.consent_status)}
            </select>
          </div>

          <div class="rf-field">
            <label>Deal Value (₹)</label>
            <input type="number"
              min="0"
              step="0.01"
              data-lead-field="deal_value"
              value="${lead.deal_value ?? ""}">
          </div>

          <div class="rf-field">
            <label>Next Follow-up</label>
            <input type="datetime-local"
              data-lead-field="next_follow_up"
              value="${escapeHTML(toLocalDateTime(lead.next_follow_up))}">
          </div>

          <div class="rf-field">
            <label>Lead Notes</label>
            <textarea rows="3"
              data-lead-field="lead_notes">${escapeHTML(lead.lead_notes || "")}</textarea>
          </div>

        </div>

        <div class="rf-task-note">
          Created: ${formatDate(lead.created_at)}
          <br>
          Next Follow-up: ${formatDate(lead.next_follow_up)}
          <br>
          Last Contacted: ${formatDate(lead.last_contacted_at)}
        </div>

        <button type="button"
          class="rf-task-save"
          data-save-lead="${escapeHTML(lead.id)}">
          SAVE LEAD UPDATES
        </button>

        <button type="button"
          class="rf-record-contact"
          data-record-contact="${escapeHTML(lead.id)}">
          RECORD CONTACT
        </button>

      </article>
    `;
    }).join("")
    : "<p class='muted'>No leads found for this filter.</p>";

  container.innerHTML = `
    <h3>Lead Management CRM</h3>

    <div class="rf-followup-stats">

      <div class="rf-followup-stat">
        <small>OVERDUE FOLLOW-UPS</small>
        <strong>${followUpCounts.overdue}</strong>
      </div>

      <div class="rf-followup-stat">
        <small>DUE TODAY</small>
        <strong>${followUpCounts.today}</strong>
      </div>

      <div class="rf-followup-stat">
        <small>NEXT 7 DAYS</small>
        <strong>${followUpCounts.upcoming}</strong>
      </div>

      <div class="rf-followup-stat">
        <small>NO FOLLOW-UP DATE</small>
        <strong>${followUpCounts.no_date}</strong>
      </div>

    </div>

    <div class="rf-followup-filters">

      <div class="rf-field">
        <label>Filter by Business</label>
        <select id="rfLeadBusinessFilter">
          <option value="all">All Businesses</option>
          ${businesses.map(business => `
            <option value="${escapeHTML(business.id)}"
              ${leadBusinessFilter === business.id ? "selected" : ""}>
              ${escapeHTML(business.name)}
            </option>
          `).join("")}
        </select>
      </div>

      <div class="rf-field">
        <label>Filter by Follow-up</label>
        <select id="rfLeadFollowUpFilter">
          <option value="all" ${leadFollowUpFilter === "all" ? "selected" : ""}>
            All Follow-ups
          </option>
          <option value="overdue" ${leadFollowUpFilter === "overdue" ? "selected" : ""}>
            Overdue
          </option>
          <option value="today" ${leadFollowUpFilter === "today" ? "selected" : ""}>
            Due Today
          </option>
          <option value="next7" ${leadFollowUpFilter === "next7" ? "selected" : ""}>
            Next 7 Days
          </option>
          <option value="no_date" ${leadFollowUpFilter === "no_date" ? "selected" : ""}>
            No Follow-up Date
          </option>
        </select>
      </div>

    </div>

    <h3>Add New Lead</h3>

    <form id="rfLeadForm" class="rf-task-card">

      <div class="rf-task-grid">

        <div class="rf-field">
          <label>Business *</label>
          <select name="business_id" required>
            <option value="">Select Business</option>
            ${businessOptions}
          </select>
        </div>

        <div class="rf-field">
          <label>Buyer Name</label>
          <input name="buyer_name" placeholder="Buyer name">
        </div>

        <div class="rf-field">
          <label>Company Name</label>
          <input name="company_name" placeholder="Company">
        </div>

        <div class="rf-field">
          <label>Phone</label>
          <input name="contact_phone" placeholder="Phone number">
        </div>

        <div class="rf-field">
          <label>Email</label>
          <input name="contact_email" type="email" placeholder="Email">
        </div>

        <div class="rf-field">
          <label>Lead Source</label>
          <input name="source" placeholder="Website, Referral, LinkedIn...">
        </div>

        <div class="rf-field">
          <label>Sales Stage</label>
          <select name="stage">
            ${selectOptions(LEAD_STAGES, "new")}
          </select>
        </div>

        <div class="rf-field">
          <label>Consent Status</label>
          <select name="consent_status">
            ${selectOptions(LEAD_CONSENT, "unknown")}
          </select>
        </div>

        <div class="rf-field">
          <label>Assign AI Employee</label>
          <select name="assigned_employee_id">
            ${employeeOptions("")}
          </select>
        </div>

        <div class="rf-field">
          <label>Deal Value (₹)</label>
          <input name="deal_value" type="number" min="0" step="0.01">
        </div>

        <div class="rf-field">
          <label>Next Follow-up</label>
          <input name="next_follow_up" type="datetime-local">
        </div>

        <div class="rf-field">
          <label>Lead Notes</label>
          <textarea name="lead_notes" rows="3"
            placeholder="Buyer requirements, discussion, etc."></textarea>
        </div>

      </div>

      <button type="submit" class="rf-task-save">
        + CREATE NEW LEAD
      </button>

    </form>

    <hr>

    <h3>Lead Pipeline (${filteredLeads.length})</h3>

    ${leadCards}
  `;
}

// CRM EVENT LISTENERS
const leadContainer = $("leadTable");

if (leadContainer && !leadContainer.dataset.crmBound) {

  leadContainer.dataset.crmBound = "true";

  // BUSINESS AND FOLLOW-UP FILTERS
  leadContainer.addEventListener("change", event => {
    if (event.target.id === "rfLeadBusinessFilter") {
      leadBusinessFilter = event.target.value;
      renderLeadTable();
    }

    if (event.target.id === "rfLeadFollowUpFilter") {
      leadFollowUpFilter = event.target.value;
      renderLeadTable();
    }
  });

  // CREATE LEAD
  leadContainer.addEventListener("submit", async event => {

    if (event.target.id !== "rfLeadForm") return;

    event.preventDefault();

    if (!currentSession?.user?.id) {
      showMessage($("globalMessage"), "Please sign in again.", "error");
      return;
    }

    const form = event.target;
    const formData = new FormData(form);

    const dealValueRaw = formData.get("deal_value");
    const dealValue = dealValueRaw === ""
      ? null
      : Number(dealValueRaw);

    if (dealValue !== null &&
        (!Number.isFinite(dealValue) || dealValue < 0)) {
      showMessage($("globalMessage"), "Invalid deal value.", "error");
      return;
    }

    const followUp = formData.get("next_follow_up");

    const insertData = {
      business_id: formData.get("business_id"),
      buyer_name: formData.get("buyer_name")?.trim() || null,
      company_name: formData.get("company_name")?.trim() || null,
      contact_email: formData.get("contact_email")?.trim() || null,
      contact_phone: formData.get("contact_phone")?.trim() || null,
      source: formData.get("source")?.trim() || null,
      stage: formData.get("stage"),
      consent_status: formData.get("consent_status"),
      assigned_employee_id: formData.get("assigned_employee_id") || null,
      deal_value: dealValue,
      next_follow_up: followUp
        ? new Date(followUp).toISOString()
        : null,
      lead_notes: formData.get("lead_notes")?.trim() || null,
      updated_at: new Date().toISOString()
    };

    const button = form.querySelector('button[type="submit"]');

    button.disabled = true;
    button.textContent = "CREATING LEAD...";

    const { error } = await db
      .from("leads")
      .insert(insertData);

    button.disabled = false;
    button.textContent = "+ CREATE NEW LEAD";

    if (error) {
      showMessage($("globalMessage"), error.message, "error");
      return;
    }

    showMessage($("globalMessage"), "New lead created successfully.", "success");

    await loadDashboard();
    openPage("leads");
  });

  // SAVE LEAD UPDATES + RECORD CONTACT
  leadContainer.addEventListener("click", async event => {

    // RECORD CONTACT
    const contactButton = event.target.closest("[data-record-contact]");

    if (contactButton) {

      if (!currentSession?.user?.id) {
        showMessage($("globalMessage"), "Please sign in again.", "error");
        return;
      }

      const leadId = contactButton.dataset.recordContact;
      const lead = leads.find(item => item.id === leadId);

      if (!lead) {
        showMessage($("globalMessage"), "Lead not found.", "error");
        return;
      }

      if (!confirm(
        "Confirm that you have contacted this lead? This only records the contact time. It will not send a message."
      )) {
        return;
      }

      contactButton.disabled = true;
      contactButton.textContent = "RECORDING...";

      const contactedAt = new Date().toISOString();

      const { data, error } = await db
        .from("leads")
        .update({
          last_contacted_at: contactedAt,
          updated_at: contactedAt
        })
        .eq("id", leadId)
        .select("id");

      if (error || !data || data.length === 0) {
        contactButton.disabled = false;
        contactButton.textContent = "RECORD CONTACT";

        showMessage(
          $("globalMessage"),
          error ? error.message : "Contact record could not be saved.",
          "error"
        );

        return;
      }

      showMessage(
        $("globalMessage"),
        "Contact time recorded successfully.",
        "success"
      );

      await loadDashboard();
      openPage("leads");
      return;
    }

    // SAVE LEAD UPDATES
    const button = event.target.closest("[data-save-lead]");
    if (!button) return;

    if (!currentSession?.user?.id) {
      showMessage($("globalMessage"), "Please sign in again.", "error");
      return;
    }

    const leadId = button.dataset.saveLead;
    const card = button.closest("[data-lead-card]");

    if (!card) return;

    const lead = leads.find(item => item.id === leadId);

    if (!lead) {
      showMessage($("globalMessage"), "Lead not found.", "error");
      return;
    }

    const getValue = field =>
      card.querySelector(`[data-lead-field="${field}"]`)?.value ?? "";

    const stage = getValue("stage");
    const consent = getValue("consent_status");
    const dealRaw = getValue("deal_value");

    if (!LEAD_STAGES.some(item => item.value === stage)) {
      showMessage($("globalMessage"), "Invalid lead stage.", "error");
      return;
    }

    if (!LEAD_CONSENT.some(item => item.value === consent)) {
      showMessage($("globalMessage"), "Invalid consent status.", "error");
      return;
    }

    const dealValue = dealRaw === "" ? null : Number(dealRaw);

    if (dealValue !== null &&
        (!Number.isFinite(dealValue) || dealValue < 0)) {
      showMessage($("globalMessage"), "Invalid deal value.", "error");
      return;
    }

    const followUp = getValue("next_follow_up");

    const updateData = {
      buyer_name: getValue("buyer_name").trim() || null,
      company_name: getValue("company_name").trim() || null,
      contact_email: getValue("contact_email").trim() || null,
      contact_phone: getValue("contact_phone").trim() || null,
      source: getValue("source").trim() || null,
      stage,
      consent_status: consent,
      assigned_employee_id: getValue("assigned_employee_id") || null,
      deal_value: dealValue,
      next_follow_up: followUp
        ? new Date(followUp).toISOString()
        : null,
      lead_notes: getValue("lead_notes").trim() || null,
      updated_at: new Date().toISOString()
    };

    if (lead.stage !== "contacted" && stage === "contacted") {
      updateData.last_contacted_at = new Date().toISOString();
    }

    button.disabled = true;
    button.textContent = "SAVING...";

    const { data, error } = await db
      .from("leads")
      .update(updateData)
      .eq("id", leadId)
      .select("id");

    button.disabled = false;
    button.textContent = "SAVE LEAD UPDATES";

    if (error) {
      showMessage($("globalMessage"), error.message, "error");
      return;
    }

    if (!data || data.length === 0) {
      showMessage($("globalMessage"), "Lead was not updated. Check permissions.", "error");
      return;
    }

    showMessage($("globalMessage"), "Lead updated successfully.", "success");

    await loadDashboard();
    openPage("leads");
  });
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

// APPROVAL ACTIONS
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

  // STEP 1: SAVE APPROVAL DECISION RECORD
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

  // STEP 2: UPDATE ORIGINAL TASK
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

    // REMOVE INCOMPLETE APPROVAL RECORD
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

  // STEP 3: REFRESH DASHBOARD AND HISTORY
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

console.log("RAJWADI FORCE Command Center v0.3 initialized.");
