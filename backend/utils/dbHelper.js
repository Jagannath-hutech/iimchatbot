const db = require('../db/db');

async function checkExistingData(tableName) {
    try {
        const tableCheck=await db.queryData(`
            SELECT EXISTS (
                SELECT 1 
                FROM information_schema.tables 
                WHERE table_schema = 'public' 
                AND table_name = '${tableName}'
            );`);

        if (!tableCheck[0].exists) {
            console.log(`Table ${tableName} does not exist`);
            return false;
        }

        // Check data freshness if table exists
        const dataCheck = await db.queryData(`
            SELECT created_at 
            FROM "${tableName}" 
            ORDER BY created_at DESC 
            LIMIT 1;
        `);

        if (dataCheck.length === 0) {
            console.log(`Table ${tableName} exists but is empty`);
            return false;
        }

        const lastUpdate = new Date(dataCheck[0].created_at);
        const now = new Date();
        const hoursSinceUpdate = (now - lastUpdate) / (1000 * 60 * 60);

        const isFresh = hoursSinceUpdate < 24*7;//less than a week old,can reduce in deployed version
        console.log(`Data in ${tableName} is ${isFresh ? 'fresh' : 'stale'} (${Math.round(hoursSinceUpdate)} hours old)`);
        
        return isFresh;

    } catch (error) {
        console.error('Error checking existing data:', error);
        return false;
    }
}

module.exports = { checkExistingData };