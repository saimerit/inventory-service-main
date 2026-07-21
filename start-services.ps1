# start-services.ps1
# PowerShell script to automatically start all microservices and the frontend in the background (single window).

# Create logs directory
$logDir = Join-Path $PSScriptRoot "logs"
if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "  Starting Microservices Application...  " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

# Helper function to start a batch helper script in the background
function Start-ServiceBackground($name, $scriptPath) {
    Write-Host "Starting $name..." -ForegroundColor Green
    # Start-Process runs the batch file asynchronously in the same console session
    Start-Process -FilePath cmd.exe -ArgumentList "/c", "`"$scriptPath`"" -WorkingDirectory $PSScriptRoot -NoNewWindow
}

# 1. Inventory Service
Start-ServiceBackground "Inventory Service (Port 8081)" "$PSScriptRoot\scripts\run-inventory.bat"

# 2. Booking Service
Start-ServiceBackground "Booking Service (Port 8082)" "$PSScriptRoot\scripts\run-booking.bat"

# 3. Invoice Service
Start-ServiceBackground "Invoice Service (Port 8083)" "$PSScriptRoot\scripts\run-invoice.bat"

# 4. Refund Service
Start-ServiceBackground "Refund Service (Port 8084)" "$PSScriptRoot\scripts\run-refund.bat"

# 5. Analytics Service
Start-ServiceBackground "Analytics Service (Port 8085)" "$PSScriptRoot\scripts\run-analytics.bat"

# 6. React Frontend
Start-ServiceBackground "React Frontend (Port 5173)" "$PSScriptRoot\scripts\run-frontend.bat"

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "All services started successfully in the background!" -ForegroundColor Green
Write-Host "Logs are being saved to: $logDir\" -ForegroundColor Yellow
Write-Host "You can access the frontend portal at: http://localhost:5173/" -ForegroundColor Green
Write-Host "To stop the application, run stop-services.bat." -ForegroundColor Yellow
Write-Host "=========================================" -ForegroundColor Cyan
