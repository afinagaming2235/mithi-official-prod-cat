<?php
declare(strict_types=1);

$envFiles = [__DIR__ . '/.env.local', __DIR__ . '/.env'];
foreach ($envFiles as $envFile) {
    if (is_file($envFile) && is_readable($envFile)) {
        foreach (file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES) as $line) {
            $line = trim($line);
            if ($line === '' || strpos($line, '#') === 0 || strpos($line, '=') === false) {
                continue;
            }
            [$k, $v] = explode('=', $line, 2);
            $k = trim($k);
            $v = trim($v, " \t\n\r\0\x0B\"'");
            if (getenv($k) === false) {
                putenv("{$k}={$v}");
            }
        }
    }
}
final class Database
{
    public static function hasSeparateUserName(PDO $connection): bool
    {
        return $connection->query("SHOW COLUMNS FROM users LIKE 'first_name'")->fetch() !== false
            && $connection->query("SHOW COLUMNS FROM users LIKE 'last_name'")->fetch() !== false;
    }

    public static function userNameExpression(PDO $connection, string $tableAlias = ''): string
    {
        $prefix = $tableAlias === '' ? '' : $tableAlias . '.';
        if (self::hasSeparateUserName($connection)) {
            return "TRIM(CONCAT(COALESCE({$prefix}first_name, ''), ' ', COALESCE({$prefix}last_name, '')))";
        }
        if ($connection->query("SHOW COLUMNS FROM users LIKE 'name'")->fetch() !== false) {
            return $prefix . 'name';
        }
        throw new RuntimeException('The users table has no supported name columns.');
    }

    public static function connect(): PDO
    {
        $host = getenv('DB_HOST') ?: '127.0.0.1';
        $port = getenv('DB_PORT') ?: '3306';
        $name = getenv('DB_NAME') ?: 'mithi_v2';
        $user = getenv('DB_USER') ?: 'root';
        $password = getenv('DB_PASSWORD') ?: '';

        if ($name === '' || $user === '') {
            throw new RuntimeException('Database configuration is incomplete.');
        }

        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];
        if (!in_array(strtolower($host), ['localhost', '127.0.0.1', '::1'], true)) {
            $sslCaPath = __DIR__ . DIRECTORY_SEPARATOR . 'certs' . DIRECTORY_SEPARATOR . 'isrgrootx1.pem';
            if (!is_file($sslCaPath)) {
                throw new RuntimeException('The database TLS CA certificate is missing.');
            }
            if (class_exists('Pdo\\Mysql')) {
                $options[\Pdo\Mysql::ATTR_SSL_CA] = $sslCaPath;
                $options[\Pdo\Mysql::ATTR_SSL_VERIFY_SERVER_CERT] = true;
            } else {
                if (!defined('PDO::MYSQL_ATTR_SSL_CA') || !defined('PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT')) {
                    throw new RuntimeException('The PDO MySQL driver must support verified TLS connections.');
                }
                $options[constant('PDO::MYSQL_ATTR_SSL_CA')] = $sslCaPath;
                $options[constant('PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT')] = true;
            }
        }

        $connection = new PDO(
            "mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4",
            $user,
            $password,
            $options
        );
        $connection->exec("SET time_zone = '+00:00'");
        return $connection;
    }

    public static function ensureAddressDetails(PDO $connection): bool
    {
        static $available = null;
        if ($available !== null) {
            return $available;
        }
        try {
            if ($connection->query("SHOW COLUMNS FROM addresses LIKE 'house_no'")->fetch() === false) {
                $connection->exec(
                    'ALTER TABLE addresses
                     ADD COLUMN house_no VARCHAR(50) NULL AFTER street,
                     ADD COLUMN subdivision VARCHAR(100) NULL AFTER house_no,
                     ADD COLUMN landmark VARCHAR(100) NULL AFTER subdivision'
                );
            }
            $available = true;
        } catch (Throwable $error) {
            $available = false;
            try {
                $available = $connection->query("SHOW COLUMNS FROM addresses LIKE 'house_no'")->fetch() !== false;
            } catch (Throwable $retryError) {
                $available = false;
            }
            if (!$available) {
                error_log('Address detail columns unavailable: ' . $error->getMessage());
            }
        }
        return $available;
    }

    public static function ensureProfileImage(PDO $connection): void
    {
        if ($connection->query("SHOW COLUMNS FROM users LIKE 'profile_image_url'")->fetch() === false) {
            $connection->exec('ALTER TABLE users ADD COLUMN profile_image_url VARCHAR(255) NULL');
        }
    }

    public static function ensureStoreFollowers(PDO $connection): void
    {
        $connection->exec(
            'CREATE TABLE IF NOT EXISTS store_followers (
                store_id INT NOT NULL,
                user_id INT NOT NULL,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (store_id, user_id),
                KEY idx_store_followers_user (user_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'
        );
    }
}