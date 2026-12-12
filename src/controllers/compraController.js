const db = require("../config/database");

exports.finalizarCompra = async (req, res) => {
  const { id } = req.params;
  if (!/^\d+$/.test(String(id)) || Number(id) <= 0) {
    return res.status(400).json({ mensaje: "El identificador del carrito no es válido." });
  }

  let connection;
  try {
    connection = await db.getConnection();
    await connection.beginTransaction();

    const [carritos] = await connection.query(
      "SELECT id, estado FROM carritos WHERE id = ? FOR UPDATE", [id]
    );
    if (!carritos.length) {
      await connection.rollback();
      return res.status(404).json({ mensaje: "Carrito no encontrado." });
    }
    if (carritos[0].estado !== "activo") {
      await connection.rollback();
      return res.status(409).json({ mensaje: "El carrito ya no está activo." });
    }

    const [productos] = await connection.query(`
      SELECT dc.producto_id, p.nombre AS nombre_producto,
             dc.cantidad, dc.precio_unitario
      FROM detalle_carrito dc
      INNER JOIN productos p ON p.id = dc.producto_id
      WHERE dc.carrito_id = ?
      FOR UPDATE
    `, [id]);

    if (!productos.length) {
      await connection.rollback();
      return res.status(400).json({ mensaje: "No se puede finalizar una compra con el carrito vacío." });
    }

    const total = productos.reduce(
      (sum, item) => sum + Number(item.cantidad) * Number(item.precio_unitario), 0
    );

    const [compra] = await connection.query(
      "INSERT INTO compras (carrito_id, total, estado) VALUES (?, ?, 'confirmada')",
      [id, total.toFixed(2)]
    );

    const placeholders = productos.map(() => "(?, ?, ?, ?, ?)").join(", ");
    const values = productos.flatMap((item) => [
      compra.insertId, item.producto_id, item.nombre_producto,
      item.cantidad, item.precio_unitario
    ]);
    await connection.query(`
      INSERT INTO detalle_compra
        (compra_id, producto_id, nombre_producto, cantidad, precio_unitario)
      VALUES ${placeholders}
    `, values);

    await connection.query("UPDATE carritos SET estado = 'comprado' WHERE id = ?", [id]);
    const [nuevoCarrito] = await connection.query("INSERT INTO carritos () VALUES ()");

    await connection.commit();
    res.status(201).json({
      mensaje: "Compra guardada correctamente.",
      compra_id: compra.insertId,
      total: total.toFixed(2),
      carrito_id: nuevoCarrito.insertId,
    });
  } catch (error) {
    if (connection) {
      try { await connection.rollback(); } catch (rollbackError) { console.error(rollbackError); }
    }
    console.error(error);
    res.status(500).json({ mensaje: "No se pudo guardar la compra." });
  } finally {
    if (connection) connection.release();
  }
};
