FROM node:20-slim

WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY src ./src
COPY scripts ./scripts

# Long-polling bot — no inbound ports needed.
CMD ["node", "src/index.js"]
