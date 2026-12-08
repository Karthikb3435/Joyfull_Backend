const { connectDatabase, disconnectDatabase } = require('../config/db');
const logger = require('../config/logger');
const Category = require('../models/Category.model');
const Destination = require('../models/Destination.model');
const Package = require('../models/Package.model');
const Banner = require('../models/Banner.model');
const FAQ = require('../models/FAQ.model');
const CMSPage = require('../models/CMSPage.model');
const WebsiteSettings = require('../models/WebsiteSettings.model');

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  d.setHours(0, 0, 0, 0);
  return d;
}

const CATEGORIES = [
  { name: 'Domestic Tours', slug: 'domestic-tours', type: 'package', icon: 'Mountain', displayOrder: 1, description: 'Curated holidays across India.' },
  { name: 'International Tours', slug: 'international-tours', type: 'package', icon: 'Globe', displayOrder: 2, description: 'Global escapes with seamless planning.' },
  { name: 'Family Packages', slug: 'family-packages', type: 'package', icon: 'Users', displayOrder: 3, description: 'Memorable trips for the entire family.' },
  { name: 'Honeymoon Packages', slug: 'honeymoon-packages', type: 'package', icon: 'Heart', displayOrder: 4, description: 'Romantic getaways tailored for couples.' },
  { name: 'Adventure Tours', slug: 'adventure-tours', type: 'package', icon: 'Compass', displayOrder: 5, description: 'Scenic treks, water sports, and expeditions.' },
  { name: 'Group Tours', slug: 'group-tours', type: 'package', icon: 'UsersRound', displayOrder: 6, description: 'Guided group departures with fixed dates.' },
  { name: 'Weekend Getaways', slug: 'weekend-getaways', type: 'package', icon: 'Sun', displayOrder: 7, description: 'Short rejuvenating breaks close to home.' },
  { name: 'Customized Tours', slug: 'customized-tours', type: 'package', icon: 'Sparkles', displayOrder: 8, description: 'Flexible itineraries built around your dates.' },
  { name: 'Religious & Pilgrimage Tours', slug: 'religious-pilgrimage-tours', type: 'package', icon: 'Moon', displayOrder: 9, description: 'Haj & Umrah and sacred spiritual journeys.' },
];

const DESTINATIONS = [
  {
    name: 'Kashmir',
    slug: 'kashmir',
    country: 'India',
    state: 'Jammu & Kashmir',
    city: 'Srinagar',
    category: 'Domestic',
    isDomestic: true,
    summary: 'Mountain lakes and breathtaking scenery.',
    description:
      'Known as Paradise on Earth, Kashmir captivates visitors with tranquil Dal Lake shikara rides, snow-draped Gulmarg slopes, lush Pahalgam valleys, and historic Mughal gardens.',
    coverImage: { url: '/images/destinations/kashmir.jpg', alt: 'Kashmir mountain lake and green meadows' },
    gallery: [{ url: '/images/destinations/kashmir.jpg', alt: 'Srinagar & Gulmarg views' }],
    attractions: ['Dal Lake & Shikara Ride', 'Gulmarg Gondola', 'Pahalgam Betaab Valley', 'Sonamarg Glacier', 'Mughal Gardens'],
    bestTimeToVisit: 'March to October (Spring/Summer) & December to February (Snow)',
    travelInfo: { currency: 'INR', language: 'Kashmiri, Hindi, English', idealDuration: '5 - 7 Days', visaInfo: 'Domestic destination — valid govt ID required' },
    isFeatured: true,
  },
  {
    name: 'Kerala',
    slug: 'kerala',
    country: 'India',
    state: 'Kerala',
    city: 'Munnar & Alleppey',
    category: 'Domestic',
    isDomestic: true,
    summary: 'Backwaters, beaches and natural beauty.',
    description:
      'God’s Own Country blends misty tea plantations in Munnar, serene houseboat cruises through Alleppey backwaters, wildlife sanctuaries in Thekkady, and golden coastal sunsets.',
    coverImage: { url: '/images/destinations/kerala.jpg', alt: 'Kerala backwaters and palm trees' },
    gallery: [{ url: '/images/destinations/kerala.jpg', alt: 'Alleppey backwaters' }],
    attractions: ['Alleppey Houseboats', 'Munnar Tea Estates', 'Thekkady Periyar Wildlife', 'Kovalam Beach', 'Fort Kochi'],
    bestTimeToVisit: 'September to March',
    travelInfo: { currency: 'INR', language: 'Malayalam, English, Hindi', idealDuration: '5 - 6 Days', visaInfo: 'Domestic destination' },
    isFeatured: true,
  },
  {
    name: 'Goa',
    slug: 'goa',
    country: 'India',
    state: 'Goa',
    city: 'Panaji',
    category: 'Domestic',
    isDomestic: true,
    summary: 'Sun, sand and unforgettable coastal experiences.',
    description:
      'India’s favourite coastal retreat offers golden beaches, Portuguese heritage architecture, vibrant waterfront dining, Dudhsagar waterfalls, and relaxing luxury resorts.',
    coverImage: { url: '/images/destinations/goa.jpg', alt: 'Goa palm-lined coastline at sunset' },
    gallery: [{ url: '/images/destinations/goa.jpg', alt: 'Goa beach escape' }],
    attractions: ['Baga & Calangute Beaches', 'Old Goa Churches', 'Chapora Fort', 'Dudhsagar Falls', 'South Goa Quiet Coves'],
    bestTimeToVisit: 'November to February',
    travelInfo: { currency: 'INR', language: 'Konkani, English, Hindi', idealDuration: '3 - 5 Days', visaInfo: 'Domestic destination' },
    isFeatured: true,
  },
  {
    name: 'Dubai',
    slug: 'dubai',
    country: 'United Arab Emirates',
    state: 'Dubai',
    city: 'Dubai',
    category: 'International',
    isDomestic: false,
    summary: 'Iconic architecture and exciting city escapes.',
    description:
      'A dazzling fusion of futuristic skyscrapers, luxury shopping festivals, thrilling desert safaris, Dhow dinner cruises, and family theme parks.',
    coverImage: { url: '/images/destinations/dubai.jpg', alt: 'Dubai skyline with iconic towers at dusk' },
    gallery: [{ url: '/images/destinations/dubai.jpg', alt: 'Dubai Marina & Burj Khalifa' }],
    attractions: ['Burj Khalifa At The Top', 'Desert Safari & BBQ Dinner', 'Dubai Marina Dhow Cruise', 'Museum of the Future', 'Palm Jumeirah'],
    bestTimeToVisit: 'November to March',
    travelInfo: { currency: 'AED', language: 'Arabic, English', idealDuration: '4 - 6 Days', visaInfo: 'UAE tourist visa assistance provided' },
    isFeatured: true,
  },
  {
    name: 'Bali',
    slug: 'bali',
    country: 'Indonesia',
    state: 'Bali',
    city: 'Ubud & Seminyak',
    category: 'International',
    isDomestic: false,
    summary: 'Tropical landscapes and cultural experiences.',
    description:
      'The Island of the Gods invites travellers with emerald rice terraces in Ubud, dramatic cliffside temples, private pool villas, and pristine beaches in Nusa Penida.',
    coverImage: { url: '/images/destinations/bali.jpg', alt: 'Bali tropical temple and ocean view' },
    gallery: [{ url: '/images/destinations/bali.jpg', alt: 'Bali rice terraces' }],
    attractions: ['Ubud Tegallalang Rice Terraces', 'Uluwatu Temple', 'Nusa Penida Island Tour', 'Tanah Lot Sunset', 'Seminyak Beach Clubs'],
    bestTimeToVisit: 'April to October',
    travelInfo: { currency: 'IDR', language: 'Indonesian, English', idealDuration: '5 - 7 Days', visaInfo: 'Visa on arrival / e-VOA available for Indian travellers' },
    isFeatured: true,
  },
  {
    name: 'Singapore',
    slug: 'singapore',
    country: 'Singapore',
    state: 'Singapore',
    city: 'Singapore',
    category: 'International',
    isDomestic: false,
    summary: 'Modern city attractions and waterfront views.',
    description:
      'A world-class island city-state celebrated for Gardens by the Bay, Marina Bay Sands, Sentosa Island adventures, Night Safari, and family-friendly attractions.',
    coverImage: { url: '/images/destinations/singapore.jpg', alt: 'Singapore Marina Bay skyline' },
    gallery: [{ url: '/images/destinations/singapore.jpg', alt: 'Gardens by the Bay' }],
    attractions: ['Marina Bay Sands SkyPark', 'Gardens by the Bay', 'Universal Studios Sentosa', 'Singapore Night Safari', 'Jewel Changi'],
    bestTimeToVisit: 'Year-round (February to April driest)',
    travelInfo: { currency: 'SGD', language: 'English, Mandarin, Malay, Tamil', idealDuration: '4 - 5 Days', visaInfo: 'Singapore e-Visa assistance available' },
    isFeatured: true,
  },
  {
    name: 'Malaysia',
    slug: 'malaysia',
    country: 'Malaysia',
    state: 'Kuala Lumpur',
    city: 'Kuala Lumpur & Langkawi',
    category: 'International',
    isDomestic: false,
    summary: 'Iconic skylines, rainforests and island getaways.',
    description:
      'Experience the towering Petronas Twin Towers, Batu Caves, cool highlands of Genting, and turquoise island shores of Langkawi.',
    coverImage: { url: '/images/destinations/malaysia.jpg', alt: 'Kuala Lumpur Petronas Towers' },
    gallery: [{ url: '/images/destinations/malaysia.jpg', alt: 'Malaysia skyline' }],
    attractions: ['Petronas Twin Towers', 'Batu Caves', 'Genting Highlands', 'Langkawi SkyCab', 'Putrajaya'],
    bestTimeToVisit: 'December to April',
    travelInfo: { currency: 'MYR', language: 'Malay, English', idealDuration: '4 - 6 Days', visaInfo: 'Check latest Malaysia entry pass / MDAC requirements' },
    isFeatured: true,
  },
  {
    name: 'Maldives',
    slug: 'maldives',
    country: 'Maldives',
    state: 'Male Atoll',
    city: 'Male',
    category: 'International',
    isDomestic: false,
    summary: 'Turquoise lagoons and overwater villas.',
    description:
      'An idyllic Indian Ocean archipelago renowned for private overwater villas, vibrant coral reefs, sunset cruises, and ultra-serene island resorts.',
    coverImage: { url: '/images/destinations/maldives.jpg', alt: 'Overwater villas in a turquoise Maldives lagoon' },
    gallery: [{ url: '/images/destinations/maldives.jpg', alt: 'Maldives lagoon' }],
    attractions: ['Overwater Villa Stays', 'Snorkelling & Scuba Diving', 'Sunset Dolphin Cruise', 'Private Sandbank Dining'],
    bestTimeToVisit: 'November to April',
    travelInfo: { currency: 'MVR / USD', language: 'Dhivehi, English', idealDuration: '4 - 5 Days', visaInfo: 'Free Visa on Arrival for Indian citizens' },
    isFeatured: true,
  },
  {
    name: 'Thailand',
    slug: 'thailand',
    country: 'Thailand',
    state: 'Bangkok & Phuket',
    city: 'Bangkok & Phuket',
    category: 'International',
    isDomestic: false,
    summary: 'Island hopping, beaches and vibrant culture.',
    description:
      'From ornate Bangkok temples and river cruises to Krabi limestone cliffs and Phi Phi Island turquoise waters, Thailand delivers effortless tropical charm.',
    coverImage: { url: '/images/destinations/thailand.jpg', alt: 'Longtail boat on a Thai island coast' },
    gallery: [{ url: '/images/destinations/thailand.jpg', alt: 'Thailand islands' }],
    attractions: ['Phi Phi Islands', 'James Bond Island', 'Grand Palace Bangkok', 'Coral Island Pattaya', 'Krabi 4-Island Tour'],
    bestTimeToVisit: 'November to March',
    travelInfo: { currency: 'THB', language: 'Thai, English', idealDuration: '5 - 7 Days', visaInfo: 'Thailand visa assistance available' },
    isFeatured: true,
  },
  {
    name: 'Europe Tour',
    slug: 'europe-tour',
    country: 'Europe (Multi-Country)',
    state: 'Switzerland, France & Italy',
    city: 'Paris & Zurich',
    category: 'International',
    isDomestic: false,
    summary: 'Classic cities, landmarks and scenic routes.',
    description:
      'Journey through iconic European capitals, Swiss alpine peaks like Mt. Titlis and Jungfraujoch, romantic Paris boulevards, and timeless Italian heritage.',
    coverImage: { url: '/images/destinations/international.jpg', alt: 'European landmarks and scenic skyline' },
    gallery: [{ url: '/images/destinations/hero.jpg', alt: 'Santorini & European coastlines' }],
    attractions: ['Eiffel Tower Paris', 'Swiss Alps Mt. Titlis', 'Venice Gondola Ride', 'Rome Colosseum', 'Amsterdam Canals'],
    bestTimeToVisit: 'May to September',
    travelInfo: { currency: 'EUR / CHF', language: 'Multiple European languages, English', idealDuration: '8 - 12 Days', visaInfo: 'Schengen tourist visa assistance provided' },
    isFeatured: true,
  },
  {
    name: 'Makkah & Madinah',
    slug: 'makkah-madinah',
    country: 'Saudi Arabia',
    state: 'Makkah & Madinah',
    city: 'Makkah',
    category: 'Pilgrimage',
    isDomestic: false,
    summary: 'Sacred Haj & Umrah journeys planned with care.',
    description:
      'Dedicated Haj & Umrah travel assistance covering visa processing, flights, comfortable stays near Haram, ground transfers, and guided Ziyarat.',
    coverImage: { url: '/images/destinations/haj.jpg', alt: 'Masjid al-Haram in Makkah at sunset' },
    gallery: [{ url: '/images/destinations/haj.jpg', alt: 'Makkah Masjid al-Haram' }],
    attractions: ['Masjid al-Haram (Makkah)', 'Al-Masjid an-Nabawi (Madinah)', 'Guided Ziyarat Tours'],
    bestTimeToVisit: 'Year-round Umrah departures & seasonal Haj',
    travelInfo: { currency: 'SAR', language: 'Arabic, Urdu, Hindi, English', idealDuration: '10 - 15 Days', visaInfo: 'Umrah / Haj visa documentation support' },
    isFeatured: false,
  },
];

async function buildPackages(destMap) {
  return [
    {
      title: 'Kashmir Paradise Valley Escape',
      slug: 'kashmir-paradise-valley-escape',
      packageCode: 'JHT-KSH-01',
      destination: destMap.kashmir._id,
      category: 'Domestic Tours',
      summary: '5 Nights / 6 Days covering Srinagar Houseboat, Gulmarg, Pahalgam & Sonamarg.',
      description:
        'Experience Srinagar’s serene Dal Lake on a traditional Shikara, stay in a handcrafted houseboat, ride the Gulmarg Gondola, and unwind in the pine valleys of Pahalgam.',
      coverImage: { url: '/images/destinations/kashmir.jpg', alt: 'Kashmir scenic lake' },
      gallery: [
        { url: '/images/destinations/kashmir.jpg', alt: 'Kashmir valley' },
        { url: '/images/destinations/domestic.jpg', alt: 'Mountain vista' },
      ],
      durationDays: 6,
      durationNights: 5,
      price: 28999,
      discountedPrice: 24999,
      pricingType: 'per_person',
      childPricePercent: 70,
      itinerary: [
        { dayNumber: 1, title: 'Arrival in Srinagar & Shikara Ride', description: 'Meet & greet at Srinagar airport, transfer to deluxe houseboat, and sunset Shikara ride on Dal Lake.', meals: 'Dinner', stay: 'Deluxe Houseboat, Srinagar' },
        { dayNumber: 2, title: 'Srinagar to Sonamarg Excursion', description: 'Day trip to the Meadow of Gold, Thajiwas Glacier pony ride options, and return to Srinagar.', meals: 'Breakfast & Dinner', stay: '4-Star Hotel, Srinagar' },
        { dayNumber: 3, title: 'Srinagar to Gulmarg', description: 'Scenic drive to Gulmarg with optional Gondola Cable Car up to Apharwat Peak.', meals: 'Breakfast & Dinner', stay: 'Resort, Gulmarg' },
        { dayNumber: 4, title: 'Gulmarg to Pahalgam', description: 'Drive past saffron fields and Avantipura ruins to picturesque Pahalgam.', meals: 'Breakfast & Dinner', stay: 'Riverside Resort, Pahalgam' },
        { dayNumber: 5, title: 'Pahalgam Sightseeing & Return to Srinagar', description: 'Visit Betaab Valley and Aru Valley before returning to Srinagar for Mughal Gardens.', meals: 'Breakfast & Dinner', stay: '4-Star Hotel, Srinagar' },
        { dayNumber: 6, title: 'Departure from Srinagar', description: 'After breakfast, private transfer to Srinagar airport for your return flight.', meals: 'Breakfast', stay: 'Departure' },
      ],
      inclusions: ['5 Nights Accommodation (Hotel + Houseboat)', 'Daily Breakfast & Dinner', 'Private AC Cab for All Transfers & Sightseeing', '1-Hour Dal Lake Shikara Ride', 'All Toll, Parking & Driver Allowances'],
      exclusions: ['Airfare / Train Tickets', 'Gulmarg Gondola & Pony Rides', 'Personal Expenses & Lunch'],
      hotels: [
        { name: 'Chinar Heritage Houseboat', city: 'Srinagar', rating: 4, roomType: 'Deluxe Suite', nights: 1 },
        { name: 'Pine Spring Resort', city: 'Pahalgam', rating: 4, roomType: 'Valley View Room', nights: 1 },
      ],
      transportation: 'Private Innova / Sedan with experienced mountain chauffeur',
      availableDates: [
        { date: futureDate(14), totalSlots: 20, bookedSlots: 4 },
        { date: futureDate(30), totalSlots: 20, bookedSlots: 2 },
        { date: futureDate(45), totalSlots: 20, bookedSlots: 0 },
      ],
      capacity: 20,
      isFeatured: true,
      isActive: true,
    },
    {
      title: 'Goa Family Holiday Package',
      slug: 'goa-family-holiday-package',
      packageCode: 'JHT-GOA-02',
      destination: destMap.goa._id,
      category: 'Family Packages',
      summary: '3 Nights / 4 Days beachside resort stay with North & South Goa sightseeing.',
      description:
        'Relax along palm-fringed shores with comfortable family resort accommodation, curated North & South Goa heritage tours, and flexible leisure time.',
      coverImage: { url: '/images/destinations/goa.jpg', alt: 'Goa beach holiday' },
      gallery: [
        { url: '/images/destinations/goa.jpg', alt: 'Goa coastline' },
        { url: '/images/destinations/family.jpg', alt: 'Family holiday' },
      ],
      durationDays: 4,
      durationNights: 3,
      price: 16500,
      discountedPrice: 13999,
      pricingType: 'per_person',
      itinerary: [
        { dayNumber: 1, title: 'Arrival in Goa & Resort Check-in', description: 'Airport/railway pickup and leisure evening by the beach.', meals: 'Dinner', stay: 'Beachside Resort, North Goa' },
        { dayNumber: 2, title: 'North Goa Heritage & Beaches', description: 'Visit Fort Aguada, Sinquerim, Calangute, Baga, and Anjuna.', meals: 'Breakfast', stay: 'Beachside Resort, North Goa' },
        { dayNumber: 3, title: 'Old Goa & Sunset River Cruise', description: 'Basilica of Bom Jesus, Dona Paula, and optional Mandovi River cruise.', meals: 'Breakfast & Dinner', stay: 'Beachside Resort, North Goa' },
        { dayNumber: 4, title: 'Departure', description: 'Check out after breakfast and transfer to airport/station.', meals: 'Breakfast', stay: 'Departure' },
      ],
      inclusions: ['3 Nights Resort Stay', 'Daily Breakfast', 'Airport / Station Pickup & Drop', 'North & South Goa AC Sightseeing'],
      exclusions: ['Flights / Trains', 'Water Sports Activities', 'Personal Expenses'],
      hotels: [{ name: 'Palm Breeze Coastal Resort', city: 'North Goa', rating: 4, roomType: 'Family Deluxe', nights: 3 }],
      transportation: 'Private AC SUV/Sedan',
      availableDates: [
        { date: futureDate(10), totalSlots: 24, bookedSlots: 6 },
        { date: futureDate(25), totalSlots: 24, bookedSlots: 0 },
      ],
      capacity: 15,
      isFeatured: true,
      isActive: true,
    },
    {
      title: 'Kerala Backwaters & Hills Retreat',
      slug: 'kerala-backwaters-hills-retreat',
      packageCode: 'JHT-KER-03',
      destination: destMap.kerala._id,
      category: 'Weekend Getaways',
      summary: '4 Nights / 5 Days across Munnar tea gardens, Thekkady & Alleppey houseboat.',
      description:
        'A rejuvenating South Indian escape combining cool mountain mists in Munnar, spice plantations in Thekkady, and an overnight private houseboat cruise.',
      coverImage: { url: '/images/destinations/kerala.jpg', alt: 'Kerala backwaters' },
      gallery: [{ url: '/images/destinations/kerala.jpg', alt: 'Alleppey boat' }],
      durationDays: 5,
      durationNights: 4,
      price: 22999,
      discountedPrice: 19999,
      pricingType: 'per_person',
      itinerary: [
        { dayNumber: 1, title: 'Kochi to Munnar', description: 'Scenic drive past Cheeyappara waterfalls to Munnar.', meals: 'Breakfast', stay: 'Hill Resort, Munnar' },
        { dayNumber: 2, title: 'Munnar Sightseeing', description: 'Tea Museum, Mattupetty Dam, and Echo Point.', meals: 'Breakfast', stay: 'Hill Resort, Munnar' },
        { dayNumber: 3, title: 'Munnar to Thekkady', description: 'Spice plantation walk and Periyar Lake boating.', meals: 'Breakfast', stay: 'Jungle Lodge, Thekkady' },
        { dayNumber: 4, title: 'Alleppey Houseboat Cruise', description: 'Overnight cruise through serene backwaters with fresh Kerala meals.', meals: 'All Meals', stay: 'Private Houseboat, Alleppey' },
        { dayNumber: 5, title: 'Kochi Departure', description: 'Transfer to Kochi airport/railway station.', meals: 'Breakfast', stay: 'Departure' },
      ],
      inclusions: ['4 Nights Accommodation', 'Daily Breakfast + Houseboat Meals', 'Private AC Cab'],
      exclusions: ['Airfare', 'Boating Entry Tickets'],
      hotels: [{ name: 'Tea Valley Resort', city: 'Munnar', rating: 4, roomType: 'Mountain View', nights: 2 }],
      transportation: 'Private AC Sedan',
      availableDates: [{ date: futureDate(12), totalSlots: 16, bookedSlots: 2 }],
      capacity: 16,
      isFeatured: false,
      isActive: true,
    },
    {
      title: 'Dubai Skyline & Desert Luxury Tour',
      slug: 'dubai-skyline-desert-luxury-tour',
      packageCode: 'JHT-DXB-04',
      destination: destMap.dubai._id,
      category: 'International Tours',
      summary: '4 Nights / 5 Days featuring Burj Khalifa, Desert Safari, Dhow Cruise & City Tour.',
      description:
        'Discover Dubai’s world-famous skyline, thrill across golden dunes on a 4x4 Desert Safari with Tanoura show, and dine aboard a Marina Dhow Cruise.',
      coverImage: { url: '/images/destinations/dubai.jpg', alt: 'Dubai skyline' },
      gallery: [{ url: '/images/destinations/dubai.jpg', alt: 'Dubai dusk' }],
      durationDays: 5,
      durationNights: 4,
      price: 49500,
      discountedPrice: 44999,
      pricingType: 'per_person',
      itinerary: [
        { dayNumber: 1, title: 'Arrive Dubai & Marina Dhow Cruise', description: 'Airport pickup, hotel check-in, and evening dinner cruise.', meals: 'Dinner', stay: '4-Star Downtown Hotel, Dubai' },
        { dayNumber: 2, title: 'Dubai City Tour & Burj Khalifa 124th Floor', description: 'Half-day city tour, Dubai Mall fountains, and Burj Khalifa entry.', meals: 'Breakfast', stay: '4-Star Downtown Hotel, Dubai' },
        { dayNumber: 3, title: 'Desert Safari with BBQ Dinner', description: 'Afternoon dune bashing, camel rides, and live entertainment.', meals: 'Breakfast & BBQ Dinner', stay: '4-Star Downtown Hotel, Dubai' },
        { dayNumber: 4, title: 'Abu Dhabi Grand Mosque / Leisure Day', description: 'Optional Abu Dhabi city tour or shopping at leisure.', meals: 'Breakfast', stay: '4-Star Downtown Hotel, Dubai' },
        { dayNumber: 5, title: 'Departure', description: 'Private transfer to Dubai International Airport.', meals: 'Breakfast', stay: 'Departure' },
      ],
      inclusions: ['4 Nights 4-Star Hotel', 'Daily Breakfast', 'Burj Khalifa Tickets', 'Desert Safari & Marina Dhow Cruise', 'Return Airport Transfers'],
      exclusions: ['International Flights', 'UAE Visa & Tourism Dirham Fee'],
      hotels: [{ name: 'Royal Continental Dubai', city: 'Dubai', rating: 4, roomType: 'Executive Room', nights: 4 }],
      transportation: 'SIC / Private AC Coach Transfers',
      availableDates: [
        { date: futureDate(18), totalSlots: 20, bookedSlots: 5 },
        { date: futureDate(35), totalSlots: 20, bookedSlots: 0 },
      ],
      capacity: 20,
      isFeatured: true,
      isActive: true,
    },
    {
      title: 'Maldives Romantic Overwater Honeymoon',
      slug: 'maldives-romantic-overwater-honeymoon',
      packageCode: 'JHT-MLE-05',
      destination: destMap.maldives._id,
      category: 'Honeymoon Packages',
      summary: '4 Nights / 5 Days private island resort with speedboat transfers & romantic dining.',
      description:
        'Celebrate togetherness in turquoise lagoons with beachfront & overwater villa options, sunset cruises, snorkelling, and candlelit dinners.',
      coverImage: { url: '/images/destinations/maldives.jpg', alt: 'Maldives overwater villas' },
      gallery: [
        { url: '/images/destinations/maldives.jpg', alt: 'Maldives lagoon' },
        { url: '/images/destinations/romantic.jpg', alt: 'Romantic getaway' },
      ],
      durationDays: 5,
      durationNights: 4,
      price: 118000,
      discountedPrice: 105000,
      pricingType: 'per_couple',
      itinerary: [
        { dayNumber: 1, title: 'Arrival in Male & Speedboat Transfer', description: 'Welcome at Male airport and transfer to your island resort.', meals: 'Dinner', stay: 'Beach / Water Villa' },
        { dayNumber: 2, title: 'Lagoon Snorkelling & Spa Leisure', description: 'Explore coral reefs and unwind on white sandy beaches.', meals: 'All Meals', stay: 'Overwater Villa' },
        { dayNumber: 3, title: 'Sunset Dolphin Cruise & Candlelight Dinner', description: 'Romantic evening cruise followed by beachside dinner.', meals: 'All Meals', stay: 'Overwater Villa' },
        { dayNumber: 4, title: 'Water Sports & Island Relaxation', description: 'Kayaking, paddleboarding, and sunset photography.', meals: 'All Meals', stay: 'Overwater Villa' },
        { dayNumber: 5, title: 'Departure', description: 'Speedboat transfer to Male airport.', meals: 'Breakfast', stay: 'Departure' },
      ],
      inclusions: ['4 Nights Resort Villa', 'Full Board Meals', 'Return Speedboat Transfers', 'Green Tax & Honeymoon Bed Decor'],
      exclusions: ['International Airfare', 'Personal Diving Excursions'],
      hotels: [{ name: 'Lagoon Pearl Island Resort', city: 'Male Atoll', rating: 5, roomType: 'Overwater Villa', nights: 4 }],
      transportation: 'Return Speedboat Transfers from Male Airport',
      availableDates: [{ date: futureDate(20), totalSlots: 10, bookedSlots: 2 }],
      capacity: 10,
      isFeatured: true,
      isActive: true,
    },
    {
      title: 'Bali Tropical & Adventure Island Escape',
      slug: 'bali-tropical-adventure-island-escape',
      packageCode: 'JHT-DPS-06',
      destination: destMap.bali._id,
      category: 'Adventure Tours',
      summary: '5 Nights / 6 Days featuring Ubud swings, Nusa Penida island & water sports.',
      description:
        'Explore lush jungles, iconic Bali Swing & Tegenungan waterfalls, Nusa Penida’s Kelingking Beach cliffs, and Benoa water adventures.',
      coverImage: { url: '/images/destinations/bali.jpg', alt: 'Bali landscape' },
      gallery: [{ url: '/images/destinations/bali.jpg', alt: 'Bali cliff' }],
      durationDays: 6,
      durationNights: 5,
      price: 42000,
      discountedPrice: 37999,
      pricingType: 'per_person',
      itinerary: [
        { dayNumber: 1, title: 'Arrival in Bali & Kuta Check-in', description: 'Meet our local representative and relax after check-in.', meals: 'None', stay: 'Kuta / Seminyak Resort' },
        { dayNumber: 2, title: 'Ubud Swing, Rice Terraces & Waterfall', description: 'Full day cultural and adventure exploration in Ubud.', meals: 'Breakfast', stay: 'Ubud Pool Villa' },
        { dayNumber: 3, title: 'Nusa Penida West Island Tour', description: 'Fast boat excursion to Kelingking Beach, Broken Beach & Angel Billabong.', meals: 'Breakfast & Lunch', stay: 'Ubud Pool Villa' },
        { dayNumber: 4, title: 'Tanjung Benoa Water Sports & Uluwatu', description: 'Banana boat, parasailing options, and Kecak sunset dance.', meals: 'Breakfast', stay: 'Seminyak Resort' },
        { dayNumber: 5, title: 'Tanah Lot & Leisure Shopping', description: 'Visit sea temple and explore local artisan markets.', meals: 'Breakfast', stay: 'Seminyak Resort' },
        { dayNumber: 6, title: 'Departure', description: 'Transfer to Denpasar Ngurah Rai Airport.', meals: 'Breakfast', stay: 'Departure' },
      ],
      inclusions: ['5 Nights Accommodation', 'Daily Breakfast', 'Nusa Penida Fast Boat & Tour', 'Private AC Car with Driver'],
      exclusions: ['International Airfare', 'Indonesia Visa on Arrival'],
      hotels: [{ name: 'Ubud Serenity Villas', city: 'Ubud', rating: 4, roomType: 'Private Pool Villa', nights: 2 }],
      transportation: 'Private AC MPV with English-speaking Driver',
      availableDates: [{ date: futureDate(22), totalSlots: 18, bookedSlots: 4 }],
      capacity: 18,
      isFeatured: true,
      isActive: true,
    },
    {
      title: 'Singapore & Malaysia Twin City Group Tour',
      slug: 'singapore-malaysia-twin-city-group-tour',
      packageCode: 'JHT-SGMY-07',
      destination: destMap.singapore._id,
      category: 'Group Tours',
      summary: '6 Nights / 7 Days covering Universal Studios, Gardens by the Bay, Genting & KL.',
      description:
        'A seamless twin-country group holiday uniting Singapore’s futuristic waterfront attractions with Kuala Lumpur’s iconic skyline and Genting Highlands.',
      coverImage: { url: '/images/destinations/singapore.jpg', alt: 'Singapore skyline' },
      gallery: [
        { url: '/images/destinations/singapore.jpg', alt: 'Singapore' },
        { url: '/images/destinations/malaysia.jpg', alt: 'Malaysia' },
      ],
      durationDays: 7,
      durationNights: 6,
      price: 68500,
      discountedPrice: 62999,
      pricingType: 'per_person',
      itinerary: [
        { dayNumber: 1, title: 'Arrive Singapore & Night Safari', description: 'Check-in followed by Singapore Night Safari experience.', meals: 'Dinner', stay: 'Singapore Hotel' },
        { dayNumber: 2, title: 'City Tour & Gardens by the Bay', description: 'Merlion Park, Marina Bay, Flower Dome & Cloud Forest.', meals: 'Breakfast', stay: 'Singapore Hotel' },
        { dayNumber: 3, title: 'Sentosa Island & Universal Studios', description: 'Full day fun at Universal Studios & Wings of Time.', meals: 'Breakfast', stay: 'Singapore Hotel' },
        { dayNumber: 4, title: 'Coach to Kuala Lumpur', description: 'Cross-border luxury coach transfer to Kuala Lumpur.', meals: 'Breakfast & Dinner', stay: 'KL City Hotel' },
        { dayNumber: 5, title: 'Genting Highlands & Batu Caves', description: 'Batu Caves stopover and Genting Skyway cable car.', meals: 'Breakfast', stay: 'KL City Hotel' },
        { dayNumber: 6, title: 'Kuala Lumpur City Tour', description: 'Petronas Towers photo stop, Independence Square & King’s Palace.', meals: 'Breakfast', stay: 'KL City Hotel' },
        { dayNumber: 7, title: 'Departure from KL', description: 'Airport transfer for flight home.', meals: 'Breakfast', stay: 'Departure' },
      ],
      inclusions: ['6 Nights 4-Star Hotels', 'Daily Breakfast', 'Universal Studios & Sentosa', 'Singapore–KL Luxury Coach', 'Genting Cable Car'],
      exclusions: ['Airfare', 'Singapore Visa Fee'],
      hotels: [{ name: 'Grand Orchard Hotel', city: 'Singapore', rating: 4, roomType: 'Superior Room', nights: 3 }],
      transportation: 'AC Coach + Private Transfers',
      availableDates: [{ date: futureDate(28), totalSlots: 30, bookedSlots: 8 }],
      capacity: 30,
      isFeatured: false,
      isActive: true,
    },
    {
      title: 'Sacred Haj & Umrah Pilgrimage Package',
      slug: 'sacred-haj-umrah-pilgrimage-package',
      packageCode: 'JHT-UMR-08',
      destination: destMap['makkah-madinah']._id,
      category: 'Religious & Pilgrimage Tours',
      summary: '14 Nights / 15 Days Makkah & Madinah spiritual journey with flights, visa & stays.',
      description:
        'Plan your sacred Umrah or Haj pilgrimage with dedicated assistance for visas, return flights, hotels close to Haram, Ziyarat tours, and Zamzam & ground logistics.',
      coverImage: { url: '/images/destinations/haj.jpg', alt: 'Masjid al-Haram in Makkah' },
      gallery: [{ url: '/images/destinations/haj.jpg', alt: 'Makkah' }],
      durationDays: 15,
      durationNights: 14,
      price: 115000,
      discountedPrice: null,
      pricingType: 'per_person',
      itinerary: [
        { dayNumber: 1, title: 'Departure & Arrival in Jeddah / Makkah', description: 'Assistance at Jeddah airport and transfer to Makkah hotel to perform Umrah.', meals: 'Full Board', stay: 'Makkah Hotel near Haram' },
        { dayNumber: 4, title: 'Makkah Ziyarat Tour', description: 'Guided visits to Jabal al-Noor, Mina, Arafat & Muzdalifah.', meals: 'Full Board', stay: 'Makkah Hotel near Haram' },
        { dayNumber: 8, title: 'Transfer to Madinah', description: 'Travel via comfortable AC coach / Haramain rail option to Madinah.', meals: 'Full Board', stay: 'Madinah Hotel near Masjid an-Nabawi' },
        { dayNumber: 10, title: 'Madinah Ziyarat', description: 'Visit Masjid Quba, Uhud Mountain & Masjid Qiblatain.', meals: 'Full Board', stay: 'Madinah Hotel' },
        { dayNumber: 15, title: 'Departure from Madinah', description: 'Transfer to airport for return flight home.', meals: 'Breakfast', stay: 'Departure' },
      ],
      inclusions: ['Umrah Visa Processing & Insurance', '14 Nights Hotels near Haram', 'Daily Buffet Meals', 'Makkah & Madinah Ziyarat', 'Ground AC Transfers'],
      exclusions: ['Personal Expenses', 'Additional Room Service'],
      hotels: [{ name: 'Al Safwah / Equivalent', city: 'Makkah', rating: 4, roomType: 'Quad / Double Sharing', nights: 7 }],
      transportation: 'Luxury AC Coach & Airport Transfers',
      availableDates: [{ date: futureDate(35), totalSlots: 40, bookedSlots: 10 }],
      capacity: 40,
      isFeatured: true,
      isActive: true,
    },
    {
      title: 'Thailand & Europe Bespoke Customized Tour',
      slug: 'thailand-europe-bespoke-customized-tour',
      packageCode: 'JHT-CUS-09',
      destination: destMap.thailand._id,
      category: 'Customized Tours',
      summary: 'Flexible 5 Nights / 6 Days island + city itinerary customized around your dates.',
      description:
        'Design your own Thailand or international holiday with customizable hotel star ratings, private transfers, island hopping, and flexible departure dates.',
      coverImage: { url: '/images/destinations/thailand.jpg', alt: 'Thailand island tour' },
      gallery: [{ url: '/images/destinations/thailand.jpg', alt: 'Phuket coast' }],
      durationDays: 6,
      durationNights: 5,
      price: 34999,
      discountedPrice: 31500,
      pricingType: 'per_person',
      itinerary: [
        { dayNumber: 1, title: 'Arrive Phuket', description: 'Airport transfer and evening Patong / Old Town walk.', meals: 'None', stay: 'Phuket Resort' },
        { dayNumber: 2, title: 'Phi Phi Island Speedboat Tour', description: 'Full day island hopping with Maya Bay & buffet lunch.', meals: 'Breakfast & Lunch', stay: 'Phuket Resort' },
        { dayNumber: 4, title: 'Fly to Bangkok & Chao Phraya Cruise', description: 'Transfer to Bangkok with evening river dinner cruise.', meals: 'Breakfast & Dinner', stay: 'Bangkok Hotel' },
        { dayNumber: 6, title: 'Departure', description: 'Airport transfer after breakfast.', meals: 'Breakfast', stay: 'Departure' },
      ],
      inclusions: ['5 Nights Hotels', 'Daily Breakfast', 'Phi Phi Island Speedboat Tour', 'All Airport Transfers'],
      exclusions: ['Flights', 'National Park Fee'],
      hotels: [{ name: 'Andaman Beach Resort', city: 'Phuket', rating: 4, roomType: 'Deluxe Pool View', nights: 3 }],
      transportation: 'Private Airport Transfers + Speedboat',
      availableDates: [],
      capacity: 25,
      isFeatured: false,
      isActive: true,
    },
  ];
}

const FAQS = [
  {
    question: 'What types of travel services do you offer?',
    answer: 'We assist with domestic tour packages, international tour packages, flight bookings, and hotel bookings.',
    category: 'Services',
    displayOrder: 1,
  },
  {
    question: 'Can I enquire about domestic and international trips?',
    answer: "Yes. Share your preferred destination and dates and we'll help you plan within India or abroad.",
    category: 'Packages',
    displayOrder: 2,
  },
  {
    question: 'Can I contact you for flight bookings?',
    answer: 'Yes, you can enquire about flight options for your journey via WhatsApp, phone, or email.',
    category: 'Flights',
    displayOrder: 3,
  },
  {
    question: 'Can I enquire about hotel bookings?',
    answer: "Yes. Tell us your destination, dates, and preferences, and we'll help you find suitable stays.",
    category: 'Hotels',
    displayOrder: 4,
  },
  {
    question: 'How do I request a customised travel plan?',
    answer: 'Fill in the enquiry form or message us on WhatsApp with your travel details and requirements.',
    category: 'Custom Tours',
    displayOrder: 5,
  },
  {
    question: 'How can I contact JOYFULL HITECH TRAVELS?',
    answer: 'Call or WhatsApp +91 96763 17919, or email hitechtravelagency@yahoo.com.',
    category: 'Contact',
    displayOrder: 6,
  },
];

const BANNERS = [
  {
    title: 'Santorini & European Horizons',
    subtitle: 'Explore • Experience • Create Memories',
    description: 'Curated international getaways across classic European landmarks and coastlines.',
    destinationTag: 'Santorini',
    image: { url: '/images/destinations/hero.jpg', alt: 'Santorini coastline with blue domes at sunset' },
    ctaText: 'Explore Tour Packages',
    ctaLink: '/packages',
    placement: 'hero',
    displayOrder: 1,
  },
  {
    title: 'Maldives Turquoise Lagoons',
    subtitle: 'Luxury Overwater Villas',
    description: 'Private island resorts and tailor-made honeymoon retreats.',
    destinationTag: 'Maldives',
    image: { url: '/images/destinations/maldives.jpg', alt: 'Overwater villas in a turquoise Maldives lagoon' },
    ctaText: 'Explore Maldives',
    ctaLink: '/destinations/maldives',
    placement: 'hero',
    displayOrder: 2,
  },
  {
    title: 'Kashmir Valley Escapes',
    subtitle: 'Paradise on Earth',
    description: 'Houseboat stays, Gulmarg slopes, and Pahalgam valleys.',
    destinationTag: 'Kashmir',
    image: { url: '/images/destinations/kashmir.jpg', alt: 'Kashmir mountain lake and green meadows' },
    ctaText: 'Explore Kashmir',
    ctaLink: '/destinations/kashmir',
    placement: 'hero',
    displayOrder: 3,
  },
  {
    title: 'Dubai Iconic City Escapes',
    subtitle: 'Luxury & Desert Adventures',
    description: 'Burj Khalifa, Desert Safari, and world-class hospitality.',
    destinationTag: 'Dubai',
    image: { url: '/images/destinations/dubai.jpg', alt: 'Dubai skyline with iconic towers at dusk' },
    ctaText: 'Explore Dubai',
    ctaLink: '/destinations/dubai',
    placement: 'hero',
    displayOrder: 4,
  },
  {
    title: 'Thailand Tropical Islands',
    subtitle: 'Beaches & Vibrant Culture',
    description: 'Island hopping across Phuket, Krabi, and Bangkok.',
    destinationTag: 'Thailand',
    image: { url: '/images/destinations/thailand.jpg', alt: 'Longtail boat on a Thai island coast' },
    ctaText: 'Explore Thailand',
    ctaLink: '/destinations/thailand',
    placement: 'hero',
    displayOrder: 5,
  },
];

const CMS_PAGES = [
  {
    title: 'About JOYFULL HITECH TRAVELS',
    slug: 'about-us',
    subtitle: 'Travel Planning Made More Personal',
    content:
      'At JOYFULL HITECH TRAVELS, we help travellers explore domestic and international destinations, enquire about flights, and find hotel options for their journeys. Whether you are planning a family holiday, a romantic escape, a group tour, or a sacred Haj & Umrah pilgrimage, our specialists coordinate every detail with care.',
    coverImage: { url: '/images/destinations/about.jpg' },
    sections: [
      {
        heading: 'Our Mission',
        body: 'To deliver transparent, thoughtfully planned travel experiences tailored to each traveller’s comfort, schedule, and budget.',
      },
      {
        heading: 'Our Vision',
        body: 'To be your most dependable travel partner for curated domestic holidays, international getaways, flights, hotels, and pilgrimage journeys.',
      },
    ],
    isPublished: true,
  },
  {
    title: 'Terms & Conditions',
    slug: 'terms-and-conditions',
    subtitle: 'Booking & Travel Terms',
    content:
      'All tour bookings with JOYFULL HITECH TRAVELS are subject to availability of hotels, airlines, and ground transport at the time of confirmation. Customers are requested to carry valid government-issued photo IDs for domestic travel and passports with at least 6 months validity for international tours.',
    isPublished: true,
  },
  {
    title: 'Cancellation & Refund Policy',
    slug: 'cancellation-policy',
    subtitle: 'Transparent Cancellation Guidelines',
    content:
      'Cancellations requested 15 or more days prior to travel qualify for standard supplier-adjusted refunds. Requests between 7 and 14 days incur a 50% retention charge, while cancellations within 7 days of departure are non-refundable unless specified in the package terms.',
    isPublished: true,
  },
  {
    title: 'Privacy Policy',
    slug: 'privacy-policy',
    subtitle: 'How We Protect Your Travel Data',
    content:
      'We collect only the personal and contact details necessary to prepare itineraries, process bookings, verify payments securely via Razorpay, and communicate trip updates. We never sell customer data to third parties.',
    isPublished: true,
  },
];

async function seed() {
  await connectDatabase();
  logger.info('Starting idempotent database seed...');

  await WebsiteSettings.findOneAndUpdate(
    { singletonKey: 'primary' },
    {
      singletonKey: 'primary',
      companyName: 'JOYFULL HITECH TRAVELS',
      tagline: 'DREAM - PLAN - TRAVEL',
      phoneDisplay: '+91 96763 17919',
      phoneTel: '+919676317919',
      whatsappNumber: '919676317919',
      email: 'hitechtravelagency@yahoo.com',
      address: 'Enquiries welcome across India',
      logoEmblemUrl: '/images/brand/emblem.png',
      logoWordmarkUrl: '/images/brand/wordmark.png',
      aboutSection: {
        eyebrow: 'About Us',
        heading: 'Travel Planning Made More Personal',
        description:
          'At JOYFULL HITECH TRAVELS, we help travellers explore domestic and international destinations, enquire about flights, and find hotel options for their journeys. Whether you are planning a family holiday, a romantic escape, or a group trip, connect with us to discuss your travel requirements.',
        mission:
          'To craft seamless, transparent, and memorable journeys tailored around each traveller’s comfort, budget, and dreams.',
        vision:
          'To be India’s most trusted travel partner for domestic holidays, international escapes, corporate travel, and sacred pilgrimages.',
        imageUrl: '/images/destinations/about.jpg',
      },
      whyChooseUs: [
        { title: 'Personalised Travel Planning', description: 'Tailored suggestions based on your travel needs.', icon: 'UserRoundCheck' },
        { title: 'Domestic & International Assistance', description: 'Support for a wide range of destinations.', icon: 'Earth' },
        { title: 'Convenient Flight & Hotel Enquiries', description: 'Get assistance with flights and accommodation options.', icon: 'Plane' },
        { title: 'Friendly Travel Support', description: "We're here to help you throughout your planning process.", icon: 'Headphones' },
      ],
      services: [
        { title: 'Domestic Tour Packages', description: "Explore India's diverse destinations with a holiday plan tailored to your preferences.", icon: 'Mountain' },
        { title: 'International Tour Packages', description: 'Discover destinations beyond India and plan your next international escape.', icon: 'Earth' },
        { title: 'Flight Bookings', description: 'Get assistance with flight options and travel booking enquiries.', icon: 'Plane' },
        { title: 'Hotel Bookings', description: 'Find accommodation options suited to your destination, preferences, and budget.', icon: 'Building2' },
        { title: 'Haj & Umrah', description: 'Plan your sacred journey with help for travel, flights and stays.', icon: 'Moon' },
      ],
      howWeWork: [
        { step: '01', title: 'Dream', description: 'Tell us the place you have always wanted to see, and who is travelling with you.' },
        { step: '02', title: 'Plan', description: 'We arrange flights, stays and the details around your dates and budget.' },
        { step: '03', title: 'Travel', description: 'Go with everything sorted, and a friend on WhatsApp if you need anything.' },
      ],
      taxRatePercent: 5,
      currency: 'INR',
    },
    { upsert: true, new: true }
  );

  for (const cat of CATEGORIES) {
    await Category.findOneAndUpdate({ slug: cat.slug }, cat, { upsert: true, new: true });
  }

  const destMap = {};
  for (const dest of DESTINATIONS) {
    const doc = await Destination.findOneAndUpdate({ slug: dest.slug }, dest, { upsert: true, new: true });
    destMap[dest.slug] = doc;
  }

  const packages = await buildPackages(destMap);
  for (const pkg of packages) {
    await Package.findOneAndUpdate({ slug: pkg.slug }, pkg, { upsert: true, new: true });
  }

  for (const banner of BANNERS) {
    await Banner.findOneAndUpdate({ title: banner.title }, banner, { upsert: true, new: true });
  }

  for (const faq of FAQS) {
    await FAQ.findOneAndUpdate({ question: faq.question }, faq, { upsert: true, new: true });
  }

  for (const page of CMS_PAGES) {
    await CMSPage.findOneAndUpdate({ slug: page.slug }, page, { upsert: true, new: true });
  }

  logger.info('Seed completed cleanly without duplicate records.');
  await disconnectDatabase();
}

seed().catch((err) => {
  logger.error('Seed script failed', { message: err.message });
  process.exit(1);
});
