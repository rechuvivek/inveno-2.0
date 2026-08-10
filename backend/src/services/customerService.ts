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
