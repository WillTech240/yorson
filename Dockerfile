FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node . .
ENV HOST=0.0.0.0 PORT=3001 NODE_ENV=production
USER node
EXPOSE 3001
CMD ["node","server.mjs"]
