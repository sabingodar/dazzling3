FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=8080 BIND_HOST=0.0.0.0 DATA_DIR=/app/data
RUN mkdir /app/data && chown node:node /app/data
COPY --chown=node:node server.mjs ./
COPY --chown=node:node public/ ./public/
USER node
EXPOSE 8080
CMD ["node", "server.mjs"]
