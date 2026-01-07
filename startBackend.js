const { spawn } = require('child_process');
const waitPort = require('wait-port');

// Start MCP server first
const mcpServer = spawn('node', ['./backend/server.js'], { stdio: 'inherit' });

let agentServer;

// Wait for MCP server to be ready, then start agent
waitPort({ host: 'localhost', port: 8000 })
  .then(() => {
    console.log('MCP Server is ready, starting Agent...');
    agentServer = spawn('node', ['./backend/agent_server_v5.js'], { stdio: 'inherit' });

    agentServer.on('error', (err) => {
      console.error('Failed to start Agent:', err);
    });

    agentServer.on('exit', (code, signal) => {
      if (code !== 0) {
        console.error(`Agent server exited with code ${code} and signal ${signal}`);
        // If agent crashes, we might want to kill MCP or restart agent. 
        // For now, let's keep MCP running but log clearly.
      }
    });

  })
  .catch((err) => {
    console.error('Error waiting for MCP server:', err);
    mcpServer.kill();
    process.exit(1);
  });

function shutdown() {
  console.log('Shutting down servers...');
  if (mcpServer) mcpServer.kill('SIGTERM');
  if (agentServer) agentServer.kill('SIGTERM');
  process.exit(0);
}

// Handle process termination
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);