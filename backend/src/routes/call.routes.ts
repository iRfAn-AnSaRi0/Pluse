import { Router } from "express";
import {
  startCall,
  processHeartbeat,
  endCall,
  getCallStatus,
} from "../services/call.service.js";

import {
  authenticateToken,
  AuthRequest,
} from "../middleware/auth.middleware.js";

const router = Router();

router.use(authenticateToken);

// Start call
router.post("/start", (req: AuthRequest, res) => {
  try {
    const result = startCall(req.user!.userId);

    return res.status(201).json({
      message: "Call connected successfully",
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to start call";

    return res.status(400).json({ message });
  }
});

// Heartbeat
router.post("/:id/heartbeat", (req: AuthRequest, res) => {
  try {
    const result = processHeartbeat(
      String(req.params.id),
      req.user!.userId
    );

    return res.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Heartbeat failed";

    return res.status(400).json({ message });
  }
});

// End call
router.post("/:id/end", (req: AuthRequest, res) => {
  try {
    const result = endCall(
      String(req.params.id),
      req.user!.userId
    );

    return res.json({
      message: "Call ended",
      ...result,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to end call";

    return res.status(400).json({ message });
  }
});

router.get("/:id", (req: AuthRequest, res) => {
  try {
    const result = getCallStatus(
      String(req.params.id),
      req.user!.userId
    );

    return res.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unable to get call status";

    return res.status(404).json({ message });
  }
});

export default router;