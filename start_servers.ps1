Write-Host "Starting Backend Servers..."

$mcpProcess = Start-Process node -ArgumentList "backend/server.js" -PassThru
Write-Host "MCP Server started (PID: $($mcpProcess.Id))."

$agentProcess = Start-Process node -ArgumentList "backend/agent_server_v5.js" -PassThru
Write-Host "Agent Server started (PID: $($agentProcess.Id))."

Write-Host "✅ Both servers are running in the background."
Write-Host "You can close this terminal."
