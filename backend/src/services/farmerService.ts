import pool from "../db/index.js";

export interface CreateFarmerData {
  name: string;
  phone?: string;
  address?: string;
}

export const createFarmer = async (data: CreateFarmerData) => {
  const { name, phone, address } = data;

  const result = await pool.query(
    `
      insert into farmers (name, phone, address)
      values ($1, $2, $3)
      returning id, name, phone, address, is_active, created_at, updated_at
    `,
    [name, phone ?? null, address ?? null]
  );

  return result.rows[0];
};

export const getAllFarmers = async () => {
  const result = await pool.query(
    `
      select
        id,
        name,
        phone,
        address,
        is_active,
        created_at,
        updated_at
      from farmers
      order by name asc
    `
  );

  return result.rows;
};

export const getFarmerById = async (id: string) => {
  const result = await pool.query(
    `
      select
        id,
        name,
        phone,
        address,
        is_active,
        created_at,
        updated_at
      from farmers
      where id = $1
    `,
    [id]
  );

  return result.rows[0] ?? null;
};