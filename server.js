
require("dotenv").config();

const app = require("./app");

const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";

// Start the server
app.listen(PORT, HOST, () => {
    console.log(`FitCheck API running on ${HOST}:${PORT}`);
});
