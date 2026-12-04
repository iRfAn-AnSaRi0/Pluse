import { randomUUID } from "node:crypto";
import db from "../database/database.js";

export function getWalletBalance(userId: string) {
  return db.prepare(`
    SELECT balance FROM wallets WHERE user_id = ?
  `).get(userId) as { balance: number } | undefined;
}

export function topUpWallet(userId: string, amount: number) {
  const topUp = db.transaction(() => {
    const wallet = getWalletBalance(userId);

    if (!wallet) {
      throw new Error("Wallet not found");
    }

    db.prepare(`
      UPDATE wallets SET balance = balance + ? WHERE user_id = ?
    `).run(amount, userId);

    db.prepare(`
      INSERT INTO transactions
      (id, user_id, type, amount, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(
      randomUUID(),
      userId,
      "topup",
      amount,
      "Mock wallet top-up"
    );

    return getWalletBalance(userId);
  });

  return topUp();
}