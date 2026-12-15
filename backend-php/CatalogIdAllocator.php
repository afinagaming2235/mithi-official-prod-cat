<?php
declare(strict_types=1);

final class CatalogIdAllocator
{
    private const SEQUENCES = ['product_images', 'product_variants', 'inventory'];
    private const SHARED_SEQUENCE = 'product_catalog_rows';

    public static function next(PDO $db, string $sequenceName): int
    {
        if (!in_array($sequenceName, self::SEQUENCES, true)) {
            throw new InvalidArgumentException('Unsupported catalog ID sequence.');
        }
        if (!$db->inTransaction()) {
            throw new LogicException('Catalog IDs must be allocated inside a transaction.');
        }

        $query = $db->prepare(
            'SELECT next_value
             FROM catalog_id_sequences
             WHERE sequence_name = :sequence_name
             FOR UPDATE'
        );
        $query->execute(['sequence_name' => self::SHARED_SEQUENCE]);
        $currentValue = $query->fetchColumn();
        if ($currentValue === false) {
            throw new RuntimeException(
                'Catalog ID sequences are not initialized. Run config/initialize_catalog_id_sequences.sql.'
            );
        }

        $currentValue = filter_var($currentValue, FILTER_VALIDATE_INT);
        if ($currentValue === false || $currentValue < 0 || $currentValue >= PHP_INT_MAX) {
            throw new RuntimeException('The catalog ID sequence value is invalid or exhausted.');
        }

        $nextValue = $currentValue + 1;
        $update = $db->prepare(
            'UPDATE catalog_id_sequences
             SET next_value = :next_value
             WHERE sequence_name = :sequence_name'
        );
        $update->execute([
            'next_value' => $nextValue,
            'sequence_name' => self::SHARED_SEQUENCE,
        ]);
        if ($update->rowCount() !== 1) {
            throw new RuntimeException('Could not advance the catalog ID sequence.');
        }

        return $nextValue;
    }
}
