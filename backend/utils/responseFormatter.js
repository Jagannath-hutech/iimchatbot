function formatToolResponse(status, message, data = {}) {
    const response = {
        status,
        message,
        ...data,
        metadata: {
            timestamp: new Date().toISOString(),
            recordCount: data.recordCount || 0,
            dataTableName: data.data_table_name,
        },
        queryExamples: []
    };

    // Add relevant query examples based on the tool type
    switch (data.type) {
        case 'flights':
            response.queryExamples = [
                `SELECT * FROM ${data.data_table_name} ORDER BY price ASC LIMIT 5;`,
                `SELECT * FROM ${data.data_table_name} WHERE total_duration < '4:00:00' ORDER BY price ASC LIMIT 5;`,
                `SELECT DISTINCT airline, COUNT(*) as flight_count FROM ${data.data_table_name} GROUP BY airline;`
            ];
            break;
        case 'hotels':
            response.queryExamples = [
                `SELECT * FROM ${data.data_table_name} WHERE price <= 200 ORDER BY rating DESC LIMIT 5;`,
                `SELECT DISTINCT amenities FROM ${data.data_table_name} WHERE rating >= 4;`,
                `SELECT * FROM ${data.data_table_name} ORDER BY price ASC LIMIT 5;`
            ];
            break;
        case 'attractions':
            response.queryExamples = [
                `SELECT * FROM ${data.data_table_name} WHERE type = 'attraction' ORDER BY rating DESC LIMIT 5;`,
                `SELECT * FROM ${data.data_table_name} WHERE type = 'eatery' AND rating >= 4;`,
                `SELECT type, COUNT(*) as count FROM ${data.data_table_name} GROUP BY type;`
            ];
            break;
    }

    return response;
}

module.exports = { formatToolResponse };