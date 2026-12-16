<?php
declare(strict_types=1);

require_once __DIR__ . '/../database.php';
require_once __DIR__ . '/../CatalogIdAllocator.php';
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

function catalogImageUrl(mixed $value): ?string
{
    if ($value !== null && !is_string($value)) {
        catalogRespond(422, ['success' => false, 'message' => 'Image URL must be text.']);
    }
    $url = trim($value ?? '');
    if ($url === '') {
        return null;
    }
    if (preg_match('#^/api/images/(category-images|seller-products)/[a-f0-9]{32}\.(jpg|png|webp)$#D', $url) === 1) {
        return $url;
    }
    if (filter_var($url, FILTER_VALIDATE_URL) === false
        || !in_array(strtolower((string) parse_url($url, PHP_URL_SCHEME)), ['http', 'https'], true)) {
        catalogRespond(422, ['success' => false, 'message' => 'Image URL must be a valid HTTP or HTTPS URL.']);
    }
    return $url;
}

function catalogUniqueSlug(PDO $db, string $name, string $table, ?string $termType = null, ?int $excludeId = null): string
{
    if (!in_array($table, ['brands', 'terms', 'categories', 'attributes'], true)) {
        throw new InvalidArgumentException('Unsupported catalog slug table.');
    }
    $base = catalogSlug($name);
    for ($suffix = 1; $suffix <= 100; $suffix++) {
        $slug = $suffix === 1 ? $base : $base . '-' . $suffix;
        $sql = "SELECT COUNT(*) FROM {$table} WHERE slug = :slug";
        $params = ['slug' => $slug];
        if ($table === 'terms') {
            $sql .= ' AND term_type = :term_type';
            $params['term_type'] = $termType;
        }
        if ($excludeId !== null) {
            $sql .= ' AND id <> :exclude_id';
            $params['exclude_id'] = $excludeId;
        }
        $query = $db->prepare($sql);
        $query->execute($params);
        if ((int) $query->fetchColumn() === 0) {
            return $slug;
        }
    }
    throw new RuntimeException('Could not generate a unique catalog slug.');
}

function catalogValidateParent(PDO $db, int $parentId, ?int $categoryId): void
{
    $query = $db->prepare('SELECT parent_id FROM categories WHERE id = :id LIMIT 1');
    $currentId = $parentId;
    $visited = [];
    while ($currentId > 0) {
        if ($categoryId !== null && $currentId === $categoryId) {
            catalogRespond(422, ['success' => false, 'message' => 'A category cannot be its own parent or a descendant of itself.']);
        }
        if (isset($visited[$currentId])) {
            catalogRespond(422, ['success' => false, 'message' => 'The selected parent category has an invalid hierarchy.']);
        }
        $visited[$currentId] = true;
        $query->execute(['id' => $currentId]);
        $nextId = $query->fetchColumn();
        if ($nextId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'The selected parent category does not exist.']);
        }
        $currentId = $nextId === null ? 0 : (int) $nextId;
    }
}

function catalogIdList(mixed $values, string $label): array
{
    if (!is_array($values)) {
        catalogRespond(422, ['success' => false, 'message' => "{$label} must be a list."]);
    }
    $ids = [];
    foreach ($values as $value) {
        $id = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($id === false) {
            catalogRespond(422, ['success' => false, 'message' => "{$label} contains an invalid ID."]);
        }
        $ids[(int) $id] = (int) $id;
    }
    return array_values($ids);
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
                       c.is_featured, c.featured_sort_order,
                       (SELECT COUNT(*) FROM categories child WHERE child.parent_id = c.id) AS subcategory_count,
                       COUNT(p.id) AS product_count
                FROM categories c
                LEFT JOIN products p ON p.category_id = c.id
                GROUP BY c.id, c.parent_id, c.name, c.slug, c.description,
                         c.image_url, c.sort_order, c.is_active,
                         c.is_featured, c.featured_sort_order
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

        if ($action === 'brands') {
            $rows = $db->query("
                SELECT b.id, b.name, b.slug, b.is_active, COUNT(p.id) AS product_count
                FROM brands b
                LEFT JOIN products p ON p.brand_id = b.id
                GROUP BY b.id, b.name, b.slug, b.is_active
                ORDER BY b.name
            ")->fetchAll();
            catalogRespond(200, ['success' => true, 'data' => ['brands' => $rows]]);
        }

        if ($action === 'terms') {
            $termType = trim((string) ($_GET['term_type'] ?? ''));
            if ($termType !== '' && !in_array($termType, ['tag', 'keyword'], true)) {
                catalogRespond(422, ['success' => false, 'message' => 'Invalid term type.']);
            }
            $sql = 'SELECT t.id, t.term, t.slug, t.term_type, COUNT(pct.product_id) AS product_count
                    FROM terms t
                    LEFT JOIN product_terms pct ON pct.term_id = t.id';
            $params = [];
            if ($termType !== '') {
                $sql .= ' WHERE t.term_type = :term_type';
                $params['term_type'] = $termType;
            }
            $sql .= ' GROUP BY t.id, t.term, t.slug, t.term_type ORDER BY t.term_type, t.term';
            $query = $db->prepare($sql);
            $query->execute($params);
            catalogRespond(200, ['success' => true, 'data' => ['terms' => $query->fetchAll()]]);
        }

        if ($action === 'attributes') {
            $attributes = $db->query("
                SELECT a.id, a.name, a.slug, a.value_type, a.is_filterable,
                       GROUP_CONCAT(ca.category_id ORDER BY ca.category_id) AS category_ids
                FROM attributes a
                LEFT JOIN category_attributes ca ON ca.attribute_id = a.id
                GROUP BY a.id, a.name, a.slug, a.value_type, a.is_filterable
                ORDER BY a.name
            ")->fetchAll();
            catalogRespond(200, ['success' => true, 'data' => ['attributes' => $attributes]]);
        }

        if ($action === 'product-details') {
            $productId = filter_var($_GET['product_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            if ($productId === false) {
                catalogRespond(422, ['success' => false, 'message' => 'A valid product ID is required.']);
            }
            $terms = $db->prepare("
                SELECT t.id, t.term, t.term_type
                FROM terms t
                INNER JOIN product_terms pct ON pct.term_id = t.id
                WHERE pct.product_id = :product_id
                ORDER BY t.term_type, t.term
            ");
            $terms->execute(['product_id' => (int) $productId]);
            $attributes = $db->prepare("
                SELECT a.id AS attribute_id, a.name, a.value_type, a.is_filterable,
                       v.attribute_value
                FROM product_attribute_values v
                INNER JOIN attributes a ON a.id = v.attribute_id
                WHERE v.product_id = :product_id
                ORDER BY a.name
            ");
            $attributes->execute(['product_id' => (int) $productId]);
            catalogRespond(200, ['success' => true, 'data' => [
                'terms' => $terms->fetchAll(),
                'attribute_values' => $attributes->fetchAll(),
            ]]);
        }

        if ($action === 'reports') {
            $summary = $db->query("
                SELECT
                    (SELECT COUNT(*) FROM products) AS total_products,
                    (SELECT COUNT(*) FROM products WHERE status = 'active') AS active_products,
                    (SELECT COUNT(*) FROM products WHERE status = 'draft') AS draft_products,
                    (SELECT COUNT(*) FROM categories) AS total_categories,
                    (SELECT COUNT(*) FROM brands WHERE is_active = 1) AS active_brands,
                    (SELECT COUNT(*) FROM terms WHERE term_type = 'tag') AS total_tags,
                    (SELECT COUNT(*) FROM terms WHERE term_type = 'keyword') AS total_keywords,
                    (SELECT COUNT(*) FROM attributes) AS total_attributes,
                    (SELECT COALESCE(SUM(GREATEST(i.quantity - i.reserved, 0)), 0)
                     FROM inventory i) AS available_stock
            ")->fetch();
            $categoryRows = $db->query("
                SELECT c.id, c.name, c.is_active, c.is_featured,
                       COUNT(p.id) AS product_count,
                       COALESCE(SUM(p.status = 'active'), 0) AS active_product_count
                FROM categories c
                LEFT JOIN products p ON p.category_id = c.id
                GROUP BY c.id, c.name, c.is_active, c.is_featured
                ORDER BY product_count DESC, c.name
            ")->fetchAll();
            $brandRows = $db->query("
                SELECT b.id, b.name, COUNT(p.id) AS product_count
                FROM brands b
                LEFT JOIN products p ON p.brand_id = b.id
                GROUP BY b.id, b.name
                ORDER BY product_count DESC, b.name
            ")->fetchAll();
            $topProducts = $db->query("
                SELECT p.id, p.name, c.name AS category_name,
                       COALESCE(sales.units_sold, 0) AS units_sold,
                       COALESCE(sales.revenue, 0) AS revenue
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                LEFT JOIN (
                    SELECT oi.product_id,
                           SUM(oi.quantity) AS units_sold,
                           SUM(oi.subtotal) AS revenue
                    FROM order_items oi
                    INNER JOIN orders o ON o.id = oi.order_id
                    WHERE o.status <> 'cancelled'
                    GROUP BY oi.product_id
                ) sales ON sales.product_id = p.id
                WHERE COALESCE(sales.units_sold, 0) > 0
                ORDER BY units_sold DESC, revenue DESC, p.name
                LIMIT 10
            ")->fetchAll();
            catalogRespond(200, ['success' => true, 'data' => [
                'summary' => $summary,
                'categories' => $categoryRows,
                'brands' => $brandRows,
                'top_products' => $topProducts,
            ]]);
        }

        if ($action === 'products') {
            $keyword = trim((string) ($_GET['keyword'] ?? ''));
            $categoryId = filter_var($_GET['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            $brandId = filter_var($_GET['brand_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
            $where = [];
            $params = [];
            if ($keyword !== '') {
                $where[] = '(p.name LIKE :keyword_name OR p.brand LIKE :keyword_brand OR p.slug LIKE :keyword_slug
                    OR EXISTS (
                        SELECT 1 FROM product_terms pct
                        INNER JOIN terms ct ON ct.id = pct.term_id
                        WHERE pct.product_id = p.id AND ct.term LIKE :keyword_term
                    ))';
                $params['keyword_name'] = '%' . $keyword . '%';
                $params['keyword_brand'] = '%' . $keyword . '%';
                $params['keyword_slug'] = '%' . $keyword . '%';
                $params['keyword_term'] = '%' . $keyword . '%';
            }
            if ($categoryId !== false) {
                $where[] = 'p.category_id = :category_id';
                $params['category_id'] = (int) $categoryId;
            }
            if ($brandId !== false) {
                $where[] = 'p.brand_id = :brand_id';
                $params['brand_id'] = (int) $brandId;
            }
            $sql = "
                SELECT p.id, p.store_id, p.category_id, p.name, p.slug, p.description,
                       p.brand, p.brand_id, b.name AS brand_name,
                       p.base_price, p.sale_price, p.status, p.is_featured,
                       c.name AS category_name, s.name AS store_name,
                       COALESCE((SELECT SUM(i.quantity - i.reserved)
                                   FROM inventory i
                                  WHERE i.product_id = p.id), 0) AS stock,
                       (SELECT pi.url FROM product_images pi
                         WHERE pi.product_id = p.id
                         ORDER BY pi.sort_order, pi.id LIMIT 1) AS image,
                       (SELECT pv.sku FROM product_variants pv
                         WHERE pv.product_id = p.id
                         ORDER BY pv.id LIMIT 1) AS sku,
                       (SELECT GROUP_CONCAT(CONCAT(ct.term_type, ':', ct.term) ORDER BY ct.term_type, ct.term SEPARATOR ', ')
                          FROM product_terms pct
                          INNER JOIN terms ct ON ct.id = pct.term_id
                         WHERE pct.product_id = p.id) AS catalog_terms
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                LEFT JOIN stores s ON s.id = p.store_id
                LEFT JOIN brands b ON b.id = p.brand_id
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

    $input = $_POST !== [] ? $_POST : json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($input)) {
        catalogRespond(400, ['success' => false, 'message' => 'Send valid JSON.']);
    }
    $submittedToken = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($input['csrf_token'] ?? '');
    $expectedToken = $_SESSION['csrf_token'] ?? '';
    if ($expectedToken === '' || !is_string($submittedToken) || !hash_equals($expectedToken, $submittedToken)) {
        catalogRespond(403, ['success' => false, 'message' => 'Invalid or missing CSRF token.']);
    }

    $inputAction = (string) ($input['action'] ?? '');
    if ($inputAction === 'upload-category-image') {
        $file = $_FILES['image'] ?? null;
        if (!is_array($file) || (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
            catalogRespond(422, ['success' => false, 'message' => 'Choose a category image to upload.']);
        }
        $uploadError = (int) ($file['error'] ?? UPLOAD_ERR_NO_FILE);
        if ($uploadError === UPLOAD_ERR_INI_SIZE || $uploadError === UPLOAD_ERR_FORM_SIZE) {
            catalogRespond(422, ['success' => false, 'message' => 'Category images must be 5 MB or smaller.']);
        }
        if ($uploadError !== UPLOAD_ERR_OK) {
            catalogRespond(422, ['success' => false, 'message' => 'The image upload did not complete. Please try again.']);
        }
        if ((int) ($file['size'] ?? 0) > 5242880) {
            catalogRespond(422, ['success' => false, 'message' => 'Category images must be 5 MB or smaller.']);
        }

        $temporaryPath = (string) ($file['tmp_name'] ?? '');
        $mime = is_uploaded_file($temporaryPath)
            ? (new finfo(FILEINFO_MIME_TYPE))->file($temporaryPath)
            : false;
        $allowedTypes = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        if (!is_string($mime) || !isset($allowedTypes[$mime]) || @getimagesize($temporaryPath) === false) {
            catalogRespond(422, ['success' => false, 'message' => 'Upload a valid JPG, PNG, or WebP image.']);
        }

        $directory = __DIR__ . '/../images/category-images';
        if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
            throw new RuntimeException('Could not prepare the category image folder.');
        }
        $filename = bin2hex(random_bytes(16)) . '.' . $allowedTypes[$mime];
        if (!move_uploaded_file($temporaryPath, $directory . '/' . $filename)) {
            throw new RuntimeException('Could not save the category image.');
        }
        catalogRespond(201, [
            'success' => true,
            'data' => ['url' => '/api/images/category-images/' . $filename],
        ]);
    }

    if ($inputAction === 'create-category' || $inputAction === 'update-category') {
        $name = trim((string) ($input['name'] ?? ''));
        $description = trim((string) ($input['description'] ?? ''));
        $parentInput = $input['parent_id'] ?? null;
        $parentId = filter_var($parentInput, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $imageUrl = catalogImageUrl($input['image_url'] ?? null);
        $isActive = (int) (bool) ($input['is_active'] ?? true);
        $isFeatured = (int) (bool) ($input['is_featured'] ?? false);
        $featuredSortOrder = filter_var($input['featured_sort_order'] ?? 0, FILTER_VALIDATE_INT);
        $sortOrder = filter_var($input['sort_order'] ?? 0, FILTER_VALIDATE_INT);
        if (strlen($name) < 2 || strlen($name) > 100) {
            catalogRespond(422, ['success' => false, 'message' => 'Category name must be 2 to 100 characters.']);
        }
        if ($featuredSortOrder === false || $sortOrder === false) {
            catalogRespond(422, ['success' => false, 'message' => 'Category sort orders must be whole numbers.']);
        }
        if ($parentInput !== null && $parentInput !== '' && $parentId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'Choose a valid parent category.']);
        }
        if ($parentId !== false) {
            $editingId = null;
            if ($inputAction === 'update-category') {
                $editingId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
                if ($editingId === false) {
                    catalogRespond(422, ['success' => false, 'message' => 'A valid category ID is required.']);
                }
            }
            catalogValidateParent($db, (int) $parentId, $editingId === null ? null : (int) $editingId);
        }
        if ($inputAction === 'create-category') {
            $slug = catalogUniqueSlug($db, $name, 'categories');
            $db->beginTransaction();
            try {
                $lastCategoryId = $db->query(
                    'SELECT id FROM categories ORDER BY id DESC LIMIT 1 FOR UPDATE'
                )->fetchColumn();
                $newCategoryId = ($lastCategoryId === false ? 0 : (int) $lastCategoryId) + 1;
                $query = $db->prepare(
                    'INSERT INTO categories
                        (id, parent_id, name, slug, description, image_url, sort_order,
                         is_active, is_featured, featured_sort_order)
                     VALUES
                        (:id, :parent_id, :name, :slug, :description, :image_url, :sort_order,
                         :is_active, :is_featured, :featured_sort_order)'
                );
                $query->execute([
                    'id' => $newCategoryId,
                    'parent_id' => $parentId === false ? null : (int) $parentId,
                    'name' => $name,
                    'slug' => $slug,
                    'description' => $description !== '' ? $description : null,
                    'image_url' => $imageUrl,
                    'sort_order' => (int) $sortOrder,
                    'is_active' => $isActive,
                    'is_featured' => $isFeatured,
                    'featured_sort_order' => (int) $featuredSortOrder,
                ]);
                $db->commit();
            } catch (Throwable $error) {
                if ($db->inTransaction()) {
                    $db->rollBack();
                }
                if ($error instanceof PDOException && (string) $error->getCode() === '23000') {
                    catalogRespond(409, [
                        'success' => false,
                        'message' => 'The category ID or slug conflicted with another change. Refresh the catalog and try again.',
                    ]);
                }
                throw $error;
            }
            catalogRespond(201, ['success' => true, 'data' => ['id' => $newCategoryId]]);
        }

        $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($categoryId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'A valid category ID is required.']);
        }
        $slug = catalogUniqueSlug($db, $name, 'categories', null, (int) $categoryId);
        $query = $db->prepare(
            'UPDATE categories
             SET parent_id = :parent_id, name = :name, slug = :slug,
                 description = :description, image_url = :image_url,
                 sort_order = :sort_order, is_active = :is_active,
                 is_featured = :is_featured, featured_sort_order = :featured_sort_order
             WHERE id = :id'
        );
        $query->execute([
            'parent_id' => $parentId === false ? null : (int) $parentId,
            'name' => $name,
            'slug' => $slug,
            'description' => $description !== '' ? $description : null,
            'image_url' => $imageUrl,
            'sort_order' => (int) $sortOrder,
            'is_active' => $isActive,
            'is_featured' => $isFeatured,
            'featured_sort_order' => (int) $featuredSortOrder,
            'id' => (int) $categoryId,
        ]);
        catalogRespond(200, ['success' => true, 'data' => ['message' => 'Category updated.']]);
    }

    if ($inputAction === 'set-category-status' || $inputAction === 'set-category-featured') {
        $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($categoryId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'A valid category ID is required.']);
        }
        if ($inputAction === 'set-category-status') {
            $query = $db->prepare('UPDATE categories SET is_active = :value WHERE id = :id');
            $query->execute(['value' => (int) (bool) ($input['is_active'] ?? false), 'id' => (int) $categoryId]);
        } else {
            $sortOrder = filter_var($input['featured_sort_order'] ?? 0, FILTER_VALIDATE_INT);
            if ($sortOrder === false) {
                catalogRespond(422, ['success' => false, 'message' => 'Featured order must be a whole number.']);
            }
            $query = $db->prepare(
                'UPDATE categories SET is_featured = :featured, featured_sort_order = :sort_order WHERE id = :id'
            );
            $query->execute([
                'featured' => (int) (bool) ($input['is_featured'] ?? false),
                'sort_order' => (int) $sortOrder,
                'id' => (int) $categoryId,
            ]);
        }
        catalogRespond(200, ['success' => true, 'data' => ['message' => 'Category updated.']]);
    }

    if ($inputAction === 'delete-category') {
        $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($categoryId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'A valid category ID is required.']);
        }
        $check = $db->prepare('SELECT
            (SELECT COUNT(*) FROM categories WHERE parent_id = :category_id1) AS subcategory_count,
            (SELECT COUNT(*) FROM products WHERE category_id = :category_id2) AS product_count');
        $check->execute(['category_id1' => (int) $categoryId, 'category_id2' => (int) $categoryId]);
        $usage = $check->fetch();
        $subcategoryCount = (int) ($usage['subcategory_count'] ?? 0);
        $productCount = (int) ($usage['product_count'] ?? 0);
        if ($subcategoryCount > 0 || $productCount > 0) {
            $reasons = [];
            if ($subcategoryCount > 0) {
                $reasons[] = "{$subcategoryCount} subcategor" . ($subcategoryCount === 1 ? 'y' : 'ies');
            }
            if ($productCount > 0) {
                $reasons[] = "{$productCount} product" . ($productCount === 1 ? '' : 's');
            }
            catalogRespond(409, [
                'success' => false,
                'message' => 'This category still has ' . implode(' and ', $reasons) . '. Remove subcategories or reassign products before deleting it.',
                'data' => [
                    'subcategory_count' => $subcategoryCount,
                    'product_count' => $productCount,
                ],
            ]);
        }
        $query = $db->prepare('DELETE FROM categories WHERE id = :id');
        $query->execute(['id' => (int) $categoryId]);
        catalogRespond(200, ['success' => true, 'data' => ['message' => 'Category deleted.']]);
    }

    if (in_array($inputAction, ['create-brand', 'update-brand', 'delete-brand'], true)) {
        $brandId = filter_var($input['brand_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($inputAction !== 'create-brand' && $brandId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'A valid brand ID is required.']);
        }
        if ($inputAction === 'delete-brand') {
            $usage = $db->prepare('SELECT COUNT(*) FROM products WHERE brand_id = :id');
            $usage->execute(['id' => (int) $brandId]);
            if ((int) $usage->fetchColumn() > 0) {
                catalogRespond(409, ['success' => false, 'message' => 'Reassign products before deleting this brand.']);
            }
            $db->prepare('DELETE FROM brands WHERE id = :id')->execute(['id' => (int) $brandId]);
            catalogRespond(200, ['success' => true, 'data' => ['message' => 'Brand deleted.']]);
        }

        $name = trim((string) ($input['name'] ?? ''));
        if ($name === '' || strlen($name) > 100) {
            catalogRespond(422, ['success' => false, 'message' => 'Brand name must be 1 to 100 characters.']);
        }
        $existingBrand = $db->prepare('SELECT id FROM brands WHERE name = :name AND id <> :id LIMIT 1');
        $existingBrand->execute(['name' => $name, 'id' => $brandId === false ? 0 : (int) $brandId]);
        if ($existingBrand->fetchColumn() !== false) {
            catalogRespond(409, ['success' => false, 'message' => 'A brand with that name already exists.']);
        }
        $slug = catalogUniqueSlug($db, $name, 'brands', null, $brandId === false ? null : (int) $brandId);
        $active = (int) (bool) ($input['is_active'] ?? true);
        if ($inputAction === 'create-brand') {
            $db->prepare('INSERT INTO brands (name, slug, is_active) VALUES (:name, :slug, :active)')
                ->execute(['name' => $name, 'slug' => $slug, 'active' => $active]);
            catalogRespond(201, ['success' => true, 'data' => ['id' => (int) $db->lastInsertId()]]);
        }

        $db->beginTransaction();
        try {
            $db->prepare('UPDATE brands SET name = :name, slug = :slug, is_active = :active WHERE id = :id')
                ->execute(['name' => $name, 'slug' => $slug, 'active' => $active, 'id' => (int) $brandId]);
            $db->prepare('UPDATE products SET brand = :name WHERE brand_id = :id')
                ->execute(['name' => $name, 'id' => (int) $brandId]);
            $db->commit();
        } catch (Throwable $error) {
            if ($db->inTransaction()) $db->rollBack();
            throw $error;
        }
        catalogRespond(200, ['success' => true, 'data' => ['message' => 'Brand updated.']]);
    }

    if (in_array($inputAction, ['create-term', 'update-term', 'delete-term'], true)) {
        $termId = filter_var($input['term_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($inputAction !== 'create-term' && $termId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'A valid tag or keyword ID is required.']);
        }
        if ($inputAction === 'delete-term') {
            $db->prepare('DELETE FROM terms WHERE id = :id')->execute(['id' => (int) $termId]);
            catalogRespond(200, ['success' => true, 'data' => ['message' => 'Tag or keyword deleted.']]);
        }
        $term = trim((string) ($input['term'] ?? ''));
        $termType = (string) ($input['term_type'] ?? 'tag');
        if ($term === '' || strlen($term) > 100 || !in_array($termType, ['tag', 'keyword'], true)) {
            catalogRespond(422, ['success' => false, 'message' => 'Enter a term up to 100 characters and choose tag or keyword.']);
        }
        $slug = catalogUniqueSlug($db, $term, 'terms', $termType, $termId === false ? null : (int) $termId);
        if ($inputAction === 'create-term') {
            $db->prepare('INSERT INTO terms (term, slug, term_type) VALUES (:term, :slug, :type)')
                ->execute(['term' => $term, 'slug' => $slug, 'type' => $termType]);
            catalogRespond(201, ['success' => true, 'data' => ['id' => (int) $db->lastInsertId()]]);
        }
        $db->prepare('UPDATE terms SET term = :term, slug = :slug, term_type = :type WHERE id = :id')
            ->execute(['term' => $term, 'slug' => $slug, 'type' => $termType, 'id' => (int) $termId]);
        catalogRespond(200, ['success' => true, 'data' => ['message' => 'Tag or keyword updated.']]);
    }

    if (in_array($inputAction, ['create-attribute', 'update-attribute', 'delete-attribute'], true)) {
        $attributeId = filter_var($input['attribute_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        if ($inputAction !== 'create-attribute' && $attributeId === false) {
            catalogRespond(422, ['success' => false, 'message' => 'A valid attribute ID is required.']);
        }
        if ($inputAction === 'delete-attribute') {
            $db->prepare('DELETE FROM attributes WHERE id = :id')->execute(['id' => (int) $attributeId]);
            catalogRespond(200, ['success' => true, 'data' => ['message' => 'Attribute deleted.']]);
        }
        $name = trim((string) ($input['name'] ?? ''));
        $valueType = (string) ($input['value_type'] ?? 'text');
        if ($name === '' || strlen($name) > 100 || !in_array($valueType, ['text', 'number', 'boolean'], true)) {
            catalogRespond(422, ['success' => false, 'message' => 'Enter an attribute name up to 100 characters and choose a supported value type.']);
        }
        $existingAttribute = $db->prepare('SELECT id FROM attributes WHERE name = :name AND id <> :id LIMIT 1');
        $existingAttribute->execute(['name' => $name, 'id' => $attributeId === false ? 0 : (int) $attributeId]);
        if ($existingAttribute->fetchColumn() !== false) {
            catalogRespond(409, ['success' => false, 'message' => 'An attribute with that name already exists.']);
        }
        $slug = catalogUniqueSlug($db, $name, 'attributes', null, $attributeId === false ? null : (int) $attributeId);
        $filterable = (int) (bool) ($input['is_filterable'] ?? true);
        $categoryIds = catalogIdList($input['category_ids'] ?? [], 'Category assignments');
        if ($categoryIds !== []) {
            $placeholders = implode(',', array_fill(0, count($categoryIds), '?'));
            $categoryCheck = $db->prepare("SELECT COUNT(*) FROM categories WHERE id IN ({$placeholders})");
            $categoryCheck->execute($categoryIds);
            if ((int) $categoryCheck->fetchColumn() !== count($categoryIds)) {
                catalogRespond(422, ['success' => false, 'message' => 'One or more selected categories no longer exist.']);
            }
        }
        $db->beginTransaction();
        try {
            if ($inputAction === 'create-attribute') {
                $db->prepare(
                    'INSERT INTO attributes (name, slug, value_type, is_filterable)
                     VALUES (:name, :slug, :type, :filterable)'
                )->execute(['name' => $name, 'slug' => $slug, 'type' => $valueType, 'filterable' => $filterable]);
                $attributeId = (int) $db->lastInsertId();
            } else {
                $db->prepare(
                    'UPDATE attributes
                     SET name = :name, slug = :slug, value_type = :type, is_filterable = :filterable
                     WHERE id = :id'
                )->execute([
                    'name' => $name, 'slug' => $slug, 'type' => $valueType,
                    'filterable' => $filterable, 'id' => (int) $attributeId,
                ]);
            }
            $db->prepare('DELETE FROM category_attributes WHERE attribute_id = :id')
                ->execute(['id' => (int) $attributeId]);
            $link = $db->prepare(
                'INSERT INTO category_attributes (category_id, attribute_id)
                 VALUES (:category_id, :attribute_id)'
            );
            foreach ($categoryIds as $categoryId) {
                $link->execute(['category_id' => $categoryId, 'attribute_id' => (int) $attributeId]);
            }
            $db->commit();
        } catch (Throwable $error) {
            if ($db->inTransaction()) $db->rollBack();
            throw $error;
        }
        catalogRespond($inputAction === 'create-attribute' ? 201 : 200, ['success' => true, 'data' => ['id' => (int) $attributeId]]);
    }

    if ($inputAction === 'create-product' || $inputAction === 'update-product') {
        $storeId = filter_var($input['store_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $categoryId = filter_var($input['category_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $brandId = filter_var($input['brand_id'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        $name = trim((string) ($input['name'] ?? ''));
        $brand = trim((string) ($input['brand'] ?? ''));
        $description = trim((string) ($input['description'] ?? ''));
        $isFeatured = (int) (bool) ($input['is_featured'] ?? false);
        $basePrice = filter_var($input['base_price'] ?? null, FILTER_VALIDATE_FLOAT);
        $salePriceInput = $input['sale_price'] ?? null;
        $salePrice = $salePriceInput !== '' && $salePriceInput !== null
            ? filter_var($salePriceInput, FILTER_VALIDATE_FLOAT)
            : null;
        $status = (string) ($input['status'] ?? 'draft');
        if ($storeId === false || $categoryId === false || strlen($name) < 2 || $basePrice === false || $basePrice < 0) {
            catalogRespond(422, ['success' => false, 'message' => 'Store, category, name, and valid price are required.']);
        }
        $referenceCheck = $db->prepare(
            'SELECT
                (SELECT COUNT(*) FROM stores WHERE id = :store_id) +
                (SELECT COUNT(*) FROM categories WHERE id = :category_id)'
        );
        $referenceCheck->execute(['store_id' => (int) $storeId, 'category_id' => (int) $categoryId]);
        if ((int) $referenceCheck->fetchColumn() !== 2) {
            catalogRespond(422, ['success' => false, 'message' => 'Choose a store and category that still exist.']);
        }
        if (!in_array($status, ['draft', 'active'], true)) {
            catalogRespond(422, ['success' => false, 'message' => 'Invalid product status.']);
        }
        if ($salePrice !== null && ($salePrice === false || $salePrice < 0)) {
            catalogRespond(422, ['success' => false, 'message' => 'Invalid sale price.']);
        }

        if ($brandId !== false) {
            $brandQuery = $db->prepare('SELECT name FROM brands WHERE id = :id AND is_active = 1 LIMIT 1');
            $brandQuery->execute(['id' => (int) $brandId]);
            $selectedBrand = $brandQuery->fetchColumn();
            if ($selectedBrand === false) {
                catalogRespond(422, ['success' => false, 'message' => 'Choose an active brand.']);
            }
            $brand = (string) $selectedBrand;
        } elseif ($brand !== '') {
            $brandQuery = $db->prepare('SELECT id FROM brands WHERE name = :name LIMIT 1');
            $brandQuery->execute(['name' => $brand]);
            $matchedBrandId = $brandQuery->fetchColumn();
            if ($matchedBrandId !== false) {
                $brandId = (int) $matchedBrandId;
            } else {
                $brandId = null;
            }
        } else {
            $brandId = null;
            $brand = '';
        }

        $db->beginTransaction();
        try {
            if ($inputAction === 'create-product') {
                $query = $db->prepare(
                    'INSERT INTO products
                     (store_id, category_id, name, slug, description, brand, brand_id,
                      base_price, sale_price, status, is_featured)
                     VALUES (:store_id, :category_id, :name, :slug, :description, :brand, :brand_id,
                      :base_price, :sale_price, :status, :is_featured)'
                );
                $query->execute([
                    'store_id' => (int) $storeId,
                    'category_id' => (int) $categoryId,
                    'name' => $name,
                    'slug' => catalogSlug($name),
                    'description' => $description !== '' ? $description : null,
                    'brand' => $brand !== '' ? $brand : null,
                    'brand_id' => $brandId,
                    'base_price' => $basePrice,
                    'sale_price' => $salePrice,
                    'status' => $status,
                    'is_featured' => $isFeatured,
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
                         description = :description, brand = :brand, brand_id = :brand_id,
                         base_price = :base_price, sale_price = :sale_price,
                         status = :status, is_featured = :is_featured
                     WHERE id = :id'
                );
                $query->execute([
                    'store_id' => (int) $storeId,
                    'category_id' => (int) $categoryId,
                    'name' => $name,
                    'slug' => catalogSlug($name),
                    'description' => $description !== '' ? $description : null,
                    'brand' => $brand !== '' ? $brand : null,
                    'brand_id' => $brandId,
                    'base_price' => $basePrice,
                    'sale_price' => $salePrice,
                    'status' => $status,
                    'is_featured' => $isFeatured,
                    'id' => (int) $productId,
                ]);
            }

            $imageUrl = trim((string) ($input['image_url'] ?? ''));
            if ($imageUrl !== '') {
                $imageUrl = catalogImageUrl($imageUrl);
                $existingImage = $db->prepare(
                    'SELECT id FROM product_images WHERE product_id = :product_id ORDER BY sort_order, id LIMIT 1'
                );
                $existingImage->execute(['product_id' => $productId]);
                $imageId = $existingImage->fetchColumn();
                if ($imageId !== false) {
                    $db->prepare('UPDATE product_images SET url = :url, alt = :alt WHERE id = :id')
                        ->execute(['url' => $imageUrl, 'alt' => $name, 'id' => (int) $imageId]);
                } else {
                    $imageId = CatalogIdAllocator::next($db, 'product_images');
                    $db->prepare(
                        'INSERT INTO product_images (id, product_id, url, alt, sort_order)
                         VALUES (:id, :product_id, :url, :alt, 0)'
                    )->execute(['id' => $imageId, 'product_id' => $productId, 'url' => $imageUrl, 'alt' => $name]);
                }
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
                    $variantId = CatalogIdAllocator::next($db, 'product_variants');
                    $variantQuery = $db->prepare(
                        'INSERT INTO product_variants (id, product_id, sku, is_active)
                         VALUES (:id, :product_id, :sku, 1)'
                    );
                    $variantQuery->execute(['id' => $variantId, 'product_id' => $productId, 'sku' => $sku]);
                }
                $inventoryId = CatalogIdAllocator::next($db, 'inventory');
                $inventoryQuery = $db->prepare(
                    'INSERT INTO inventory (id, product_id, variant_id, quantity, reserved, low_stock_threshold)
                     VALUES (:id, :product_id, :variant_id, :quantity, 0, 10)
                     ON DUPLICATE KEY UPDATE quantity = VALUES(quantity), reserved = VALUES(reserved)'
                );
                $inventoryQuery->execute([
                    'id' => $inventoryId,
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
                    $inventoryId = CatalogIdAllocator::next($db, 'inventory');
                    $inventoryQuery = $db->prepare(
                        'INSERT INTO inventory (id, product_id, variant_id, quantity, reserved, low_stock_threshold)
                         VALUES (:id, :product_id, NULL, :quantity, 0, 10)'
                    );
                    $inventoryQuery->execute([
                        'id' => $inventoryId,
                        'product_id' => $productId,
                        'quantity' => (int) $stock,
                    ]);
                }
            }

            if (array_key_exists('term_ids', $input)) {
                $termIds = catalogIdList($input['term_ids'], 'Product tags and keywords');
                $db->prepare('DELETE FROM product_terms WHERE product_id = :product_id')
                    ->execute(['product_id' => $productId]);
                if ($termIds !== []) {
                    $placeholders = implode(',', array_fill(0, count($termIds), '?'));
                    $checkTerms = $db->prepare("SELECT COUNT(*) FROM terms WHERE id IN ({$placeholders})");
                    $checkTerms->execute($termIds);
                    if ((int) $checkTerms->fetchColumn() !== count($termIds)) {
                        throw new InvalidArgumentException('One or more selected tags or keywords no longer exist.');
                    }
                    $insertTerm = $db->prepare(
                        'INSERT INTO product_terms (product_id, term_id) VALUES (:product_id, :term_id)'
                    );
                    foreach ($termIds as $termId) {
                        $insertTerm->execute(['product_id' => $productId, 'term_id' => $termId]);
                    }
                }
            }

            if (array_key_exists('attribute_values', $input)) {
                if (!is_array($input['attribute_values'])) {
                    throw new InvalidArgumentException('Product attributes must be a list.');
                }
                $db->prepare('DELETE FROM product_attribute_values WHERE product_id = :product_id')
                    ->execute(['product_id' => $productId]);
                $attributeQuery = $db->prepare(
                    'SELECT a.value_type,
                            COUNT(ca.category_id) AS assigned_count,
                            SUM(ca.category_id = :category_id) AS category_match
                     FROM attributes a
                     LEFT JOIN category_attributes ca ON ca.attribute_id = a.id
                     WHERE a.id = :id
                     GROUP BY a.id, a.value_type'
                );
                $attributeInsert = $db->prepare(
                    'INSERT INTO product_attribute_values
                        (product_id, attribute_id, attribute_value)
                     VALUES (:product_id, :attribute_id, :attribute_value)'
                );
                $seenAttributes = [];
                foreach ($input['attribute_values'] as $attributeValue) {
                    if (!is_array($attributeValue)) {
                        throw new InvalidArgumentException('Each product attribute value must be valid.');
                    }
                    $attributeId = filter_var(
                        $attributeValue['attribute_id'] ?? null,
                        FILTER_VALIDATE_INT,
                        ['options' => ['min_range' => 1]]
                    );
                    $value = trim((string) ($attributeValue['attribute_value'] ?? ''));
                    if ($attributeId === false || $value === '') {
                        continue;
                    }
                    if (isset($seenAttributes[(int) $attributeId])) {
                        throw new InvalidArgumentException('A product attribute was submitted more than once.');
                    }
                    $seenAttributes[(int) $attributeId] = true;
                    $attributeQuery->execute([
                        'category_id' => (int) $categoryId,
                        'id' => (int) $attributeId,
                    ]);
                    $attribute = $attributeQuery->fetch();
                    if ($attribute === false) {
                        throw new InvalidArgumentException('A selected product attribute no longer exists.');
                    }
                    if ((int) $attribute['assigned_count'] > 0 && (int) $attribute['category_match'] === 0) {
                        throw new InvalidArgumentException('This attribute is not assigned to the product category.');
                    }
                    $valueType = $attribute['value_type'];
                    if ($valueType === 'number' && !is_numeric($value)) {
                        throw new InvalidArgumentException('Numeric attributes need numeric values.');
                    }
                    if ($valueType === 'boolean' && !in_array(strtolower($value), ['true', 'false', '1', '0', 'yes', 'no'], true)) {
                        throw new InvalidArgumentException('Boolean attributes need a true/false value.');
                    }
                    if (strlen($value) > 500) {
                        throw new InvalidArgumentException('Attribute values must be 500 characters or fewer.');
                    }
                    $attributeInsert->execute([
                        'product_id' => $productId,
                        'attribute_id' => (int) $attributeId,
                        'attribute_value' => $value,
                    ]);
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
        $query->execute(['status' => 'draft', 'id' => (int) $productId]);
        catalogRespond(200, ['success' => true, 'data' => ['message' => 'Product moved to draft.']]);
    }

    catalogRespond(404, ['success' => false, 'message' => 'Unknown catalog action.']);
} catch (AdminAuthException $error) {
    catalogRespond($error->httpStatus, ['success' => false, 'message' => $error->getMessage()]);
} catch (Throwable $error) {
    error_log('[admin catalog] ' . $error->getMessage());
    catalogRespond(500, ['success' => false, 'message' => 'Catalog service is temporarily unavailable.']);
}
