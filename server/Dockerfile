FROM node:24-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
EXPOSE 4000

# Create/update the tables, then start the API
CMD ["sh", "-c", "npm run db:migrate && npm start"]
