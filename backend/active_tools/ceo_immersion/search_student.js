const { fetchFirestoreCollection } = require('./firestore_helper');

const name = "searchIIMStudent";
const path = `/tools/${name}`;

async function handler(body) {
    const { name, program } = body;
    const url = 'https://firestore.googleapis.com/v1/projects/iim-ems/databases/(default)/documents/students';

    try {
        const allStudents = await fetchFirestoreCollection(url);

        let results = allStudents;

        // Filter by name if provided
        if (name && name.trim().length > 0) {
            results = results.filter(student => {
                if (!student.name) return false;
                return student.name.toLowerCase().includes(name.toLowerCase());
            });
        }

        // Filter by program if provided
        if (program && program.trim().length > 0) {
            results = results.filter(student => {
                if (!student.program) return false;
                return student.program.toLowerCase().includes(program.toLowerCase());
            });
        }

        if (results.length === 0) {
            return {
                status: "not_found",
                message: "No students found matching your criteria."
            };
        }

        // Output Sanitization
        const safeResults = results.map(s => {
            // 🔎 IMAGE FIELD DETECTION & Fallback (STRICT PRIORITY)
            // Priority: profilePictureUrl > photoURL > profilePictureBase64 > data:image/ > others

            let validImage = null;

            // Helper to validate image string
            const isValid = (val) => {
                if (typeof val !== 'string') return false;
                if (!val.trim()) return false;
                return val.startsWith('http') || val.startsWith('data:image/') || val.match(/\.(jpg|jpeg|png|webp|gif)$/i);
            };

            const candidates = [
                s.profilePictureUrl,
                s.photoURL,
                s.profilePictureBase64,
                s.profileImage, // Fallback 1
                s.photo,        // Fallback 2
                s.image,        // Fallback 3
                s.imageUrl,     // Fallback 4
                s.studentImage  // Fallback 5
            ];

            for (const candidate of candidates) {
                if (isValid(candidate)) {
                    validImage = candidate;
                    break; // Stop at the first valid one
                }
            }

            return {
                name: s.name,
                program: s.program,
                batch: s.batch,
                rollNo: s.rollNo || s.rollNumber,
                email: s.email || s.emailId,
                mobile: s.mobile || s.phone || s.contact || s.contactNumber,
                profileImage: validImage
            };
        });

        return {
            status: "success",
            count: safeResults.length,
            data: safeResults
        };

    } catch (error) {
        console.error("Error in searchIIMStudent:", error);
        return { status: "error", message: "Failed to retrieve student data." };
    }
}

module.exports = { name, path, handler };
