<?php
declare(strict_types=1);

require_once __DIR__ . '/../database.php';
require_once __DIR__ . '/AdminAuth.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function catalogRespond(int $status, array $body): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function catalogSlug(string $name): string
{
    $slug = strtolower(trim(preg_replace('/[^a-zA-Z0-9]+/', '-', $name) ?? ''));
    $slug = trim($slug, '-');
    return $slug !== '' ? $slug : 'item';
}

$sessions = new SessionManager();
$sessions->start();

try {
    $db = Database::connect();
    $auth = new AdminAuthMiddleware(new AdminAuthService($db, $sessions));

    $admin = $auth->handle(function (array $admin): array {
        return $admin;
    });

    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $action = $method === 'GET'
        ? ($_GET['action'] ?? 'categories')
        : null;

    if ($method === 'GET' && $action === 'csrf') {
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        catalogRespond(200, ['success' => true, 'data' => ['csrf_token' => $_SESSION['csrf_token']]]);
    }

    if ($method === 'GET') {
        if ($action === 'categories') {
            $rows = $db->query("
                SELECT c.id, c.parent_id, c.name, c.slug, c.description,
                       c.image_url, c.sort_order, c.is_active,
                       COUNT(p.id) AS product_count
                FROM categories c
                LEFT JOIN products p ON p.category_id = c.id
                GROUP BY c.id, c.parent_id, c.name, c.slug, c.description,
                         c.image_url, c.sort_order, c.is_active
                ORDER BY c.parent_id, c.sort_order, c.name
            ")->fetchAll();
            catalogRespond(200, ['success' => true, 'data' => ['categories' => $rows]]);
        }

        if ($action === 'stores') {
            $rows = $db->query("
                SELECT id, name, status
                FROM stores
                WHERE status = 'active'
                ORDER BY name
            ")->fetchAll();
            catalogRespond(200, ['success' => true, 'data' => ['stores' => $rows]]);
        }

        if ($action === 'products') {
            $keyword = trim((string) ($_GET['keyword'] ?? ''));
            $categoryId = filter_var($_GET['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            $where = [];
            $params = [];
            if ($keyword !== '') {
                $where[] = '(p.name LIKE :keyword OR p.brand LIKE :keyword OR p.slug LIKE :keyword)';
                $params['keyword'] = '%' . $keyword . '%';
            }
            if ($categoryId !== false) {
                $where[] = 'p.category_id = :category_id';
                $params['category_id'] = (int) $categoryId;
            }
            $sql = "
                SELECT p.id, p.store_id, p.category_id, p.name, p.slug, p.description,
                       p.brand, p.base_price, p.sale_price, p.status, p.is_featured,
                       c.name AS category_name, s.name AS store_name,
                       COALESCE((SELECT SUM(i.quantity - i.reserved)
                                   FROM inventory i
                                  WHERE i.product_id = p.id), 0) AS stock,
                       (SELECT pi.url FROM product_images pi
                         WHERE pi.product_id = p.id
                         ORDER BY pi.sort_order, pi.id LIMIT 1) AS image,
                       (SELECT pv.sku FROM product_variants pv
                         WHERE pv.product_id = p.id
                         ORDER BY pv.id LIMIT 1) AS sku
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                LEFT JOIN stores s ON s.id = p.store_id
            ";
            if ($where) {
                $sql .= ' WHERE ' . implode(' AND ', $where);
            }
            $sql .= ' ORDER BY p.updated_at DESC, p.id DESC';
            $query = $db->prepare($sql);
            $query->execute($params);
            catalogRespond(200, ['success' => true, 'data' => ['products' => $query->fetchAll()]]);
        }

        catalogRespond(404, ['success' => false, 'message' => 'Unknown catalog action.']);
    }

    if ($method !== 'POST') {
        catalogRespond(405, ['success' => false, 'message' => 'Method not allowed.']);
    }

    $input = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($input)) {
        catalogRespond(400, ['success' => false, 'message' => 'Send valid JSON.']);
    }
    $submittedToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($input['csrf_token'] ?? '');
    $expectedToken = $_SESSION['csrf_token'] ?? '';
    if ($expectedToken === '' || !is_string($submittedToken) || !hash_equals($expectedToken, $submittedToken)) {
        catalogRespond(403, ['success' => false, 'message' => 'Invalid or missing CSRF token.']);
    }

    $inputAction = (string) ($input['action'] ?? '');

    if ($inputAction === 'create-category' || $inputAction === 'update-category') {
        $name = trim((string) ($input['name'] ?? ''));
        $description = trim((string) ($input['description'] ?? ''));
        $parentId = filter_var($input['parent_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if (strlen($name) < 2 || strlen($name) > 100) {
            catalogRespond(422, ['success' => false, 'message' => 'Category name must be 2 to 100 characters.']);
        }
        if ($inputAction === 'create-category') {
            $slug = catalogSlug($name);
            $query = $db->prepare(
                'INSERT INTO categories (parent_id, name, slug, description, sort_order, is_active)
                 VALUES (:parent_id, :name, :slug, :description, :sort_order, 1)'
            );
            $query->execute([
                'parent_id' => $parentId === false ? null : (int) $parentId,
                'name' => $name,
                'slug' => $slug,
                'description' => $description !== '' ? $description : null,
                'sort_order' => (int) ($input['sort_order'] ?? 0),
            ]);
            catalogRespond(201, ['success' => true, 'data' => ['id' => (int) $db->lastInsertId()]]);
        }

        $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($categoryId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'A valid category ID is required.']);
        }
        $query = $db->prepare(
            'UPDATE categories
             SET parent_id = :parent_id, name = :name, slug = :slug,
                 description = :description, sort_order = :sort_order
             WHERE id = :id'
        );
        $query->execute([
            'parent_id' => $parentId === false ? null : (int) $parentId,
            'name' => $name,
            'slug' => catalogSlug($name),
            'description' => $description !== '' ? $description : null,
            'sort_order' => (int) ($input['sort_order'] ?? 0),
            'id' => (int) $categoryId,
        ]);
        catalogRespond(200, ['success' => true, 'data' => ['message' => 'Category updated.']]);
    }

    if ($inputAction === 'delete-category') {
        $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($categoryId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'A valid category ID is required.']);
        }
        $check = $db->prepare('SELECT
            (SELECT COUNT(*) FROM categories WHERE parent_id = :category_id1) +
            (SELECT COUNT(*) FROM products WHERE category_id = :category_id2)');
        $check->execute(['category_id1' => (int) $categoryId, 'category_id2' => (int) $categoryId]);
        if ((int) $check->fetchColumn() > 0) {
            catalogRespond(409, ['success' => false, 'message' => 'Move or remove subcategories and products before deleting this category.']);
        }
        $query = $db->prepare('DELETE FROM categories WHERE id = :id');
        $query->execute(['id' => (int) $categoryId]);
        catalogRespond(200, ['success' => true, 'data' => ['message' => 'Category deleted.']]);
    }

    if ($inputAction === 'create-product' || $inputAction === 'update-product') {
        $storeId = filter_var($input['store_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $name = trim((string) ($input['name'] ?? ''));
        $brand = trim((string) ($input['brand'] ?? ''));
        $description = trim((string) ($input['description'] ?? ''));
        $basePrice = filter_var($input['base_price'] ?? null, FILTER_VALIDATE_FLOAT);
        $salePriceInput = $input['sale_price'] ?? null;
        $salePrice = $salePriceInput !== '' && $salePriceInput !== null
            ? filter_var($salePriceInput, FILTER_VALIDATE_FLOAT)
            : null;
        $status = (string) ($input['status'] ?? 'draft');
        if ($storeId === false || $categoryId === false || strlen($name) < 2 || $basePrice === false || $basePrice < 0) {
            catalogRespond(422, ['success' => false, 'message' => 'Store, category, name, and valid price are required.']);
        }
        if (!in_array($status, ['draft', 'active', 'inactive'], true)) {
            catalogRespond(422, ['success' => false, 'message' => 'Invalid product status.']);
        }
        if ($salePrice !== null && ($salePrice === false || $salePrice < 0)) {
            catalogRespond(422, ['success' => false, 'message' => 'Invalid sale price.']);
        }

        $db->beginTransaction();
        try {
            if ($inputAction === 'create-product') {
                $query = $db->prepare(
                    'INSERT INTO products
                     (store_id, category_id, name, slug, description, brand, base_price, sale_price, status)
                     VALUES (:store_id, :category_id, :name, :slug, :description, :brand, :base_price, :sale_price, :status)'
                );
                $query->execute([
                    'store_id' => (int) $storeId,
                    'category_id' => (int) $categoryId,
                    'name' => $name,
                    'slug' => catalogSlug($name),
                    'description' => $description !== '' ? $description : null,
                    'brand' => $brand !== '' ? $brand : null,
                    'base_price' => $basePrice,
                    'sale_price' => $salePrice,
                    'status' => $status,
                ]);
                $productId = (int) $db->lastInsertId();
            } else {
                $productId = filter_var($input['product_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
                if ($productId === false) {
                    throw new InvalidArgumentException('A valid product ID is required.');
                }
                $query = $db->prepare(
                    'UPDATE products
                     SET store_id = :store_id, category_id = :category_id, name = :name, slug = :slug,
                         description = :description, brand = :brand, base_price = :base_price,
                         sale_price = :sale_price, status = :status
                     WHERE id = :id'
                );
                $query->execute([
                    'store_id' => (int) $storeId,
                    'category_id' => (int) $categoryId,
                    'name' => $name,
                    'slug' => catalogSlug($name),
                    'description' => $description !== '' ? $description : null,
                    'brand' => $brand !== '' ? $brand : null,
                    'base_price' => $basePrice,
                    'sale_price' => $salePrice,
                    'status' => $status,
                    'id' => (int) $productId,
                ]);
            }

            $imageUrl = trim((string) ($input['image_url'] ?? ''));
            if ($imageUrl !== '') {
                $query = $db->prepare(
                    'INSERT INTO product_images (product_id, url, alt, sort_order)
                     VALUES (:product_id, :url, :alt, 0)'
                );
                $query->execute(['product_id' => $productId, 'url' => $imageUrl, 'alt' => $name]);
            }

            $sku = trim((string) ($input['sku'] ?? ''));
            $stock = filter_var($input['stock'] ?? 0, FILTER_VALIDATE_INT);
            if ($stock === false || $stock < 0) {
                $stock = 0;
            }
            if ($sku !== '') {
                $existingVariant = $db->prepare(
                    'SELECT id FROM product_variants WHERE product_id = :product_id ORDER BY id LIMIT 1'
                );
                $existingVariant->execute(['product_id' => $productId]);
                $variantId = $existingVariant->fetchColumn();
                if ($variantId !== false) {
                    $variantQuery = $db->prepare(
                        'UPDATE product_variants SET sku = :sku, is_active = 1 WHERE id = :id'
                    );
                    $variantQuery->execute(['sku' => $sku, 'id' => (int) $variantId]);
                } else {
                    $variantQuery = $db->prepare(
                        'INSERT INTO product_variants (product_id, sku, is_active)
                         VALUES (:product_id, :sku, 1)'
                    );
                    $variantQuery->execute(['product_id' => $productId, 'sku' => $sku]);
                    $variantId = $db->lastInsertId();
                }
                $inventoryQuery = $db->prepare(
                    'INSERT INTO inventory (product_id, variant_id, quantity, reserved, low_stock_threshold)
                     VALUES (:product_id, :variant_id, :quantity, 0, 10)
                     ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), reserved = VALUES(reserved)'
                );
                $inventoryQuery->execute([
                    'product_id' => $productId,
                    'variant_id' => (int) $variantId,
                    'quantity' => (int) $stock,
                ]);
            } else {
                $inventoryCheck = $db->prepare(
                    'SELECT id FROM inventory WHERE product_id = :product_id AND variant_id IS NULL LIMIT 1'
                );
                $inventoryCheck->execute(['product_id' => $productId]);
                $inventoryId = $inventoryCheck->fetchColumn();
                if ($inventoryId !== false) {
                    $inventoryQuery = $db->prepare('UPDATE inventory SET quantity = :quantity WHERE id = :id');
                    $inventoryQuery->execute(['quantity' => (int) $stock, 'id' => (int) $inventoryId]);
                } else {
                    $inventoryQuery = $db->prepare(
                        'INSERT INTO inventory (product_id, variant_id, quantity, reserved, low_stock_threshold)
                         VALUES (:product_id, NULL, :quantity, 0, 10)'
                    );
                    $inventoryQuery->execute(['product_id' => $productId, 'quantity' => (int) $stock]);
                }
            }

            $db->commit();
            catalogRespond(201, ['success' => true, 'data' => ['id' => $productId, 'message' => 'Product saved.']]);
        } catch (InvalidArgumentException $error) {
            if ($db->inTransaction()) $db->rollBack();
            catalogRespond(422, ['success' => false, 'message' => $error->getMessage()]);
        } catch (Throwable $error) {
            if ($db->inTransaction()) $db->rollBack();
            error_log('[admin catalog] ' . $error->getMessage());
            catalogRespond(500, ['success' => false, 'message' => 'The catalog change could not be completed.']);
        }
    }

    if ($inputAction === 'delete-product') {
        $productId = filter_var($input['product_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($productId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'A valid product ID is required.']);
        }
        $query = $db->prepare('UPDATE products SET status = :status WHERE id = :id');
        $query->execute(['status' => 'inactive', 'id' => (int) $productId]);
        catalogRespond(200, ['success' => true, 'data' => ['message' => 'Product removed.']]);
    }

    catalogRespond(404, ['success' => false, 'message' => 'Unknown catalog action.']);
} catch (AdminAuthException $error) {
    catalogRespond($error->httpStatus, ['success' => false, 'message' => $error->getMessage()]);
} catch (Throwable $error) {
    error_log('[admin catalog] ' . $error->getMessage());
    catalogRespond(500, ['success' => false, 'message' => 'Catalog service is temporarily unavailable.']);
}
