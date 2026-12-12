const db = require("../config/database");

function idValido(id) {
  return /^\d+$/.test(String(id)) && Number(id) > 0;
}

exports.crearCarrito = async (_req, res) => {
  try {
    const [result] = await db.query("INSERT INTO carritos () VALUES ()");
    res.status(201).json({ mensaje: "Carrito creado correctamente.", carrito_id: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "No se pudo crear el carrito." });
  }
};

exports.obtenerCarrito = async (req, res) => {
  const { id } = req.params;
  if (!idValido(id)) return res.status(400).json({ mensaje: "Identificador de carrito no válido." });

  try {
    const [carritos] = await db.query("SELECT id, estado FROM carritos WHERE id = ?", [id]);
    if (!carritos.length) return res.status(404).json({ mensaje: "Carrito no encontrado." });

    const [productos] = await db.query(`
      SELECT dc.id AS detalle_id, p.id AS producto_id, p.nombre, p.imagen,
             dc.precio_unitario, dc.cantidad,
             (dc.precio_unitario * dc.cantidad) AS subtotal
      FROM detalle_carrito dc
      INNER JOIN productos p ON p.id = dc.producto_id
      WHERE dc.carrito_id = ?
      ORDER BY dc.id DESC
    `, [id]);

    const total = productos.reduce((sum, item) => sum + Number(item.subtotal), 0);
    res.json({
      carrito_id: Number(id),
      estado: carritos[0].estado,
      productos,
      cantidad_productos: productos.reduce((sum, item) => sum + Number(item.cantidad), 0),
      total: total.toFixed(2),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "No se pudo consultar el carrito." });
  }
};

exports.agregarProducto = async (req, res) => {
  const { id } = req.params;
  const productoId = Number(req.body.producto_id);
  const cantidad = Number(req.body.cantidad);

  if (!idValido(id)) return res.status(400).json({ mensaje: "Identificador de carrito no válido." });
  if (!Number.isSafeInteger(productoId) || productoId <= 0 ||
      !Number.isSafeInteger(cantidad) || cantidad <= 0) {
    return res.status(400).json({ mensaje: "Producto y cantidad deben ser enteros positivos." });
  }

  try {
    const [carritos] = await db.query("SELECT id FROM carritos WHERE id = ? AND estado = 'activo'", [id]);
    if (!carritos.length) return res.status(404).json({ mensaje: "Carrito no encontrado o inactivo." });

    const [productos] = await db.query(
      "SELECT id, precio FROM productos WHERE id = ? AND estado = TRUE", [productoId]
    );
    if (!productos.length) return res.status(404).json({ mensaje: "Producto no encontrado o inactivo." });

    await db.query(`
      INSERT INTO detalle_carrito (carrito_id, producto_id, cantidad, precio_unitario)
      VALUES (?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE cantidad = cantidad + VALUES(cantidad)
    `, [id, productoId, cantidad, productos[0].precio]);

    res.status(201).json({ mensaje: "Producto agregado al carrito." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "No se pudo agregar el producto." });
  }
};

exports.actualizarCantidad = async (req, res) => {
  const { id, detalle_id: detalleId } = req.params;
  const cantidad = Number(req.body.cantidad);

  if (!idValido(id) || !idValido(detalleId)) {
    return res.status(400).json({ mensaje: "Identificadores no válidos." });
  }
  if (!Number.isSafeInteger(cantidad) || cantidad <= 0) {
    return res.status(400).json({ mensaje: "La cantidad debe ser un entero mayor que cero." });
  }

  try {
    const [result] = await db.query(
      "UPDATE detalle_carrito SET cantidad = ? WHERE id = ? AND carrito_id = ?",
      [cantidad, detalleId, id]
    );
    if (!result.affectedRows) return res.status(404).json({ mensaje: "Producto no encontrado en el carrito." });
    res.json({ mensaje: "Cantidad actualizada correctamente." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "No se pudo actualizar la cantidad." });
  }
};

exports.eliminarProducto = async (req, res) => {
  const { id, detalle_id: detalleId } = req.params;
  if (!idValido(id) || !idValido(detalleId)) {
    return res.status(400).json({ mensaje: "Identificadores no válidos." });
  }
  try {
    const [result] = await db.query(
      "DELETE FROM detalle_carrito WHERE id = ? AND carrito_id = ?", [detalleId, id]
    );
    if (!result.affectedRows) return res.status(404).json({ mensaje: "Producto no encontrado en el carrito." });
    res.json({ mensaje: "Producto eliminado del carrito." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "No se pudo eliminar el producto." });
  }
};

exports.vaciarCarrito = async (req, res) => {
  const { id } = req.params;
  if (!idValido(id)) return res.status(400).json({ mensaje: "Identificador de carrito no válido." });
  try {
    const [result] = await db.query(
      "DELETE FROM detalle_carrito WHERE carrito_id = ? AND EXISTS (SELECT 1 FROM carritos WHERE id = ? AND estado = 'activo')",
      [id, id]
    );
    res.json({ mensaje: "Carrito vaciado correctamente.", productos_eliminados: result.affectedRows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ mensaje: "No se pudo vaciar el carrito." });
  }
};
