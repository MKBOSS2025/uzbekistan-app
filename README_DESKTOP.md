# Triad — Desktop Conversion Kit (with style.css)
Built: 2025-09-24T17:22:40.634735Z

## Dev start
1) Client
```
cd client
npm i
npm run build   # or npm run dev
```
2) Server (SQLite)
```
cd server-desktop
cp .env.example .env
npm i
npx prisma generate
npx prisma migrate dev --name init
node seed.js
node index.js  # http://localhost:4777
```
3) Electron
```
cd electron
npm i
npm run dev
```
