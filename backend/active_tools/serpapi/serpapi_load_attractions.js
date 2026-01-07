const axios = require('axios');
const db = require('../../db/db');
const { checkExistingData } = require("../../utils/dbHelper");
const { formatToolResponse } = require("../../utils/responseFormatter");
const SERPAPI_API_KEY = process.env.SERPAPI_API_KEY;

const name = "loadAttractions";
const path = `/tools/${name}`;

async function handler(body) {
    const { cityName, type } = body;
    const tableName = `attractions_${cityName.toLowerCase().replace(/\s/g, '_')}`;

    // Check for cached data first
    const hasExistingData = await checkExistingData(tableName);
    if (hasExistingData) {
        const dataCount = await db.queryData(`SELECT COUNT(*) FROM "${tableName}"`);
        const previewData = await db.queryData(`SELECT * FROM "${tableName}" LIMIT 1`);
        const previewRow = previewData.length > 0 ? previewData[0] : null;

        return formatToolResponse(
            "success",
            "Using existing data from database",
            {
                type: "attractions",
                data_table_name: tableName,
                recordCount: parseInt(dataCount[0].count),
                cached: true,
                previewRow: previewRow
            }
        );
    }

    // --- Step 1: Geocode the city name to get lat/lon using SerpApi Google Maps ---
    const geocodeUrl = 'https://serpapi.com/search.json';
    const geocodeParams = {
        engine: 'google_maps',
        q: cityName,
        ll: '@-33.8675,151.2070', // Dummy lat/lon to force a result
        type: 'search',
        api_key: SERPAPI_API_KEY
    };
    
    let lat, lon;
    try {
        const geocodeResponse = await axios.get(geocodeUrl, { params: geocodeParams });
        const locationResult = geocodeResponse.data.place_results || geocodeResponse.data.search_metadata.google_maps_url;
        
        if (locationResult) {
            const url = locationResult.place_details_link || locationResult;
            const match = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
            if (match) {
                lat = match[1];
                lon = match[2];
            }
        }
    } catch (error) {
        console.error("Geocoding failed:", error.message);
    }

    // --- Step 2: Fetch attractions using the Tripadvisor API with lat/lon ---
    const attractionsUrl = 'https://serpapi.com/search.json';
    const attractionsParams = {
        engine: 'tripadvisor',
        q: cityName,
        ssrc: 'a',
        limit: 200,
        api_key: SERPAPI_API_KEY
    };
    if (lat && lon) {
        attractionsParams.lat = lat;
        attractionsParams.lon = lon;
    }

    const response = await axios.get(attractionsUrl, { params: attractionsParams });
    const locations = response.data.locations || [];

    const validLocationTypes = ['ATTRACTION', 'ATTRACTION_PRODUCT', 'EATERY'];
    const filteredLocations = locations.filter(loc => validLocationTypes.includes(loc.location_type));

    if (filteredLocations.length === 0) {
        return formatToolResponse(
            "no_data",
            "No relevant attractions or eateries found for the specified criteria.",
            { type: "attractions" }
        );
    }

    // --- Data Transformation and Loading to DB ---
    await db.createAttractionsTable(tableName);

    const transformedAttractions = [];
    for (const location of filteredLocations) {
        const transformedAttraction = {
            attraction_id: location.location_id,
            name: location.title,
            type: location.location_type.toLowerCase(),
            link: location.link,
            description: location.description || '',
            rating: location.rating,
            location: {
                name: location.location,
                lat: lat,
                lon: lon
            },
            imageLinks: location.thumbnail ? [location.thumbnail] : []
        };
        transformedAttractions.push(transformedAttraction);
        await db.insertAttraction(tableName, transformedAttraction);
    }
    const previewRow = transformedAttractions.length > 0 ? transformedAttractions[0] : null;

    // --- Return Success Message to the Agent ---
    return formatToolResponse(
        "success",
        `Successfully loaded ${transformedAttractions.length} results to the database.`,
        {
            type: "attractions",
            data_table_name: tableName,
            recordCount: transformedAttractions.length,
            ratingRange: {
                min: Math.min(...transformedAttractions.map(a => a.rating || 0)),
                max: Math.max(...transformedAttractions.map(a => a.rating || 0))
            },
            previewRow: previewRow
        }
    );
}

module.exports = { name, path, handler };
