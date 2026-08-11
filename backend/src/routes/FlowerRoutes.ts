import { Router } from "express";
import {
  createFlowerController,
  getAllFlowersController,
  getFlowerByIdController,
  updateFlowerController,
  deactivateFlowerController,
  activateFlowerController,
} from "../controllers/flowerController.js";

const router = Router();

router.post("/", createFlowerController);
router.get("/", getAllFlowersController);
router.get("/:id", getFlowerByIdController);
router.put("/:id", updateFlowerController);
router.patch("/:id/deactivate", deactivateFlowerController);
router.patch("/:id/activate", activateFlowerController);

export default router;