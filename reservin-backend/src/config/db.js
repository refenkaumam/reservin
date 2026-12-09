// Konfigurasi koneksi database.
// Jika DATABASE_URL diisi (misalnya Supabase PostgreSQL), pakai driver `pg`.
// Jika tidak, fallback ke MySQL lokal (XAMPP) lewat `mysql2/promise`.

require("dotenv").config();

function toPgQuery(sql, params = []) {
  const flatParams = [];
  let paramIdx = 0;
  let inSingleQuote = false;
  let out = "";

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'" && sql[i - 1] !== "\\") {
      inSingleQuote = !inSingleQuote;
      out += ch;
      continue;
    }

    if (ch === "?" && !inSingleQuote) {
      const val = params[paramIdx++];
      if (Array.isArray(val)) {
        // Ekspansi array untuk klausa `IN (?)` agar kompatibel dengan PostgreSQL
        if (val.length === 0) {
          out += "NULL";
        } else {
          const placeholders = val.map((item) => {
            flatParams.push(item);
            return `$${flatParams.length}`;
          });
          out += placeholders.join(", ");
        }
      } else {
        flatParams.push(val);
        out += `$${flatParams.length}`;
      }
      continue;
    }

    out += ch;
  }

  return { text: out, values: flatParams };
}

function wrapPgRows(res) {
  const rows = res.rows || [];
  Object.defineProperty(rows, "affectedRows", {
    value: res.rowCount ?? 0,
    enumerable: false,
  });
  return [rows, res];
}

let pool;

if (process.env.DATABASE_URL) {
  const { Pool } = require("pg");
  const pgPool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
    max: 5,
  });

  pool = {
    async query(sql, params = []) {
      const { text, values } = toPgQuery(sql, params);
      const res = await pgPool.query(text, values);
      return wrapPgRows(res);
    },
    async getConnection() {
      const client = await pgPool.connect();
      return {
        async query(sql, params = []) {
          const { text, values } = toPgQuery(sql, params);
          const res = await client.query(text, values);
          return wrapPgRows(res);
        },
        async beginTransaction() {
          await client.query("BEGIN");
        },
        async commit() {
          await client.query("COMMIT");
        },
        async rollback() {
          await client.query("ROLLBACK");
        },
        release() {
          client.release();
        },
      };
    },
  };
} else {
  const mysql = require("mysql2/promise");
  pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });
}

module.exports = pool;
