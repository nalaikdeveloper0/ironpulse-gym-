const rateLimit = require("express-rate-limit");
const { body, validationResult } = require("express-validator");

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." },
});

const formLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many submissions. Please wait before trying again." },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Try again in 15 minutes." },
});

function validate(validations) {
  return async (req, res, next) => {
    await Promise.all(validations.map((v) => v.run(req)));
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ error: errors.array()[0].msg });
    }
    next();
  };
}

const contactRules = [
  body("name").trim().isLength({ min: 2, max: 80 }).escape().withMessage("Name must be 2–80 characters."),
  body("email").trim().isEmail().normalizeEmail().withMessage("Valid email required."),
  body("phone").optional({ checkFalsy: true }).trim().isLength({ max: 20 }).escape(),
  body("message").trim().isLength({ min: 10, max: 2000 }).escape().withMessage("Message must be 10–2000 characters."),
  body("website").optional().isEmpty().withMessage("Spam detected."),
];

const membershipRules = [
  body("name").trim().isLength({ min: 2, max: 80 }).escape().withMessage("Name must be 2–80 characters."),
  body("email").trim().isEmail().normalizeEmail().withMessage("Valid email required."),
  body("phone").optional({ checkFalsy: true }).trim().isLength({ max: 20 }).escape(),
  body("plan").trim().isIn(["Basic", "Pro", "Elite"]).withMessage("Invalid membership plan."),
  body("message").optional({ checkFalsy: true }).trim().isLength({ max: 1000 }).escape(),
  body("website").optional().isEmpty().withMessage("Spam detected."),
];

const newsletterRules = [
  body("email").trim().isEmail().normalizeEmail().withMessage("Valid email required."),
  body("website").optional().isEmpty().withMessage("Spam detected."),
];

const bookingRules = [
  body("name").trim().isLength({ min: 2, max: 80 }).escape().withMessage("Name must be 2–80 characters."),
  body("email").trim().isEmail().normalizeEmail().withMessage("Valid email required."),
  body("className").trim().isLength({ min: 2, max: 100 }).escape().withMessage("Class name required."),
  body("preferredDate").optional({ checkFalsy: true }).trim().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage("Invalid date."),
  body("website").optional().isEmpty().withMessage("Spam detected."),
];

const loginRules = [
  body("email").trim().isEmail().normalizeEmail().withMessage("Valid email required."),
  body("password").isLength({ min: 8, max: 128 }).withMessage("Invalid credentials."),
];

module.exports = {
  apiLimiter,
  formLimiter,
  loginLimiter,
  validate,
  contactRules,
  membershipRules,
  newsletterRules,
  bookingRules,
  loginRules,
};
