const express = require("express");
const { query, now } = require("../db");
const {
  formLimiter,
  validate,
  contactRules,
  membershipRules,
  newsletterRules,
  bookingRules,
} = require("../middleware/security");

const router = express.Router();

router.get("/classes", async (_req, res) => {
  try {
    const classes = await query("SELECT id, name, instructor, day, time, spots FROM classes ORDER BY id");
    res.json({ classes });
  } catch {
    res.status(500).json({ error: "Could not load class schedule." });
  }
});

router.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: now() });
});

router.post(
  "/contact",
  formLimiter,
  validate(contactRules),
  async (req, res) => {
    try {
      const { name, email, phone, message } = req.body;
      await query(
        "INSERT INTO contacts (name, email, phone, message, status, created_at) VALUES (?, ?, ?, ?, 'new', ?)",
        [name, email, phone || null, message, now()]
      );
      res.status(201).json({ success: true, message: "Message sent! We'll reply within 24 hours." });
    } catch {
      res.status(500).json({ error: "Could not send message. Please try again." });
    }
  }
);

router.post(
  "/membership",
  formLimiter,
  validate(membershipRules),
  async (req, res) => {
    try {
      const { name, email, phone, plan, message } = req.body;
      await query(
        "INSERT INTO memberships (name, email, phone, plan, message, status, created_at) VALUES (?, ?, ?, ?, ?, 'new', ?)",
        [name, email, phone || null, plan, message || null, now()]
      );
      res.status(201).json({
        success: true,
        message: `Thanks! Your ${plan} membership inquiry was received.`,
      });
    } catch {
      res.status(500).json({ error: "Could not submit membership request." });
    }
  }
);

router.post(
  "/newsletter",
  formLimiter,
  validate(newsletterRules),
  async (req, res) => {
    try {
      const { email } = req.body;
      const existing = await query("SELECT id FROM newsletter WHERE email = ?", [email]);
      if (existing.length > 0) {
        return res.json({ success: true, message: "You're already subscribed!" });
      }
      await query("INSERT INTO newsletter (email, created_at) VALUES (?, ?)", [email, now()]);
      res.status(201).json({ success: true, message: "Welcome to the IronPulse newsletter!" });
    } catch {
      res.status(500).json({ error: "Could not subscribe. Please try again." });
    }
  }
);

router.post(
  "/book-class",
  formLimiter,
  validate(bookingRules),
  async (req, res) => {
    try {
      const { name, email, className, preferredDate } = req.body;
      await query(
        "INSERT INTO class_bookings (name, email, class_name, preferred_date, status, created_at) VALUES (?, ?, ?, ?, 'new', ?)",
        [name, email, className, preferredDate || null, now()]
      );
      res.status(201).json({ success: true, message: "Class booking request received!" });
    } catch {
      res.status(500).json({ error: "Could not book class. Please try again." });
    }
  }
);

module.exports = router;
