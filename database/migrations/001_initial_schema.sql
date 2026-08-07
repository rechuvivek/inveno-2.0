CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- FARMERS
CREATE TABLE farmers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL,

    phone VARCHAR(20),

    address TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- FLOWERS
CREATE TABLE flowers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(100) NOT NULL,

    unit VARCHAR(20) NOT NULL DEFAULT 'kg',

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- FLOWER RECEIPTS
CREATE TABLE flower_receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    farmer_id UUID NOT NULL
        REFERENCES farmers(id),

    receipt_date DATE NOT NULL DEFAULT CURRENT_DATE,

    notes TEXT,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- FLOWER RECEIPT ITEMS
CREATE TABLE flower_receipt_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    receipt_id UUID NOT NULL
        REFERENCES flower_receipts(id)
        ON DELETE CASCADE,

    flower_id UUID NOT NULL
        REFERENCES flowers(id),

    quantity DECIMAL(12,3) NOT NULL
        CHECK (quantity > 0),

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Prevent duplicate flower names such as Rose / rose
CREATE UNIQUE INDEX uq_flowers_name_lower
ON flowers (LOWER(name));

-- Frequently used query indexes
CREATE INDEX idx_flower_receipts_farmer_id
ON flower_receipts(farmer_id);

CREATE INDEX idx_flower_receipts_date
ON flower_receipts(receipt_date);

CREATE INDEX idx_receipt_items_receipt_id
ON flower_receipt_items(receipt_id);

CREATE INDEX idx_receipt_items_flower_id
ON flower_receipt_items(flower_id);