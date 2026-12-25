# Runs the app behind `intlayer live`, on any container host: the content and
# the feature flags changed in Intlayer Studio arrive without a rebuild.
# Set INTLAYER_CLIENT_ID and INTLAYER_CLIENT_SECRET on the running container.
FROM node:24-slim

WORKDIR /app
# Changes with each Intlayer release: the cached install is then redone
ADD https://registry.npmjs.org/-/package/intlayer/dist-tags /tmp/intlayer-dist-tags.json
RUN npm install --global bun

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .
# The access key is only known by the running container: this placeholder is
# replaced by its public id when the container starts.
RUN INTLAYER_CLIENT_ID=__INTLAYER_CLIENT_ID_32_CHARS___ npm run build

ENV NODE_ENV=production
ENV SITE_URL=https://remix-3.intlayer.org

# PORT changes it
EXPOSE 80
CMD ["node", "scripts/startContainer.ts"]
