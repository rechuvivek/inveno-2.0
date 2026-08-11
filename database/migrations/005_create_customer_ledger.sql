create table customer_ledger (
    id uuid primary key default gen_random_uuid(),
    customer_id uuid not null
        references customers(id),
    sale_id uuid
        references sales(id),
    entry_type varchar(20) not null
        check (entry_type in ('debit', 'credit')),
    amount decimal(12,2) not null
        check (amount > 0),
    entry_date date not null default current_date,
    notes text,
    created_at timestamp not null default current_timestamp
);