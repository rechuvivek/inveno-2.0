CREATE TABLE sale_item_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    sale_item_id UUID NOT NULL
        REFERENCES sale_items(id)
        ON DELETE CASCADE,

    flower_receipt_item_id UUID NOT NULL
        REFERENCES flower_receipt_items(id)
        ON DELETE RESTRICT,

    quantity NUMERIC(12, 3) NOT NULL
        CHECK (quantity > 0),

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (sale_item_id, flower_receipt_item_id)
);