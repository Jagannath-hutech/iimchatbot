module.exports = {
  "tools": [
    {
      "function_declarations": [
        {
          "name": "loadFlights",
          "description": "Searches for and loads flight offers using Serpapi. Requires origin, destination, departure date, and number of adults.",
          "parameters": {
            "type": "object",
            "properties": {
              "source": {
                "type": "string",
                "description": "The IATA code of the departure city or airport."
              },
              "destination": {
                "type": "string",
                "description": "The IATA code of the destination city or airport."
              },
              "departureDate": {
                "type": "string",
                "description": "The departure date in YYYY-MM-DD format."
              },
              "returnDate": {
                "type": "string",
                "description": "Optional. The return date in YYYY-MM-DD format."
              },
              "adults": {
                "type": "number",
                "description": "The number of adult travelers. Defaults to 1."
              }
            },
            "required": [
              "source",
              "destination",
              "departureDate",
              "adults"
            ]
          }
        },
        {
          "name": "loadHotels",
          "description": "Searches for and loads hotel information and pricing using Serpapi. Requires city name, check-in, and check-out dates.",
          "parameters": {
            "type": "object",
            "properties": {
              "cityName": {
                "type": "string",
                "description": "The name of the city to search for hotels."
              },
              "checkinDate": {
                "type": "string",
                "description": "The check-in date in YYYY-MM-DD format."
              },
              "checkoutDate": {
                "type": "string",
                "description": "The check-out date in YYYY-MM-DD format."
              },
              "adults": {
                "type": "number",
                "description": "Optional. The number of adult travelers. Defaults to 1."
              }
            },
            "required": [
              "cityName",
              "checkinDate",
              "checkoutDate",
              "adults"
            ]
          }
        },
        {
          "name": "loadAttractions",
          "description": "Finds and loads popular points of interest in a city(types attraction,attraction_product and eatery) using Serpapi. Requires the city name.",
          "parameters": {
            "type": "object",
            "properties": {
              "cityName": {
                "type": "string",
                "description": "The name of the city to search for points of interest."
              }
            },
            "required": [
              "cityName"
            ]
          }
        },
        {
          "name": "queryData",
          "description": "Executes a SQL query on the agent's memory (PostgreSQL database) to retrieve previously loaded data. The query must be a valid SQL statement.",
          "parameters": {
            "type": "object",
            "properties": {
              "query": {
                "type": "string",
                "description": "A valid SQL query to execute."
              }
            },
            "required": [
              "query"
            ]
          }
        },
        {
          "name": "generateItinerary",
          "description": "Generates a comprehensive travel itinerary. Requires a city name and duration (in days) . Can optionally include flight and hotel details if adults, check-in date,source and destination are also provided.",
          "parameters": {
            "type": "object",
            "properties": {
              "cityName": {
                "type": "string",
                "description": "The name of the city for the itinerary"
              },
              "durationInDays": {
                "type": "number",
                "description": "The number of days for the trip."
              },
              "startDate": {
                "type": "string",
                "description": "Optional. The start date of the trip (YYYY-MM-DD format). If provided, duration is calculated."
              },
              "endDate": {
                "type": "string",
                "description": "Optional. The end date of the trip (YYYY-MM-DD format). If provided with startDate, duration is calculated."
              },
              "adults": {
                "type": "number",
                "description": "Optional. The number of adult travelers. Required for hotel and flight suggestions."
              },
              "source": {
                "type": "string",
                "description": "Optional. The IATA code of the departure city. Required for flight suggestions."
              },
              "destination": {
                "type": "string",
                "description": "Optional. The IATA code of the arrival city. Required for flight suggestions."
              }
            },
            "required": [
              "cityName","durationInDays"
            ]
          }
        }
      ]
    }
  ]
};
