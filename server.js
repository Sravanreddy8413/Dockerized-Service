const express = require("express");
const dotenv = require("dotenv");

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Home route
app.get("/", (req, res) => {
  res.send("Hello, SRAVAN world!");
});

// Basic Auth Middleware
function basicAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Basic ")) {
    res.setHeader("WWW-Authenticate", 'Basic realm="Secret Area"');
    return res.status(401).send("Authentication required");
  }

  // Decode credentials from base64 header
  const encodedCredentials = authHeader.split(" ")[1];
  const decodedCredentials = Buffer.from(encodedCredentials, "base64").toString("utf-8");
  const [username, password] = decodedCredentials.split(":");

  // Compare with environment variables stored in .env
  if (
    username === process.env.USERNAME &&
    password === process.env.PASSWORD
  ) {
    next();
  } else {
    res.setHeader("WWW-Authenticate", 'Basic realm="Secret Area"');
    return res.status(401).send("Invalid username or password");
  }
}

// Protected route
app.get("/secret", basicAuth, (req, res) => {
  res.send(process.env.SECRET_MESSAGE);
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
