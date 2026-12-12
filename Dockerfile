FROM node:24-alpine

WORKDIR /app

COPY package.json ./
COPY server ./server
COPY public ./public

RUN mkdir -p /data

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4040
ENV DATA_DIR=/data

EXPOSE 4040

CMD ["node", "server/index.js"]
