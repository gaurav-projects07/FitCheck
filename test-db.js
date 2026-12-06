
const pool = require("./config/db");

const testConnection = async () => {
    try {
        const [rows] = await pool.query("SELECT * FROM internships");

        console.log("Internships table accessed successfully!");
        console.log(rows);
    } catch (error) {
        console.error("MySQL connection failed:");
        console.error(error.message);
    } finally {
        await pool.end();
    }
};

testConnection();
