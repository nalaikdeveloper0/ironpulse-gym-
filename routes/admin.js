const express = require("express");
const bcrypt = require("bcryptjs");
const { query } = require("../db");
const {
  loginLimiter,
  validate,
  loginRules,
} = require("../middleware/security");
const {
  signAdminToken,
  requireAdmin,
  setAdminCookie,
  clearAdminCookie,
} = require("../middleware/auth");

const router = express.Router();

router.post(
  "/login",
  loginLimiter,
  validate(loginRules),
  async (req, res) => {
    try {
      const { email, password } = req.body;
      const admins = await query("SELECT id, email, password_hash FROM admins WHERE email = ?", [email]);
      if (admins.length === 0) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      const admin = admins[0];
      const valid = await bcrypt.compare(password, admin.password_hash);
      if (!valid) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      const token = signAdminToken(admin);
      setAdminCookie(res, token);
      res.json({ success: true, email: admin.email });
    } catch {
      res.status(500).json({ error: "Login failed." });
    }
  }
);

router.post("/logout", requireAdmin, (_req, res) => {
  clearAdminCookie(res);
  res.json({ success: true });
});

router.get("/me", requireAdmin, (req, res) => {
  res.json({ email: req.admin.email });
});

router.get("/stats", requireAdmin, async (_req, res) => {
  try {
    const [contacts, memberships, bookings, subscribers] = await Promise.all([
      query("SELECT COUNT(*) AS count FROM contacts WHERE status = 'new'"),
      query("SELECT COUNT(*) AS count FROM memberships WHERE status = 'new'"),
      query("SELECT COUNT(*) AS count FROM class_bookings WHERE status = 'new'"),
      query("SELECT COUNT(*) AS count FROM newsletter"),
    ]);

    res.json({
      newContacts: Number(contacts[0].count),
      newMemberships: Number(memberships[0].count),
      newBookings: Number(bookings[0].count),
      subscribers: Number(subscribers[0].count),
    });
  } catch {
    res.status(500).json({ error: "Could not load stats." });
  }
});

router.get("/contacts", requireAdmin, async (_req, res) => {
  try {
    const rows = await query(
      "SELECT id, name, email, phone, message, status, created_at FROM contacts ORDER BY created_at DESC LIMIT 100"
    );
    res.json({ items: rows });
  } catch {
    res.status(500).json({ error: "Could not load contacts." });
  }
});

router.get("/memberships", requireAdmin, async (_req, res) => {
  try {
    const rows = await query(
      "SELECT id, name, email, phone, plan, message, status, created_at FROM memberships ORDER BY created_at DESC LIMIT 100"
    );
    res.json({ items: rows });
  } catch {
    res.status(500).json({ error: "Could not load memberships." });
  }
});

router.get("/bookings", requireAdmin, async (_req, res) => {
  try {
    const rows = await query(
      "SELECT id, name, email, class_name, preferred_date, status, created_at FROM class_bookings ORDER BY created_at DESC LIMIT 100"
    );
    res.json({ items: rows });
  } catch {
    res.status(500).json({ error: "Could not load bookings." });
  }
});

router.patch("/:table/:id/status", requireAdmin, async (req, res) => {
  const allowed = {
    contacts: "contacts",
    memberships: "memberships",
    bookings: "class_bookings",
  };

  const table = allowed[req.params.table];
  const id = Number(req.params.id);
  const status = req.body.status;

  if (!table || !id || !["new", "handled"].includes(status)) {
    return res.status(400).json({ error: "Invalid request." });
  }

  try {
    await query(`UPDATE ${table} SET status = ? WHERE id = ?`, [status, id]);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Could not update status." });
  }
});

module.exports = router;
