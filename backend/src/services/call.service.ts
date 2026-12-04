import { randomUUID } from "node:crypto";
import db from "../database/database.js";

interface CallRecord {
    id: string;
    caller_id: string;
    listener_id: string;
    status: string;
    started_at: string | null;
    ended_at: string | null;
    end_reason: string | null;
    total_charged: number;
    last_billed_minute: number;
}

function getCall(callId: string) {
    return db.prepare(`
    SELECT * FROM calls WHERE id = ?
  `).get(callId) as CallRecord | undefined;
}

function getBalance(userId: string) {
    const wallet = db.prepare(`
    SELECT balance FROM wallets WHERE user_id = ?
  `).get(userId) as { balance: number } | undefined;

    return wallet?.balance ?? 0;
}

function getElapsedSeconds(startedAt: string) {
    return Math.max(
        0,
        Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)
    );
}

// Start call
export function startCall(callerId: string) {
    const start = db.transaction(() => {
        const existingCall = db.prepare(`
      SELECT id FROM calls
      WHERE caller_id = ? AND status = 'connected'
    `).get(callerId);

        if (existingCall) {
            throw new Error("You already have an active call");
        }

        const listener = db.prepare(`
      SELECT id FROM users
      WHERE id = ? AND role = 'listener'
    `).get("listener_1") as { id: string } | undefined;

        if (!listener) {
            throw new Error("Listener not found");
        }

        const balance = getBalance(callerId);

        if (balance < 1) {
            throw new Error("Insufficient wallet balance");
        }

        const callId = randomUUID();
        const startedAt = new Date().toISOString();

        db.prepare(`
      UPDATE wallets
      SET balance = balance - 1
      WHERE user_id = ?
    `).run(callerId);

        db.prepare(`
      INSERT INTO calls (
        id, caller_id, listener_id, status,
        started_at, total_charged, last_billed_minute
      )
      VALUES (?, ?, ?, 'connected', ?, 1, 1)
    `).run(callId, callerId, listener.id, startedAt);

        db.prepare(`
      INSERT INTO transactions (
        id, user_id, call_id, type, amount, description
      )
      VALUES (?, ?, ?, 'call_charge', 1, 'Call charge minute 1')
    `).run(randomUUID(), callerId, callId);

        return {
            callId,
            status: "connected",
            elapsedSeconds: 0,
            balance: getBalance(callerId),
            totalCharged: 1,
        };
    });

    return start();
}

// Heartbeat and billing
// export function processHeartbeat(callId: string, callerId: string) {
//     const heartbeat = db.transaction(() => {
//         const call = getCall(callId);

//         if (!call || call.caller_id !== callerId) {
//             throw new Error("Call not found");
//         }

//         const balance = getBalance(callerId);

//         if (call.status === "ended" || !call.started_at) {
//             return {
//                 callId,
//                 status: "ended",
//                 elapsedSeconds: call.started_at
//                     ? getElapsedSeconds(call.started_at)
//                     : 0,
//                 balance,
//                 totalCharged: call.total_charged,
//                 reason: call.end_reason,
//             };
//         }

//         const elapsedSeconds = getElapsedSeconds(call.started_at);

//         // First minute was already charged when the call connected.
//         const requiredMinutes = Math.max(
//             1,
//             Math.ceil(elapsedSeconds / 60)
//         );

//         const additionalMinutes =
//             requiredMinutes - call.last_billed_minute;

//         if (additionalMinutes > 0) {
//             const currentBalance = getBalance(callerId);

//             if (currentBalance < additionalMinutes) {
//                 const endedAt = new Date().toISOString();

//                 db.prepare(`
//           UPDATE calls
//           SET status = 'ended',
//               ended_at = ?,
//               end_reason = 'insufficient_balance'
//           WHERE id = ?
//         `).run(endedAt, callId);

//                 return {
//                     callId,
//                     status: "ended",
//                     reason: "insufficient_balance",
//                     elapsedSeconds,
//                     balance: currentBalance,
//                     totalCharged: call.total_charged,
//                 };
//             }

//             db.prepare(`
//         UPDATE wallets
//         SET balance = balance - ?
//         WHERE user_id = ?
//       `).run(additionalMinutes, callerId);

//             for (
//                 let minute = call.last_billed_minute + 1;
//                 minute <= requiredMinutes;
//                 minute++
//             ) {
//                 db.prepare(`
//           INSERT INTO transactions (
//             id, user_id, call_id, type, amount, description
//           )
//           VALUES (?, ?, ?, 'call_charge', 1, ?)
//         `).run(
//                     randomUUID(),
//                     callerId,
//                     callId,
//                     `Call charge minute ${minute}`
//                 );
//             }

//             db.prepare(`
//         UPDATE calls
//         SET total_charged = total_charged + ?,
//             last_billed_minute = ?
//         WHERE id = ?
//       `).run(additionalMinutes, requiredMinutes, callId);

//             const updatedBalance = getBalance(callerId);

//             if (updatedBalance === 0) {
//                 const endedAt = new Date().toISOString();

//                 db.prepare(`
//     UPDATE calls
//     SET status = 'ended',
//         ended_at = ?,
//         end_reason = 'insufficient_balance'
//     WHERE id = ?
//   `).run(endedAt, callId);

//                 return {
//                     callId,
//                     status: "ended",
//                     reason: "insufficient_balance",
//                     elapsedSeconds,
//                     balance: updatedBalance,
//                     totalCharged: call.total_charged + additionalMinutes,
//                 };
//             }
//         }

//         return {
//             callId,
//             status: "connected",
//             elapsedSeconds,
//             balance: getBalance(callerId),
//             totalCharged: call.total_charged + additionalMinutes,
//         };
//     });

//     return heartbeat();
// }


export function processHeartbeat(callId: string, callerId: string) {
  const heartbeat = db.transaction(() => {
    const call = getCall(callId);

    if (!call || call.caller_id !== callerId) {
      throw new Error("Call not found");
    }

    if (call.status === "ended" || !call.started_at) {
      return {
        callId,
        status: "ended",
        elapsedSeconds: call.started_at
          ? getElapsedSeconds(call.started_at)
          : 0,
        balance: getBalance(callerId),
        totalCharged: call.total_charged,
        reason: call.end_reason,
      };
    }

    const elapsedSeconds = getElapsedSeconds(call.started_at);

    const requiredMinutes = Math.max(
      1,
      Math.ceil(elapsedSeconds / 60)
    );

    const additionalMinutes = Math.max(
      0,
      requiredMinutes - call.last_billed_minute
    );

    const currentBalance = getBalance(callerId);

    const payableMinutes = Math.min(
      additionalMinutes,
      currentBalance
    );

    if (payableMinutes > 0) {
      db.prepare(`
        UPDATE wallets
        SET balance = balance - ?
        WHERE user_id = ?
      `).run(payableMinutes, callerId);

      for (
        let minute = call.last_billed_minute + 1;
        minute <= call.last_billed_minute + payableMinutes;
        minute++
      ) {
        db.prepare(`
          INSERT INTO transactions (
            id, user_id, call_id, type, amount, description
          )
          VALUES (?, ?, ?, 'call_charge', 1, ?)
        `).run(
          randomUUID(),
          callerId,
          callId,
          `Call charge minute ${minute}`
        );
      }

      db.prepare(`
        UPDATE calls
        SET total_charged = total_charged + ?,
            last_billed_minute = ?
        WHERE id = ?
      `).run(
        payableMinutes,
        call.last_billed_minute + payableMinutes,
        callId
      );
    }

    const updatedBalance = getBalance(callerId);
    const totalCharged = call.total_charged + payableMinutes;

    if (
      payableMinutes < additionalMinutes ||
      updatedBalance === 0
    ) {
      const endedAt = new Date().toISOString();

      db.prepare(`
        UPDATE calls
        SET status = 'ended',
            ended_at = ?,
            end_reason = 'insufficient_balance'
        WHERE id = ?
      `).run(endedAt, callId);

      return {
        callId,
        status: "ended",
        reason: "insufficient_balance",
        elapsedSeconds,
        balance: updatedBalance,
        totalCharged,
      };
    }

    return {
      callId,
      status: "connected",
      elapsedSeconds,
      balance: updatedBalance,
      totalCharged,
    };
  });

  return heartbeat();
}



// export function endCall(callId: string, callerId: string) {
//   const end = db.transaction(() => {
//     const call = getCall(callId);

//     if (!call || call.caller_id !== callerId) {
//       throw new Error("Call not found");
//     }

//     // Already ended: return the existing result.
//     if (call.status === "ended") {
//       return {
//         callId,
//         status: "ended",
//         reason: call.end_reason,
//         elapsedSeconds: call.started_at
//           ? getElapsedSeconds(call.started_at)
//           : 0,
//         balance: getBalance(callerId),
//         totalCharged: call.total_charged,
//       };
//     }

//     const elapsedSeconds = getElapsedSeconds(call.started_at!);

//     // Calculate the total started minutes.
//     const requiredMinutes = Math.max(
//       1,
//       Math.ceil(elapsedSeconds / 60)
//     );

//     const additionalMinutes =
//       requiredMinutes - call.last_billed_minute;

//     let currentBalance = getBalance(callerId);

//     // Settle outstanding charges.
//     if (additionalMinutes > 0) {
//       const payableMinutes = Math.min(
//         additionalMinutes,
//         currentBalance
//       );

//       if (payableMinutes > 0) {
//         db.prepare(`
//           UPDATE wallets
//           SET balance = balance - ?
//           WHERE user_id = ?
//         `).run(payableMinutes, callerId);

//         for (
//           let minute = call.last_billed_minute + 1;
//           minute <= call.last_billed_minute + payableMinutes;
//           minute++
//         ) {
//           db.prepare(`
//             INSERT INTO transactions (
//               id, user_id, call_id, type, amount, description
//             )
//             VALUES (?, ?, ?, 'call_charge', 1, ?)
//           `).run(
//             randomUUID(),
//             callerId,
//             callId,
//             `Call charge minute ${minute}`
//           );
//         }

//         db.prepare(`
//           UPDATE calls
//           SET total_charged = total_charged + ?,
//               last_billed_minute = ?
//           WHERE id = ?
//         `).run(
//           payableMinutes,
//           call.last_billed_minute + payableMinutes,
//           callId
//         );
//       }

//       currentBalance = getBalance(callerId);
//     }

    
//       call.total_charged +
//       Math.min(additionalMinutes, currentBalance + Math.min(additionalMinutes, currentBalance));

//      getCall(callId)!;

//     db.prepare(`
//       UPDATE calls
//       SET status = 'ended',
//           ended_at = ?,
//           end_reason = 'caller_ended'
//       WHERE id = ?
//     `).run(new Date().toISOString(), callId);

//     const updatedCall = getCall(callId)!;

//     return {
//       callId,
//       status: updatedCall.status,
//       reason: updatedCall.end_reason,
//       elapsedSeconds,
//       balance: currentBalance,
//       totalCharged: updatedCall.total_charged,
//     };
//   });

//   return end();
// }


export function endCall(callId: string, callerId: string) {
  const end = db.transaction(() => {
    const call = getCall(callId);

    if (!call || call.caller_id !== callerId) {
      throw new Error("Call not found");
    }

    if (call.status === "ended") {
      return {
        callId,
        status: "ended",
        reason: call.end_reason,
        elapsedSeconds: call.started_at
          ? getElapsedSeconds(call.started_at)
          : 0,
        balance: getBalance(callerId),
        totalCharged: call.total_charged,
      };
    }

    const elapsedSeconds = getElapsedSeconds(call.started_at!);

    const requiredMinutes = Math.max(
      1,
      Math.ceil(elapsedSeconds / 60)
    );

    const additionalMinutes = Math.max(
      0,
      requiredMinutes - call.last_billed_minute
    );

    const currentBalance = getBalance(callerId);
    const payableMinutes = Math.min(
      additionalMinutes,
      currentBalance
    );

    if (payableMinutes > 0) {
      db.prepare(`
        UPDATE wallets
        SET balance = balance - ?
        WHERE user_id = ?
      `).run(payableMinutes, callerId);

      for (
        let minute = call.last_billed_minute + 1;
        minute <= call.last_billed_minute + payableMinutes;
        minute++
      ) {
        db.prepare(`
          INSERT INTO transactions (
            id, user_id, call_id, type, amount, description
          )
          VALUES (?, ?, ?, 'call_charge', 1, ?)
        `).run(
          randomUUID(),
          callerId,
          callId,
          `Call charge minute ${minute}`
        );
      }

      db.prepare(`
        UPDATE calls
        SET total_charged = total_charged + ?,
            last_billed_minute = ?
        WHERE id = ?
      `).run(
        payableMinutes,
        call.last_billed_minute + payableMinutes,
        callId
      );
    }

    const finalBalance = getBalance(callerId);

    const reason =
      payableMinutes < additionalMinutes
        ? "insufficient_balance"
        : "caller_ended";

    db.prepare(`
      UPDATE calls
      SET status = 'ended',
          ended_at = ?,
          end_reason = ?
      WHERE id = ?
    `).run(new Date().toISOString(), reason, callId);

    const updatedCall = getCall(callId)!;

    return {
      callId,
      status: "ended",
      reason,
      elapsedSeconds,
      balance: finalBalance,
      totalCharged: updatedCall.total_charged,
    };
  });

  return end();
}


export function getCallStatus(callId: string, callerId: string) {
  const call = getCall(callId);

  if (!call || call.caller_id !== callerId) {
    throw new Error("Call not found");
  }

  return {
    callId: call.id,
    status: call.status,
    reason: call.end_reason,
    elapsedSeconds: call.started_at
      ? getElapsedSeconds(call.started_at)
      : 0,
    balance: getBalance(callerId),
    totalCharged: call.total_charged,
  };
}

