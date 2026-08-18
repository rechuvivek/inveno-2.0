import express from "express";
import cors from "cors";
import pool from "./db/index.js";
import farmerRoutes from "./routes/farmerRoutes.js";
import flowerRoutes from "./routes/flowerRoutes.js";
import flowerReceiptRoutes from "./routes/flowerReceiptRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import saleRoutes from "./routes/saleRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import customerLedgerRoutes from "./routes/customerLedgerRoutes.js";
import farmerPaymentRoutes from "./routes/farmerPaymentRoutes.js";
import farmerLedgerRoutes from "./routes/farmerLedgerRoutes.js";

const app = express();

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Inveno API is running",
  });
});

app.use(cors());
app.use("/api/farmers", farmerRoutes);
app.use("/api/flowers", flowerRoutes);
app.use("/api/flower-receipts", flowerReceiptRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/sales", saleRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/customer-ledger", customerLedgerRoutes);
app.use("/api/farmer-payments", farmerPaymentRoutes);
app.use("/api/farmer-ledger", farmerLedgerRoutes);

app.get("/health/db", async (_req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      status: "ok",
      database: result.rows[0],
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      status: "error",
      message: "Database connection failed",
    });
  }
});

export default app;
