import mongoose from 'mongoose';
import Provider from './models/Provider.js';
import dotenv from 'dotenv';

dotenv.config();

const sampleProviders = [
  {
    business_name: 'Downtown Realty',
    contact_number: '+251911123456',
    email: 'info@downtownrealty.et',
    category: 'Real Estate',
    subcategory: 'Property Sales',
    city: 'Addis Ababa',
    subcity: 'Bole',
    description: 'Professional real estate services for buying and selling properties in Addis Ababa.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'HomeFix Services',
    contact_number: '+251922654321',
    email: 'contact@homefix.et',
    category: 'Home Services',
    subcategory: 'Plumbing',
    city: 'Addis Ababa',
    subcity: 'Piassa',
    description: 'Reliable home repair and maintenance services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Wellness Center',
    contact_number: '+251933789012',
    email: 'info@wellness.et',
    category: 'Health & Wellness',
    subcategory: 'Massage Therapy',
    city: 'Addis Ababa',
    subcity: 'Kazanchis',
    description: 'Holistic health and wellness services for your well-being.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Beauty Salon Addis',
    contact_number: '+251944567890',
    email: 'book@beautysalon.et',
    category: 'Beauty & Personal Care',
    subcategory: 'Hair Styling',
    city: 'Addis Ababa',
    subcity: 'Mexico',
    description: 'Professional beauty and personal care services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'AutoCare Garage',
    contact_number: '+251955123456',
    email: 'service@autocare.et',
    category: 'Automotive',
    subcategory: 'Car Repair',
    city: 'Addis Ababa',
    subcity: 'CMC',
    description: 'Expert automotive repair and maintenance services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Tech Solutions',
    contact_number: '+251966789012',
    email: 'support@techsolutions.et',
    category: 'Technology',
    subcategory: 'IT Support',
    city: 'Addis Ababa',
    subcity: 'Bole',
    description: 'Comprehensive technology services and IT support.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Professional Consulting',
    contact_number: '+251977345678',
    email: 'info@proconsult.et',
    category: 'Professional Services',
    subcategory: 'Business Consulting',
    city: 'Addis Ababa',
    subcity: 'Old Airport',
    description: 'Expert professional consulting services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Catering Addis',
    contact_number: '+251988901234',
    email: 'orders@cateringaddis.et',
    category: 'Food & Catering',
    subcategory: 'Event Catering',
    city: 'Addis Ababa',
    subcity: 'Entoto',
    description: 'Delicious food and catering services for all occasions.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'BuildRight Construction',
    contact_number: '+251999567890',
    email: 'projects@buildright.et',
    category: 'Construction',
    subcategory: 'Home Construction',
    city: 'Addis Ababa',
    subcity: 'Gerji',
    description: 'Quality construction and building services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'EduCenter',
    contact_number: '+251900123456',
    email: 'info@educenter.et',
    category: 'Education',
    subcategory: 'Tutoring',
    city: 'Addis Ababa',
    subcity: 'Shiromeda',
    description: 'Educational services and tutoring programs.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Entertainment Hub',
    contact_number: '+251911789012',
    email: 'events@entertainmenthub.et',
    category: 'Entertainment',
    subcategory: 'Event Planning',
    city: 'Addis Ababa',
    subcity: 'Bole',
    description: 'Entertainment and event services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Legal Aid Services',
    contact_number: '+251922345678',
    email: 'contact@legalaid.et',
    category: 'Legal Services',
    subcategory: 'Legal Consultation',
    city: 'Addis Ababa',
    subcity: 'Kazanchis',
    description: 'Professional legal services and consultation.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Finance Advisors',
    contact_number: '+251933901234',
    email: 'advice@financeadvisors.et',
    category: 'Financial Services',
    subcategory: 'Financial Planning',
    city: 'Addis Ababa',
    subcity: 'Piassa',
    description: 'Expert financial planning and advisory services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'City Transport',
    contact_number: '+251944567890',
    email: 'book@citytransport.et',
    category: 'Transportation',
    subcategory: 'Taxi Services',
    city: 'Addis Ababa',
    subcity: 'Mexico',
    description: 'Reliable transportation and taxi services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Pet Care Center',
    contact_number: '+251955123456',
    email: 'care@petcare.et',
    category: 'Pet Services',
    subcategory: 'Pet Grooming',
    city: 'Addis Ababa',
    subcity: 'Entoto',
    description: 'Comprehensive pet care and grooming services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'CleanPro Services',
    contact_number: '+251966789012',
    email: 'book@cleanpro.et',
    category: 'Cleaning',
    subcategory: 'House Cleaning',
    city: 'Addis Ababa',
    subcity: 'CMC',
    description: 'Professional cleaning and maintenance services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'Event Planners Addis',
    contact_number: '+251977345678',
    email: 'plan@eventplanners.et',
    category: 'Event Planning',
    subcategory: 'Wedding Planning',
    city: 'Addis Ababa',
    subcity: 'Bole',
    description: 'Expert event planning and coordination services.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'PhotoStudio',
    contact_number: '+251988901234',
    email: 'book@photostudio.et',
    category: 'Photography',
    subcategory: 'Portrait Photography',
    city: 'Addis Ababa',
    subcity: 'Shiromeda',
    description: 'Professional photography services for all occasions.',
    profile_image_url: '',
    status: 'approved'
  },
  {
    business_name: 'FitLife Gym',
    contact_number: '+251999567890',
    email: 'join@fitlife.et',
    category: 'Fitness',
    subcategory: 'Personal Training',
    city: 'Addis Ababa',
    subcity: 'Old Airport',
    description: 'Fitness and personal training services.',
    profile_image_url: '',
    status: 'approved'
  }
];

async function seedDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing providers
    await Provider.deleteMany({});
    console.log('Cleared existing providers');

    // Insert sample providers
    await Provider.insertMany(sampleProviders);
    console.log('Inserted sample providers');

    console.log('Database seeded successfully');
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
}

seedDatabase();