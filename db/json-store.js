const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const STORE_PATH = path.join(DATA_DIR, "store.json");

const DEFAULT_STORE = {
  contacts: [],
  memberships: [],
  newsletter: [],
  class_bookings: [],
  classes: [],
  admins: [],
  _counters: {
    contacts: 0,
    memberships: 0,
    newsletter: 0,
    class_bookings: 0,
    classes: 0,
    admins: 0,
  },
};

function loadStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(STORE_PATH)) {
    fs.writeFileSync(STORE_PATH, JSON.stringify(DEFAULT_STORE, null, 2));
  }
  return JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
}

function saveStore(store) {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
}

function nextId(store, table) {
  store._counters[table] += 1;
  return store._counters[table];
}

function query(sql, params = []) {
  const store = loadStore();
  const upper = sql.trim().toUpperCase();

  if (upper.startsWith("SELECT COUNT(*)")) {
    const match = sql.match(/FROM\s+(\w+)/i);
    const table = match[1];
    let rows = store[table] || [];
    if (sql.includes("status = 'new'")) {
      rows = rows.filter((r) => r.status === "new");
    }
    return [{ count: rows.length }];
  }

  if (upper.startsWith("SELECT") && sql.includes("FROM classes")) {
    return [...store.classes].sort((a, b) => a.id - b.id);
  }

  if (upper.startsWith("SELECT") && sql.includes("FROM admins")) {
    const email = params[0];
    const rows = email ? store.admins.filter((a) => a.email === email) : store.admins;
    if (sql.includes("password_hash")) return rows.map(({ id, email: e, password_hash }) => ({ id, email: e, password_hash }));
    return rows.map(({ id }) => ({ id }));
  }

  if (upper.startsWith("SELECT") && sql.includes("FROM newsletter")) {
    const email = params[0];
    return store.newsletter.filter((n) => n.email === email);
  }

  if (upper.startsWith("SELECT") && sql.includes("FROM contacts")) {
    return [...store.contacts].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 100);
  }

  if (upper.startsWith("SELECT") && sql.includes("FROM memberships")) {
    return [...store.memberships].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 100);
  }

  if (upper.startsWith("SELECT") && sql.includes("FROM class_bookings")) {
    return store.class_bookings
      .map((r) => ({ ...r, class_name: r.class_name }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 100);
  }

  if (upper.startsWith("INSERT INTO CONTACTS")) {
    const row = {
      id: nextId(store, "contacts"),
      name: params[0],
      email: params[1],
      phone: params[2],
      message: params[3],
      status: params[4],
      created_at: params[5],
    };
    store.contacts.push(row);
    saveStore(store);
    return [{ id: row.id }];
  }

  if (upper.startsWith("INSERT INTO MEMBERSHIPS")) {
    const row = {
      id: nextId(store, "memberships"),
      name: params[0],
      email: params[1],
      phone: params[2],
      plan: params[3],
      message: params[4],
      status: params[5],
      created_at: params[6],
    };
    store.memberships.push(row);
    saveStore(store);
    return [{ id: row.id }];
  }

  if (upper.startsWith("INSERT INTO NEWSLETTER")) {
    const row = { id: nextId(store, "newsletter"), email: params[0], created_at: params[1] };
    store.newsletter.push(row);
    saveStore(store);
    return [{ id: row.id }];
  }

  if (upper.startsWith("INSERT INTO CLASS_BOOKINGS")) {
    const row = {
      id: nextId(store, "class_bookings"),
      name: params[0],
      email: params[1],
      class_name: params[2],
      preferred_date: params[3],
      status: params[4],
      created_at: params[5],
    };
    store.class_bookings.push(row);
    saveStore(store);
    return [{ id: row.id }];
  }

  if (upper.startsWith("INSERT INTO CLASSES")) {
    const row = {
      id: nextId(store, "classes"),
      name: params[0],
      instructor: params[1],
      day: params[2],
      time: params[3],
      spots: params[4],
    };
    store.classes.push(row);
    saveStore(store);
    return [{ id: row.id }];
  }

  if (upper.startsWith("INSERT INTO ADMINS")) {
    const row = {
      id: nextId(store, "admins"),
      email: params[0],
      password_hash: params[1],
      created_at: params[2],
    };
    store.admins.push(row);
    saveStore(store);
    return [{ id: row.id }];
  }

  if (upper.startsWith("UPDATE ADMINS")) {
    const [hash, email] = params;
    store.admins = store.admins.map((a) => (a.email === email ? { ...a, password_hash: hash } : a));
    saveStore(store);
    return [];
  }

  if (upper.startsWith("UPDATE")) {
    const [status, id] = params;
    const tableMatch = sql.match(/UPDATE\s+(\w+)/i);
    const table = tableMatch[1];
    store[table] = store[table].map((r) => (r.id === id ? { ...r, status } : r));
    saveStore(store);
    return [];
  }

  throw new Error(`Unsupported local query: ${sql}`);
}

module.exports = { query };
