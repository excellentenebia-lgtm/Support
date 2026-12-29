let csrfToken = "";
const $ = (id) => document.getElementById(id);
async function api(url, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (options.method && options.method !== "GET" && csrfToken) headers["x-csrf-token"] = csrfToken;
  const response = await fetch(url, { credentials: "same-origin", ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}
function showDashboard(authenticated) {
  $("loginView").classList.toggle("hidden", authenticated);
  $("dashboardView").classList.toggle("hidden", !authenticated);
}
async function loadSession() {
  try {
    const data = await api("/api/admin/session");
    csrfToken = data.csrfToken || "";
    showDashboard(data.authenticated);
    if (data.authenticated) await loadDashboard();
  } catch (error) { $("loginMessage").textContent = error.message; }
}
async function loadDashboard() {
  const [overview] = await Promise.all([api("/api/admin/overview")]);
  $("totalCount").textContent = overview.total;
  $("pendingCount").textContent = overview.pending;
  $("approvedCount").textContent = overview.approved;
  await loadApplicants();
  await loadContent();
}
async function loadApplicants() {
  const filter = $("statusFilter").value;
  const rows = await api("/api/admin/applicants" + (filter ? "?status=" + encodeURIComponent(filter) : ""));
  $("applicantRows").replaceChildren();
  if (!rows.length) {
    const tr = document.createElement("tr"); const td = document.createElement("td");
    td.colSpan = 6; td.textContent = "No applications found."; tr.append(td); $("applicantRows").append(tr); return;
  }
  for (const applicant of rows) {
    const tr = document.createElement("tr");
    const values = [applicant.full_name, applicant.email + " · " + applicant.phone, [applicant.state, applicant.lga].filter(Boolean).join(", "), applicant.status, new Date(applicant.created_at).toLocaleString()];
    for (const value of values) { const td = document.createElement("td"); td.textContent = value || "—"; tr.append(td); }
    const action = document.createElement("td"); const button = document.createElement("button");
    button.className = "button secondary"; button.type = "button"; button.textContent = "View";
    button.addEventListener("click", () => viewApplicant(applicant.id)); action.append(button); tr.append(action);
    $("applicantRows").append(tr);
  }
}
async function viewApplicant(id) {
  const item = await api("/api/admin/applicants/" + encodeURIComponent(id));
  const panel = $("applicantDetail"); panel.classList.remove("hidden"); panel.replaceChildren();
  const heading = document.createElement("h3"); heading.textContent = item.full_name; panel.append(heading);
  for (const [label, value] of [["Email",item.email],["Phone",item.phone],["State",item.state],["LGA",item.lga],["Reason",item.reason],["Status",item.status],["Admin note",item.admin_note]]) {
    const p = document.createElement("p"); p.textContent = label + ": " + (value || "—"); panel.append(p);
  }
  const select = document.createElement("select");
  for (const value of ["pending","approved","rejected"]) { const option = document.createElement("option"); option.value = value; option.textContent = value; select.append(option); }
  select.value = item.status;
  const note = document.createElement("textarea"); note.placeholder = "Internal admin note"; note.value = item.admin_note || "";
  const save = document.createElement("button"); save.className = "button"; save.textContent = "Update application"; save.type = "button";
  save.addEventListener("click", async () => {
    try { await api("/api/admin/applicants/" + encodeURIComponent(id), { method:"PATCH", body:JSON.stringify({status:select.value,admin_note:note.value}) }); panel.textContent = "Application updated."; await loadDashboard(); }
    catch (error) { panel.textContent = error.message; }
  });
  panel.append(select,note,save);
}
async function loadContent() {
  const rows = await api("/api/admin/content");
  const values = Object.fromEntries(rows.map(row => [row.content_key,row.content_value]));
  for (const key of ["headline","subheadline","flyer_url","announcement"]) $("contentForm").elements[key].value = values[key] || "";
}
$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault(); $("loginMessage").textContent = "Signing in…";
  try {
    const data = await api("/api/admin/login", { method:"POST", body:JSON.stringify({password:$("password").value}) });
    csrfToken = data.csrfToken; $("password").value = ""; showDashboard(true); await loadDashboard();
  } catch (error) { $("loginMessage").textContent = error.message; }
});
$("logoutBtn").addEventListener("click", async () => {
  try { await api("/api/admin/logout", {method:"POST",body:"{}"}); csrfToken = ""; showDashboard(false); }
  catch (error) { alert(error.message); }
});
$("refreshBtn").addEventListener("click", () => loadDashboard().catch(error => alert(error.message)));
$("statusFilter").addEventListener("change", () => loadApplicants().catch(error => alert(error.message)));
$("contentForm").addEventListener("submit", async (event) => {
  event.preventDefault(); const form = new FormData(event.currentTarget); const values = Object.fromEntries(form.entries());
  try { await api("/api/admin/content", {method:"PUT",body:JSON.stringify(values)}); $("contentMessage").textContent = "Website content saved."; }
  catch (error) { $("contentMessage").textContent = error.message; }
});
$("themeToggle").addEventListener("click", () => document.body.classList.toggle("dark"));
loadSession();
