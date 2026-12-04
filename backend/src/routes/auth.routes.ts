import { Router } from "express";
import db from "../database/database.js";
import { generateOtp, verifyOtp } from "../services/auth.service.js";
import { generateToken } from "../services/token.service.js";

const router = Router();

// Send OTP
router.post("/otp/request", (req, res) => {
  const { phone } = req.body;

  if (phone !== "+910000000001") {
    return res.status(400).json({
      message: "Phone number is not registered",
    });
  }

  const otp = generateOtp(phone);

  res.json({
    message: "OTP generated successfully",
    ...(process.env.NODE_ENV !== "production" && { devOtp: otp }),
  });

  console.log(`OTP for ${phone}: ${otp}`);
});

// Verify OTP
router.post("/otp/verify", (req, res) => {
  const { phone, otp } = req.body;

  if (!phone || !otp) {
    return res.status(400).json({
      message: "Phone and OTP are required",
    });
  }

  console.log("VERIFY PHONE:", phone);
console.log("VERIFY OTP:", otp);

  const isValid = verifyOtp(phone, otp);

  if (!isValid) {
    return res.status(401).json({
      message: "Invalid or expired OTP",
    });
  }

  const user = db.prepare(`
    SELECT id, phone, name, role
    FROM users
    WHERE phone = ?
  `).get(phone) as
    | { id: string; phone: string; name: string; role: string }
    | undefined;

  if (!user) {
    return res.status(404).json({
      message: "User not found",
    });
  }

  const token = generateToken(user.id, user.phone);

  return res.json({
    message: "Login successful",
    token,
    user,
  });
});

export default router;