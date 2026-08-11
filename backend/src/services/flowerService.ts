import pool from "../db/index.js";

export interface CreateFlowerData {
  name: string;
  unit?: string;
}

export interface UpdateFlowerData {
  name?: string;
  unit?: string;
}

export const createFlower = async (data: CreateFlowerData) => {
  const result = await pool.query(
    `
      INSERT INTO flowers
        (name, unit)
      VALUES
        ($1, COALESCE($2, 'kg'))
      RETURNING
        id,
        name,
        unit,
        is_active,
        created_at,
        updated_at
    `,
    [
      data.name,
      data.unit ?? null,
    ]
  );

  return result.rows[0];
};

export const getAllFlowers = async () => {
  const result = await pool.query(
    `
      SELECT
        id,
        name,
        unit,
        is_active,
        created_at,
        updated_at
      FROM flowers
      ORDER BY name ASC
    `
  );

  return result.rows;
};

export const getFlowerById = async (id: string) => {
  const result = await pool.query(
    `
      SELECT
        id,
        name,
        unit,
        is_active,
        created_at,
        updated_at
      FROM flowers
      WHERE id = $1
    `,
    [id]
  );

  return result.rows[0] ?? null;
};

export const updateFlower = async (
  id: string,
  data: UpdateFlowerData
) => {
  const result = await pool.query(
    `
      UPDATE flowers
      SET
        name = COALESCE($1, name),
        unit = COALESCE($2, unit),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING
        id,
        name,
        unit,
        is_active,
        created_at,
        updated_at
    `,
    [
      data.name ?? null,
      data.unit ?? null,
      id,
    ]
  );

  return result.rows[0] ?? null;
};

export const deactivateFlower = async (id: string) => {
  const result = await pool.query(
    `
      UPDATE flowers
      SET
        is_active = false,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING
        id,
        name,
        unit,
        is_active,
        created_at,
        updated_at
    `,
    [id]
  );

  return result.rows[0] ?? null;
};

export const activateFlower = async (id: string) => {
  const result = await pool.query(
    `
      UPDATE flowers
      SET
        is_active = true,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING
        id,
        name,
        unit,
        is_active,
        created_at,
        updated_at
    `,
    [id]
  );

  return result.rows[0] ?? null;
};