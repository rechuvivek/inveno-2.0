import api from "./api";

export interface Farmer {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateFarmerData {
  name: string;
  phone?: string;
  address?: string;
}

export const getFarmers = async (): Promise<Farmer[]> => {
  const response = await api.get("/farmers");

  return response.data;
};

export const createFarmer = async (
  data: CreateFarmerData
): Promise<Farmer> => {
  const response = await api.post("/farmers", data);

  return response.data;
};

export interface UpdateFarmerData {
  name?: string;
  phone?: string;
  address?: string;
}

export const updateFarmer = async (
  id: string,
  data: UpdateFarmerData
): Promise<Farmer> => {
  const response = await api.put(`/farmers/${id}`, data);

  return response.data;
};

export const deactivateFarmer = async (
  id: string
): Promise<Farmer> => {
  const response = await api.patch(
    `/farmers/${id}/deactivate`
  );

  return response.data;
};

export const activateFarmer = async (
  id: string
): Promise<Farmer> => {
  const response = await api.patch(
    `/farmers/${id}/activate`
  );

  return response.data;
};