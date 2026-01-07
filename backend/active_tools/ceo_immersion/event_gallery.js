const { fetchFirestoreCollection } = require('./firestore_helper');

const name = "event_gallery";
const path = `/tools/${name}`;

async function handler(body) {
    const { tag } = body;
    const url = 'https://firestore.googleapis.com/v1/projects/iim-ems/databases/(default)/documents/event_gallery';

    try {
        const allImages = await fetchFirestoreCollection(url);

        let results = allImages;

        if (tag) {
            results = results.filter(img => {
                const tags = img.tags || img.category || "";
                if (Array.isArray(tags)) {
                    return tags.some(t => t.toLowerCase().includes(tag.toLowerCase()));
                }
                return tags.toLowerCase().includes(tag.toLowerCase());
            });
        }

        if (results.length === 0) {
            return {
                status: "not_found",
                message: `No images found in the event gallery${tag ? ' for tag: ' + tag : ''}.`
            };
        }

        // Clean up results to ensure we send back valid image URLs
        const validResults = results.map(img => ({
            title: img.title || "Event Image",
            imageUrl: img.imageUrl || img.url || img.image || img.link,
            description: img.description || ""
        })).filter(img => img.imageUrl);

        return {
            status: "success",
            count: validResults.length,
            data: validResults
        };

    } catch (error) {
        console.error("Error in event_gallery:", error);
        return { status: "error", message: "Failed to retrieve event gallery." };
    }
}

module.exports = { name, path, handler };
