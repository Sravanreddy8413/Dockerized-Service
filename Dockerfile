# Use lightweight Node.js 22 image based on Alpine Linux
FROM node:22-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and package-lock.json first (for caching)
COPY package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev

# Copy application source code
COPY server.js ./

# Document the port the app runs on
EXPOSE 3001

# Specify default command to run the application
CMD ["node", "server.js"]
