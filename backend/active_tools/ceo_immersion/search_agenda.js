const { fetchFirestoreCollection } = require('./firestore_helper');

const name = "searchIIMAgenda";
const path = `/tools/${name}`;

async function handler(body) {
    const { date, sessionTitle } = body;
    const url = 'https://firestore.googleapis.com/v1/projects/iim-ems/databases/(default)/documents/agenda';

    try {
        const allSessions = await fetchFirestoreCollection(url);

        let results = allSessions;

        if (date) {
            results = results.filter(s => {
                // Check 'date' field (YYYY-MM-DD) or 'day' field ("Day 1")
                const dateMatch = s.date && s.date.includes(date);
                const dayMatch = s.day && s.day.toLowerCase().includes(date.toLowerCase());
                return dateMatch || dayMatch;
            });
        }

        if (sessionTitle) {
            results = results.filter(s => {
                const titleMatch = s.title && s.title.toLowerCase().includes(sessionTitle.toLowerCase());
                const sessionNumMatch = s.session && s.session.toLowerCase().includes(sessionTitle.toLowerCase()); // e.g. "Session 1"
                return titleMatch || sessionNumMatch;
            });
        }

        if (body.time) {
            const userTime = parseTime(body.time);
            if (userTime !== null) {
                results = results.filter(s => {
                    const start = parseTime(s.startTime);
                    const end = parseTime(s.endTime);
                    if (start !== null && end !== null) {
                        return userTime >= start && userTime <= end;
                    }
                    return false;
                });
            }
        }

        if (results.length === 0) {
            return {
                status: "not_found",
                message: `No agenda items found matching your criteria.`
            };
        }

        // Sort by date/time if possible
        // (Skipping complex sort for now, assuming order is decent or list is small)

        const safeResults = results.map(s => ({
            day: s.day,
            date: s.date,
            time: `${s.startTime} - ${s.endTime}`,
            title: s.title,
            speaker: s.speaker,
            location: s.location,
            description: s.description
        }));

        return {
            status: "success",
            count: safeResults.length,
            data: safeResults
        };

    } catch (error) {
        console.error("Error in searchIIMAgenda:", error);
        return { status: "error", message: "Failed to retrieve agenda data." };
    }
}

function parseTime(timeStr) {
    if (!timeStr) return null;
    try {
        // Handle "10 AM", "10:00 AM", "10:00", "14:00"
        const lower = timeStr.toLowerCase().trim();
        const isPM = lower.includes('pm');
        const isAM = lower.includes('am');
        let [hours, minutes] = lower.replace(/am|pm/g, '').trim().split(':').map(Number);

        if (isNaN(minutes)) minutes = 0;

        if (isPM && hours < 12) hours += 12;
        if (isAM && hours === 12) hours = 0;

        return hours * 60 + minutes;
    } catch (e) {
        return null;
    }
}

module.exports = { name, path, handler };
