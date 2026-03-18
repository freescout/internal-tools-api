FROM node:20-alpine

RUN corepack enable

WORKDIR /app

COPY package.json yarn.lock .yarnrc.yml ./
COPY .yarn ./.yarn

RUN yarn install --frozen-lockfile

COPY . .

RUN yarn build

EXPOSE ${PORT:-3000}

CMD ["node", "dist/server.js"]
