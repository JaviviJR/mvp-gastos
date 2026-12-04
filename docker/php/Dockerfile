FROM php:8.5-fpm-bookworm

ARG UID=1000
ARG GID=1000

RUN apt-get update \
    && apt-get install -y --no-install-recommends git unzip libpq-dev libicu-dev libzip-dev libpng-dev \
    && docker-php-ext-install pdo_pgsql intl zip gd bcmath \
    && rm -rf /var/lib/apt/lists/*

# Límite de subida: el extracto puede pesar hasta 10 MB
COPY uploads.ini /usr/local/etc/php/conf.d/uploads.ini

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Mismo UID/GID que el usuario del host para no crear ficheros de root en el volumen montado
RUN groupmod -o -g ${GID} www-data && usermod -o -u ${UID} -g ${GID} www-data \
    && mkdir -p /var/www/.composer && chown www-data:www-data /var/www/.composer

WORKDIR /var/www/backend
USER www-data
