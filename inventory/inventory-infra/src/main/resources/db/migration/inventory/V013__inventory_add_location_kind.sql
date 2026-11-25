ALTER TABLE inventory.warehouse_location
    ADD COLUMN location_kind VARCHAR(20) NOT NULL DEFAULT 'STORAGE';
