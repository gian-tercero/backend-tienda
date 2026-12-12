
const mysql = require("mysql2/promise");
const fs = require("node:fs");
const path = require("node:path");

require("dotenv").config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "tienda_virtual",
  port: Number(process.env.DB_PORT || 3306),

  ssl: process.env.DB_HOST
    ? {
        ca: fs.readFileSync(
          path.join(__dirname, "../../certs/ca.pem")
        ),
        rejectUnauthorized: true,
      }
    : undefined,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  decimalNumbers: true,
});

module.exports = pool;
