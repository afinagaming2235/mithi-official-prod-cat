-- TiDB does not support adding AUTO_INCREMENT to these existing ID columns.
-- This allocator table lets PHP assign IDs safely while holding a row lock.
-- Run once in Navicat after deploying the updated PHP code; it preserves
-- existing IDs and initializes a shared sequence above all current IDs.

USE mithi_v2;

CREATE TABLE IF NOT EXISTS catalog_id_sequences (
    sequence_name VARCHAR(64) NOT NULL,
    next_value BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (sequence_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT INTO catalog_id_sequences (sequence_name, next_value)
SELECT
    'product_catalog_rows',
    GREATEST(
        (SELECT COALESCE(MAX(id), 0) FROM product_images),
        (SELECT COALESCE(MAX(id), 0) FROM product_variants),
        (SELECT COALESCE(MAX(id), 0) FROM inventory)
    )
ON DUPLICATE KEY UPDATE next_value = GREATEST(next_value, VALUES(next_value));

-- Confirm the sequence row was initialized:
-- SELECT sequence_name, next_value
-- FROM catalog_id_sequences
-- ORDER BY sequence_name;
