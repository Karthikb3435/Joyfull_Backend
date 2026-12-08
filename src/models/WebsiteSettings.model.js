const mongoose = require('mongoose');

const websiteSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'primary',
      unique: true,
    },
    companyName: {
      type: String,
      default: 'JOYFULL HITECH TRAVELS',
      trim: true,
    },
    tagline: {
      type: String,
      default: 'DREAM - PLAN - TRAVEL',
      trim: true,
    },
    phoneDisplay: {
      type: String,
      default: '+91 96763 17919',
      trim: true,
    },
    phoneTel: {
      type: String,
      default: '+919676317919',
      trim: true,
    },
    whatsappNumber: {
      type: String,
      default: '919676317919',
      trim: true,
    },
    email: {
      type: String,
      default: 'hitechtravelagency@yahoo.com',
      trim: true,
    },
    address: {
      type: String,
      default: 'Enquiries welcome across India',
      trim: true,
    },
    logoEmblemUrl: { type: String, default: '' },
    logoWordmarkUrl: { type: String, default: '' },
    heroEyebrow: {
      type: String,
      default: 'Explore • Experience • Create Memories',
    },
    heroHeadingLine1: { type: String, default: 'Your Journey.' },
    heroHeadingLine2: { type: String, default: 'Your Story.' },
    heroHeadingHighlight: { type: String, default: 'Our Expertise.' },
    heroDescription: {
      type: String,
      default:
        'Discover extraordinary destinations with thoughtfully planned holidays, convenient flight bookings, and comfortable stays. Let JOYFULL HITECH TRAVELS help you plan your next journey.',
    },
    aboutSection: {
      eyebrow: { type: String, default: 'About Us' },
      heading: { type: String, default: 'Travel Planning Made More Personal' },
      description: {
        type: String,
        default:
          'At JOYFULL HITECH TRAVELS, we help travellers explore domestic and international destinations, enquire about flights, and find hotel options for their journeys. Whether you are planning a family holiday, a romantic escape, or a group trip, connect with us to discuss your travel requirements.',
      },
      mission: {
        type: String,
        default:
          'To craft seamless, transparent, and memorable journeys tailored around each traveller’s comfort, budget, and dreams.',
      },
      vision: {
        type: String,
        default:
          'To be India’s most trusted travel partner for domestic holidays, international escapes, corporate travel, and sacred pilgrimages.',
      },
      imageUrl: { type: String, default: '' },
    },
    whyChooseUs: [
      {
        title: { type: String, required: true },
        description: { type: String, required: true },
        icon: { type: String, default: 'ShieldCheck' },
      },
    ],
    services: [
      {
        title: { type: String, required: true },
        description: { type: String, required: true },
        icon: { type: String, default: 'Compass' },
      },
    ],
    howWeWork: [
      {
        step: { type: String, required: true },
        title: { type: String, required: true },
        description: { type: String, required: true },
      },
    ],
    footerAbout: {
      type: String,
      default: 'Curated domestic & international holidays, flights, hotels, and pilgrimage tours.',
    },
    socialLinks: {
      instagram: { type: String, default: '' },
      facebook: { type: String, default: '' },
      youtube: { type: String, default: '' },
      linkedin: { type: String, default: '' },
    },
    taxRatePercent: {
      type: Number,
      default: 5,
      min: 0,
      max: 30,
    },
    currency: {
      type: String,
      default: 'INR',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('WebsiteSettings', websiteSettingsSchema);
