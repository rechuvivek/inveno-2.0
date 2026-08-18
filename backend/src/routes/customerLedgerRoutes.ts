import { Router } from "express";
import {
  createDebtPaymentController,
  getCustomerBalanceController,
  getCustomerLedgerController,
  getCustomerLedgerSummaryController,
} from "../controllers/customerLedgerController.js";

const router = Router();

router.post("/payments", createDebtPaymentController);

router.get("/customers/:id/balance", getCustomerBalanceController);
router.get("/customers/:id/ledger", getCustomerLedgerController);
router.get("/summary", getCustomerLedgerSummaryController);

export default router;
