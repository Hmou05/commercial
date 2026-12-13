# Use Node 20 (مهم جداً)
FROM node:22-alpine

WORKDIR /app

# انسخ ملفات dependencies فقط
COPY package.json package-lock.json* ./

# ثبّت dependencies
RUN npm install

# انسخ باقي المشروع
COPY . .

# ابني المشروع
RUN npm run build

EXPOSE 3000:3000

CMD ["npm", "start"]