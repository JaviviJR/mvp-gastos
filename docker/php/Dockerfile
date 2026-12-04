FROM php:8.5-fpm-bookworm as base

ARG UID=1000
ARG GID=1000

RUN apt-get update \
    && apt-get install -y --no-install-recommends git

ADD --chmod=0755 https://github.com/mlocati/docker-php-extension-installer/releases/latest/download/install-php-extensions /usr/local/bin/

RUN install-php-extensions zip bcmath opcache intl pdo_pgsql gd

# Límite de subida: el extracto puede pesar hasta 10 MB
COPY uploads.ini /usr/local/etc/php/conf.d/uploads.ini

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Mismo UID/GID que el usuario del host para no crear ficheros de root en el volumen montado
RUN groupmod -o -g ${GID} www-data && usermod -o -u ${UID} -g ${GID} www-data \
    && mkdir -p /var/www/.composer && chown www-data:www-data /var/www/.composer

RUN rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/backend
# USER www-data

FROM base AS dev

RUN apt-get update -y

RUN mv "$PHP_INI_DIR/php.ini-development" "$PHP_INI_DIR/php.ini"
RUN sed -i 's/^memory_limit = .*/memory_limit = 1024M/' "$PHP_INI_DIR/php.ini"

RUN install-php-extensions xdebug

# Después de instalar: sustituye el .ini que genera el instalador (si ya existiera antes, la comprobación de carga falla)
COPY --chmod=0644 xdebug.ini /usr/local/etc/php/conf.d/docker-php-ext-xdebug.ini

FROM base AS prod

RUN mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
RUN sed -i 's/^memory_limit = .*/memory_limit = 1024M/' "$PHP_INI_DIR/php.ini"
