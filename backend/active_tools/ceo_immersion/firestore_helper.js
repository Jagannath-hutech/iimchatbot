const axios = require('axios');

/**
 * Flattens a Firestore document structure into a regular JSON object.
 * @param {Object} doc - The Firestore document object.
 * @returns {Object} - Flattened object.
 */
function flattenFirestoreDoc(doc) {
    if (!doc || !doc.fields) return {};

    const fields = doc.fields;
    const flat = {};

    for (const key in fields) {
        const valueObj = fields[key];
        if (valueObj.stringValue !== undefined) flat[key] = valueObj.stringValue;
        else if (valueObj.integerValue !== undefined) flat[key] = parseInt(valueObj.integerValue);
        else if (valueObj.doubleValue !== undefined) flat[key] = parseFloat(valueObj.doubleValue);
        else if (valueObj.booleanValue !== undefined) flat[key] = valueObj.booleanValue;
        else if (valueObj.timestampValue !== undefined) flat[key] = valueObj.timestampValue;
        else if (valueObj.arrayValue !== undefined) {
            // handle simple arrays of strings/ints
            if (valueObj.arrayValue.values) {
                flat[key] = valueObj.arrayValue.values.map(v =>
                    v.stringValue ?? v.integerValue ?? v.doubleValue ?? v.booleanValue ?? null
                ).filter(v => v !== null);
            } else {
                flat[key] = [];
            }
        }
        // Add other types as needed
    }
    return flat;
}

/**
 * Fetches data from a Firestore collection URL and returns flattened documents.
 * @param {string} url - The Firestore collection URL.
 * @returns {Promise<Array>} - Array of flattened objects.
 */
async function fetchFirestoreCollection(url) {
    try {
        const response = await axios.get(url);
        if (response.data && response.data.documents) {
            return response.data.documents.map(doc => flattenFirestoreDoc(doc));
        }
        return [];
    } catch (error) {
        console.error(`Error fetching from Firestore (${url}):`, error.message);
        throw error;
    }
}

module.exports = {
    fetchFirestoreCollection
};
