import { Request, Response } from "express";
import {
  createFarmer,
  getAllFarmers,
  getFarmerById,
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