import pool from "../db/index.js";

export interface CreateFarmerData {
  name: string;
  phone?: string;
  address?: string;
}

export interface UpdateFarmerData {
  name?: string;
  phone?: string;
  address?: string;
}

export const createFarmer = async (data: CreateFarmerData) => {
  const result = await pool.query(
    `
      insert into farmers
        (name, phone, address)
      values
        ($1, $2, $3)
      returning
        id,
        name,
        phone,
        address,
        is_active,
        created_at,
        updated_at
    `,
    [
      data.name,
      data.phone ?? null,
      data.address ?? null,
    ]
  );

  return result.rows[0];
};

export const getAllFarmers = async () => {
  const result = await pool.query(
    `
      SELECT
        id,
        name,
        phone,
        address,
        is_active,
        created_at,
        updated_at
      FROM farmers
      ORDER BY name ASC
    `
  );

  return result.rows;
};

export const getFarmerById = async (id: string) => {
  const result = await pool.query(
    `
      SELECT
        id,
        name,
        phone,
        address,
        is_active,
        created_at,
        updated_at
      FROM farmers
      WHERE id = $1
    `,
    [id]
  );

  return result.rows[0] ?? null;
};

export const updateFarmer = async (
  id: string,
  data: UpdateFarmerData
) => {
  const result = await pool.query(
    `
      UPDATE farmers
      SET
        name = COALESCE($1, name),
        phone = COALESCE($2, phone),
        address = COALESCE($3, address),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $4
      RETURNING
        id,
        name,
        phone,
        address,
        is_active,
        created_at,
        updated_at
    `,
    [
      data.name ?? null,
      data.phone ?? null,
      data.address ?? null,
      id,
    ]
  );

  return result.rows[0] ?? null;
};

export const deactivateFarmer = async (id: string) => {
  const result = await pool.query(
    `
      UPDATE farmers
      SET
        is_active = false,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING
        id,
        name,
        phone,
        address,
        is_active,
        created_at,
        updated_at
    `,
    [id]
  );

  return result.rows[0] ?? null;
};

export const activateFarmer = async (id: string) => {
  const result = await pool.query(
    `
      UPDATE farmers
      SET
        is_active = true,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING
        id,
        name,
        phone,
        address,
        is_active,
        created_at,
        updated_at
    `,
    [id]
  );

  return result.rows[0] ?? null;
};