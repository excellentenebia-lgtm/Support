require("dotenv").config();
const path = require("path");
const crypto = require("crypto");
const express = require("express");
const helmet = require("helmet");
const session = require("express-session");
const MySQLStoreFactory = require("express-mysql-session");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const { rateLimit } = require("express-rate-limit");

const required = ["DB_HOST", "DB_USER", "DB_NAME", "SESSION_SECRET", "ADMIN_PASSWORD_HASH"];
for (const key of required) {
  if (!process.env[key]) { console.error(`Missing required environment variable: ${key}`); process.exit(1); }
}
if (process.env.SESSION_SECRET.length < 32) { console.error("SESSION_SECRET must contain at least 32 characters."); process.exit(1); }

const app = express();
const port = Number(process.env.PORT || 3000);
const pool = mysql.createPool({
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER, password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME, waitForConnections: true,
  connectionLimit: 10, queueLimit: 0, charset: "utf8mb4"
});
const MySQLStore = MySQLStoreFactory(session);
const sessionStore = new MySQLStore({}, pool);

app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));
app.use(session({
  name: "support.sid", secret: process.env.SESSION_SECRET, store: sessionStore,
  resave: false, saveUninitialized: false, rolling: true,
  cookie: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", maxAge: 30 * 60 * 1000 }
}));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many login attempts. Try again in 15 minutes." } });
const applicationLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many applications from this connection. Please try again later." } });\nconst analyticsLimiter = rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: "draft-7", legacyHeaders: false });
const adminPasswordHash = process.env.ADMIN_PASSWORD_HASH;

function requireAdmin(req, res, next) {
  if (req.session && req.session.isAdmin === true) return next();
  return res.status(401).json({ error: "Authentication required." });
}
function requireCsrf(req, res, next) {
  const supplied = req.get("x-csrf-token");
  if (!supplied || !req.session.csrfToken || supplied !== req.session.csrfToken) return res.status(403).json({ error: "Security token is missing or invalid. Refresh and try again." });
  next();
}
function cleanText(value, max = 5000) { return typeof value === "string" ? value.trim().slice(0, max) : ""; }
function validEmail(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 190; }
function sameOrigin(req, res, next) {
  const origin = req.get("origin");
  if (origin) {
    try { if (new URL(origin).host !== req.get("host")) return res.status(403).json({ error: "Request origin not allowed." }); }
    catch { return res.status(403).json({ error: "Invalid request origin." }); }
  }
  next();
}

app.post("/api/analytics/event", analyticsLimiter, sameOrigin, async (req,res,next) => {
  try {
    const event=req.body && req.body.event;
    if(event==="page_view"){
      const allowed=new Set(["home","how","faq","personal","complete","share"]);
      const page=allowed.has(req.body.page)?req.body.page:"home";
      await pool.query("INSERT INTO daily_analytics(metric_date,metric_key,metric_value) VALUES(CURRENT_DATE,?,1) ON DUPLICATE KEY UPDATE metric_value=metric_value+1",["page_view:"+page]);
      const ua=req.get("user-agent")||"";
      const device=/ipad|tablet/i.test(ua)?"tablet":(/mobile|android|iphone/i.test(ua)?"mobile":"desktop");
      const browser=/edg\\//i.test(ua)?"Edge":(/firefox\\//i.test(ua)?"Firefox":(/chrome\\//i.test(ua)?"Chrome":(/safari\\//i.test(ua)?"Safari":"Other")));
      await pool.query("INSERT INTO daily_analytics(metric_date,metric_key,metric_value) VALUES(CURRENT_DATE,?,1),(CURRENT_DATE,?,1) ON DUPLICATE KEY UPDATE metric_value=metric_value+1",["device:"+device,"browser:"+browser]);
    } else if(event==="share_completed"){
      await pool.query("INSERT INTO daily_analytics(metric_date,metric_key,metric_value) VALUES(CURRENT_DATE,'share_completed',1) ON DUPLICATE KEY UPDATE metric_value=metric_value+1");
    } else return res.status(400).json({error:"Unsupported analytics event."});
    res.set("Cache-Control","no-store").json({success:true});
  } catch(error){next(error);}
});

app.get("/api/health", async (_req, res) => {
  try { await pool.query("SELECT 1"); res.json({ status: "ok" }); }
  catch { res.status(503).json({ status: "database unavailable" }); }
});
app.get("/api/public/content", async (_req, res, next) => {
  try {
    const [rows] = await pool.query("SELECT content_key, content_value FROM site_content WHERE content_key IN ('headline','subheadline','flyer_url','announcement')");
    const content = Object.fromEntries(rows.map(row => [row.content_key, row.content_value]));
    res.set("Cache-Control", "no-store").json(content);
  } catch (error) { next(error); }
});
app.post("/api/applications", applicationLimiter, sameOrigin, async (req, res, next) => {
  try {
    const body = req.body || {};
    if (cleanText(body.website, 200)) return res.status(400).json({ error: "Invalid application." });
    if (body.consent !== true) return res.status(400).json({ error: "Please accept the privacy notice before submitting." });
    const fullName = cleanText(body.full_name, 160);
    const email = cleanText(body.email, 190).toLowerCase();
    const phone = cleanText(body.phone, 40);
    const state = cleanText(body.state, 100);
    const lga = cleanText(body.lga, 100);
    const bankName = cleanText(body.bank_name, 100);
    const accountName = cleanText(body.account_name, 160);
    const accountNumber = cleanText(body.account_number, 10);
    const reason = cleanText(body.reason, 3000);
    if (!fullName || !validEmail(email) || phone.length < 7 || !state || !lga || !bankName || !accountName || !/^\\d{10}$/.test(accountNumber) || reason.length < 10) {
      return res.status(400).json({ error: "Please complete all personal and bank fields. Account number must contain exactly 10 digits." });
    }
    const [result] = await pool.query(
      "INSERT INTO applicants (full_name,email,phone,state,lga,bank_name,account_name,account_number,reason) VALUES (?,?,?,?,?,?,?,?,?)",
      [fullName,email,phone,state,lga,bankName,accountName,accountNumber,reason]
    );
    await pool.query("INSERT INTO daily_analytics(metric_date,metric_key,metric_value) VALUES(CURRENT_DATE,'application_submitted',1) ON DUPLICATE KEY UPDATE metric_value=metric_value+1");
    const reference = "CS-" + String(result.insertId).padStart(7, "0");
    res.status(201).json({ success: true, reference });
  } catch (error) { next(error); }
});

app.get("/api/admin/session", (req, res) => {
  if (req.session.isAdmin !== true) return res.json({ authenticated: false });
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  res.json({ authenticated: true, csrfToken: req.session.csrfToken });
});
app.post("/api/admin/login", loginLimiter, async (req, res, next) => {
  try {
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!password || password.length > 200 || !(await bcrypt.compare(password, adminPasswordHash))) return res.status(401).json({ error: "Incorrect password." });
    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.isAdmin = true;
      req.session.csrfToken = crypto.randomBytes(32).toString("hex");
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        res.json({ authenticated: true, csrfToken: req.session.csrfToken });
      });
    });
  } catch (error) { next(error); }
});
app.post("/api/admin/logout", requireAdmin, requireCsrf, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("support.sid", { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production" });
    res.json({ success: true });
  });
});
app.get("/api/admin/analytics", requireAdmin, async (_req, res, next) => {
  try {
    const [[totals]] = await pool.query(
      "SELECT COALESCE(SUM(CASE WHEN metric_key LIKE 'page_view:%' THEN metric_value ELSE 0 END),0) AS visitors, COALESCE(SUM(CASE WHEN metric_key='share_completed' THEN metric_value ELSE 0 END),0) AS shares, COALESCE(SUM(CASE WHEN metric_key='application_submitted' THEN metric_value ELSE 0 END),0) AS applications FROM daily_analytics"
    );
    const [daily] = await pool.query(
      "SELECT DATE_FORMAT(metric_date,'%Y-%m-%d') AS metric_date, metric_key, metric_value FROM daily_analytics WHERE metric_date >= CURRENT_DATE - INTERVAL 29 DAY ORDER BY metric_date ASC"
    );
    const [devices] = await pool.query("SELECT SUBSTRING(metric_key,8) AS label,SUM(metric_value) AS count FROM daily_analytics WHERE metric_key LIKE 'device:%' GROUP BY metric_key ORDER BY count DESC");
    const [browsers] = await pool.query("SELECT SUBSTRING(metric_key,9) AS label,SUM(metric_value) AS count FROM daily_analytics WHERE metric_key LIKE 'browser:%' GROUP BY metric_key ORDER BY count DESC");
    const [topPages] = await pool.query(
      "SELECT SUBSTRING(metric_key,11) AS page, SUM(metric_value) AS views FROM daily_analytics WHERE metric_key LIKE 'page_view:%' GROUP BY metric_key ORDER BY views DESC LIMIT 8"
    );
    const [[today]] = await pool.query(
      "SELECT COALESCE(SUM(CASE WHEN metric_key LIKE 'page_view:%' THEN metric_value ELSE 0 END),0) AS visitors, COALESCE(SUM(CASE WHEN metric_key='share_completed' THEN metric_value ELSE 0 END),0) AS shares, COALESCE(SUM(CASE WHEN metric_key='application_submitted' THEN metric_value ELSE 0 END),0) AS applications FROM daily_analytics WHERE metric_date=CURRENT_DATE"
    );
    const shareRate = Number(totals.visitors) ? Number((Number(totals.shares) / Number(totals.visitors) * 100).toFixed(1)) : 0;
    res.set("Cache-Control","no-store").json({totals,today,daily,topPages,devices,browsers,shareRate});
  } catch(error) { next(error); }
});
app.get("/api/admin/content", requireAdmin, async (_req, res, next) => {
  try { const [rows] = await pool.query("SELECT content_key, content_value, updated_at FROM site_content ORDER BY content_key"); res.json(rows); }
  catch (error) { next(error); }
});
app.put("/api/admin/content", requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    const allowed = ["headline", "subheadline", "flyer_url", "announcement"];
    const updates = req.body && typeof req.body === "object" ? req.body : {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(updates, key)) {
        const value = cleanText(updates[key], key === "announcement" ? 3000 : 1000);
        if (key === "flyer_url" && value && !/^https:\/\//i.test(value)) return res.status(400).json({ error: "Flyer URL must use HTTPS." });
        await pool.query("INSERT INTO site_content (content_key, content_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE content_value=VALUES(content_value)", [key, value]);
      }
    }
    res.json({ success: true });
  } catch (error) { next(error); }
});

app.get("/admin", (_req, res) => res.sendFile(path.join(__dirname, "admin.html")));
app.use(express.static(__dirname, { index: "index.html", dotfiles: "ignore" }));
app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: "An unexpected server error occurred." });
});
(async () => {
  try { await pool.query("SELECT 1"); app.listen(port, () => console.log(`Support portal server listening on port ${port}`)); }
  catch (error) { console.error("Could not connect to MySQL. Check the server environment variables.", error.message); process.exit(1); }
})();
