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
const applicationLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: "draft-7", legacyHeaders: false, message: { error: "Too many applications from this connection. Please try again later." } });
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
    const reason = cleanText(body.reason, 3000);
    if (!fullName || !validEmail(email) || phone.length < 7 || !state || !lga || reason.length < 10) {
      return res.status(400).json({ error: "Please complete all fields. Check your email, phone number and application reason." });
    }
    const [result] = await pool.query(
      "INSERT INTO applicants (full_name,email,phone,state,lga,reason) VALUES (?,?,?,?,?,?)",
      [fullName,email,phone,state,lga,reason]
    );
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
app.get("/api/admin/overview", requireAdmin, async (_req, res, next) => {
  try {
    const [[{ total }]] = await pool.query("SELECT COUNT(*) AS total FROM applicants");
    const [[{ pending }]] = await pool.query("SELECT COUNT(*) AS pending FROM applicants WHERE status='pending'");
    const [[{ approved }]] = await pool.query("SELECT COUNT(*) AS approved FROM applicants WHERE status='approved'");
    res.json({ total, pending, approved });
  } catch (error) { next(error); }
});
app.get("/api/admin/applicants", requireAdmin, async (req, res, next) => {
  try {
    const status = ["pending", "approved", "rejected"].includes(req.query.status) ? req.query.status : null;
    const [rows] = status
      ? await pool.query("SELECT id, full_name, email, phone, state, lga, reason, status, created_at FROM applicants WHERE status=? ORDER BY created_at DESC LIMIT 500", [status])
      : await pool.query("SELECT id, full_name, email, phone, state, lga, reason, status, created_at FROM applicants ORDER BY created_at DESC LIMIT 500");
    res.json(rows);
  } catch (error) { next(error); }
});
app.get("/api/admin/applicants/:id", requireAdmin, async (req, res, next) => {
  try {
    if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Invalid applicant ID." });
    const [rows] = await pool.query("SELECT id, full_name, email, phone, state, lga, reason, status, admin_note, created_at, updated_at FROM applicants WHERE id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: "Applicant not found." });
    res.json(rows[0]);
  } catch (error) { next(error); }
});
app.patch("/api/admin/applicants/:id", requireAdmin, requireCsrf, async (req, res, next) => {
  try {
    if (!/^\d+$/.test(req.params.id)) return res.status(400).json({ error: "Invalid applicant ID." });
    const status = req.body.status;
    if (!["pending", "approved", "rejected"].includes(status)) return res.status(400).json({ error: "Invalid application status." });
    const note = cleanText(req.body.admin_note, 2000);
    const [result] = await pool.query("UPDATE applicants SET status=?, admin_note=? WHERE id=?", [status, note, req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ error: "Applicant not found." });
    res.json({ success: true });
  } catch (error) { next(error); }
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
