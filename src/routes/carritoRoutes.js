const express = require("express");
const router = express.Router();
const carritoController = require("../controllers/carritoController");
const compraController = require("../controllers/compraController");

router.post("/", carritoController.crearCarrito);
router.get("/:id", carritoController.obtenerCarrito);
router.post("/:id/productos", carritoController.agregarProducto);
router.put("/:id/productos/:detalle_id", carritoController.actualizarCantidad);
router.delete("/:id/productos/:detalle_id", carritoController.eliminarProducto);
router.delete("/:id", carritoController.vaciarCarrito);
router.post("/:id/compras", compraController.finalizarCompra);

module.exports = router;
