FROM php:8.2-apache

# Install minimal packages and enable MySQLi (and PDO MySQL)
RUN apt-get update \
    && apt-get install -y --no-install-recommends default-mysql-client \
    && docker-php-ext-install mysqli pdo pdo_mysql \
    && rm -rf /var/lib/apt/lists/*
