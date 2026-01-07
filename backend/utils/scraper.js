const axios = require('axios');
const cheerio = require('cheerio');
const winston = require('winston'); // Assuming you want to use the same logger

// Configure a logger for this module
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info', 
    format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.json()
    ),
    transports: [
        new winston.transports.Console(),
    ],
});

/**
 * Scrapes a single URL and extracts text from common content tags.
 * @param {string} url The URL to scrape.
 * @returns {Promise<string>} A promise that resolves with the extracted text content.
 */
async function scrapeWebsite(url) {
    try {
        // We add a user-agent header to mimic a real browser and avoid being blocked.
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
        });

        const $ = cheerio.load(response.data);
        
        // This is a basic example of extracting text. You can customize this.
        let scrapedText = '';
        $('p, h1, h2, h3, h4, h5, h6, li').each((i, element) => {
            scrapedText += $(element).text() + ' ';
        });
        
        // Clean up excess whitespace and return the trimmed text.
        return scrapedText.trim().replace(/\s+/g, ' ');
        
    } catch (error) {
        logger.error(`Error scraping ${url}:`, { message: error.message });
        // Return a meaningful error message to the calling function.
        return `Failed to scrape content from ${url}. The content may be dynamic or the site may be blocking crawlers.`;
    }
}

// Export the function so it can be used by other files.
module.exports = {
    scrapeWebsite
};