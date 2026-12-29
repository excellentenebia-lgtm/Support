// Front-end demonstration only. The password is visible in public app.js.
const $ = (id) => document.getElementById(id);
function showDashboard(authenticated) {
  $("loginView").classList.toggle("hidden", authenticated);
  $("dashboardView").classList.toggle("hidden", !authenticated);
}
$("loginForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if ($("password").value === window.SUPPORT_ADMIN_PASSWORD) {
    $("password").value = "";
    $("loginMessage").textContent = "";
    showDashboard(true);
  } else {
    $("loginMessage").textContent = "Incorrect password.";
  }
});
$("logoutBtn").addEventListener("click", () => showDashboard(false));
$("themeToggle").addEventListener("click", () => document.body.classList.toggle("dark"));
$("refreshBtn").addEventListener("click", () => {
  $("applicantRows").innerHTML = '<tr><td colspan="6">No live applications are connected in this demo.</td></tr>';
  $("totalCount").textContent = "0";
  $("pendingCount").textContent = "0";
  $("approvedCount").textContent = "0";
});
$("contentForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.currentTarget).entries());
  try {
    localStorage.setItem("supportDemoContent", JSON.stringify(values));
    $("contentMessage").textContent = "Saved in this browser only. The public website is unchanged.";
  } catch {
    $("contentMessage").textContent = "This browser could not save the demo content.";
  }
});
try {
  const saved = JSON.parse(localStorage.getItem("supportDemoContent") || "null");
  if (saved) for (const [key, value] of Object.entries(saved)) {
    const field = $("contentForm").elements[key];
    if (field) field.value = value;
  }
} catch { /* Ignore invalid local demo data. */ }
$("applicantRows").innerHTML = '<tr><td colspan="6">No live applications are connected in this demo.</td></tr>';
