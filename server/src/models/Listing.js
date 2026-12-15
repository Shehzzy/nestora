import mongoose from 'mongoose';
import { PURPOSES, TYPES, AREA_UNITS, STATUSES } from '../lib/listings.js';

const listingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true },
    description: { type: String, required: true, maxlength: 5000 },
    purpose: { type: String, enum: PURPOSES, required: true },
    type: { type: String, enum: TYPES, required: true },
    price: { type: Number, required: true, min: 0 }, // PKR; monthly rent for rentals
    areaValue: { type: Number, required: true, min: 0 },
    areaUnit: { type: String, enum: AREA_UNITS, default: 'marla' },
    areaSqft: { type: Number, index: true },
    bedrooms: { type: Number, default: 0, min: 0 },
    bathrooms: { type: Number, default: 0, min: 0 },
    city: { type: String, required: true, trim: true, index: true },
    locality: { type: String, required: true, trim: true, maxlength: 100 },
    address: { type: String, trim: true, maxlength: 200 },
    location: { lat: { type: Number, min: -90, max: 90 }, lng: { type: Number, min: -180, max: 180 } },
    images: { type: [String], validate: [(v) => v.length <= 12, 'Up to 12 images'] },
    features: [{ type: String, trim: true, maxlength: 40 }],
    yearBuilt: Number,
    furnished: { type: Boolean, default: false },
    agent: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: { type: String, enum: STATUSES, default: 'pending', index: true },
    rejectionReason: String,
    approvedAt: Date,
    featured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
  },
  { timestamps: true },
);
listingSchema.index({ status: 1, purpose: 1, city: 1, price: 1 });
listingSchema.index({ 'location.lat': 1, 'location.lng': 1 });

export const Listing = mongoose.model('Listing', listingSchema);
