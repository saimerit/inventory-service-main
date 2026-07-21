-- init-databases.sql
-- Create microservice databases if they do not exist.
-- Run this script in PostgreSQL (e.g. via psql or your database client) as postgres superuser.

SELECT 'CREATE DATABASE inventory_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'inventory_db') \gexec

SELECT 'CREATE DATABASE booking_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'booking_db') \gexec

SELECT 'CREATE DATABASE invoice_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'invoice_db') \gexec

SELECT 'CREATE DATABASE refund_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'refund_db') \gexec

SELECT 'CREATE DATABASE analytics_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'analytics_db') \gexec
