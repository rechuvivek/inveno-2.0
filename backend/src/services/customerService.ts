import pool from "../db/index.js";

export interface CreateCustomerData {
  name: string;
  phone?: string;
}

export const createCustomer = async (data: CreateCustomerData) => {
  const { name, phone } = data;

  const result = await pool.query(
    `
      insert into customers (name, phone)
      values ($1, $2)
      returning id, name, phone, is_active, created_at, updated_at
    `,
    [name, phone ?? null]
  );

  return result.rows[0];
};

export const getAllCustomers = async () => {
  const result = await pool.query(
    `
      select
        id,
        name,
        phone,
        is_active,
        created_at,
        updated_at
      from customers
      order by name asc
    `
  );

  return result.rows;
};

export const getCustomerById = async (id: string) => {
  const result = await pool.query(
    `
      select
        id,
        name,
        phone,
        is_active,
        created_at,
        updated_at
      from customers
      where id = $1
    `,
    [id]
  );

  return result.rows[0] ?? null;
};

export interface UpdateCustomerData {
  name?: string;
  phone?: string;
}

export const updateCustomer = async (
  id: string,
  data: UpdateCustomerData
) => {
  const result = await pool.query(
    `
      UPDATE customers
      SET
        name = COALESCE($1, name),
        phone = COALESCE($2, phone),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING
        id,
        name,
        phone,
        is_active,
        created_at,
        updated_at
    `,
    [
      data.name ?? null,
      data.phone ?? null,
      id,
    ]
  );

  return result.rows[0] ?? null;
};

export const deactivateCustomer = async (id: string) => {
  const result = await pool.query(
    `
      UPDATE customers
      SET
        is_active = false,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING
        id,
        name,
        phone,
        is_active,
        created_at,
        updated_at
    `,
    [id]
  );

  return result.rows[0] ?? null;
};

export const activateCustomer = async (id: string) => {
  const result = await pool.query(
    `
      UPDATE customers
      SET
        is_active = true,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING
        id,
        name,
        phone,
        is_active,
        created_at,
        updated_at
    `,
    [id]
  );

  return result.rows[0] ?? null;
};