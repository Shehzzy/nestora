# Nestora

A property portal. Buyers search homes, plots and shops on a list or a map, save favourites and contact agents. Agents manage their listings, and admins approve each one before it goes live. Prices show the local way, e.g. PKR 1.25 Crore.

Built with MongoDB, Express, React and Node.js, plus Tailwind CSS, Leaflet (OpenStreetMap) and Zod.

## Run it

```bash
npm run install:all
cp server/.env.example server/.env   # add your MONGO_URI and JWT_SECRET
npm run seed
npm run dev                          # http://localhost:5173
```

## Demo logins

- Buyer: buyer@nestora.dev / Buyer@1234
- Agent: agent@nestora.dev / Agent@1234
- Admin: admin@nestora.dev / Admin@12345

All listings, agents and prices are demo data. Map © OpenStreetMap contributors.
