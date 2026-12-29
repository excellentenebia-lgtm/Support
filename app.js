// DEMO ONLY: this password is public because this site is hosted as static files.
// Do not use this gate to protect personal, financial, or confidential information.
window.SUPPORT_ADMIN_PASSWORD = "Exskcom1212@#";

// Configure these values after Google AdSense approves the site and you create ad units.
const ADSENSE_PUBLISHER_ID = "ca-pub-REPLACE_WITH_PUBLISHER_ID";
const ADSENSE_SLOT_IDS = ["REPLACE_WITH_HOME_BANNER_SLOT","REPLACE_WITH_HOME_INCONTENT_SLOT","REPLACE_WITH_PERSONAL_FORM_SLOT","REPLACE_WITH_BANK_FORM_SLOT","REPLACE_WITH_SHARE_PAGE_SLOT","REPLACE_WITH_CONFIRMATION_SLOT","REPLACE_WITH_INFO_SLOT","REPLACE_WITH_FAQ_SLOT"];
// The page contains standard responsive AdSense <ins class="adsbygoogle"> units.
// Ads are not counted as shares and must never be placed to encourage clicks.
function showConfiguredAds(){
  const ready = /^ca-pub-\\d+$/.test(ADSENSE_PUBLISHER_ID) && ADSENSE_SLOT_IDS.every(id => /^\\d+$/.test(id));
  if(!ready) return;
  const loader = document.createElement("script");
  loader.async = true;
  loader.crossOrigin = "anonymous";
  loader.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + ADSENSE_PUBLISHER_ID;
  document.head.appendChild(loader);
  document.querySelectorAll(".page.active ins.adsbygoogle").forEach((unit)=>{
    if(unit.dataset.initialized === "true") return;
    const allUnits = Array.from(document.querySelectorAll("ins.adsbygoogle"));
    const index = allUnits.indexOf(unit);
    unit.dataset.adClient = ADSENSE_PUBLISHER_ID;
    unit.dataset.adSlot = ADSENSE_SLOT_IDS[index] || "";
    unit.dataset.initialized = "true";
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch(error) { console.warn("AdSense unit could not load",error); }
  });
}
function route(){
  const id=(location.hash||"#home").slice(1);
  const page=document.getElementById(id);
  document.querySelectorAll(".page").forEach(el=>el.classList.toggle("active",el===page));
  if(!page){location.hash="#home";return;}
  window.scrollTo({top:0,behavior:"instant"});
  showConfiguredAds();
}
window.addEventListener("hashchange",route);route();
document.getElementById("themeToggle").addEventListener("click",()=>document.body.classList.toggle("dark"));
document.querySelectorAll(".demo-form").forEach(form=>form.addEventListener("submit",event=>{event.preventDefault();alert("Preview only. No information was submitted or saved.");location.hash="#bank";}));
document.getElementById("bankPreview").addEventListener("click",()=>location.hash="#share");
document.getElementById("shareBtn").addEventListener("click",async()=>{
 const url=location.origin+location.pathname+"#home";
 try{if(navigator.share) await navigator.share({title:"Programme information",text:"Read the public programme information.",url});else{await navigator.clipboard.writeText(url);document.getElementById("shareStatus").textContent="Link copied. Share it with someone who may find the information useful.";}}catch(e){if(e.name!=="AbortError")document.getElementById("shareStatus").textContent="Sharing is unavailable in this browser.";}
});
showConfiguredAds();