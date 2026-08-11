import api from "./api";

export interface Flower {
  id: string;
  name: string;
  unit: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateFlowerData {
  name: string;
  unit?: string;
}

export const getFlowers = async (): Promise<Flower[]> => {
  const response = await api.get("/flowers");

  return response.data;
};

export const createFlower = async (
  data: CreateFlowerData
): Promise<Flower> => {
  const response = await api.post("/flowers", data);

  return response.data;
};

export interface UpdateFlowerData {
  name?: string;
  unit?: string;
}

export const updateFlower = async (
  id: string,
  data: UpdateFlowerData
): Promise<Flower> => {
  const response = await api.put(`/flowers/${id}`, data);

  return response.data;
};

export const deactivateFlower = async (
  id: string
): Promise<Flower> => {
  const response = await api.patch(
    `/flowers/${id}/deactivate`
  );

  return response.data;
};

export const activateFlower = async (
  id: string
): Promise<Flower> => {
  const response = await api.patch(
    `/flowers/${id}/activate`
  );

  return response.data;
};