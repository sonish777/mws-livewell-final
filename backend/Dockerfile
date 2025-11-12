# ---- Base Image ----
FROM node:20-alpine

# ---- Set working directory ----
WORKDIR /app

# ---- Install app dependencies ----
COPY package*.json ./
RUN npm install

# ---- Copy source code ----
COPY . .

# ---- Expose port ----
EXPOSE 3000

# ---- Start app ----
CMD ["npm", "start"]
