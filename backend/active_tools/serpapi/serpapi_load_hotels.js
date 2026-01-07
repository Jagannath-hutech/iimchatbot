const axios = require('axios');
const db = require('../../db/db');
const { checkExistingData } = require("../../utils/dbHelper");
const { formatToolResponse } = require("../../utils/responseFormatter");
const SERPAPI_API_KEY = process.env.SERPAPI_API_KEY;

const name = "loadHotels";
const path = `/tools/${name}`;

async function handler(body) {
    const { cityName, checkinDate, checkoutDate, adults = 1 } = body;

    // Replace hyphens with underscores to ensure valid table names
    const cleanedCheckinDate = checkinDate.replace(/-/g, '_');
    const cleanedCheckoutDate = checkoutDate.replace(/-/g, '_');
    const tableName = `hotels_${cityName.toLowerCase()}_${cleanedCheckinDate}_${cleanedCheckoutDate}_${adults}`;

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
                type: "hotels",
                data_table_name: tableName,
                recordCount: parseInt(dataCount[0].count),
                cached: true,
                previewRow: previewRow
            }
        );
    }

    // --- API Call Logic ---
    const serpApiUrl = 'https://serpapi.com/search.json';
    const params = {
        engine: 'google_hotels',
        q: `${cityName} hotels`,
        check_in_date: checkinDate,
        check_out_date: checkoutDate,
        currency:'INR',
        adults: adults,
        api_key: SERPAPI_API_KEY
    };

    const response = await axios.get(serpApiUrl, { params });
    const ads = response.data.ads || [];
    const properties = response.data.properties || [];
    const allHotels = [...ads, ...properties];

    if (allHotels.length === 0) {
        return formatToolResponse(
            "no_data", 
            "No hotel results found for the specified criteria.", 
            { type: "hotels" }
        );
    }

    // --- Data Transformation and Loading to DB ---
    await db.createHotelsTable(tableName);

    const transformedHotels = [];
    for (const hotel of allHotels) {
        const isAd = 'source' in hotel;
        const price = isAd ? hotel.extracted_price : hotel.rate_per_night?.extracted_lowest;
        if (!price) {
            continue; 
        }
        const priceCurrency = isAd ? hotel.price?.match(/[A-Z$]+/)?.[0] : hotel.rate_per_night?.lowest?.match(/[A-Z$]+/)?.[0];
        const rating = hotel.overall_rating;
        const amenities = hotel.amenities;
        const location = hotel.gps_coordinates;
        const images = isAd ? [hotel.thumbnail] : hotel.images?.map(img => img.thumbnail);
        const link = hotel.link? hotel.link : null;
        const name = hotel.name;

        const transformedHotel = {
            hotel_id: hotel.property_token || `${name.replace(/\s/g, '_')}_${Math.random().toString(36).substring(7)}`,
            name: name,
            rating: rating,
            location: location,
            imageLinks: images,
            link: link,
            price: price?price: null,
            priceCurrency: priceCurrency? priceCurrency : 'INR',
            amenities: amenities
        };
        if(!transformedHotel.price)continue;
        transformedHotels.push(transformedHotel);
        await db.insertHotel(tableName, transformedHotel);
    }
    const previewRow = transformedHotels.length > 0 ? transformedHotels[0] : null;

    // --- Return Success Message to the Agent ---
    return formatToolResponse(
        "success",
        `Successfully loaded ${transformedHotels.length} hotel results to the database.`,
        {
            type: "hotels",
            data_table_name: tableName,
            recordCount: transformedHotels.length,
            priceRange: {
                min: Math.min(...transformedHotels.map(h => h.price || 0)),
                max: Math.max(...transformedHotels.map(h => h.price || 0))
            },
            ratingRange: {
                min: Math.min(...transformedHotels.map(h => h.rating || 0)),
                max: Math.max(...transformedHotels.map(h => h.rating || 0))
            },
            previewRow: previewRow
        }
    );
}

module.exports = { name, path, handler };
