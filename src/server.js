
const express = require("express");
const cors = require("cors");
const path = require("node:path");
require("dotenv").config();

const productoRoutes = require("./routes/productoRoutes");
const carritoRoutes = require("./routes/carritoRoutes");
const db = require("./config/Database");

const app = express();

app.use(cors({
  origin: [
    "http://localhost:3000",
    "https://frontend-tienda-sigma.vercel.app"
  ],
  methods: ["GET", "POST", "PUT", "DELETE"]
}));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.json({
    mensaje: "API REST - Tienda Virtual",
    estado: "Servidor funcionando"
  });
});

app.get("/api/health", async (_req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({
      estado: "ok",
      base_datos: "conectada"
    });
  } catch (error) {
    console.error("Error de conexión:", error.message);
    res.status(503).json({
      estado: "error",
      base_datos: "sin conexión"
    });
  }
});

app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.use("/api/productos", productoRoutes);
app.use("/api/carritos", carritoRoutes);

app.use((req, res) => {
  res.status(404).json({
    mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
});

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({
    mensaje: "Error interno del servidor."
  });
});

const PORT = Number(process.env.PORT || 3001);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Servidor ejecutándose en el puerto ${PORT}`);
});
