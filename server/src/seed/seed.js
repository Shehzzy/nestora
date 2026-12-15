/**
 * Seeds demo users, listings and enquiries. Run: npm run seed
 * WARNING: clears existing Nestora data. All people, agencies and listings are fictional.
 */
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Listing } from '../models/Listing.js';
import { Enquiry } from '../models/Enquiry.js';
import { areaToSqft, slugify } from '../lib/listings.js';

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=70`;
const HOUSE = ['photo-1600596542815-ffad4c1539a9', 'photo-1600585154340-be6161a56a0c', 'photo-1568605114967-8130f3a36994', 'photo-1570129477492-45c003edd2be', 'photo-1564013799919-ab600027ffc6', 'photo-1580587771525-78b9dba3b914', 'photo-1512917774080-9991f1c4c750'].map(img);
const INTERIOR = ['photo-1600607687939-ce8a6c25118c', 'photo-1600566753190-17f0baa2a6c3', 'photo-1502672260266-1c1ef2d93688', 'photo-1522708323590-d24dbb6b0267', 'photo-1560448204-e02f11c3d0e2', 'photo-1493809842364-78817add7ffb'].map(img);
const APARTMENT = ['photo-1545324418-cc1a3fa10c00', 'photo-1460317442991-0ec209397118'].map(img);
const PLOT = [img('photo-1500382017468-9049fed747ef')];
const OFFICE = [img('photo-1486406146926-c627a92ad1ab'), img('photo-1497366216548-37526070297c')];

const rot = (arr, n, k = 3) => Array.from({ length: Math.min(k, arr.length) }, (_, i) => arr[(n + i) % arr.length]);
const at = (lat, lng, i) => ({ lat: +(lat + ((i * 37) % 11 - 5) * 0.0021).toFixed(5), lng: +(lng + ((i * 53) % 13 - 6) * 0.0019).toFixed(5) });

// [title, purpose, type, price, areaValue, unit, beds, baths, city, locality, [lat,lng], features, status, featured]
const rows = [
  ['Modern 1 Kanal House with Basement in DHA Phase 6', 'sale', 'house', 125_000_000, 1, 'kanal', 5, 6, 'Lahore', 'DHA Phase 6', [31.4705, 74.4580], ['Basement', 'Servant quarter', 'Solar panels', 'Double kitchen', 'Lawn'], 'approved', true],
  ['10 Marla Brand New House near Park, Bahria Town', 'sale', 'house', 38_500_000, 10, 'marla', 4, 5, 'Lahore', 'Bahria Town, Sector C', [31.3695, 74.1830], ['Park facing', 'Gas available', 'Tiled flooring'], 'approved', false],
  ['Furnished 2 Bed Apartment in Gulberg III', 'rent', 'apartment', 185_000, 1450, 'sqft', 2, 2, 'Lahore', 'Gulberg III', [31.5150, 74.3500], ['Furnished', 'Lift', 'Backup generator', 'Gym', 'Secure parking'], 'approved', true],
  ['5 Marla House for Rent in Johar Town', 'rent', 'house', 75_000, 5, 'marla', 3, 3, 'Lahore', 'Johar Town, Block R', [31.4690, 74.2720], ['Near market', 'Separate meters'], 'approved', false],
  ['1 Kanal Residential Plot, Corner, Lake City', 'sale', 'plot', 52_000_000, 1, 'kanal', 0, 0, 'Lahore', 'Lake City, Sector M-3', [31.3720, 74.2420], ['Corner', 'Possession', 'Boulevard nearby'], 'approved', false],
  ['Upper Portion with Terrace, Model Town', 'rent', 'portion', 95_000, 1, 'kanal', 3, 3, 'Lahore', 'Model Town, Block K', [31.4840, 74.3230], ['Terrace', 'Separate entrance'], 'approved', false],
  ['Sea-View 3 Bed Apartment, Clifton Block 2', 'sale', 'apartment', 68_000_000, 2400, 'sqft', 3, 4, 'Karachi', 'Clifton Block 2', [24.8160, 67.0300], ['Sea view', 'Lift', 'Swimming pool', '24/7 security'], 'approved', true],
  ['500 Sq Yd Bungalow in DHA Phase 8', 'sale', 'house', 165_000_000, 500, 'sqyd', 5, 6, 'Karachi', 'DHA Phase 8', [24.7880, 67.0750], ['Basement', 'Home theatre', 'Lawn', 'Solar panels'], 'approved', false],
  ['2 Bed Apartment for Rent, Gulshan-e-Iqbal Block 13', 'rent', 'apartment', 65_000, 1100, 'sqft', 2, 2, 'Karachi', 'Gulshan-e-Iqbal, Block 13-D', [24.9180, 67.0970], ['Lift', 'Near university road'], 'approved', false],
  ['Ground Floor Office Space, Shahrah-e-Faisal', 'rent', 'commercial', 450_000, 3200, 'sqft', 0, 2, 'Karachi', 'Shahrah-e-Faisal', [24.8640, 67.0750], ['Main road', 'Generator backup', 'Parking'], 'approved', false],
  ['240 Sq Yd House in Bahria Town Karachi, Precinct 10', 'sale', 'house', 29_500_000, 240, 'sqyd', 4, 4, 'Karachi', 'Bahria Town, Precinct 10', [25.0080, 67.3070], ['Gated community', 'Near mosque'], 'sold', false],
  ['Elegant 1 Kanal House in F-7/2', 'sale', 'house', 320_000_000, 1, 'kanal', 6, 7, 'Islamabad', 'F-7/2', [33.7220, 73.0560], ['Margalla view', 'Servant quarter', 'Lawn', 'Study'], 'approved', true],
  ['3 Bed Apartment in E-11, Fully Furnished', 'rent', 'apartment', 210_000, 1800, 'sqft', 3, 3, 'Islamabad', 'E-11/4', [33.6980, 72.9780], ['Furnished', 'Lift', 'Gym', 'Covered parking'], 'approved', false],
  ['8 Marla Plot in B-17, Block E', 'sale', 'plot', 9_800_000, 8, 'marla', 0, 0, 'Islamabad', 'B-17, Block E', [33.6800, 72.8380], ['Possession', 'Near commercial'], 'approved', false],
  ['10 Marla Double Unit House, G-13', 'sale', 'house', 72_000_000, 10, 'marla', 6, 6, 'Islamabad', 'G-13/1', [33.6520, 72.9640], ['Double unit', 'Separate gas meters'], 'approved', false],
  ['Shop for Rent in Blue Area', 'rent', 'commercial', 300_000, 900, 'sqft', 0, 1, 'Islamabad', 'Blue Area', [33.7100, 73.0600], ['Main boulevard', 'Ground floor'], 'rented', false],
  ['7 Marla House in Bahria Town Phase 8', 'sale', 'house', 24_000_000, 7, 'marla', 3, 4, 'Islamabad', 'Bahria Town Phase 8', [33.4950, 73.0900], ['Near park', 'New construction'], 'pending', false],
  ['Studio Apartment near Lahore University', 'rent', 'apartment', 40_000, 450, 'sqft', 1, 1, 'Lahore', 'Canal View', [31.4850, 74.2950], ['Furnished', 'Utilities included'], 'pending', false],
  ['Cheap Plot Urgent Sale', 'sale', 'plot', 1_000_000, 5, 'marla', 0, 0, 'Karachi', 'Scheme 33', [24.9600, 67.1500], [], 'rejected', false],
];

async function seed() {
  await connectDB();
  await Promise.all([User.deleteMany({}), Listing.deleteMany({}), Enquiry.deleteMany({})]);

  const [admin, agent, agent2, buyer] = await User.create([
    { name: 'Nestora Admin', email: 'admin@nestora.dev', password: 'Admin@12345', role: 'admin' },
    { name: 'Omer Farooq', email: 'agent@nestora.dev', password: 'Agent@1234', role: 'agent', phone: '+92 300 1234567', agency: 'Cornerstone Realty (demo)' },
    { name: 'Rabia Anwar', email: 'rabia@nestora.dev', password: 'Agent@1234', role: 'agent', phone: '+92 321 7654321', agency: 'Seaside Estates (demo)' },
    { name: 'Hassan Javed', email: 'buyer@nestora.dev', password: 'Buyer@1234', role: 'buyer', phone: '+92 333 1112222' },
  ]);

  const now = Date.now();
  const docs = rows.map(([title, purpose, type, price, areaValue, areaUnit, bedrooms, bathrooms, city, locality, [lat, lng], features, status, featured], i) => {
    const pics = type === 'plot' ? PLOT : type === 'commercial' ? OFFICE : type === 'apartment' ? [...rot(APARTMENT, i, 1), ...rot(INTERIOR, i, 3)] : [...rot(HOUSE, i, 2), ...rot(INTERIOR, i + 2, 3)];
    const created = new Date(now - (rows.length - i) * 2.3 * 86_400_000);
    return {
      title,
      slug: slugify(title),
      purpose, type, price, areaValue, areaUnit, areaSqft: areaToSqft(areaValue, areaUnit), bedrooms, bathrooms, city, locality,
      location: at(lat, lng, i),
      images: pics,
      features,
      furnished: features.includes('Furnished'),
      yearBuilt: type === 'plot' ? undefined : 2012 + (i % 13),
      description: `${title}. Located in ${locality}, ${city}, this ${type === 'portion' ? 'upper portion' : type} offers ${type === 'plot' || type === 'commercial' ? `${areaValue} ${areaUnit} of usable space` : `${bedrooms} bedrooms and ${bathrooms} bathrooms across ${areaValue} ${areaUnit}`}. ${features.length ? `Highlights include ${features.join(', ').toLowerCase()}.` : ''} Schools, markets and main roads are within a short drive. Contact the agent to arrange a viewing.\n\nThis is a demo listing created for a portfolio project.`,
      agent: city === 'Karachi' ? agent2._id : agent._id,
      status,
      rejectionReason: status === 'rejected' ? 'Please add real photos of the plot and the exact block / plot number.' : undefined,
      approvedAt: ['approved', 'sold', 'rented'].includes(status) ? new Date(created.getTime() + 86_400_000) : undefined,
      featured,
      views: status === 'pending' || status === 'rejected' ? 0 : 40 + ((i * 97) % 400),
      createdAt: created,
      updatedAt: created,
    };
  });
  const listings = await Listing.insertMany(docs);

  buyer.favorites = [listings[0]._id, listings[2]._id, listings[11]._id];
  await buyer.save();

  const enquiries = [
    { l: listings[0], name: buyer.name, email: buyer.email, phone: buyer.phone, user: buyer._id, message: 'Is the price negotiable? I would like to visit this weekend if possible.', status: 'new' },
    { l: listings[2], name: buyer.name, email: buyer.email, phone: buyer.phone, user: buyer._id, message: 'Are utilities included in the rent? Looking for a 1-year lease from next month.', status: 'contacted' },
    { l: listings[1], name: 'Fatima Zahid', email: 'fatima@example.com', phone: '+92 345 0001111', message: 'Please share more photos of the kitchen and the exact location.', status: 'new' },
    { l: listings[6], name: 'Saad Mirza', email: 'saad@example.com', message: 'What is the monthly maintenance charge for this building?', status: 'new' },
    { l: listings[11], name: 'Ayesha Tariq', email: 'ayesha@example.com', phone: '+92 300 9998888', message: 'Interested. Is a bank loan possible on this property?', status: 'closed' },
  ];
  await Enquiry.insertMany(enquiries.map(({ l, ...e }, i) => ({ ...e, listing: l._id, agent: l.agent, createdAt: new Date(now - i * 9 * 3_600_000) })));

  console.log(`✔ Seeded ${listings.length} listings, ${enquiries.length} enquiries`);
  console.log('  Admin: admin@nestora.dev / Admin@12345');
  console.log('  Agent: agent@nestora.dev / Agent@1234');
  console.log('  Buyer: buyer@nestora.dev / Buyer@1234');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error('✖ Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});
