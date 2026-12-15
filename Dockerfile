FROM node:20-alpine AS frontend

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM php:8.2-cli

RUN docker-php-ext-install pdo_mysql

WORKDIR /var/www/html

COPY --from=frontend /app/dist/ /var/www/html/
COPY backend-php/ /var/www/html/api/
COPY router.php /var/www/html/router.php

EXPOSE 10000

CMD ["/bin/sh", "-c", "php -S 0.0.0.0:${PORT:-10000} -t /var/www/html /var/www/html/router.php"]
