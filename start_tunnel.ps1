# Cloudflare Tunnel Script
Write-Host "Starting Cloudflare Tunnel for Flask app on http://127.0.0.1:5000" -ForegroundColor Green
Write-Host "Please wait for the tunnel URL..." -ForegroundColor Yellow
Write-Host ""

# Start cloudflared tunnel
cloudflared tunnel --url http://127.0.0.1:5000
