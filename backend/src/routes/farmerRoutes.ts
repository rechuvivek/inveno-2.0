import { Router } from "express";
import {
  createFarmerController,
  getAllFarmersController,
  getFarmerByIdController,
  updateFarmerController,
  deactivateFarmerController,
  activateFarmerController,
} from "../controllers/farmerController.js";

const router = Router();
router.post("/", createFarmerController);
router.get("/", getAllFarmersController);
router.get("/:id", getFarmerByIdController);
router.put("/:id", updateFarmerController);
router.patch("/:id/deactivate", deactivateFarmerController);
router.patch("/:id/activate", activateFarmerController);

export default router;
