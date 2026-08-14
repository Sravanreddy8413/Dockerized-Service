const http = require("http");

// Configure connection parameters
const options = {
  hostname: "127.0.0.1",
  port: process.env.PORT || 3001, // Uses PORT env var if set, otherwise defaults to 3000
  path: "/",
  method: "GET"
};

const req = http.request(options, (res) => {
  let data = "";

  // Collect data chunks
  res.on("data", (chunk) => {
    data += chunk;
  });

  // Verify response once completed
  res.on("end", () => {
    const expectedResponse = "Hello, world! DevOps CI/CD pipeline is fully working!";

    if (res.statusCode === 200 && data === expectedResponse) {
      console.log("TEST PASSED");
      process.exit(0); // Exit code 0 indicates success for CI/CD
    } else {
      console.error(`TEST FAILED. Expected "${expectedResponse}" but received "${data}"`);
      process.exit(1); // Exit code 1 flags a failure in GitHub Actions
    }
  });
});

req.on("error", (error) => {
  console.error("TEST FAILED WITH ERROR:", error.message);
  process.exit(1);
});

req.end();
