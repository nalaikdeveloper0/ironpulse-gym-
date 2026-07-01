async function api(path, options = {}) {
  const res = await fetch(`/api/admin${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const adminEmail = document.getElementById("adminEmail");
const logoutBtn = document.getElementById("logoutBtn");
const tableBody = document.getElementById("tableBody");

let currentTab = "contacts";

async function checkSession() {
  try {
    const me = await api("/me");
    showDashboard(me.email);
  } catch {
    showLogin();
  }
}

function showLogin() {
  loginView.classList.remove("hidden");
  dashboardView.classList.add("hidden");
}

function showDashboard(email) {
  adminEmail.textContent = email;
  loginView.classList.add("hidden");
  dashboardView.classList.remove("hidden");
  loadStats();
  loadTab(currentTab);
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginError.textContent = "";
  try {
    await api("/login", {
      method: "POST",
      body: JSON.stringify({
        email: loginForm.email.value.trim(),
        password: loginForm.password.value,
      }),
    });
    showDashboard(loginForm.email.value.trim());
    loginForm.reset();
  } catch (err) {
    loginError.textContent = err.message;
  }
});

logoutBtn.addEventListener("click", async () => {
  await api("/logout", { method: "POST" });
  showLogin();
});

async function loadStats() {
  const stats = await api("/stats");
  document.getElementById("statContacts").textContent = stats.newContacts;
  document.getElementById("statMemberships").textContent = stats.newMemberships;
  document.getElementById("statBookings").textContent = stats.newBookings;
  document.getElementById("statSubscribers").textContent = stats.subscribers;
}

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    currentTab = tab.dataset.tab;
    loadTab(currentTab);
  });
});

async function loadTab(tab) {
  const endpoints = {
    contacts: "/contacts",
    memberships: "/memberships",
    bookings: "/bookings",
  };

  const headers = {
    contacts: ["Name", "Email", "Phone", "Message", "Status", "Date", ""],
    memberships: ["Name", "Email", "Plan", "Phone", "Message", "Status", "Date", ""],
    bookings: ["Name", "Email", "Class", "Date", "Status", "Submitted", ""],
  };

  document.getElementById("tableHead").innerHTML = `<tr>${headers[tab].map((h) => `<th>${h}</th>`).join("")}</tr>`;

  const { items } = await api(endpoints[tab]);
  const tableKey = tab === "bookings" ? "bookings" : tab;

  tableBody.innerHTML = items
    .map((item) => {
      if (tab === "contacts") {
        return `<tr>
          <td>${esc(item.name)}</td><td>${esc(item.email)}</td><td>${esc(item.phone || "—")}</td>
          <td>${esc(item.message)}</td><td>${badge(item.status)}</td><td>${formatDate(item.created_at)}</td>
          <td>${actionBtn(tableKey, item)}</td></tr>`;
      }
      if (tab === "memberships") {
        return `<tr>
          <td>${esc(item.name)}</td><td>${esc(item.email)}</td><td>${esc(item.plan)}</td>
          <td>${esc(item.phone || "—")}</td><td>${esc(item.message || "—")}</td>
          <td>${badge(item.status)}</td><td>${formatDate(item.created_at)}</td>
          <td>${actionBtn(tableKey, item)}</td></tr>`;
      }
      return `<tr>
        <td>${esc(item.name)}</td><td>${esc(item.email)}</td><td>${esc(item.class_name)}</td>
        <td>${esc(item.preferred_date || "—")}</td><td>${badge(item.status)}</td>
        <td>${formatDate(item.created_at)}</td><td>${actionBtn(tableKey, item)}</td></tr>`;
    })
    .join("") || `<tr><td colspan="8">No records yet.</td></tr>`;

  tableBody.querySelectorAll("[data-mark]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await api(`/${btn.dataset.table}/${btn.dataset.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: "handled" }),
      });
      loadStats();
      loadTab(currentTab);
    });
  });
}

function actionBtn(table, item) {
  if (item.status === "handled") return "—";
  return `<button class="btn-outline" data-mark="1" data-table="${table}" data-id="${item.id}">Mark handled</button>`;
}

function badge(status) {
  return `<span class="badge ${status}">${status}</span>`;
}

function formatDate(iso) {
  return new Date(iso).toLocaleString();
}

function esc(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

checkSession();
