async function apiPost(endpoint, data) {
  const res = await fetch(`/api${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json;
}

function showToast(message, type = "success") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => toast.classList.remove("show"), 4000);
}

function getHoneypot(form) {
  return { website: form.querySelector('[name="website"]')?.value || "" };
}

function bindMobileNav() {
  document.getElementById("menuToggle").addEventListener("click", () => {
    document.getElementById("navLinks").classList.toggle("open");
  });
  document.querySelectorAll(".nav-links a").forEach((link) => {
    link.addEventListener("click", () => {
      document.getElementById("navLinks").classList.remove("open");
    });
  });
}

async function loadClasses() {
  const tbody = document.getElementById("scheduleBody");
  try {
    const res = await fetch("/api/classes");
    const { classes } = await res.json();
    tbody.innerHTML = classes
      .map(
        (c) => `
      <tr>
        <td>${c.name}</td>
        <td>${c.instructor}</td>
        <td>${c.day}</td>
        <td>${c.time}</td>
        <td>${c.spots} spots</td>
        <td><button class="btn btn-outline btn-sm book-btn" data-class="${c.name}">Book</button></td>
      </tr>`
      )
      .join("");

    document.querySelectorAll(".book-btn").forEach((btn) => {
      btn.addEventListener("click", () => openBookingModal(btn.dataset.class));
    });
  } catch {
    tbody.innerHTML = `<tr><td colspan="6">Could not load schedule. Please refresh.</td></tr>`;
  }
}

function openMembershipModal(plan) {
  document.getElementById("membershipPlan").value = plan;
  document.getElementById("membershipModal").classList.add("open");
}

function openBookingModal(className) {
  document.getElementById("bookingClassName").value = className;
  document.getElementById("bookingModal").classList.add("open");
}

function closeModals() {
  document.querySelectorAll(".modal-overlay").forEach((m) => m.classList.remove("open"));
}

function bindModals() {
  document.querySelectorAll("[data-plan]").forEach((btn) => {
    btn.addEventListener("click", () => openMembershipModal(btn.dataset.plan));
  });

  document.querySelectorAll(".modal-close, .modal-cancel").forEach((btn) => {
    btn.addEventListener("click", closeModals);
  });

  document.querySelectorAll(".modal-overlay").forEach((overlay) => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModals();
    });
  });
}

async function bindForms() {
  document.getElementById("contactForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const data = {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        message: form.message.value.trim(),
        ...getHoneypot(form),
      };
      const result = await apiPost("/contact", data);
      showToast(result.message);
      form.reset();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById("membershipForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const result = await apiPost("/membership", {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        phone: form.phone.value.trim(),
        plan: form.plan.value,
        message: form.message.value.trim(),
        ...getHoneypot(form),
      });
      showToast(result.message);
      form.reset();
      closeModals();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById("bookingForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const result = await apiPost("/book-class", {
        name: form.name.value.trim(),
        email: form.email.value.trim(),
        className: form.className.value,
        preferredDate: form.preferredDate.value || undefined,
        ...getHoneypot(form),
      });
      showToast(result.message);
      form.reset();
      closeModals();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById("newsletterForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    try {
      const result = await apiPost("/newsletter", {
        email: form.email.value.trim(),
        ...getHoneypot(form),
      });
      showToast(result.message);
      form.reset();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  bindMobileNav();
  bindModals();
  bindForms();
  loadClasses();
});
