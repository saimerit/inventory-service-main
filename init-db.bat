@echo off
echo Initializing PostgreSQL databases using init-databases.sql...
psql -U postgres -h localhost -p 5432 -f init-databases.sql
if %ERRORLEVEL% equ 0 (
    echo Databases initialized successfully.
) else (
    echo Failed to initialize databases. Make sure PostgreSQL is running and psql is in your PATH.
)
pause
