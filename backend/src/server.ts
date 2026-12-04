import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.routes.js";
import walletRoutes from "./routes/wallet.routes.js";
import callRoutes from "./routes/call.routes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (_req, res) => {
  res.json({
    status: "success",
    message: "Pulse API is running",
  });
});

// Authentication routes
app.use("/auth", authRoutes);

// Wallet routes
app.use("/wallet", walletRoutes);

// Call routes
app.use("/calls", callRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});