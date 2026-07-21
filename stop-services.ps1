# stop-services.ps1
# PowerShell script to search for and stop any running processes on the microservice and frontend ports.

$ports = @{
    8081 = "Inventory Service"
    8082 = "Booking Service"
    8083 = "Invoice Service"
    8084 = "Refund Service"
    8085 = "Analytics Service"
    5173 = "React Frontend"
}

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "  Stopping Microservices Application...  " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan

foreach ($port in $ports.Keys) {
    $serviceName = $ports[$port]
    # Find TCP connections holding the port
    $connections = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue
    if ($connections) {
        $pids = $connections.OwningProcess | Select-Object -Unique
        foreach ($pidToKill in $pids) {
            if ($pidToKill -and $pidToKill -ne 0) {
                $proc = Get-Process -Id $pidToKill -ErrorAction SilentlyContinue
                if ($proc) {
                    Write-Host "Stopping $serviceName on port $port (PID: $pidToKill)..." -ForegroundColor Yellow
                    Stop-Process -Id $pidToKill -Force -ErrorAction SilentlyContinue
                }
            }
        }
    } else {
        Write-Host "$serviceName on port $port is not running." -ForegroundColor Gray
    }
}

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "All services stopped successfully." -ForegroundColor Green
Write-Host "=========================================" -ForegroundColor Cyan
