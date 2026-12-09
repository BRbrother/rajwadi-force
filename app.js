
/* =========================================
   RAJWADI FORCE - COMMAND CENTER v0.1
   Supabase + GitHub Pages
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

function showLogin() {
  $("loginScreen").classList.remove("hidden");
  $("appScreen").classList.add("hidden");
}

function showApplication() {
  $("loginScreen").classList.add("hidden");
  $("appScreen").classList.remove("hidden");
}

// 3. LOGIN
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

// 4. AUTHENTICATION STATE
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

// 5. SIGN OUT
$("logoutButton").addEventListener("click", async () => {
  const { error } = await db.auth.signOut();

  if (error) {
    showMessage($("globalMessage"), error.message, "error");
  }
});

// 6. PAGE NAVIGATION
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

// 7. LOAD ALL SUPABASE DATA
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
      .select("id,title,description,business_id,status,created_at")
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
    .map((result, index) => result.error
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

// 8. DASHBOARD COUNTERS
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
}

// 9. BUSINESS LIST
function businessSymbol(name) {
  const words = String(name || "").trim().split(/\s+/);
  return words.map(word => word[0] || "").join("").slice(0, 2).toUpperCase();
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

// 10. AI EMPLOYEE DIRECTORY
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

// 11. TASK TABLE
function businessName(id) {
  const business = businesses.find(item => item.id === id);
  return business ? business.name : "Unknown business";
}

function renderTaskTable() {
  const rows = tasks.map(task => `
    <tr>
      <td>${escapeHTML(task.title)}</td>
      <td>${escapeHTML(businessName(task.business_id))}</td>
      <td><span class="status-pill">${escapeHTML(task.status)}</span></td>
      <td>${formatDate(task.created_at)}</td>
    </tr>
  `);

  $("taskTable").innerHTML = rows.length
    ? `<table>
        <thead><tr>
          <th>Task</th><th>Business</th><th>Status</th><th>Date</th>
        </tr></thead>
        <tbody>${rows.join("")}</tbody>
      </table>`
    : "<p class='muted'>No tasks created yet.</p>";
}

function renderRecentTasks() {
  const recent = tasks.slice(0, 5);

  $("recentTasks").innerHTML = recent.length
    ? `<table>
        <thead><tr>
          <th>Task</th><th>Business</th><th>Status</th>
        </tr></thead>
        <tbody>
          ${recent.map(task => `
            <tr>
              <td>${escapeHTML(task.title)}</td>
              <td>${escapeHTML(businessName(task.business_id))}</td>
              <td><span class="status-pill">${escapeHTML(task.status)}</span></td>
            </tr>
          `).join("")}
        </tbody>
      </table>`
    : "<p class='muted'>No recent tasks.</p>";
}

// 12. BUSINESS DROPDOWN
function populateBusinessSelect() {
  $("taskBusiness").innerHTML =
    '<option value="">Select business</option>' +
    businesses.map(business => `
      <option value="${escapeHTML(business.id)}">
        ${escapeHTML(business.name)}
      </option>
    `).join("");
}

// 13. CREATE TASK
$("taskForm").addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentSession?.user?.id) {
    showMessage($("globalMessage"), "Please sign in again.", "error");
    return;
  }

  const businessId = $("taskBusiness").value;
  const title = $("taskTitle").value.trim();
  const description = $("taskDescription").value.trim();

  if (!businessId || !title) {
    showMessage($("globalMessage"), "Business and title are required.", "error");
    return;
  }

  const button = $("taskForm").querySelector("button");
  button.disabled = true;
  button.textContent = "CREATING...";

  const { error } = await db.from("tasks").insert({
    business_id: businessId,
    title,
    description: description || null,
    created_by: currentSession.user.id
  });

  button.disabled = false;
  button.textContent = "CREATE TASK";

  if (error) {
    showMessage($("globalMessage"), error.message, "error");
    return;
  }

  $("taskForm").reset();

  showMessage($("globalMessage"), "Task created successfully.", "success");
  await loadDashboard();
  openPage("tasks");
});

// 14. LEADS TABLE
function renderLeadTable() {
  $("leadTable").innerHTML = leads.length
    ? `<table>
        <thead><tr>
          <th>Buyer</th><th>Business</th><th>Contact</th><th>Stage</th>
        </tr></thead>
        <tbody>
          ${leads.map(lead => `
            <tr>
              <td>${escapeHTML(lead.buyer_name || "Unnamed buyer")}</td>
              <td>${escapeHTML(businessName(lead.business_id))}</td>
              <td>${escapeHTML(lead.contact_email || lead.contact_phone || "—")}</td>
              <td><span class="status-pill">${escapeHTML(lead.stage)}</span></td>
            </tr>
          `).join("")}
        </tbody>
      </table>`
    : "<p class='muted'>No leads recorded yet.</p>";
}

// 15. APPROVALS TABLE
function renderApprovalTable() {
  $("approvalTable").innerHTML = approvals.length
    ? `<table>
        <thead><tr>
          <th>Action</th><th>Business</th><th>Summary</th><th>Decision</th>
        </tr></thead>
        <tbody>
          ${approvals.map(item => `
            <tr>
              <td>${escapeHTML(item.action_type)}</td>
              <td>${escapeHTML(businessName(item.business_id))}</td>
              <td>${escapeHTML(item.summary)}</td>
              <td><span class="status-pill">${escapeHTML(item.decision)}</span></td>
            </tr>
          `).join("")}
        </tbody>
      </table>`
    : "<p class='muted'>No approval requests yet.</p>";
}
