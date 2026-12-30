import express from "express";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import nodemailer from "nodemailer";

const router = express.Router();

const pendingOtps = new Map();
const resetOtps = new Map();
const users = new Map();

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET is missing in environment variables");
  }
  return "dev_secret_change_me";
}

function signToken(user) {
  return jwt.sign({ userId: user.id, email: user.email }, getJwtSecret(), {
    expiresIn: "7d",
  });
}

function verifyOtpRecord(store, email, code) {
  const record = store.get(email);
  if (!record) return { ok: false, message: "Invalid or expired OTP." };

  if (record.expiresAt < Date.now()) {
    store.delete(email);
    return { ok: false, message: "Invalid or expired OTP." };
  }

  if (record.otp !== code) {
    record.attempts = (record.attempts || 0) + 1;
    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      store.delete(email);
    } else {
      store.set(email, record);
    }
    return { ok: false, message: "Invalid or expired OTP." };
  }

  return { ok: true, record };
}

router.post("/send-otp", async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const cleanEmail = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!name || !cleanEmail || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    const passwordHash = await bcrypt.hash(password, 10);

    pendingOtps.set(cleanEmail, {
      name,
      email: cleanEmail,
      passwordHash,
      otp,
      attempts: 0,
      expiresAt: Date.now() + OTP_TTL_MS,
    });

    await transporter.sendMail({
      from: `"SettleGrid" <${process.env.EMAIL_USER}>`,
      to: cleanEmail,
      subject: "Your SettleGrid Verification Code",
      text: `Your 6-digit OTP code is ${otp}. It expires in 10 minutes.`,
      html: `<p>Your 6-digit SettleGrid OTP is <strong>${otp}</strong>. It expires in 10 minutes.</p>`,
    });

    return res.json({ message: "OTP sent successfully." });
  } catch (err) {
    console.error("send-otp error:", err);
    return res.status(500).json({ message: "Failed to send OTP email." });
  }
});

router.post("/verify-otp", async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || "").trim().toLowerCase();
    const code = String(req.body?.otp || "").trim();

    if (!cleanEmail || !code) {
      return res.status(400).json({ message: "Email and OTP are required." });
    }

    const check = verifyOtpRecord(pendingOtps, cleanEmail, code);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    pendingOtps.delete(cleanEmail);

    const { record } = check;
    const user = {
      id: crypto.randomUUID(),
      name: record.name,
      email: cleanEmail,
      passwordHash: record.passwordHash,
    };
    users.set(cleanEmail, user);

    const token = signToken(user);
    return res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error("verify-otp error:", err);
    return res.status(500).json({ message: "OTP verification failed." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    if (!cleanEmail || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = users.get(cleanEmail);
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const token = signToken(user);
    return res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  } catch (err) {
    console.error("login error:", err);
    return res.status(500).json({ message: "Login failed." });
  }
});

router.post("/forgot-password", async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || "").trim().toLowerCase();
    if (!cleanEmail) {
      return res.status(400).json({ message: "Email is required." });
    }

    const user = users.get(cleanEmail);
    if (!user) {
      return res.status(404).json({ message: "No account found with this email." });
    }

    const otp = crypto.randomInt(100000, 999999).toString();
    resetOtps.set(cleanEmail, {
      otp,
      attempts: 0,
      expiresAt: Date.now() + OTP_TTL_MS,
    });

    await transporter.sendMail({
      from: `"SettleGrid" <${process.env.EMAIL_USER}>`,
      to: cleanEmail,
      subject: "SettleGrid Password Reset OTP",
      text: `Your password reset OTP is ${otp}. It expires in 10 minutes.`,
      html: `<p>Your SettleGrid password reset OTP is <strong>${otp}</strong>. It expires in 10 minutes.</p>`,
    });

    return res.json({ message: "Reset OTP sent to your email." });
  } catch (err) {
    console.error("forgot-password error:", err);
    return res.status(500).json({ message: "Failed to send reset OTP." });
  }
});

router.post("/reset-password", async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || "").trim().toLowerCase();
    const code = String(req.body?.otp || "").trim();
    const newPassword = String(req.body?.newPassword || "");

    if (!cleanEmail || !code || newPassword.length < 6) {
      return res
        .status(400)
        .json({ message: "Email, 6-digit OTP, and new password (min 6 chars) are required." });
    }

    const check = verifyOtpRecord(resetOtps, cleanEmail, code);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    const user = users.get(cleanEmail);
    if (!user) {
      return res.status(404).json({ message: "Account not found." });
    }

    resetOtps.delete(cleanEmail);
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    users.set(cleanEmail, user);

    return res.json({ message: "Password updated successfully." });
  } catch (err) {
    console.error("reset-password error:", err);
    return res.status(500).json({ message: "Failed to reset password." });
  }
});

export default router;