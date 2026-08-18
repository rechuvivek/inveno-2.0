import { Router } from "express";

import {
  createFarmerPaymentController,
  getFarmerPaymentsController,
} from "../controllers/farmerPaymentController.js";

const router = Router();

router.post("/", createFarmerPaymentController);

router.get("/farmers/:farmerId", getFarmerPaymentsController);

export default router;
