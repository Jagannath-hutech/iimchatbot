# Tapas: Your Travel Assistance and Planning Agent Support

## Overview

**Tapas**, short for "Travel Assistance and Planning Agent Support," is a reactive agent designed to act as your personal travel assistant. It leverages powerful APIs like **SerpAPI** to provide you with comprehensive information on travel.

With Tapas, you can:

* Get **flight information** (details, not actual booking).
* Find data on **hotels** and accommodations.
* Discover popular **attractions** and points of interest.
* Generate detailed **travel itineraries**.

The agent uses a **single backend startup process** that handles tool exposure and chat requests in one go, making it a powerful and flexible solution for travel planning.

## Getting Started

Follow these steps to set up and run the Tapas agent on your local machine.

### Prerequisites

* Node.js and npm installed.
* PostgreSQL database instance.
* SerpAPI Key.
* Google Gemini API Key.

### Steps to Run

1.  **Pull the code:**
    Clone the project repository to your local machine.
    ```bash
        git clone git@github.com:gauravhutech/tapas.git
        cd tapas-agent
    ```

2.  **Create API Keys and Database:**
    * Create a SerpAPI key by signing up on their website.
    * Create a Google Gemini API key.
    * Set up a new database in your PostgreSQL instance. For this guide, we'll assume the database name is `tapas_v1`.

3.  **Create and Configure the Environment File:**
    Create a new file named `.env` in the root directory of the project. Copy the template below and fill in your API keys and database credentials.

    ```
    SERPAPI_API_KEY="YOUR-SERPAPI-KEY"

    DB_USER=YOUR-DB-USERNAME
    DB_HOST=localhost
    DB_NAME=YOUR-DATABASE-NAME
    DB_PASSWORD=YOUR-DB-PASSWORD
    DB_PORT=5432

    GEMINI_API_KEY="YOUR-GOOGLE-GEMINI-KEY"
    ```

4.  **Install Dependencies and Start the Backend:**
    Open your terminal, navigate to the project root, and run the following commands to install the required packages and start the backend. This will handle both tool exposure and chat server.
    ```bash
    npm install
    npm run start:backend
    ```

5.  **Start the Frontend:**
    Navigate to the `frontend/` folder. Inside, choose any of the available frontend versions, which are named like:
    ```
    frontend/v1_somedescription/
    ```
    Open the `index.html` file in that folder using **Live Server** (VS Code extension or any similar tool).  
    This will start the frontend.

6.  **Test the Chat Endpoint:**
    You can now test the chat endpoint using a tool like Postman. Send a `POST` request to `http://localhost:3000/chat` with a JSON body similar to the example below.
     -  **To fetch flights:**
        ```json
        {
        "sessionId": "user_12345",
        "userPrompt": "show me the available flights from <source> to <destination> on <date> with <number of people> seats"
        }
        ```
     -  **To fetch hotels:**
        ```json
        {
        "sessionId": "user_12345",
        "userPrompt": "show me all the hotels in <destination city> available for <number of people> people from <start/checkin date> to <end/checkout date>"
        }
        ```
     -  **To fetch attractions:**
        ```json
        {
        "sessionId": "user_12345",
        "userPrompt": "show me some good places to visit in <destination city>"
        }
        ```
     -  **To generate Itinerary:**
        ```json
        {
        "sessionId": "user_12345",
        "userPrompt": "Give me a day by day plan for my trip from <source city> to <destination city> from <start date> to <end date> for <number of people> people."
        }
        ```

The agent will process your request and return a JSON response with the relevant information.
