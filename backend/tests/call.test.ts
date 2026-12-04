import { beforeEach, describe, expect, it } from "vitest";
import db from "../src/database/database.js";
import {
  startCall,
  processHeartbeat,
  endCall
} from "../src/services/call.service.js";

describe("Pulse Call Billing", () => {
  beforeEach(() => {
    // Clean previous test data
    db.prepare("DELETE FROM transactions").run();
    db.prepare("DELETE FROM calls").run();

    // Reset wallet
    db.prepare(`
      UPDATE wallets
      SET balance = 5
      WHERE user_id = 'caller_1'
    `).run();
  });


it("should charge only the available balance for delayed heartbeats", () => {
  db.prepare(`
    UPDATE wallets
    SET balance = 2
    WHERE user_id = 'caller_1'
  `).run();

  const call = startCall("caller_1");

  // Simulate a delayed heartbeat after 181 seconds.
  db.prepare(`
    UPDATE calls
    SET started_at = ?
    WHERE id = ?
  `).run(
    new Date(Date.now() - 181000).toISOString(),
    call.callId
  );

  const result = processHeartbeat(call.callId, "caller_1");

  expect(result.status).toBe("ended");
  expect(result.reason).toBe("insufficient_balance");
  expect(result.balance).toBe(0);
  expect(result.totalCharged).toBe(2);
});


  it("should charge outstanding started minutes when manually ending a call", () => {
  const call = startCall("caller_1");

  // Simulate 74 seconds
  db.prepare(`
    UPDATE calls
    SET started_at = ?
    WHERE id = ?
  `).run(
    new Date(Date.now() - 74000).toISOString(),
    call.callId
  );

  // Heartbeat charges minute 2
  processHeartbeat(call.callId, "caller_1");

  // Simulate 133 seconds
  db.prepare(`
    UPDATE calls
    SET started_at = ?
    WHERE id = ?
  `).run(
    new Date(Date.now() - 133000).toISOString(),
    call.callId
  );

  const result = endCall(call.callId, "caller_1");

  expect(result.status).toBe("ended");
  expect(result.balance).toBe(2);
  expect(result.totalCharged).toBe(3);
});

  it("should charge only once for duplicate heartbeats", () => {
    const call = startCall("caller_1");

    // Simulate 61 seconds of call duration
    db.prepare(`
      UPDATE calls
      SET started_at = ?
      WHERE id = ?
    `).run(
      new Date(Date.now() - 61000).toISOString(),
      call.callId
    );

    processHeartbeat(call.callId, "caller_1");

    // Send another heartbeat in the same minute
    const result = processHeartbeat(call.callId, "caller_1");

    expect(result.totalCharged).toBe(2);
    expect(result.balance).toBe(3);
  });

  it("should automatically end the call when balance reaches zero", () => {
    // Set wallet to ₹2
    db.prepare(`
      UPDATE wallets
      SET balance = 2
      WHERE user_id = 'caller_1'
    `).run();

    const call = startCall("caller_1");

    // ₹1 remains after the initial call charge.
    // Simulate 61 seconds.
    db.prepare(`
      UPDATE calls
      SET started_at = ?
      WHERE id = ?
    `).run(
      new Date(Date.now() - 61000).toISOString(),
      call.callId
    );

    const result = processHeartbeat(call.callId, "caller_1");

    expect(result.status).toBe("ended");
    expect(result.balance).toBe(0);
    expect(result.reason).toBe("insufficient_balance");
  });
});