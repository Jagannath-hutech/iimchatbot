const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

async function createFlightsTable(tableName) {
    const query = `
        CREATE TABLE IF NOT EXISTS "${tableName}" (
            flight_id VARCHAR PRIMARY KEY,
            departureAirportCode VARCHAR(3) NOT NULL,
            departureDatetime TIMESTAMP NOT NULL,
            arrivalAirportCode VARCHAR(3) NOT NULL,
            arrivalDatetime TIMESTAMP NOT NULL,
            totalDuration VARCHAR NOT NULL,
            layovers JSONB,
            airline VARCHAR NOT NULL,
            airline_logo VARCHAR,
            travelClass VARCHAR NOT NULL,
            price NUMERIC NOT NULL,
            priceCurrency VARCHAR(3) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;
    await pool.query(query);
}

async function insertFlight(tableName, data) {
    const query = `
        INSERT INTO "${tableName}" (
            flight_id, departureAirportCode, departureDatetime, arrivalAirportCode,
            arrivalDatetime, totalDuration, layovers, airline,
            airline_logo, travelClass, price, priceCurrency
        ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12
        ) ON CONFLICT (flight_id) DO NOTHING;
    `;
    const values = [
        data.flight_id, data.departureAirportCode, data.departureDatetime, data.arrivalAirportCode,
        data.arrivalDatetime, data.totalDuration, JSON.stringify(data.layovers), data.airline,
        data.airline_logo,data.travelClass, data.price, data.priceCurrency
    ];
    await pool.query(query, values);
}

async function createHotelsTable(tableName) {
    const query = `
        CREATE TABLE IF NOT EXISTS "${tableName}" (
            hotel_id VARCHAR PRIMARY KEY,
            name VARCHAR NOT NULL,
            rating NUMERIC,
            location JSONB,
            imageLinks JSONB,
            link VARCHAR,
            price NUMERIC NOT NULL,
            priceCurrency VARCHAR(3) NOT NULL,
            amenities JSONB,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;
    await pool.query(query);
}

async function insertHotel(tableName, data) {
    const query = `
        INSERT INTO "${tableName}" (
            hotel_id, name, rating, location, imageLinks,link, price, priceCurrency, amenities
        ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8 ,$9
        ) ON CONFLICT (hotel_id) DO NOTHING;
    `;
    const values = [
        data.hotel_id, data.name, data.rating, JSON.stringify(data.location),
        JSON.stringify(data.imageLinks),data.link, data.price, data.priceCurrency, JSON.stringify(data.amenities)
    ];
    await pool.query(query, values);
}

async function createAttractionsTable(tableName) {
    const query = `
        CREATE TABLE IF NOT EXISTS "${tableName}" (
            attraction_id VARCHAR PRIMARY KEY,
            name VARCHAR NOT NULL,
            type VARCHAR,
            link VARCHAR,
            description TEXT NOT NULL,
            rating NUMERIC,
            location JSONB,
            imageLinks JSONB,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `;
    await pool.query(query);
}

async function insertAttraction(tableName, data) {
    const query = `
        INSERT INTO "${tableName}" (
            attraction_id, name, type, link, description, rating, location, imageLinks
        ) VALUES (
            $1, $2, $3, $4, $5, $6, $7,$8
        ) ON CONFLICT (attraction_id) DO NOTHING;
    `;
    const values = [
        data.attraction_id, data.name, data.type, data.link, data.description, data.rating,
        JSON.stringify(data.location), JSON.stringify(data.imageLinks)
    ];
    await pool.query(query, values);
}

// New tool handler for querying loaded data
async function queryData(sqlQuery) {
    const client = await pool.connect();
    try {
        const result = await client.query(sqlQuery);
        return result.rows;
    } finally {
        client.release();
    }
}

async function safeQuery(query, params = []) {
    const client = await pool.connect();
    try {
        const result = await client.query(query, params);
        return result;
    } catch (error) {
        console.error('Database query error:', error);
        throw error;
    } finally {
        client.release();
    }
}

module.exports = {
    pool,
    createFlightsTable,
    insertFlight,
    createHotelsTable,
    insertHotel,
    createAttractionsTable,
    insertAttraction,
    queryData,
    safeQuery
};