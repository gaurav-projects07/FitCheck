const testPool = require("../config/testDb");

beforeEach(async () => {
    // Clear previous test data
    await testPool.execute("DELETE FROM internships");

    // Reset AUTO_INCREMENT so IDs start from 1
    await testPool.execute(
        "ALTER TABLE internships AUTO_INCREMENT = 1"
    );

    // Insert fresh test records
    await testPool.execute(
        `INSERT INTO internships (company, role, location)
         VALUES
         (?, ?, ?),
         (?, ?, ?)`,
        [
            "Google",
            "Software Engineering Intern",
            "Bangalore",
            "Microsoft",
            "Frontend Developer Intern",
            "Hyderabad"
        ]
    );
});

afterAll(async () => {
    await testPool.end();
});
