const axios = require('axios');
const querystring = require('querystring');
const dotenv = require('dotenv');

dotenv.config();

const AMADEUS_API_KEY = process.env.AMADEUS_API_KEY;
const AMADEUS_API_SECRET = process.env.AMADEUS_API_SECRET;

let amadeusToken = {
    accessToken: null,
    expiresAt: 0,
};

async function getAmadeusToken() {
    if (amadeusToken.accessToken && Date.now() < amadeusToken.expiresAt) {
        return amadeusToken.accessToken;
    }

    try {
        const tokenUrl = "https://test.api.amadeus.com/v1/security/oauth2/token";
        const body = querystring.stringify({
            'grant_type': 'client_credentials',
            'client_id': AMADEUS_API_KEY,
            'client_secret': AMADEUS_API_SECRET
        });
        const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };

        const response = await axios.post(tokenUrl, body, { headers });
        const { access_token, expires_in } = response.data;

        amadeusToken.accessToken = access_token;
        amadeusToken.expiresAt = Date.now() + (expires_in * 1000);
        console.log('Acquired new Amadeus access token.');
        return amadeusToken.accessToken;
    } catch (error) {
        console.error('Failed to acquire Amadeus access token.', error.response?.data);
        throw new Error('Amadeus authentication failed.');
    }
}

async function getAmadeusHeaders() {
    const token = await getAmadeusToken();
    return {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
    };
}

module.exports = { getAmadeusHeaders };
