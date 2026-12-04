import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "pulse-development-secret";

export function generateToken(userId: string, phone: string) {
  return jwt.sign(
    { userId, phone },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}