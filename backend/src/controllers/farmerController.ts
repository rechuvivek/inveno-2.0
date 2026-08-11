import { Request, Response } from "express";
import {
  createFarmer,
  getAllFarmers,
  getFarmerById,
  updateFarmer,
  deactivateFarmer,
  activateFarmer,
} from "../services/farmerService.js";

export const createFarmerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { name, phone, address } = req.body;

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "Farmer name is required",
      });
    }

    const farmer = await createFarmer({
      name: name.trim(),
      phone,
      address,
    });

    return res.status(201).json(farmer);
  } catch (error) {
    console.error("Error creating farmer:", error);

    return res.status(500).json({
      message: "Failed to create farmer",
    });
  }
};

export const getAllFarmersController = async (
  _req: Request,
  res: Response
) => {
  try {
    const farmers = await getAllFarmers();

    return res.status(200).json(farmers);
  } catch (error) {
    console.error("Error fetching farmers:", error);

    return res.status(500).json({
      message: "Failed to fetch farmers",
    });
  }
};

export const getFarmerByIdController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid farmer ID",
      });
    }

    const farmer = await getFarmerById(id);

    if (!farmer) {
      return res.status(404).json({
        message: "Farmer not found",
      });
    }

    return res.status(200).json(farmer);
  } catch (error) {
    console.error("Error fetching farmer:", error);

    return res.status(500).json({
      message: "Failed to fetch farmer",
    });
  }
};

export const updateFarmerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid farmer ID",
      });
    }

    const { name, phone, address } = req.body;

    if (
      name !== undefined &&
      (typeof name !== "string" || !name.trim())
    ) {
      return res.status(400).json({
        message: "Name must be a non-empty string",
      });
    }

    if (
      phone !== undefined &&
      phone !== null &&
      typeof phone !== "string"
    ) {
      return res.status(400).json({
        message: "Phone must be a string",
      });
    }

    if (
      address !== undefined &&
      address !== null &&
      typeof address !== "string"
    ) {
      return res.status(400).json({
        message: "Address must be a string",
      });
    }

    const farmer = await updateFarmer(id, {
      name: name?.trim(),
      phone: phone?.trim(),
      address: address?.trim(),
    });

    if (!farmer) {
      return res.status(404).json({
        message: "Farmer not found",
      });
    }

    return res.status(200).json(farmer);
  } catch (error) {
    console.error("Error updating farmer:", error);

    return res.status(500).json({
      message: "Failed to update farmer",
    });
  }
};

export const deactivateFarmerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid farmer ID",
      });
    }

    const farmer = await deactivateFarmer(id);

    if (!farmer) {
      return res.status(404).json({
        message: "Farmer not found",
      });
    }

    return res.status(200).json(farmer);
  } catch (error) {
    console.error("Error deactivating farmer:", error);

    return res.status(500).json({
      message: "Failed to deactivate farmer",
    });
  }
};

export const activateFarmerController = async (
  req: Request,
  res: Response
) => {
  try {
    const { id } = req.params;

    if (typeof id !== "string") {
      return res.status(400).json({
        message: "Invalid farmer ID",
      });
    }

    const farmer = await activateFarmer(id);

    if (!farmer) {
      return res.status(404).json({
        message: "Farmer not found",
      });
    }

    return res.status(200).json(farmer);
  } catch (error) {
    console.error("Error activating farmer:", error);

    return res.status(500).json({
      message: "Failed to activate farmer",
    });
  }
};