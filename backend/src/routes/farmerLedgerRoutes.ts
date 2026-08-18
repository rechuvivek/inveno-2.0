import { Router } from "express";

import {
  getFarmerLedgerController,
  getFarmerBalanceController,
} from "../controllers/farmerLedgerController.js";

const router = Router();

router.get(
  "/farmers/:farmerId/ledger",
  getFarmerLedgerController,
);

router.get(
  "/farmers/:farmerId/balance",
  getFarmerBalanceController,
);


export default router;