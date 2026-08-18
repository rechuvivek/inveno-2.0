CREATE TABLE farmer_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    farmer_id UUID NOT NULL
        REFERENCES farmers(id),

    amount NUMERIC(12, 2) NOT NULL
        CHECK (amount > 0),

    payment_method VARCHAR(20) NOT NULL
        CHECK (payment_method IN ('cash', 'online')),

    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_farmer_payments_farmer_id
ON farmer_payments(farmer_id);

CREATE INDEX idx_farmer_payments_date
ON farmer_payments(payment_date);