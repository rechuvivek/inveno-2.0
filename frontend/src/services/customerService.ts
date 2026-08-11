import api from "./api";

export interface Customer {
  id: string;
  name: string;
  phone?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateCustomerData {
  name: string;
  phone?: string;
}

export interface UpdateCustomerData {
  name?: string;
  phone?: string;
}

export const createCustomer = async (
  data: CreateCustomerData
): Promise<Customer> => {
  const response = await api.post("/customers", data);

  return response.data;
};

export const getCustomers = async (): Promise<Customer[]> => {
  const response = await api.get("/customers");

  return response.data;
};

export const getCustomerById = async (
  id: string
): Promise<Customer> => {
  const response = await api.get(`/customers/${id}`);

  return response.data;
};

export const updateCustomer = async (
  id: string,
  data: UpdateCustomerData
): Promise<Customer> => {
  const response = await api.put(
    `/customers/${id}`,
    data
  );

  return response.data;
};

export const activateCustomer = async (
  id: string
): Promise<Customer> => {
  const response = await api.patch(
    `/customers/${id}/activate`
  );

  return response.data;
};

export const deactivateCustomer = async (
  id: string
): Promise<Customer> => {
  const response = await api.patch(
    `/customers/${id}/deactivate`
  );

  return response.data;
};