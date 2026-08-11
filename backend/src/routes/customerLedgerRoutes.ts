import { Router } from "express";
import {
  createDebtPaymentController,
  getCustomerBalanceController,
  getCustomerLedgerController,
} from "../controllers/customerLedgerController.js";

const router = Router();

router.post("/payments", createDebtPaymentController);

router.get("/customers/:id/balance", getCustomerBalanceController);
router.get("/customers/:id/ledger", getCustomerLedgerController);

export default router;