const { fetchFirestoreCollection } = require('./firestore_helper');

const name = "quiz_results";
const path = `/tools/${name}`;

async function handler(body) {
    const { studentName, quizTitle } = body;
    const url = 'https://firestore.googleapis.com/v1/projects/iim-ems/databases/(default)/documents/quiz_results';

    try {
        const allResults = await fetchFirestoreCollection(url);

        let results = allResults;

        if (studentName) {
            const lowerName = studentName.toLowerCase();
            results = results.filter(r => {
                // Check common name fields or generic string match
                const nameInRecord = (r.studentName || r.name || r.userName || "").toLowerCase();
                return nameInRecord.includes(lowerName);
            });
        }

        if (quizTitle) {
            results = results.filter(r => {
                const title = (r.quizTitle || r.title || "").toLowerCase();
                return title.includes(quizTitle.toLowerCase());
            });
        }

        if (results.length === 0) {
            return {
                status: "not_found",
                message: `No quiz results found matching your criteria.`
            };
        }

        return {
            status: "success",
            count: results.length,
            data: results
        };

    } catch (error) {
        console.error("Error in quiz_results:", error);
        return { status: "error", message: "Failed to retrieve quiz results." };
    }
}

module.exports = { name, path, handler };
