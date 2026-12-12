const pool = require("./src/config/Database.js");

async function probarConexion() {
  try {
    const conexion = await pool.getConnection();

    console.log("CONEXIÓN EXITOSA CON AIVEN MYSQL");

    const [tablas] = await conexion.query("SHOW TABLES");

    console.log("Tablas encontradas:");

    console.table(tablas);

    conexion.release();
  } catch (error) {
    console.error("ERROR DE CONEXIÓN:", error.message);
  } finally {
    await pool.end();
  }
}

probarConexion();
