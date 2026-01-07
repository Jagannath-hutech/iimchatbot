const { fetchFirestoreCollection } = require('./firestore_helper');

const name = "searchIIMSpeaker";
const path = `/tools/${name}`;

async function handler(body) {
    const { name } = body;
    const url = 'https://firestore.googleapis.com/v1/projects/iim-ems/databases/(default)/documents/speakers';

    try {
        const allSpeakers = await fetchFirestoreCollection(url);

        let results = allSpeakers;
        if (name && name.trim().length > 0) {
            results = allSpeakers.filter(s => {
                if (!s.name) return false;
                return s.name.toLowerCase().includes(name.toLowerCase());
            });
        }

        if (results.length === 0) {
            return {
                status: "not_found",
                message: name ? `No speaker found matching '${name}'.` : "No speakers found."
            };
        }

        const safeResults = results.map(s => {
            // 🔎 IMAGE FIELD DETECTION (MANDATORY STRICT PRIORITY)
            // Priority: photoURL > profilePictureUrl > profilePictureBase64 > others

            let validImage = null;

            // Helper to validate image string
            const isValid = (val) => {
                if (typeof val !== 'string') return false;
                if (!val.trim()) return false;
                return val.startsWith('http') || val.startsWith('data:image/') || val.match(/\.(jpg|jpeg|png|webp|gif)$/i);
            };

            const candidates = [
                s.photoURL,
                s.profilePictureUrl,
                s.profilePictureBase64,
                s.profileImage,
                s.photo,
                s.image,
                s.imageUrl,
                s.speakerImage
            ];

            for (const candidate of candidates) {
                if (isValid(candidate)) {
                    validImage = candidate;
                    break;
                }
            }

            return {
                name: s.name,
                role: s.role,
                designation: s.designation,
                company: s.company,
                bio: s.bio,
                topic: s.topic,
                email: s.email,
                phone: s.phone || s.mobile || s.contact,
                linkedIn: s.linkedIn || s.linkedin,
                profileImage: validImage // Return the resolved image URL
            };
        });

        // If specific search, limit to top 3. If listing all, return all.
        const returnedData = (name && name.trim().length > 0) ? safeResults.slice(0, 3) : safeResults;

        return {
            status: "success",
            count: returnedData.length,
            data: returnedData
        };

    } catch (error) {
        console.error("Error in searchIIMSpeaker:", error);
        return { status: "error", message: "Failed to retrieve speaker data." };
    }
}

module.exports = { name, path, handler };
