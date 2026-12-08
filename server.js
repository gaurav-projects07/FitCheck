require("dotenv").config();

const app = require("./app");

const PORT = process.env.PORT || 3000;

// Start the server
app.listen(PORT, () => {
    console.log(`FitCheck API running on port ${PORT}`);
});
