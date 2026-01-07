const db = require('../../db/db');
const { formatToolResponse } = require('../../utils/responseFormatter');

const name = "queryData";
const path = `/tools/${name}`;
const description = "Executes a provided SQL query on the database. Use this tool to retrieve information from tables after data has been loaded. The tool returns the raw data from the database query.";
const input_schema = {
  type: "object",
  properties: {
    query: {
      type: "string",
      description: "The SQL query to execute on the database."
    }
  },
  required: ["query"]
};

/**
 * Handles the execution of a SQL query.
 * @param {Object} body The request body containing the SQL query.
 * @param {string} body.query The SQL query to be executed.
 * @returns {Promise<Object>} The formatted tool response containing the query results.
 */
async function handler(body) {
  const { query } = body;
  console.log(`Executing query tool with SQL: ${query}`);
  try {
    const results = await db.queryData(query);
    return formatToolResponse(
      "success",
      `Successfully executed query. Found ${results.length} rows.`,
      {
        type: "query_result",
        query: query,
        results: results
      }
    );
  } catch (error) {
    console.error('Error executing database query:', error.message);
    return formatToolResponse(
      "error",
      `Error executing database query: ${error.message}`,
      {
        type: "query_result",
        query: query,
        error: error.message
      }
    );
  }
}

module.exports = { name, path, handler};//, description, input_schema };
