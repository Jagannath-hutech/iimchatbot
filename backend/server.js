const express = require('express');
const winston = require('winston');
const morgan = require('morgan');
const fs = require('fs');
const path = require('path');
const { getAmadeusHeaders } = require('./utils/amadeus_auth');
const db = require('./db/db');

const app = express();
const port = 8000;

// --- ⚙️ Configure Winston Logger ---
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.json()
    ),
    transports: [
        new winston.transports.Console(),
    ],
});

// --- Middleware ---
app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));
app.use(require('cors')({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.options('*', require('cors')());
app.use(express.json());

// --- 🧰 Dynamic Tool Loading ---
let allTools = [];
let allRoutes = {};

function loadTools() {
    const activeToolsPath = path.join(__dirname, 'active_tools');
    const providers = fs.readdirSync(activeToolsPath).filter(f => fs.statSync(path.join(activeToolsPath, f)).isDirectory());

    for (const provider of providers) {
        const providerPath = path.join(activeToolsPath, provider);
        const files = fs.readdirSync(providerPath);

        const toolDefinitionsFile = files.find(f => f.includes('tool_definitions'));
        if (toolDefinitionsFile) {
            const definitions = require(path.join(providerPath, toolDefinitionsFile));
            allTools = allTools.concat(definitions);
        }

        const toolFiles = files.filter(f => f !== toolDefinitionsFile);
        for (const file of toolFiles) {
            const tool = require(path.join(providerPath, file));
            if (tool.name && tool.path) {
                allRoutes[tool.path] = tool;
            }
        }
    }
    logger.info(`✅ Loaded tools from ${providers.join(', ')}`);
    //console.log("ALL TOOLS:",JSON.stringify(allTools,null,2));
}

loadTools(); // Load tools on server start

// --- API Endpoints ---
app.get('/tools', (req, res) => {
    logger.info('GET /tools endpoint accessed');
    const mergedTools = allTools.flatMap(t => t.tools || []);
    res.json({ tools: mergedTools });
});

app.post('/tools/:toolName', async (req, res) => {
    const toolName = req.params.toolName;
    const tool = allRoutes[`/tools/${toolName}`];

    if (tool && tool.handler) {
        try {
            const result = await tool.handler(req.body);
            res.json(result);
        } catch (error) {
            logger.error(`Error executing tool ${toolName}`, { message: error.message, status: error.status, details: error.details });
            res.status(error.status || 500).json({ error: "Tool execution failed", details: error.details || error.message });
        }
    } else {
        res.status(404).json({ error: "Tool not found" });
    }
});

app.listen(port, () => {
    logger.info(`MCP server listening at http://localhost:${port}`);
});