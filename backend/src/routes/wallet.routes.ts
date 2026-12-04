import { Router } from "express";
import {
  getWalletBalance,
  topUpWallet,
} from "../services/wallet.service.js";
import {
  authenticateToken,
  AuthRequest,
} from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticateToken);

// Get wallet balance
router.get("/", (req: AuthRequest, res) => {
  const wallet = getWalletBalance(req.user!.userId);

  if (!wallet) {
    return res.status(404).json({ message: "Wallet not found" });
  }

  return res.json({
    balance: wallet.balance,
    currency: "INR",
  });
});

// Mock top-up
router.post("/topups", (req: AuthRequest, res) => {
  const amount = Number(req.body.amount);

  if (!Number.isInteger(amount) || amount <= 0 || amount > 1000) {
    return res.status(400).json({
      message: "Enter a valid top-up amount (1–1000)",
    });
  }

  try {
    const wallet = topUpWallet(req.user!.userId, amount);

    return res.json({
      message: "Wallet topped up successfully",
      balance: wallet?.balance,
      currency: "INR",
    });
  } catch {
    return res.status(500).json({ message: "Wallet top-up failed" });
  }
});

export default router;