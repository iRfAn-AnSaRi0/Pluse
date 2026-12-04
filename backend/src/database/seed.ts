import db from "./database.js";

const seed = db.transaction(() => {
  db.prepare(`
    INSERT OR IGNORE INTO users (id, phone, name, role)
    VALUES (?, ?, ?, ?)
  `).run("caller_1", "+910000000001", "Caller", "caller");

  db.prepare(`
    INSERT OR IGNORE INTO users (id, phone, name, role)
    VALUES (?, ?, ?, ?)
  `).run("listener_1", "+910000000002", "Asha", "listener");

  db.prepare(`
    INSERT OR IGNORE INTO wallets (user_id, balance)
    VALUES (?, ?)
  `).run("caller_1", 0);
});

seed();

console.log("Database seeded successfully.");