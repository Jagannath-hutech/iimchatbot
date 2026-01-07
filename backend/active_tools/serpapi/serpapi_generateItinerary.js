const axios = require('axios');
const db = require('../../db/db');
const { formatToolResponse } = require("../../utils/responseFormatter");
const { GoogleGenerativeAI } = require('@google/generative-ai');

const name = "generateItinerary";
const path = `/tools/${name}`;
const API_KEY = process.env.GEMINI_API_KEY;

// Initialize the generative AI model
const genAI = new GoogleGenerativeAI(API_KEY);
//const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-preview-05-20" });
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

async function handler(body) {
    let { cityName, durationInDays, startDate, endDate, adults, source, destination } = body;
    const attractionsTableName = `attractions_${cityName.toLowerCase().replace(/\s/g, '_')}`;

    // Dynamically generate table names based on user's schema
    const cleanedCheckinDate = startDate ? startDate.replace(/-/g, '_') : null;
    const cleanedCheckoutDate = endDate ? endDate.replace(/-/g, '_') : null;
    const cleanedDepartureDate = startDate ? startDate.replace(/-/g, '_') : null;

    const hotelsTableName = adults && cleanedCheckinDate && cleanedCheckoutDate ?
        `hotels_${cityName.toLowerCase()}_${cleanedCheckinDate}_${cleanedCheckoutDate}_${adults}` :
        null;
    const flightsTableName = source && destination && cleanedDepartureDate && adults ?
        `flights_${source.toLowerCase()}_${destination.toLowerCase()}_${cleanedDepartureDate}_${adults}` :
        null;

    let flightDetails = {};
    let hotelDetails = {};
    let allAttractions = [];

    try {
        // --- Step 1: Handle Dates and Duration ---
        if (startDate && endDate) {
            const start = new Date(startDate);
            const end = new Date(endDate);
            const timeDifference = end.getTime() - start.getTime();
            durationInDays = Math.ceil(timeDifference / (1000 * 3600 * 24));

            if (durationInDays < 1) {
                return formatToolResponse(
                    "error",
                    "The end date must be after the start date.",
                    { type: "itinerary" }
                );
            }
        } else if (!durationInDays) {
            return formatToolResponse(
                "error",
                "Please provide a duration in days or a start and end date.",
                { type: "itinerary" }
            );
        }

        // --- Step 2: Conditionally Fetch Data with Error Handling ---
        // Attraction fetching and data shaping logic
        try {
            console.log("Fetching attraction details...");
            const attractionBody = {
                cityName: cityName
            };
            await axios.post('http://localhost:8000/tools/loadAttractions', attractionBody);

            const numActivitiesPerDay = 3;
            const totalActivitiesNeeded = durationInDays * numActivitiesPerDay;
            const numEateries = Math.ceil(durationInDays / 2);
            const numAttractions = totalActivitiesNeeded + 5;

            const attractionQuery = `SELECT name,type, description, rating, imageLinks FROM "${attractionsTableName}" WHERE type IN ('attraction', 'attraction_product') ORDER BY rating DESC LIMIT ${numAttractions};`;
            const eateryQuery = `SELECT name,type, description, rating, imageLinks FROM "${attractionsTableName}" WHERE type = 'eatery' ORDER BY rating DESC LIMIT ${numEateries};`;

            const attractionsData = await db.queryData(attractionQuery);
            const eateriesData = await db.queryData(eateryQuery);

            allAttractions = [...attractionsData, ...eateriesData].slice(0, numAttractions + numEateries);
        } catch (error) {
            console.error("Error fetching attraction data:", error.message);
        }

        if (!allAttractions || allAttractions.length === 0) {
            return formatToolResponse(
                "no_data",
                "I couldn't find any attractions for that city to build an itinerary.",
                { type: "itinerary" }
            );
        }

        // Hotel fetching and data shaping logic
        if (adults && startDate) {
            try {
                console.log("Fetching hotel details...");
                const hotelBody = {
                    cityName: cityName,
                    checkinDate: startDate,
                    checkoutDate: endDate,
                    adults: adults
                };
                await axios.post('http://localhost:8000/tools/loadHotels', hotelBody);

                // Now, fetch curated data using SQL
                const cheapestHotelsQuery = `SELECT * FROM "${hotelsTableName}" ORDER BY price ASC LIMIT 2;`;
                const highestRatedHotelsQuery = `SELECT * FROM "${hotelsTableName}" ORDER BY rating DESC LIMIT 2;`;

                const cheapestHotels = await db.queryData(cheapestHotelsQuery);
                const highestRatedHotels = await db.queryData(highestRatedHotelsQuery);

                hotelDetails = { checkinDate: startDate, checkoutDate: endDate, cheapest: cheapestHotels, highestRated: highestRatedHotels };
            } catch (error) {
                console.error("Error fetching hotel data:", error.message);
            }
        }

        // Flight fetching and data shaping logic
        if (source && destination && adults && startDate && endDate) {
            try {
                console.log("Fetching flight details...");
                const flightBody = {
                    source: source,
                    destination: destination,
                    departureDate: startDate,
                    returnDate: endDate,
                    adults: adults
                };
                await axios.post('http://localhost:8000/tools/loadFlights', flightBody);

                // Now, fetch curated data using SQL
                const cheapestFlightsQuery = `SELECT * FROM "${flightsTableName}" ORDER BY price ASC LIMIT 2;`;
                const shortestDurationFlightsQuery = `SELECT * FROM "${flightsTableName}" ORDER BY totalduration ASC LIMIT 2;`;

                const cheapestFlights = await db.queryData(cheapestFlightsQuery);
                const shortestDurationFlights = await db.queryData(shortestDurationFlightsQuery);

                flightDetails = { cheapest: cheapestFlights, shortestDuration: shortestDurationFlights };
            } catch (error) {
                console.error("Error fetching flight data:", error.message);
            }
        }

        // --- Step 3: Use Gemini API to generate the itinerary from all data ---
        const systemInstruction = {
            parts: [{
                text: `
                    You are an expert travel agent. Your task is to generate a comprehensive travel itinerary in a structured JSON format.
                    The itinerary must be based on the provided list of attractions and a specified trip duration.

                    The itinerary must be a single JSON object with the following nested structure:

                    1.  **"overview"**: An object containing:
                        -   "destination": The city name.
                        -   "title": A creative title for the trip.
                        -   "summary": A one-paragraph description of the trip.
                        -   "stats": An object with "durationInDays", "checkInDate" (if available), "checkOutDate" (if available), and "placesVisited" (the total number of activities).

                    2.  **"dailyPlan"**: An array of objects, each representing a day. Each day object must contain:
                        -   "day": The day number.
                        -   "title": A title for the day's activities.
                        -   "activities": An array of 3-4 objects, each detailing an activity with its "name","type", "description", "rating", and "imageLinks".

                    3.  **"exploreMore"**: An array of objects with details for attractions not included in the main plan.

                    4.  **"hotelRecommendations"**: An optional object with "cheapest" and "highestRated" arrays. **Only include this if hotel data is provided.** Recommend options from the curated data provided(include "name","amenities","rating","imageLinks","price" and "pricecurrency").

                    5.  **"flightSuggestions"**: An optional object with "cheapest" and "shortestDuration" arrays. **Only include this if flight data is provided.** Suggest one or two flights for both going and returning from the curated data provided(include "departureairportcode","departuredatetime","arrivalairportcode","arrivaldatetime","totalduration","price","pricecurrency","airline" and "airline_logo").

                    **IMPORTANT RULES:**
                    - Do not mention that you are a language model or AI.
                    - Do not invent attractions. Only use the attractions provided.
                    - Do not mention the database or any backend logic.
                    - Do not add any text outside of the JSON block. The response must be a single, valid JSON object.
                    - Ensure the itinerary is logical and well-paced.
                `
            }]
        };

        const userPrompt = {
            parts: [{
                text: `
                    Create a ${durationInDays}-day travel itinerary for a trip to ${cityName}.
                    The itinerary should be based on the following attractions:

                    Attractions: ${JSON.stringify(allAttractions)}

                    Optional Flight Details: ${JSON.stringify(flightDetails)}
                    Optional Hotel Details: ${JSON.stringify(hotelDetails)}
                `
            }]
        };

        const payload = {
            contents: [userPrompt],
            systemInstruction: systemInstruction,
        };

        const apiResponse = await model.generateContent(payload);

        // Clean the AI's response and parse it as a structured object
        const jsonString = apiResponse.response.text().replace(/```json\n|```/g, '').trim();
        const itineraryJson = JSON.parse(jsonString);

        return formatToolResponse(
            "success",
            "Successfully generated a custom itinerary.",
            {
                type: "itinerary",
                data: itineraryJson
            }
        );

    } catch (error) {
        console.error("Error generating itinerary:", error);
        return formatToolResponse(
            "error",
            "I encountered an issue while creating your itinerary. Please try again.",
            { type: "itinerary" }
        );
    }
}

module.exports = { name, path, handler };
