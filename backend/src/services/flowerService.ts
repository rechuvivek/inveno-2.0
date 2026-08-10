import pool from "../db/index.js";

export interface CreateFlowerData {
  name: string;
  unit?: string;
}

export const createFlower = async (data: CreateFlowerData) => {
  const { name, unit } = data;

  const result = await pool.query(
    `
      insert into flowers (name, unit)
      values ($1, $2)
      returning id, name, unit, is_active, created_at, updated_at
    `,
    [name, unit ?? "kg"]
  );

  return result.rows[0];
};

export const getAllFlowers = async () => {
  const result = await pool.query(
    `
      select
        id,
        name,
        unit,
        is_active,
        created_at,
        updated_at
      from flowers
      order by name asc
    `
  );

  return result.rows;
};

export const getFlowerById = async (id: string) => {
  const result = await pool.query(
    `
      select
        id,
        name,
        unit,
        is_active,
        created_at,
        updated_at
      from flowers
      where id = $1
    `,
    [id]
  );

  return result.rows[0] ?? null;
};