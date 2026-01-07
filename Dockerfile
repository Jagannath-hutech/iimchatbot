# Use an official Node.js runtime as a parent image
FROM node:20-alpine

# Set the working directory
WORKDIR /app

# Copy package.json and package-lock.json (if available)
COPY package*.json ./

# Install dependencies
# Using --production to avoid installing devDependencies if any
RUN npm install --production

# Copy the rest of the application code
COPY . .

# Expose the ports the app runs on
EXPOSE 8000
EXPOSE 3017

# Define environment variables
# These should be overridden at runtime using -e or --env-file
ENV NODE_ENV=production
ENV PORT=3017
# MCP_SERVER_URL defaults to http://localhost:8000 in the code, which works within the container

# Command to run the application
CMD ["npm", "run", "start:backend"]
