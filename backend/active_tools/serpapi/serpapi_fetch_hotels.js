const axios = require('axios');
const db = require('../../db/db');
const { formatToolResponse } = require("../../utils/responseFormatter");
const SERPAPI_API_KEY = process.env.SERPAPI_API_KEY;

const name = "fetchHotels";
const path = `/tools/${name}`;

async function handler(body) {
    const { cityName, checkinDate, checkoutDate, adults = 1 } = body;

    // Replace hyphens with underscores for valid table names
    const cleanedCheckinDate = checkinDate.replace(/-/g, '_');
    const cleanedCheckoutDate = checkoutDate.replace(/-/g, '_');
    const tableName = `hotels_${cityName.toLowerCase()}_${cleanedCheckinDate}_${cleanedCheckoutDate}_${adults}`;

    // --- Check if data already exists in DB ---
    try {
        const existingData = await db.queryData(`SELECT * FROM "${tableName}"`);
        if (existingData && existingData.length > 0) {
            return formatToolResponse(
                "success",
                "Using existing data from database",
                {
                    type: "hotels",
                    data_table_name: tableName,
                    recordCount: existingData.length,
                    cached: true,
                    data: existingData
                }
            );
        }
    } catch (err) {
        // Table might not exist yet → ignore and continue
    }

    // --- API Call Logic ---
    const serpApiUrl = 'https://serpapi.com/search.json';
    const params = {
        engine: 'google_hotels',
        q: `${cityName} hotels`,
        check_in_date: checkinDate,
        check_out_date: checkoutDate,
        currency: 'INR',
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
        if (!price) continue;

        const priceCurrency = isAd 
            ? hotel.price?.match(/[A-Z$]+/)?.[0] 
            : hotel.rate_per_night?.lowest?.match(/[A-Z$]+/)?.[0];

        const transformedHotel = {
            hotel_id: hotel.property_token || `${hotel.name.replace(/\s/g, '_')}_${Math.random().toString(36).substring(7)}`,
            name: hotel.name,
            rating: hotel.overall_rating,
            location: hotel.gps_coordinates,
            imageLinks: isAd ? [hotel.thumbnail] : hotel.images?.map(img => img.thumbnail),
            link: hotel.link || null,
            price: price,
            priceCurrency: priceCurrency || 'INR',
            amenities: hotel.amenities
        };

        transformedHotels.push(transformedHotel);
        await db.insertHotel(tableName, transformedHotel);
    }

    return formatToolResponse(
        "success",
        `Successfully loaded ${transformedHotels.length} hotel results.`,
        {
            type: "hotels",
            data_table_name: tableName,
            recordCount: transformedHotels.length,
            data: transformedHotels
        }
    );
}

module.exports = { name, path, handler };
