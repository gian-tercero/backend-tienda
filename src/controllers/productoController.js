const db = require("../config/database");
const fs = require("node:fs/promises");

async function eliminarImagen(file) {
  if (!file) return;
  try { await fs.unlink(file.path); }
  catch (error) { if (error.code !== "ENOENT") console.error("Error al eliminar imagen:", error); }
}

exports.listarProductos = async (_req, res) => {
  try {
    const [productos] = await db.query(`
      SELECT p.id, p.nombre, p.precio, p.categoria_id,
             c.nombre AS categoria, p.imagen
      FROM productos p
      INNER JOIN categorias c ON c.id = p.categoria_id
      WHERE p.estado = TRUE AND c.estado = TRUE
      ORDER BY p.id DESC
    `);
    res.json(productos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "No se pudieron obtener los productos." });
  }
};

exports.crearProducto = async (req, res) => {
  const nombre = typeof req.body.nombre === "string" ? req.body.nombre.trim() : "";
  const precio = req.body.precio === "" || req.body.precio == null ? NaN : Number(req.body.precio);
  const categoriaId = Number(req.body.categoria_id);

  if (!nombre || nombre.length > 150) {
    await eliminarImagen(req.file);
    return res.status(400).json({ mensaje: "El nombre es obligatorio y debe tener máximo 150 caracteres." });
  }
  if (!Number.isFinite(precio) || precio < 0 || precio > 99999999.99) {
    await eliminarImagen(req.file);
    return res.status(400).json({ mensaje: "Ingresa un precio válido mayor o igual a cero." });
  }
  if (!Number.isSafeInteger(categoriaId) || categoriaId <= 0) {
    await eliminarImagen(req.file);
    return res.status(400).json({ mensaje: "Selecciona una categoría válida." });
  }
  if (!req.file) {
    return res.status(400).json({ mensaje: "Debes seleccionar una imagen del producto." });
  }

  try {
    const [categorias] = await db.query(
      "SELECT id FROM categorias WHERE id = ? AND estado = TRUE", [categoriaId]
    );
    if (!categorias.length) {
      await eliminarImagen(req.file);
      return res.status(400).json({ mensaje: "La categoría no existe o está inactiva." });
    }

    const [result] = await db.query(
      "INSERT INTO productos (nombre, precio, categoria_id, imagen) VALUES (?, ?, ?, ?)",
      [nombre, precio, categoriaId, req.file.filename]
    );
    res.status(201).json({ mensaje: "Producto registrado correctamente.", producto_id: result.insertId });
  } catch (error) {
    await eliminarImagen(req.file);
    console.error(error);
    res.status(500).json({ mensaje: "No se pudo guardar el producto." });
  }
};
