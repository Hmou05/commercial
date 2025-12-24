FROM node:24-alpine

WORKDIR /app

COPY package*.json .

RUN npm install
RUN pnpm install

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]