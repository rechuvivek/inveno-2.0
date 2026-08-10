CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    sale_id UUID NOT NULL
        REFERENCES sales(id),

    payment_method VARCHAR(20) NOT NULL
        CHECK (payment_method IN ('cash', 'online', 'debt')),

    amount DECIMAL(12,2) NOT NULL
        CHECK (amount > 0),

    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,

    notes TEXT,

    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);