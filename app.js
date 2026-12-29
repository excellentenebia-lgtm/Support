// Public website behaviour. No passwords or private credentials belong in this file.
const $ = (id) => document.getElementById(id);
const pages = [...document.querySelectorAll(".page")];

function trackPageView() {
  const page=(location.hash||"#home").slice(1);
  fetch("/api/analytics/event",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event:"page_view",page})}).catch(()=>{});
}

function route() {
  const id = (location.hash || "#home").slice(1);
  const page = document.getElementById(id);
  pages.forEach((item) => item.classList.toggle("active", item === page));
  if (!page) { location.hash = "#home"; return; }
  window.scrollTo({ top: 0, behavior: "instant" });
  loadConfiguredAds();
  trackPageView();
}

async function loadPublishedContent() {
  try {
    const response = await fetch("/api/public/content", { headers: { Accept: "application/json" } });
    if (!response.ok) return;
    const content = await response.json();
    const headline = $("homeHeadline");
    const subheadline = $("homeSubheadline");
    const announcement = $("announcement");
    if (headline && content.headline) headline.textContent = content.headline;
    if (subheadline && content.subheadline) subheadline.textContent = content.subheadline;
    if (announcement && content.announcement) {
      announcement.textContent = content.announcement;
      announcement.hidden = false;
    }
    const flyer = $("programmeFlyer");
    if (flyer && content.flyer_url && /^https:\/\//i.test(content.flyer_url)) {
      flyer.src = content.flyer_url;
      flyer.hidden = false;
    }
  } catch { /* The public site remains readable if the API is unavailable. */ }
}

function setFormMessage(message, isError = false) {
  const target = $("applicationMessage");
  if (!target) return;
  target.textContent = message;
  target.classList.toggle("error", isError);
  target.classList.remove("hidden");
}

async function submitApplication(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const submit = form.querySelector('button[type="submit"]');
  const values = Object.fromEntries(new FormData(form).entries());
  if (values.website) return;
  if (values.consent !== "on") {
    setFormMessage("Please confirm that you have read the privacy notice.", true);
    return;
  }
  values.consent = true;
  submit.disabled = true;
  submit.textContent = "Submitting…";
  try {
    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(values)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || "Your application could not be submitted. Please try again.");
    form.reset();
    $("personalStep")?.classList.remove("hidden");
    $("bankStep")?.classList.add("hidden");
    setFormMessage("Your application has been received. Your reference number is " + result.reference + ". Keep it safe. Submission does not guarantee approval.");
    $("applicationReference").textContent = result.reference;
    location.hash = "#complete";
  } catch (error) {
    setFormMessage(error.message, true);
  } finally {
    submit.disabled = false;
    submit.textContent = "Submit application";
  }
}

window.addEventListener("hashchange", route);
route();
$("themeToggle")?.addEventListener("click", () => document.body.classList.toggle("dark"));
$("applicationForm")?.addEventListener("submit", submitApplication);
$("nextApplicationStep")?.addEventListener("click",()=>{
  const form=$("applicationForm"), fields=["full_name","state","lga","phone","email"];
  for(const name of fields){const field=form.elements[name];if(!field.reportValidity())return;}
  $("personalStep").classList.add("hidden");$("bankStep").classList.remove("hidden");window.scrollTo({top:0,behavior:"smooth"});
});
$("backApplicationStep")?.addEventListener("click",()=>{$("bankStep").classList.add("hidden");$("personalStep").classList.remove("hidden");window.scrollTo({top:0,behavior:"smooth"});});
$("shareBtn")?.addEventListener("click", async () => {
  const url = location.origin + location.pathname + "#home";
  try {
    if (navigator.share) await navigator.share({ title: "Community Support Programme", text: "Read the programme information.", url });
    else await navigator.clipboard.writeText(url);
    await fetch("/api/analytics/event",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({event:"share_completed"})}).catch(()=>{});
    $("shareStatus").textContent = "Thanks for sharing the programme information.";
  } catch (error) {
    if (error.name !== "AbortError") $("shareStatus").textContent = "Sharing is unavailable in this browser.";
  }
});
loadPublishedContent();
loadConfiguredAds();

function loadConfiguredAds() {
  const units = [...document.querySelectorAll(".page.active ins.adsbygoogle")];
  const ready = units.filter((unit) => /^ca-pub-\d+$/.test(unit.dataset.adClient || "") && /^\d+$/.test(unit.dataset.adSlot || ""));
  if (!ready.length) return;
  if (!document.querySelector('script[data-support-adsense="true"]')) {
    const client = ready[0].dataset.adClient;
    const script = document.createElement("script");
    script.async = true;
    script.crossOrigin = "anonymous";
    script.dataset.supportAdsense = "true";
    script.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(client);
    document.head.appendChild(script);
  }
  ready.forEach((unit) => {
    if (unit.dataset.initialized === "true") return;
    unit.dataset.initialized = "true";
    unit.closest(".ad-wrap")?.querySelector(".ad-fallback")?.remove();
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); }
    catch (error) { unit.dataset.initialized = "false"; console.warn("Ad unit could not be loaded.", error); }
  });
}
