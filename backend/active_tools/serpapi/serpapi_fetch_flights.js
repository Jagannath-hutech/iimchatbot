const axios = require('axios');
const db = require('../../db/db');
const { formatToolResponse } = require("../../utils/responseFormatter");
const SERPAPI_API_KEY = process.env.SERPAPI_API_KEY;

const name = "fetchFlights";
const path = `/tools/${name}`;

async function handler(body) {
    const { source, destination, departureDate, returnDate, adults = 1 } = body;

    // Replace hyphens with underscores for valid table names
    const cleanedDepartureDate = departureDate.replace(/-/g, '_');
    const tableName = `flights_${source.toLowerCase()}_${destination.toLowerCase()}_${cleanedDepartureDate}_${adults}`;

    // --- Check if data already exists in DB ---
    try {
        const existingData = await db.queryData(`SELECT * FROM "${tableName}"`);
        if (existingData && existingData.length > 0) {
            return formatToolResponse(
                "success",
                "Using existing data from database",
                {
                    type: "flights",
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
        engine: 'google_flights',
        hl: 'en',
        departure_id: source.toUpperCase(),
        arrival_id: destination.toUpperCase(),
        outbound_date: departureDate,
        currency: 'INR',
        type: returnDate ? 1 : 2,
        api_key: SERPAPI_API_KEY
    };
    if (returnDate) params.return_date = returnDate;

    try {
        const response = await axios.get(serpApiUrl, { params });
        const flights = response.data.best_flights || response.data.other_flights || [];

        if (flights.length === 0) {
            return formatToolResponse(
                "no_data",
                "No flight offers found for the specified criteria.",
                { type: "flights" }
            );
        }

        // --- Data Transformation and Loading to DB ---
        await db.createFlightsTable(tableName);

        const transformedFlights = [];

        for (const flightOffer of flights) {
            if (!flightOffer.price) continue; // Skip flights without price

            const firstSegment = flightOffer.flights[0];
            const lastSegment = flightOffer.flights[flightOffer.flights.length - 1];

            const flight_id = `${firstSegment.airline.replace(/\s/g, '')}_${firstSegment.flight_number.replace(/\s/g, '')}_${departureDate}_${flightOffer.price}`;

            const transformedFlight = {
                flight_id: flight_id,
                departureAirportCode: firstSegment.departure_airport.id,
                departureDatetime: firstSegment.departure_airport.time,
                arrivalAirportCode: lastSegment.arrival_airport.id,
                arrivalDatetime: lastSegment.arrival_airport.time,
                totalDuration: flightOffer.total_duration,
                layovers: (flightOffer.layovers || []).map(l => ({
                    airport: l.id,
                    duration: l.duration
                })),
                airline: firstSegment.airline,
                airline_logo: firstSegment.airline_logo,
                travelClass: firstSegment.travel_class,
                price: flightOffer.price,
                priceCurrency: response.data.search_parameters.currency || 'USD'
            };

            transformedFlights.push(transformedFlight);
            await db.insertFlight(tableName, transformedFlight);
        }

        return formatToolResponse(
            "success",
            `Successfully loaded ${transformedFlights.length} flight offers.`,
            {
                type: "flights",
                data_table_name: tableName,
                recordCount: transformedFlights.length,
                priceRange: {
                    min: Math.min(...transformedFlights.map(f => parseFloat(f.price) || 0)),
                    max: Math.max(...transformedFlights.map(f => parseFloat(f.price) || 0))
                },
                data: transformedFlights
            }
        );
    } catch (error) {
        console.error("Error in loadFlightsFull handler:", error);
        return formatToolResponse("error", "An error occurred while processing the request.", { error: error.message });
    }
}

module.exports = { name, path, handler };
