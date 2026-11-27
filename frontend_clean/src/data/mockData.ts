import {

  User,

  Patient,

  Hospital,

  Doctor,

  HospitalResource,

  Appointment,

  Emergency,

  ResourceAudit,

  ResourceSnapshot,

  CrisisEvent,

  SurgePrediction,

  PipelineExecution,

  NotificationRecord,

  ModelEvaluationObservation,

  PatientTriageRecord,

} from '../types';



export const INITIAL_USERS: User[] = [

  // =======================================================
  // PATIENT
  // =======================================================

  {
    id: 'user_pat_1',
    email: 'patient@aegishealth.org',
    role: 'PATIENT',
    name: 'Ananya Sharma',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  },

   {
    id: 'user_pat_2',
    email: 'karthik.raman@aegishealth.org',
    role: 'PATIENT',
    name: 'Karthik Raman',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_pat_3',
    email: 'suresh.kumar@aegishealth.org',
    role: 'PATIENT',
    name: 'Suresh Kumar',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_pat_4',
    email: 'meenakshi.sundaram@aegishealth.org',
    role: 'PATIENT',
    name: 'Meenakshi Sundaram',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
  },
  
  // =======================================================
  // HOSPITAL ADMINS
  // =======================================================

  {
    id: 'user_hosp_1',
    email: 'metro.general@healthops.org',
    role: 'HOSPITAL',
    name: 'Metro Apex General Hospital Admin',
    associatedHospitalId: 'hosp_1',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_2',
    email: 'stjude.care@healthops.org',
    role: 'HOSPITAL',
    name: 'St. Jude Memorial Care Admin',
    associatedHospitalId: 'hosp_2',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_3',
    email: 'apollo.sciences@healthops.org',
    role: 'HOSPITAL',
    name: 'Apollo Regional Health Sciences Admin',
    associatedHospitalId: 'hosp_3',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_4',
    email: 'city.trauma@healthops.org',
    role: 'HOSPITAL',
    name: 'City Trauma & Epidemic Center Admin',
    associatedHospitalId: 'hosp_4',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_5',
    email: 'highland.medical@healthops.org',
    role: 'HOSPITAL',
    name: 'Highland Suburban Medical Admin',
    associatedHospitalId: 'hosp_5',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_6',
    email: 'bayfront.care@healthops.org',
    role: 'HOSPITAL',
    name: 'Bayfront Community Clinic & Maternity Admin',
    associatedHospitalId: 'hosp_6',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_7',
    email: 'tambaram.apex@healthops.org',
    role: 'HOSPITAL',
    name: 'Tambaram Apex Trauma & Critical Care Admin',
    associatedHospitalId: 'hosp_7',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=150&auto=format&fit=crop&q=80',
  },

  // =======================================================
  // NEW HOSPITAL ADMINS — HOSPITALS 8–20
  // =======================================================

  {
    id: 'user_hosp_8',
    email: 'velachery.health@healthops.org',
    role: 'HOSPITAL',
    name: 'Velachery Multi-Specialty Health City Admin',
    associatedHospitalId: 'hosp_8',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_9',
    email: 'adyar.heart@healthops.org',
    role: 'HOSPITAL',
    name: 'Adyar Lakeside Heart Institute Admin',
    associatedHospitalId: 'hosp_9',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_10',
    email: 'annanagar.neuro@healthops.org',
    role: 'HOSPITAL',
    name: 'Anna Nagar NeuroCare Institute Admin',
    associatedHospitalId: 'hosp_10',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1511174511562-5f7f18b874f8?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_11',
    email: 'guindy.oncology@healthops.org',
    role: 'HOSPITAL',
    name: 'Guindy Oncology & Research Hospital Admin',
    associatedHospitalId: 'hosp_11',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1580281657527-47f249e8f4df?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_12',
    email: 'mylapore.digestive@healthops.org',
    role: 'HOSPITAL',
    name: 'Mylapore Digestive Health Institute Admin',
    associatedHospitalId: 'hosp_12',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1512678080530-7760d81faba6?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_13',
    email: 'tnagar.womens@healthops.org',
    role: 'HOSPITAL',
    name: 'T Nagar Women & Children Hospital Admin',
    associatedHospitalId: 'hosp_13',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_14',
    email: 'porur.renal@healthops.org',
    role: 'HOSPITAL',
    name: 'Porur Renal & Transplant Centre Admin',
    associatedHospitalId: 'hosp_14',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1559757175-0eb30cd8c063?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_15',
    email: 'omr.orthopedic@healthops.org',
    role: 'HOSPITAL',
    name: 'OMR Advanced Orthopedic Hospital Admin',
    associatedHospitalId: 'hosp_15',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1551601651-2a8555f1a136?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_16',
    email: 'nungambakkam.skin@healthops.org',
    role: 'HOSPITAL',
    name: 'Nungambakkam Skin & Laser Institute Admin',
    associatedHospitalId: 'hosp_16',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1579684453423-f84349ef60b0?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_17',
    email: 'perambur.respiratory@healthops.org',
    role: 'HOSPITAL',
    name: 'Perambur Respiratory & Sleep Centre Admin',
    associatedHospitalId: 'hosp_17',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1584982751601-97dcc096659c?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_18',
    email: 'besant.family@healthops.org',
    role: 'HOSPITAL',
    name: 'Besant Nagar Family Health Hospital Admin',
    associatedHospitalId: 'hosp_18',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1584515933487-779824d29309?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_19',
    email: 'chennai.vision@healthops.org',
    role: 'HOSPITAL',
    name: 'Chennai Vision & Eye Institute Admin',
    associatedHospitalId: 'hosp_19',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1551076805-e1869033e561?w=150&auto=format&fit=crop&q=80',
  },

  {
    id: 'user_hosp_20',
    email: 'royapettah.emergency@healthops.org',
    role: 'HOSPITAL',
    name: 'Royapettah Emergency & Multispecialty Hospital Admin',
    associatedHospitalId: 'hosp_20',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?w=150&auto=format&fit=crop&q=80',
  },

  // =======================================================
  // SUPER ADMIN
  // =======================================================

  {
    id: 'user_admin',
    email: 'director.varma@healthgov.in',
    role: 'SUPERADMIN',
    name: 'Dr. Rajesh Varma, IAS',
    password: '',
    avatar: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=150&auto=format&fit=crop&q=80',
  },

];


export const CURRENT_PATIENT: Patient = {

  userId: 'user_pat_1',

  patientCode: 'PAT-8821',

  name: 'Ananya Sharma',

  phone: '+91 98401 23456',

  email: 'patient\@aegishealth.org',

  age: 32,

  bloodGroup: 'O+',

  coordinates: { lat: 13.0655, lng: 80.2458 }, // Central Chennai / Urban Zone

  address: '42 Marina Bay Boulevard, Sector 4',

  emergencyContact: 'Vikram Sharma (Spouse) - +91 98401 98765',

};



export const INITIAL_HOSPITALS: Hospital[] = [
  {
    id: 'hosp_1',
    userId: 'user_hosp_1',
    hospitalCode: 'HOSP-001',
    name: 'Metro Apex General Hospital',
    tagline: 'Level-1 Emergency Trauma & Surgical Command Center',
    address: '30 Downtown Core Main Road, Chennai',
    coordinates: { lat: 12.9000, lng: 80.1300 },
    status: 'APPROVED',
    tier: 'Tier-1 Trauma Center',
    contactPhone: '+91 44 2500 1000',
    email: 'care@hospital1.aegishealth.org',
    specialties: ['Emergency Medicine', 'Critical Care & Pulmonology', 'General Surgery', 'Infectious Disease', 'Interventional Cardiology'],
    registeredDate: '2020-01-15',
  },
  {
    id: 'hosp_2',
    userId: 'user_hosp_2',
    hospitalCode: 'HOSP-002',
    name: 'St. Jude Memorial Care',
    tagline: 'Regional Pediatric, Oncology & Family Care Center',
    address: '33 Harbour Road Main Road, Chennai',
    coordinates: { lat: 12.9250, lng: 80.1420 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2537 1073',
    email: 'care@hospital2.aegishealth.org',
    specialties: ['Pediatric Oncology', 'General Surgery', 'Neonatology', 'Pediatric Surgery', 'Hematology & Oncology'],
    registeredDate: '2021-02-15',
  },
  {
    id: 'hosp_3',
    userId: 'user_hosp_3',
    hospitalCode: 'HOSP-003',
    name: 'Apollo Regional Health Sciences',
    tagline: 'Cardiac, Transplant & Advanced Critical Care Institute',
    address: '36 Thousand Lights Main Road, Chennai',
    coordinates: { lat: 12.9500, lng: 80.1540 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2574 1146',
    email: 'care@hospital3.aegishealth.org',
    specialties: ['Cardiothoracic Surgery', 'Transplant Surgery', 'General Surgery', 'ECMO & Critical Care', 'Hyperbaric Medicine'],
    registeredDate: '2022-03-15',
  },
  {
    id: 'hosp_4',
    userId: 'user_hosp_4',
    hospitalCode: 'HOSP-004',
    name: 'City Trauma & Infectious Disease Institute',
    tagline: 'Epidemic Isolation, Trauma & Disaster Medicine Center',
    address: '39 North Circular Ring Road Main Road, Chennai',
    coordinates: { lat: 12.9750, lng: 80.1660 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2611 1219',
    email: 'care@hospital4.aegishealth.org',
    specialties: ['Toxicology', 'Emergency Surgery', 'General Surgery', 'Epidemic Medicine', 'Infectious Disease'],
    registeredDate: '2023-04-15',
  },
  {
    id: 'hosp_5',
    userId: 'user_hosp_5',
    hospitalCode: 'HOSP-005',
    name: 'Highland Suburban Medical Center',
    tagline: 'Comprehensive Community & Surgical Care Hospital',
    address: '42 West Hills Main Road, Chennai',
    coordinates: { lat: 13.0000, lng: 80.1780 },
    status: 'APPROVED',
    tier: 'Community Care',
    contactPhone: '+91 44 2648 1292',
    email: 'care@hospital5.aegishealth.org',
    specialties: ['Orthopedics', 'General Medicine', 'General Surgery', 'Critical Care', 'Family Medicine'],
    registeredDate: '2024-05-15',
  },
  {
    id: 'hosp_6',
    userId: 'user_hosp_6',
    hospitalCode: 'HOSP-006',
    name: 'Bayfront Community Clinic & Maternity',
    tagline: 'Maternal, Neonatal & Family Health Center',
    address: '45 Coastal District Main Road, Chennai',
    coordinates: { lat: 13.0250, lng: 80.1300 },
    status: 'APPROVED',
    tier: 'Community Care',
    contactPhone: '+91 44 2685 1365',
    email: 'care@hospital6.aegishealth.org',
    specialties: ['Obstetrics & Gynecology', 'General Surgery', 'Neonatology', 'Maternal-Fetal Medicine', 'Emergency Medicine'],
    registeredDate: '2025-06-15',
  },
  {
    id: 'hosp_7',
    userId: 'user_hosp_7',
    hospitalCode: 'HOSP-007',
    name: 'Tambaram Apex Trauma & Critical Care',
    tagline: 'South Corridor Emergency, Trauma & Life-Support Hospital',
    address: '48 Tambaram Main Road, Chennai',
    coordinates: { lat: 13.0500, lng: 80.1420 },
    status: 'APPROVED',
    tier: 'Tier-1 Trauma Center',
    contactPhone: '+91 44 2722 1438',
    email: 'care@hospital7.aegishealth.org',
    specialties: ['Trauma Surgery', 'General Surgery', 'Disaster Medicine', 'Trauma Critical Care', 'Orthopedic Trauma'],
    registeredDate: '2020-07-15',
  },
  {
    id: 'hosp_8',
    userId: 'user_hosp_8',
    hospitalCode: 'HOSP-008',
    name: 'Velachery Multi-Specialty Health City',
    tagline: 'Modern Urban Inpatient, Surgical & Oncology Complex',
    address: '51 Velachery Main Road, Chennai',
    coordinates: { lat: 13.0750, lng: 80.1540 },
    status: 'PENDING',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2759 1511',
    email: 'care@hospital8.aegishealth.org',
    specialties: ['Cardiology', 'Medical Oncology', 'General Surgery', 'Emergency Medicine', 'Internal Medicine'],
    registeredDate: '2021-08-15',
  },
  {
    id: 'hosp_9',
    userId: 'user_hosp_9',
    hospitalCode: 'HOSP-009',
    name: 'Adyar Lakeside Heart Institute',
    tagline: 'Advanced Heart & Vascular Care Hospital',
    address: '54 Adyar Main Road, Chennai',
    coordinates: { lat: 13.1000, lng: 80.1660 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2796 1584',
    email: 'care@hospital9.aegishealth.org',
    specialties: ['Interventional Cardiology', 'Electrophysiology', 'Cardiothoracic Surgery', 'Vascular Surgery', 'Internal Medicine'],
    registeredDate: '2022-09-15',
  },
  {
    id: 'hosp_10',
    userId: 'user_hosp_10',
    hospitalCode: 'HOSP-010',
    name: 'Anna Nagar NeuroCare Institute',
    tagline: 'Comprehensive Neurosciences & Spine Center',
    address: '57 Anna Nagar Main Road, Chennai',
    coordinates: { lat: 13.1250, lng: 80.1780 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2833 1657',
    email: 'care@hospital10.aegishealth.org',
    specialties: ['Neurology', 'Neurosurgery', 'Spine Surgery', 'Neurocritical Care', 'Stroke Medicine'],
    registeredDate: '2023-01-15',
  },
  {
    id: 'hosp_11',
    userId: 'user_hosp_11',
    hospitalCode: 'HOSP-011',
    name: 'Guindy Oncology & Research Hospital',
    tagline: 'Cancer Treatment, Radiation & Clinical Research Center',
    address: '60 Guindy Main Road, Chennai',
    coordinates: { lat: 12.9000, lng: 80.1900 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2870 1730',
    email: 'care@hospital11.aegishealth.org',
    specialties: ['Medical Oncology', 'Surgical Oncology', 'Radiation Oncology', 'Hematology', 'Palliative Medicine'],
    registeredDate: '2024-02-15',
  },
  {
    id: 'hosp_12',
    userId: 'user_hosp_12',
    hospitalCode: 'HOSP-012',
    name: 'Mylapore Digestive Health Institute',
    tagline: 'Gastroenterology, Hepatology & Advanced Endoscopy Center',
    address: '63 Mylapore Main Road, Chennai',
    coordinates: { lat: 12.9250, lng: 80.2020 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2907 1803',
    email: 'care@hospital12.aegishealth.org',
    specialties: ['Gastroenterology', 'Hepatology', 'GI Surgery', 'Advanced Endoscopy', 'Internal Medicine'],
    registeredDate: '2025-03-15',
  },
  {
    id: 'hosp_13',
    userId: 'user_hosp_13',
    hospitalCode: 'HOSP-013',
    name: 'T Nagar Women & Children Hospital',
    tagline: 'Women, Children & Adolescent Specialty Hospital',
    address: '66 T Nagar Main Road, Chennai',
    coordinates: { lat: 12.9500, lng: 80.2140 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2944 1876',
    email: 'care@hospital13.aegishealth.org',
    specialties: ['Obstetrics & Gynecology', 'Pediatrics', 'Pediatric Surgery', 'Neonatology', 'Reproductive Medicine'],
    registeredDate: '2020-04-15',
  },
  {
    id: 'hosp_14',
    userId: 'user_hosp_14',
    hospitalCode: 'HOSP-014',
    name: 'Porur Renal & Transplant Centre',
    tagline: 'Kidney, Dialysis & Transplant Specialty Hospital',
    address: '69 Porur Main Road, Chennai',
    coordinates: { lat: 12.9750, lng: 80.2260 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 2981 1949',
    email: 'care@hospital14.aegishealth.org',
    specialties: ['Nephrology', 'Renal Transplant', 'Urology', 'Dialysis Medicine', 'Vascular Access Surgery'],
    registeredDate: '2021-05-15',
  },
  {
    id: 'hosp_15',
    userId: 'user_hosp_15',
    hospitalCode: 'HOSP-015',
    name: 'OMR Advanced Orthopedic Hospital',
    tagline: 'Joint Replacement, Sports Medicine & Spine Center',
    address: '72 Sholinganallur Main Road, Chennai',
    coordinates: { lat: 13.0000, lng: 80.2380 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 3018 2022',
    email: 'care@hospital15.aegishealth.org',
    specialties: ['Orthopedic Surgery', 'Sports Medicine', 'Spine Surgery', 'Joint Replacement', 'Physical Medicine'],
    registeredDate: '2022-06-15',
  },
  {
    id: 'hosp_16',
    userId: 'user_hosp_16',
    hospitalCode: 'HOSP-016',
    name: 'Nungambakkam Skin & Laser Institute',
    tagline: 'Dermatology, Aesthetic & Skin Cancer Center',
    address: '75 Nungambakkam Main Road, Chennai',
    coordinates: { lat: 13.0250, lng: 80.1900 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 3055 2095',
    email: 'care@hospital16.aegishealth.org',
    specialties: ['Dermatology', 'Dermatologic Surgery', 'Cosmetic Dermatology', 'Allergy & Immunology', 'Skin Oncology'],
    registeredDate: '2023-07-15',
  },
  {
    id: 'hosp_17',
    userId: 'user_hosp_17',
    hospitalCode: 'HOSP-017',
    name: 'Perambur Respiratory & Sleep Centre',
    tagline: 'Pulmonary, Allergy & Sleep Medicine Hospital',
    address: '78 Perambur Main Road, Chennai',
    coordinates: { lat: 13.0500, lng: 80.2020 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 3092 2168',
    email: 'care@hospital17.aegishealth.org',
    specialties: ['Pulmonology', 'Sleep Medicine', 'Respiratory Critical Care', 'Allergy & Immunology', 'Thoracic Surgery'],
    registeredDate: '2024-08-15',
  },
  {
    id: 'hosp_18',
    userId: 'user_hosp_18',
    hospitalCode: 'HOSP-018',
    name: 'Besant Nagar Family Health Hospital',
    tagline: 'Integrated Primary, Preventive & Family Medicine Center',
    address: '81 Besant Nagar Main Road, Chennai',
    coordinates: { lat: 13.0750, lng: 80.2140 },
    status: 'APPROVED',
    tier: 'Community Care',
    contactPhone: '+91 44 3129 2241',
    email: 'care@hospital18.aegishealth.org',
    specialties: ['Family Medicine', 'Internal Medicine', 'Pediatrics', 'Preventive Medicine', 'Geriatrics'],
    registeredDate: '2025-09-15',
  },
  {
    id: 'hosp_19',
    userId: 'user_hosp_19',
    hospitalCode: 'HOSP-019',
    name: 'Chennai Vision & Eye Institute',
    tagline: 'Comprehensive Ophthalmology & Eye Surgery Hospital',
    address: '84 Kodambakkam Main Road, Chennai',
    coordinates: { lat: 13.1000, lng: 80.2260 },
    status: 'APPROVED',
    tier: 'Super-Specialty',
    contactPhone: '+91 44 3166 2314',
    email: 'care@hospital19.aegishealth.org',
    specialties: ['Ophthalmology', 'Retina Surgery', 'Cornea', 'Glaucoma', 'Pediatric Ophthalmology'],
    registeredDate: '2020-01-15',
  },
  {
    id: 'hosp_20',
    userId: 'user_hosp_20',
    hospitalCode: 'HOSP-020',
    name: 'Royapettah Emergency & Multispecialty Hospital',
    tagline: '24/7 Emergency, Surgery & Adult Multispecialty Center',
    address: '87 Royapettah Main Road, Chennai',
    coordinates: { lat: 13.1250, lng: 80.2380 },
    status: 'APPROVED',
    tier: 'Tier-1 Trauma Center',
    contactPhone: '+91 44 3203 2387',
    email: 'care@hospital20.aegishealth.org',
    specialties: ['Emergency Medicine', 'General Surgery', 'Cardiology', 'Neurology', 'Critical Care'],
    registeredDate: '2021-02-15',
  },
];

const doctorPhotoIndexes: Record<'men' | 'women', number> = {
  men: 0,
  women: 0,
};

const doctorPhotoFor = (gender: 'men' | 'women'): string => {
  const index = doctorPhotoIndexes[gender];
  doctorPhotoIndexes[gender] += 1;

  if (index >= 100) {
    throw new Error(`Too many ${gender} doctor portraits for the demo photo set.`);
  }

  return `https://randomuser.me/api/portraits/${gender}/${index}.jpg`;
};

interface DoctorSpec { name: string; spec: string; qual: string; exp: number; shift: 'Morning (08:00 - 14:00)' | 'Evening (14:00 - 20:00)' | 'Night (20:00 - 08:00)'; gender: 'men' | 'women'; }

const buildDoctors = (
  hospitalId: string,
  specs: DoctorSpec[],
  startingIndex = 1
): Doctor[] =>
  specs.map((doctor, index) => {
    const rosterIndex = startingIndex + index;

    return {
      id: `doc_${hospitalId}_${rosterIndex}`,
      hospitalId,
      name: doctor.name,
      specialization: doctor.spec,
      qualification: doctor.qual,
      status:
        rosterIndex % 5 === 2
          ? 'IN_SURGERY'
          : rosterIndex % 5 === 4
            ? 'ON_DUTY'
            : 'AVAILABLE',
      experienceYears: doctor.exp,
      roomNumber: `${hospitalId.toUpperCase()}-${rosterIndex * 10 + 2}`,
      currentPatientCount: (rosterIndex % 4) + 2,
      maxPatientsPerShift: 16,
      shift: doctor.shift,
      avatarUrl: doctorPhotoFor(doctor.gender),
    };
  });

const ADDITIONAL_DOCTOR_SPECS: Record<string, DoctorSpec[]> = {
  hosp_1: [
    { name:'Dr. Aditya Venkatesh', spec:'Internal Medicine', qual:'MD', exp:8, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Lakshmi Subramanian', spec:'Clinical Nutrition', qual:'MD, DNB', exp:9, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ],
  hosp_2: [
    { name:'Dr. Varun Srinivasan', spec:'Pediatric Neurology', qual:'DM', exp:10, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Aishwarya Balakrishnan', spec:'Pediatric Endocrinology', qual:'MD, DM', exp:11, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ],
  hosp_3: [
    { name:'Dr. Mahesh Narayanan', spec:'Vascular Surgery', qual:'MCh', exp:12, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Swathi Krishnamurthy', spec:'Clinical Genetics', qual:'MD, DNB', exp:13, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ],
  hosp_4: [
    { name:'Dr. Naveen Balaji', spec:'Medical Toxicology', qual:'MD', exp:14, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Deepika Raman', spec:'Travel & Tropical Medicine', qual:'MD, DNB', exp:15, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ],
  hosp_5: [
    { name:'Dr. Amit Chakraborty', spec:'Rheumatology', qual:'DM', exp:16, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Riya Srinivasan', spec:'Geriatric Medicine', qual:'MD', exp:10, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ],
  hosp_6: [
    { name:'Dr. James Thomas', spec:'Fetal Medicine', qual:'MD, DM', exp:12, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Sarah Mathew', spec:'Lactation Medicine', qual:'MD', exp:13, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ],
  hosp_7: [
    { name:'Dr. David Fernandes', spec:'Reconstructive Trauma Surgery', qual:'MCh', exp:14, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Ayesha Khan', spec:'Emergency Radiology', qual:'MD, DNB', exp:15, shift:'Night (20:00 - 08:00)', gender:'women' },
  ],
  hosp_8: [
    { name:'Dr. John Mathew', spec:'Gastrointestinal Surgery', qual:'MS, MCh', exp:16, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Mary Joseph', spec:'Clinical Hematology', qual:'MD, DM', exp:17, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ],
  hosp_9: [
    { name:'Dr. Praveen Subramaniam', spec:'Cardiac Electrophysiology', qual:'DM', exp:18, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Farhana Begum', spec:'Cardiac Rehabilitation', qual:'MD, DNB', exp:12, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ],
  hosp_10: [
    { name:'Dr. Kiran Srinivas', spec:'Pediatric Neurology', qual:'DM', exp:13, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Monica Paul', spec:'Neurogenetics', qual:'MD, DNB', exp:14, shift:'Night (20:00 - 08:00)', gender:'women' },
  ],
  hosp_11: [
    { name:'Dr. Vijay Anand', spec:'Gynecologic Oncology', qual:'MCh', exp:15, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Nancy Philip', spec:'Oncology Rehabilitation', qual:'MD', exp:16, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ],
  hosp_12: [
    { name:'Dr. Robert Dsouza', spec:'Colorectal Surgery', qual:'MS, MCh', exp:17, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Isha Narayanan', spec:'Nutrition & Metabolic Medicine', qual:'MD, DNB', exp:18, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ],
  hosp_13: [
    { name:'Dr. Harish Balakrishnan', spec:'Pediatric Endocrinology', qual:'MD, DM', exp:19, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Deepa Menon', spec:'Fertility Medicine', qual:'MD, DNB', exp:11, shift:'Night (20:00 - 08:00)', gender:'women' },
  ],
  hosp_14: [
    { name:'Dr. Akhil Narayanan', spec:'Renal Pathology', qual:'MD, DNB', exp:12, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Varsha Krishnamurthy', spec:'Hypertension & Kidney Care', qual:'DM', exp:13, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ],
  hosp_15: [
    { name:'Dr. Daniel Matthews', spec:'Sports Injury Medicine', qual:'MD', exp:14, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Fatima Rahman', spec:'Musculoskeletal Rehabilitation', qual:'MD, DNB', exp:15, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ],
  hosp_16: [
    { name:'Dr. Manoj Srinivasan', spec:'Mohs Surgery', qual:'MCh', exp:16, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Kavya Narayanan', spec:'Cosmetic Dermatology', qual:'MD, DNB', exp:17, shift:'Night (20:00 - 08:00)', gender:'women' },
  ],
  hosp_17: [
    { name:'Dr. Praveen Iyer', spec:'Interventional Pulmonology', qual:'DM', exp:18, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Aishwarya Menon', spec:'Pulmonary Hypertension', qual:'MD, DNB', exp:19, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ],
  hosp_18: [
    { name:'Dr. Balaji Sundaram', spec:'Geriatric Cardiology', qual:'DM', exp:10, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Sowmya Raman', spec:'Preventive Health', qual:'MD', exp:12, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ],
  hosp_19: [
    { name:'Dr. Ramesh Narayanan', spec:'Ocular Oncology', qual:'MS, MCh', exp:13, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Anjali Subramanian', spec:'Low Vision Rehabilitation', qual:'MD, DNB', exp:14, shift:'Night (20:00 - 08:00)', gender:'women' },
  ],
  hosp_20: [
    { name:'Dr. Suresh Balakrishnan', spec:'Emergency Anesthesiology', qual:'MD', exp:15, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Pooja Krishnamurthy', spec:'Critical Care Medicine', qual:'MD, DM', exp:16, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ],
};

export const INITIAL_DOCTORS: Doctor[] = [
  ...buildDoctors('hosp_1', [
    { name:'Dr. Arvind Sharma', spec:'Emergency Medicine', qual:'MD', exp:7, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Priya Rao', spec:'Critical Care & Pulmonology', qual:'MD, DM', exp:8, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Siddharth Menon', spec:'General Surgery', qual:'MS', exp:9, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Meera Iyer', spec:'Infectious Disease', qual:'MD, DNB', exp:10, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rohan Nair', spec:'Interventional Cardiology', qual:'DM', exp:11, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Ananya Reddy', spec:'Pediatric Critical Care', qual:'MCh', exp:12, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Tariq Kapoor', spec:'Neurosurgery', qual:'MD, DNB', exp:13, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Kavita Das', spec:'Anesthesiology', qual:'MS, DNB', exp:14, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_2', [
    { name:'Dr. Priya Menon', spec:'Pediatric Oncology', qual:'MD, DM', exp:9, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Siddharth Iyer', spec:'General Surgery', qual:'MS', exp:10, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Meera Nair', spec:'Neonatology', qual:'MD, DNB', exp:11, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rohan Reddy', spec:'Pediatric Surgery', qual:'DM', exp:12, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Ananya Kapoor', spec:'Hematology & Oncology', qual:'MCh', exp:13, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Tariq Das', spec:'Pediatric Emergency Medicine', qual:'MD, DNB', exp:14, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Kavita Patel', spec:'Pediatric Cardiology', qual:'MS, DNB', exp:15, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Vikram Verma', spec:'Radiology', qual:'MD', exp:16, shift:'Night (20:00 - 08:00)', gender:'men' },
  ]),

  ...buildDoctors('hosp_3', [
    { name:'Dr. Siddharth Nair', spec:'Cardiothoracic Surgery', qual:'MS', exp:11, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Meera Reddy', spec:'Transplant Surgery', qual:'MD, DNB', exp:12, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rohan Kapoor', spec:'General Surgery', qual:'DM', exp:13, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Ananya Das', spec:'ECMO & Critical Care', qual:'MCh', exp:14, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Tariq Patel', spec:'Hyperbaric Medicine', qual:'MD, DNB', exp:15, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Kavita Verma', spec:'Nephrology', qual:'MS, DNB', exp:16, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Vikram Krishnan', spec:'Interventional Cardiology', qual:'MD', exp:17, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Neha Pillai', spec:'Anesthesiology', qual:'MD, DM', exp:18, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_4', [
    { name:'Dr. Meera Kapoor', spec:'Toxicology', qual:'MD, DNB', exp:13, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rohan Das', spec:'Emergency Surgery', qual:'DM', exp:14, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Ananya Patel', spec:'General Surgery', qual:'MCh', exp:15, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Tariq Verma', spec:'Epidemic Medicine', qual:'MD, DNB', exp:16, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Kavita Krishnan', spec:'Infectious Disease', qual:'MS, DNB', exp:17, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Vikram Pillai', spec:'Emergency Medicine', qual:'MD', exp:18, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Neha Mehta', spec:'Critical Care', qual:'MD, DM', exp:19, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rahul Joshi', spec:'Pulmonology', qual:'MS', exp:20, shift:'Evening (14:00 - 20:00)', gender:'men' },
  ]),

  ...buildDoctors('hosp_5', [
    { name:'Dr. Rohan Patel', spec:'Orthopedics', qual:'DM', exp:15, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Ananya Verma', spec:'General Medicine', qual:'MCh', exp:16, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Tariq Krishnan', spec:'General Surgery', qual:'MD, DNB', exp:17, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Kavita Pillai', spec:'Critical Care', qual:'MS, DNB', exp:18, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Vikram Mehta', spec:'Family Medicine', qual:'MD', exp:19, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Neha Joshi', spec:'Physical Medicine & Rehabilitation', qual:'MD, DM', exp:20, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rahul Kumar', spec:'Cardiology', qual:'MS', exp:7, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Sneha Bose', spec:'Dermatology', qual:'MD, DNB', exp:8, shift:'Night (20:00 - 08:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_6', [
    { name:'Dr. Ananya Krishnan', spec:'Obstetrics & Gynecology', qual:'MCh', exp:17, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Tariq Pillai', spec:'General Surgery', qual:'MD, DNB', exp:18, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Kavita Mehta', spec:'Neonatology', qual:'MS, DNB', exp:19, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Vikram Joshi', spec:'Maternal-Fetal Medicine', qual:'MD', exp:20, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Neha Kumar', spec:'Emergency Medicine', qual:'MD, DM', exp:7, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rahul Bose', spec:'General Medicine', qual:'MS', exp:8, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Sneha Sinha', spec:'Pediatrics', qual:'MD, DNB', exp:9, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Karan Chandra', spec:'Anesthesiology', qual:'DM', exp:10, shift:'Morning (08:00 - 14:00)', gender:'men' },
  ]),

  ...buildDoctors('hosp_7', [
    { name:'Dr. Tariq Mehta', spec:'Trauma Surgery', qual:'MD, DNB', exp:19, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Kavita Joshi', spec:'General Surgery', qual:'MS, DNB', exp:20, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Vikram Kumar', spec:'Disaster Medicine', qual:'MD', exp:7, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Neha Bose', spec:'Trauma Critical Care', qual:'MD, DM', exp:8, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rahul Sinha', spec:'Orthopedic Trauma', qual:'MS', exp:9, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Sneha Chandra', spec:'Emergency Medicine', qual:'MD, DNB', exp:10, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Karan Malhotra', spec:'Neurosurgery', qual:'DM', exp:11, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Asha Joseph', spec:'Burn Surgery', qual:'MCh', exp:12, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_8', [
    { name:'Dr. Kavita Kumar', spec:'Cardiology', qual:'MS, DNB', exp:7, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Vikram Bose', spec:'Medical Oncology', qual:'MD', exp:8, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Neha Sinha', spec:'General Surgery', qual:'MD, DM', exp:9, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rahul Chandra', spec:'Emergency Medicine', qual:'MS', exp:10, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Sneha Malhotra', spec:'Internal Medicine', qual:'MD, DNB', exp:11, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Karan Joseph', spec:'Radiology', qual:'DM', exp:12, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Asha Sharma', spec:'Nephrology', qual:'MCh', exp:13, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Manoj Rao', spec:'Gastroenterology', qual:'MD, DNB', exp:14, shift:'Night (20:00 - 08:00)', gender:'men' },
  ]),

  ...buildDoctors('hosp_9', [
    { name:'Dr. Vikram Sinha', spec:'Interventional Cardiology', qual:'MD', exp:9, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Neha Chandra', spec:'Electrophysiology', qual:'MD, DM', exp:10, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rahul Malhotra', spec:'Cardiothoracic Surgery', qual:'MS', exp:11, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Sneha Joseph', spec:'Vascular Surgery', qual:'MD, DNB', exp:12, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Karan Sharma', spec:'Internal Medicine', qual:'DM', exp:13, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Asha Rao', spec:'Heart Failure Medicine', qual:'MCh', exp:14, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Manoj Menon', spec:'Cardiac Imaging', qual:'MD, DNB', exp:15, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Divya Iyer', spec:'Preventive Cardiology', qual:'MS, DNB', exp:16, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_10', [
    { name:'Dr. Neha Malhotra', spec:'Neurology', qual:'MD, DM', exp:11, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Rahul Joseph', spec:'Neurosurgery', qual:'MS', exp:12, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Sneha Sharma', spec:'Spine Surgery', qual:'MD, DNB', exp:13, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Karan Rao', spec:'Neurocritical Care', qual:'DM', exp:14, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Asha Menon', spec:'Stroke Medicine', qual:'MCh', exp:15, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Manoj Iyer', spec:'Neurorehabilitation', qual:'MD, DNB', exp:16, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Divya Nair', spec:'Epileptology', qual:'MS, DNB', exp:17, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Vivek Reddy', spec:'Neuroimaging', qual:'MD', exp:18, shift:'Evening (14:00 - 20:00)', gender:'men' },
  ]),

  ...buildDoctors('hosp_11', [
    { name:'Dr. Rahul Sharma', spec:'Medical Oncology', qual:'MS', exp:13, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Sneha Rao', spec:'Surgical Oncology', qual:'MD, DNB', exp:14, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Karan Menon', spec:'Radiation Oncology', qual:'DM', exp:15, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Asha Iyer', spec:'Hematology', qual:'MCh', exp:16, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Manoj Nair', spec:'Palliative Medicine', qual:'MD, DNB', exp:17, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Divya Reddy', spec:'Breast Oncology', qual:'MS, DNB', exp:18, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Vivek Kapoor', spec:'Pediatric Oncology', qual:'MD', exp:19, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Pooja Das', spec:'Interventional Radiology', qual:'MD, DM', exp:20, shift:'Night (20:00 - 08:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_12', [
    { name:'Dr. Sneha Menon', spec:'Gastroenterology', qual:'MD, DNB', exp:15, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Karan Iyer', spec:'Hepatology', qual:'DM', exp:16, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Asha Nair', spec:'GI Surgery', qual:'MCh', exp:17, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Manoj Reddy', spec:'Advanced Endoscopy', qual:'MD, DNB', exp:18, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Divya Kapoor', spec:'Internal Medicine', qual:'MS, DNB', exp:19, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Vivek Das', spec:'Pancreaticobiliary Medicine', qual:'MD', exp:20, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Pooja Patel', spec:'Colorectal Surgery', qual:'MD, DM', exp:7, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Sanjay Verma', spec:'Nutrition Medicine', qual:'MS', exp:8, shift:'Morning (08:00 - 14:00)', gender:'men' },
  ]),

  ...buildDoctors('hosp_13', [
    { name:'Dr. Karan Nair', spec:'Obstetrics & Gynecology', qual:'DM', exp:17, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Asha Reddy', spec:'Pediatrics', qual:'MCh', exp:18, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Manoj Kapoor', spec:'Pediatric Surgery', qual:'MD, DNB', exp:19, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Divya Das', spec:'Neonatology', qual:'MS, DNB', exp:20, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Vivek Patel', spec:'Reproductive Medicine', qual:'MD', exp:7, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Pooja Verma', spec:'Pediatric Cardiology', qual:'MD, DM', exp:8, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Sanjay Krishnan', spec:'Adolescent Medicine', qual:'MS', exp:9, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Nisha Pillai', spec:'Maternal-Fetal Medicine', qual:'MD, DNB', exp:10, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_14', [
    { name:'Dr. Asha Kapoor', spec:'Nephrology', qual:'MCh', exp:19, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Manoj Das', spec:'Renal Transplant', qual:'MD, DNB', exp:20, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Divya Patel', spec:'Urology', qual:'MS, DNB', exp:7, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Vivek Verma', spec:'Dialysis Medicine', qual:'MD', exp:8, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Pooja Krishnan', spec:'Vascular Access Surgery', qual:'MD, DM', exp:9, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Sanjay Pillai', spec:'Critical Care Nephrology', qual:'MS', exp:10, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Nisha Mehta', spec:'Interventional Nephrology', qual:'MD, DNB', exp:11, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Arvind Joshi', spec:'Internal Medicine', qual:'DM', exp:12, shift:'Night (20:00 - 08:00)', gender:'men' },
  ]),

  ...buildDoctors('hosp_15', [
    { name:'Dr. Manoj Patel', spec:'Orthopedic Surgery', qual:'MD, DNB', exp:7, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Divya Verma', spec:'Sports Medicine', qual:'MS, DNB', exp:8, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Vivek Krishnan', spec:'Spine Surgery', qual:'MD', exp:9, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Pooja Pillai', spec:'Joint Replacement', qual:'MD, DM', exp:10, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Sanjay Mehta', spec:'Physical Medicine', qual:'MS', exp:11, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Nisha Joshi', spec:'Pediatric Orthopedics', qual:'MD, DNB', exp:12, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Arvind Kumar', spec:'Trauma Orthopedics', qual:'DM', exp:13, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Priya Bose', spec:'Rheumatology', qual:'MCh', exp:14, shift:'Morning (08:00 - 14:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_16', [
    { name:'Dr. Divya Krishnan', spec:'Dermatology', qual:'MS, DNB', exp:9, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Vivek Pillai', spec:'Dermatologic Surgery', qual:'MD', exp:10, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Pooja Mehta', spec:'Cosmetic Dermatology', qual:'MD, DM', exp:11, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Sanjay Joshi', spec:'Allergy & Immunology', qual:'MS', exp:12, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Nisha Kumar', spec:'Skin Oncology', qual:'MD, DNB', exp:13, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Arvind Bose', spec:'Pediatric Dermatology', qual:'DM', exp:14, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Priya Sinha', spec:'Trichology', qual:'MCh', exp:15, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Siddharth Chandra', spec:'Aesthetic Medicine', qual:'MD, DNB', exp:16, shift:'Evening (14:00 - 20:00)', gender:'men' },
  ]),

  ...buildDoctors('hosp_17', [
    { name:'Dr. Vivek Mehta', spec:'Pulmonology', qual:'MD', exp:11, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Pooja Joshi', spec:'Sleep Medicine', qual:'MD, DM', exp:12, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Sanjay Kumar', spec:'Respiratory Critical Care', qual:'MS', exp:13, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Nisha Bose', spec:'Allergy & Immunology', qual:'MD, DNB', exp:14, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Arvind Sinha', spec:'Thoracic Surgery', qual:'DM', exp:15, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Priya Chandra', spec:'Interventional Pulmonology', qual:'MCh', exp:16, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Siddharth Malhotra', spec:'Internal Medicine', qual:'MD, DNB', exp:17, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Meera Joseph', spec:'Pulmonary Rehabilitation', qual:'MS, DNB', exp:18, shift:'Night (20:00 - 08:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_18', [
    { name:'Dr. Pooja Kumar', spec:'Family Medicine', qual:'MD, DM', exp:13, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Sanjay Bose', spec:'Internal Medicine', qual:'MS', exp:14, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Nisha Sinha', spec:'Pediatrics', qual:'MD, DNB', exp:15, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Arvind Chandra', spec:'Preventive Medicine', qual:'DM', exp:16, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Priya Malhotra', spec:'Geriatrics', qual:'MCh', exp:17, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Siddharth Joseph', spec:'Cardiology', qual:'MD, DNB', exp:18, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Meera Sharma', spec:'Dermatology', qual:'MS, DNB', exp:19, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Rohan Rao', spec:'Womens Health', qual:'MD', exp:20, shift:'Morning (08:00 - 14:00)', gender:'men' },
  ]),

  ...buildDoctors('hosp_19', [
    { name:'Dr. Sanjay Sinha', spec:'Ophthalmology', qual:'MS', exp:15, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Nisha Chandra', spec:'Retina Surgery', qual:'MD, DNB', exp:16, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Arvind Malhotra', spec:'Cornea', qual:'DM', exp:17, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Priya Joseph', spec:'Glaucoma', qual:'MCh', exp:18, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Siddharth Sharma', spec:'Pediatric Ophthalmology', qual:'MD, DNB', exp:19, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Meera Rao', spec:'Cataract Surgery', qual:'MS, DNB', exp:20, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Rohan Menon', spec:'Oculoplasty', qual:'MD', exp:7, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Ananya Iyer', spec:'Neuro-Ophthalmology', qual:'MD, DM', exp:8, shift:'Evening (14:00 - 20:00)', gender:'women' },
  ]),

  ...buildDoctors('hosp_20', [
    { name:'Dr. Nisha Malhotra', spec:'Emergency Medicine', qual:'MD, DNB', exp:17, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Arvind Joseph', spec:'General Surgery', qual:'DM', exp:18, shift:'Night (20:00 - 08:00)', gender:'men' },
    { name:'Dr. Priya Sharma', spec:'Cardiology', qual:'MCh', exp:19, shift:'Morning (08:00 - 14:00)', gender:'women' },
    { name:'Dr. Siddharth Rao', spec:'Neurology', qual:'MD, DNB', exp:20, shift:'Evening (14:00 - 20:00)', gender:'men' },
    { name:'Dr. Meera Menon', spec:'Critical Care', qual:'MS, DNB', exp:7, shift:'Night (20:00 - 08:00)', gender:'women' },
    { name:'Dr. Rohan Iyer', spec:'Orthopedics', qual:'MD', exp:8, shift:'Morning (08:00 - 14:00)', gender:'men' },
    { name:'Dr. Ananya Nair', spec:'Pulmonology', qual:'MD, DM', exp:9, shift:'Evening (14:00 - 20:00)', gender:'women' },
    { name:'Dr. Tariq Reddy', spec:'Radiology', qual:'MS', exp:10, shift:'Night (20:00 - 08:00)', gender:'men' },
  ]),

  ...Object.entries(ADDITIONAL_DOCTOR_SPECS).flatMap(
    ([hospitalId, specs]) => buildDoctors(hospitalId, specs, 9)
  ),
];


export const INITIAL_RESOURCES: Record<string, HospitalResource> = {

  hosp_1: {
    id: 'res_hosp_1',
    hospitalId: 'hosp_1',
    generalBeds: 34,
    totalGeneralBeds: 250,
    icuBeds: 6,
    totalIcuBeds: 45,
    ventilators: 4,
    totalVentilators: 30,
    ambulances: 3,
    totalAmbulances: 14,
    oxygenCylinders: 48,
    totalOxygenCylinders: 300,
    bloodUnits: { 'A+': 24, 'A-': 8, 'B+': 32, 'B-': 6, 'AB+': 14, 'AB-': 4, 'O+': 38, 'O-': 5 },
    lastUpdated: '2026-09-20T21:45:00Z',
  },

  hosp_2: {
    id: 'res_hosp_2',
    hospitalId: 'hosp_2',
    generalBeds: 48,
    totalGeneralBeds: 180,
    icuBeds: 12,
    totalIcuBeds: 35,
    ventilators: 9,
    totalVentilators: 22,
    ambulances: 5,
    totalAmbulances: 10,
    oxygenCylinders: 92,
    totalOxygenCylinders: 220,
    bloodUnits: { 'A+': 18, 'A-': 5, 'B+': 28, 'B-': 9, 'AB+': 10, 'AB-': 3, 'O+': 30, 'O-': 8 },
    lastUpdated: '2026-09-20T21:50:00Z',
  },

  hosp_3: {
    id: 'res_hosp_3',
    hospitalId: 'hosp_3',
    generalBeds: 82,
    totalGeneralBeds: 320,
    icuBeds: 18,
    totalIcuBeds: 60,
    ventilators: 14,
    totalVentilators: 40,
    ambulances: 8,
    totalAmbulances: 18,
    oxygenCylinders: 140,
    totalOxygenCylinders: 400,
    bloodUnits: { 'A+': 40, 'A-': 12, 'B+': 45, 'B-': 15, 'AB+': 22, 'AB-': 8, 'O+': 55, 'O-': 14 },
    lastUpdated: '2026-09-20T22:00:00Z',
  },

  hosp_4: {
    id: 'res_hosp_4',
    hospitalId: 'hosp_4',
    generalBeds: 22,
    totalGeneralBeds: 160,
    icuBeds: 5,
    totalIcuBeds: 40,
    ventilators: 3,
    totalVentilators: 28,
    ambulances: 2,
    totalAmbulances: 12,
    oxygenCylinders: 35,
    totalOxygenCylinders: 350,
    bloodUnits: { 'A+': 12, 'A-': 3, 'B+': 19, 'B-': 4, 'AB+': 6, 'AB-': 2, 'O+': 20, 'O-': 3 },
    lastUpdated: '2026-09-20T21:30:00Z',
  },

  hosp_5: {
    id: 'res_hosp_5',
    hospitalId: 'hosp_5',
    generalBeds: 110,
    totalGeneralBeds: 150,
    icuBeds: 16,
    totalIcuBeds: 20,
    ventilators: 11,
    totalVentilators: 15,
    ambulances: 7,
    totalAmbulances: 8,
    oxygenCylinders: 115,
    totalOxygenCylinders: 150,
    bloodUnits: { 'A+': 28, 'A-': 7, 'B+': 30, 'B-': 8, 'AB+': 16, 'AB-': 4, 'O+': 36, 'O-': 9 },
    lastUpdated: '2026-09-20T22:05:00Z',
  },

  hosp_6: {
    id: 'res_hosp_6',
    hospitalId: 'hosp_6',
    generalBeds: 42,
    totalGeneralBeds: 80,
    icuBeds: 4,
    totalIcuBeds: 12,
    ventilators: 3,
    totalVentilators: 8,
    ambulances: 3,
    totalAmbulances: 6,
    oxygenCylinders: 55,
    totalOxygenCylinders: 90,
    bloodUnits: { 'A+': 14, 'A-': 4, 'B+': 20, 'B-': 5, 'AB+': 8, 'AB-': 2, 'O+': 25, 'O-': 6 },
    lastUpdated: '2026-09-20T22:08:00Z',
  },

  hosp_7: {
    id: 'res_hosp_7',
    hospitalId: 'hosp_7',
    generalBeds: 65,
    totalGeneralBeds: 210,
    icuBeds: 15,
    totalIcuBeds: 50,
    ventilators: 12,
    totalVentilators: 32,
    ambulances: 6,
    totalAmbulances: 15,
    oxygenCylinders: 120,
    totalOxygenCylinders: 280,
    bloodUnits: { 'A+': 32, 'A-': 10, 'B+': 36, 'B-': 12, 'AB+': 18, 'AB-': 6, 'O+': 44, 'O-': 11 },
    lastUpdated: '2026-09-20T22:10:00Z',
  },

  // =====================================================
  // HOSPITAL 8
  // =====================================================

  hosp_8: {
    id: 'res_hosp_8',
    hospitalId: 'hosp_8',
    generalBeds: 76,
    totalGeneralBeds: 280,
    icuBeds: 14,
    totalIcuBeds: 55,
    ventilators: 10,
    totalVentilators: 36,
    ambulances: 6,
    totalAmbulances: 16,
    oxygenCylinders: 125,
    totalOxygenCylinders: 320,
    bloodUnits: { 'A+': 35, 'A-': 9, 'B+': 42, 'B-': 11, 'AB+': 19, 'AB-': 5, 'O+': 48, 'O-': 10 },
    lastUpdated: '2026-09-20T22:15:00Z',
  },

  // =====================================================
  // HOSPITAL 9
  // =====================================================

  hosp_9: {
    id: 'res_hosp_9',
    hospitalId: 'hosp_9',
    generalBeds: 58,
    totalGeneralBeds: 240,
    icuBeds: 20,
    totalIcuBeds: 48,
    ventilators: 15,
    totalVentilators: 34,
    ambulances: 7,
    totalAmbulances: 14,
    oxygenCylinders: 132,
    totalOxygenCylinders: 300,
    bloodUnits: { 'A+': 31, 'A-': 8, 'B+': 39, 'B-': 10, 'AB+': 17, 'AB-': 5, 'O+': 51, 'O-': 12 },
    lastUpdated: '2026-09-20T22:20:00Z',
  },

  // =====================================================
  // HOSPITAL 10
  // =====================================================

  hosp_10: {
    id: 'res_hosp_10',
    hospitalId: 'hosp_10',
    generalBeds: 64,
    totalGeneralBeds: 260,
    icuBeds: 18,
    totalIcuBeds: 52,
    ventilators: 13,
    totalVentilators: 38,
    ambulances: 6,
    totalAmbulances: 15,
    oxygenCylinders: 118,
    totalOxygenCylinders: 310,
    bloodUnits: { 'A+': 29, 'A-': 7, 'B+': 37, 'B-': 9, 'AB+': 15, 'AB-': 4, 'O+': 46, 'O-': 10 },
    lastUpdated: '2026-09-20T22:25:00Z',
  },

  // =====================================================
  // HOSPITAL 11
  // =====================================================

  hosp_11: {
    id: 'res_hosp_11',
    hospitalId: 'hosp_11',
    generalBeds: 72,
    totalGeneralBeds: 300,
    icuBeds: 16,
    totalIcuBeds: 50,
    ventilators: 12,
    totalVentilators: 35,
    ambulances: 7,
    totalAmbulances: 16,
    oxygenCylinders: 145,
    totalOxygenCylinders: 360,
    bloodUnits: { 'A+': 42, 'A-': 11, 'B+': 48, 'B-': 13, 'AB+': 21, 'AB-': 6, 'O+': 58, 'O-': 14 },
    lastUpdated: '2026-09-20T22:30:00Z',
  },

  // =====================================================
  // HOSPITAL 12
  // =====================================================

  hosp_12: {
    id: 'res_hosp_12',
    hospitalId: 'hosp_12',
    generalBeds: 55,
    totalGeneralBeds: 220,
    icuBeds: 11,
    totalIcuBeds: 38,
    ventilators: 8,
    totalVentilators: 26,
    ambulances: 5,
    totalAmbulances: 12,
    oxygenCylinders: 96,
    totalOxygenCylinders: 260,
    bloodUnits: { 'A+': 25, 'A-': 6, 'B+': 34, 'B-': 8, 'AB+': 13, 'AB-': 4, 'O+': 40, 'O-': 9 },
    lastUpdated: '2026-09-20T22:35:00Z',
  },

  // =====================================================
  // HOSPITAL 13
  // =====================================================

  hosp_13: {
    id: 'res_hosp_13',
    hospitalId: 'hosp_13',
    generalBeds: 61,
    totalGeneralBeds: 230,
    icuBeds: 13,
    totalIcuBeds: 42,
    ventilators: 9,
    totalVentilators: 28,
    ambulances: 6,
    totalAmbulances: 13,
    oxygenCylinders: 108,
    totalOxygenCylinders: 280,
    bloodUnits: { 'A+': 30, 'A-': 7, 'B+': 36, 'B-': 10, 'AB+': 15, 'AB-': 4, 'O+': 44, 'O-': 10 },
    lastUpdated: '2026-09-20T22:40:00Z',
  },

  // =====================================================
  // HOSPITAL 14
  // =====================================================

  hosp_14: {
    id: 'res_hosp_14',
    hospitalId: 'hosp_14',
    generalBeds: 47,
    totalGeneralBeds: 190,
    icuBeds: 15,
    totalIcuBeds: 40,
    ventilators: 11,
    totalVentilators: 27,
    ambulances: 5,
    totalAmbulances: 11,
    oxygenCylinders: 87,
    totalOxygenCylinders: 230,
    bloodUnits: { 'A+': 23, 'A-': 6, 'B+': 31, 'B-': 7, 'AB+': 12, 'AB-': 3, 'O+': 37, 'O-': 8 },
    lastUpdated: '2026-09-20T22:45:00Z',
  },

  // =====================================================
  // HOSPITAL 15
  // =====================================================

  hosp_15: {
    id: 'res_hosp_15',
    hospitalId: 'hosp_15',
    generalBeds: 69,
    totalGeneralBeds: 250,
    icuBeds: 12,
    totalIcuBeds: 44,
    ventilators: 8,
    totalVentilators: 30,
    ambulances: 6,
    totalAmbulances: 14,
    oxygenCylinders: 112,
    totalOxygenCylinders: 290,
    bloodUnits: { 'A+': 27, 'A-': 7, 'B+': 35, 'B-': 9, 'AB+': 14, 'AB-': 4, 'O+': 42, 'O-': 9 },
    lastUpdated: '2026-09-20T22:50:00Z',
  },

  // =====================================================
  // HOSPITAL 16
  // =====================================================

  hosp_16: {
    id: 'res_hosp_16',
    hospitalId: 'hosp_16',
    generalBeds: 38,
    totalGeneralBeds: 150,
    icuBeds: 8,
    totalIcuBeds: 25,
    ventilators: 5,
    totalVentilators: 18,
    ambulances: 4,
    totalAmbulances: 9,
    oxygenCylinders: 64,
    totalOxygenCylinders: 180,
    bloodUnits: { 'A+': 19, 'A-': 5, 'B+': 27, 'B-': 6, 'AB+': 9, 'AB-': 3, 'O+': 33, 'O-': 7 },
    lastUpdated: '2026-09-20T22:55:00Z',
  },

  // =====================================================
  // HOSPITAL 17
  // =====================================================

  hosp_17: {
    id: 'res_hosp_17',
    hospitalId: 'hosp_17',
    generalBeds: 52,
    totalGeneralBeds: 210,
    icuBeds: 14,
    totalIcuBeds: 45,
    ventilators: 10,
    totalVentilators: 32,
    ambulances: 5,
    totalAmbulances: 12,
    oxygenCylinders: 101,
    totalOxygenCylinders: 250,
    bloodUnits: { 'A+': 24, 'A-': 6, 'B+': 32, 'B-': 8, 'AB+': 11, 'AB-': 3, 'O+': 39, 'O-': 9 },
    lastUpdated: '2026-09-20T23:00:00Z',
  },

  // =====================================================
  // HOSPITAL 18
  // =====================================================

  hosp_18: {
    id: 'res_hosp_18',
    hospitalId: 'hosp_18',
    generalBeds: 92,
    totalGeneralBeds: 140,
    icuBeds: 7,
    totalIcuBeds: 18,
    ventilators: 4,
    totalVentilators: 12,
    ambulances: 5,
    totalAmbulances: 8,
    oxygenCylinders: 73,
    totalOxygenCylinders: 120,
    bloodUnits: { 'A+': 21, 'A-': 5, 'B+': 29, 'B-': 7, 'AB+': 10, 'AB-': 3, 'O+': 35, 'O-': 8 },
    lastUpdated: '2026-09-20T23:05:00Z',
  },

  // =====================================================
  // HOSPITAL 19
  // =====================================================

  hosp_19: {
    id: 'res_hosp_19',
    hospitalId: 'hosp_19',
    generalBeds: 43,
    totalGeneralBeds: 170,
    icuBeds: 9,
    totalIcuBeds: 28,
    ventilators: 6,
    totalVentilators: 20,
    ambulances: 4,
    totalAmbulances: 10,
    oxygenCylinders: 78,
    totalOxygenCylinders: 200,
    bloodUnits: { 'A+': 22, 'A-': 5, 'B+': 30, 'B-': 7, 'AB+': 11, 'AB-': 3, 'O+': 34, 'O-': 8 },
    lastUpdated: '2026-09-20T23:10:00Z',
  },

  // =====================================================
  // HOSPITAL 20
  // =====================================================

  hosp_20: {
    id: 'res_hosp_20',
    hospitalId: 'hosp_20',
    generalBeds: 57,
    totalGeneralBeds: 240,
    icuBeds: 17,
    totalIcuBeds: 48,
    ventilators: 13,
    totalVentilators: 34,
    ambulances: 7,
    totalAmbulances: 15,
    oxygenCylinders: 124,
    totalOxygenCylinders: 300,
    bloodUnits: { 'A+': 33, 'A-': 8, 'B+': 41, 'B-': 11, 'AB+': 18, 'AB-': 5, 'O+': 49, 'O-': 12 },
    lastUpdated: '2026-09-20T23:15:00Z',
  },

};


export const INITIAL_EVENTS: CrisisEvent[] = [

  {

    id: 'evt_001',

    eventCode: 'CRISIS-CYC-2026-04',

    title: 'Cyclone Michaung Surge & Flash Inundation',

    eventType: 'CYCLONE',

    severity: 'CRITICAL',

    status: 'ACTIVE',

    location: {

      name: 'Coastal Bayfront & Central Urban Basin',

      lat: 13.0650,

      lng: 80.2600,

    },

    radiusKm: 38,

    weatherContext: {

      source: 'Open-Meteo API',

      windSpeedKmh: 124,

      precipitationMm: 198,

      temperatureC: 24.5,

      floodRiskIndex: 94,

    },

    startedAt: '2026-09-20T14:00:00Z',

    summary: 'Category-4 equivalent storm surge with severe arterial flooding. Hospital access corridors cut off; emergency trauma & hypothermia surge anticipated across low-lying coastal healthcare facilities.',

  },

  {

    id: 'evt_002',

    eventCode: 'CRISIS-EPI-2026-02',

    title: 'Monsoon Arboviral / Dengue Type-3 Epidemic Cluster',

    eventType: 'EPIDEMIC',

    severity: 'HIGH',

    status: 'MONITORING',

    location: {

      name: 'Northern Municipal Industrial Corridors',

      lat: 13.1150,

      lng: 80.2200,

    },

    radiusKm: 25,

    weatherContext: {

      source: 'Open-Meteo API',

      windSpeedKmh: 22,

      precipitationMm: 65,

      temperatureC: 31.0,

      floodRiskIndex: 58,

    },

    startedAt: '2026-09-17T09:00:00Z',

    summary: 'Sharp rise in platelet depletion and hemorrhagic fever cases. High strain on ICU isolation and blood component centrifuges.',

  },

  {

    id: 'evt_003',

    eventCode: 'CRISIS-HEAT-2026-01',

    title: 'High-Thermal Atmospheric Heat Dome Warning',

    eventType: 'HEATWAVE',

    severity: 'MODERATE',

    status: 'RESOLVED',

    location: {

      name: 'South Western Inland Plains',

      lat: 12.9800,

      lng: 80.1500,

    },

    radiusKm: 50,

    startedAt: '2026-08-10T11:00:00Z',

    summary: 'Resolved. 42C peak temperatures managed through decentralized electrolyte and hydration stations.',

  },

];



export const INITIAL_PREDICTIONS: SurgePrediction[] = [

  {

    id: 'pred_001',

    eventId: 'evt_001',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    demandSurgeFactor: 2.85,

    expectedShortage: {

      generalBeds: 45,

      icuBeds: 14,

      ventilators: 8,

      oxygenCylinders: 75,

    },

    riskLevel: 'EXTREME',

    confidenceScore: 94.6,

    generatedAt: '2026-09-20T21:40:00Z',

    remedyAction: 'Divert low-risk elective procedures to Highland Suburban; reserve all ICU ventilators for storm hypothermia & crush trauma.',

  },

  {

    id: 'pred_002',

    eventId: 'evt_001',

    hospitalId: 'hosp_2',

    hospitalName: 'St. Jude Memorial Care',

    demandSurgeFactor: 2.35,

    expectedShortage: {

      generalBeds: 28,

      icuBeds: 6,

      ventilators: 4,

      oxygenCylinders: 40,

    },

    riskLevel: 'HIGH',

    confidenceScore: 91.2,

    generatedAt: '2026-09-20T21:40:00Z',

    remedyAction: 'Deploy coastal flood gates, mobilize inflatable triage tents, requisition 20 standby oxygen manifolds.',

  },

  {

    id: 'pred_003',

    eventId: 'evt_001',

    hospitalId: 'hosp_3',

    hospitalName: 'Apollo Regional Health Sciences',

    demandSurgeFactor: 1.85,

    expectedShortage: {

      generalBeds: 15,

      icuBeds: 4,

      ventilators: 2,

      oxygenCylinders: 25,

    },

    riskLevel: 'MODERATE',

    confidenceScore: 93.0,

    generatedAt: '2026-09-20T21:40:00Z',

    remedyAction: 'Designated as Tier-1 neuro and cardiothoracic escalation buffer; expand telemetry nursing shifts.',

  },

  {

    id: 'pred_004',

    eventId: 'evt_001',

    hospitalId: 'hosp_4',

    hospitalName: 'City Trauma & Infectious Disease Institute',

    demandSurgeFactor: 2.6,

    expectedShortage: {

      generalBeds: 38,

      icuBeds: 11,

      ventilators: 9,

      oxygenCylinders: 85,

    },

    riskLevel: 'EXTREME',

    confidenceScore: 92.4,

    generatedAt: '2026-09-20T21:40:00Z',

    remedyAction: 'Dual crisis overlap (Flood + Dengue). Expedite blood bank component logistics and reserve ventilator bank.',

  },

  {

    id: 'pred_005',

    eventId: 'evt_001',

    hospitalId: 'hosp_5',

    hospitalName: 'Highland Suburban Medical Center',

    demandSurgeFactor: 1.15,

    expectedShortage: {

      generalBeds: 0,

      icuBeds: 0,

      ventilators: 0,

      oxygenCylinders: 0,

    },

    riskLevel: 'LOW',

    confidenceScore: 96.1,

    generatedAt: '2026-09-20T21:40:00Z',

    remedyAction: 'Designated recipient sanctuary for diverted non-critical patients; open secondary recovery ward B.',

  },

  {

    id: 'pred_006',

    eventId: 'evt_001',

    hospitalId: 'hosp_6',

    hospitalName: 'Bayfront Community Clinic & Maternity',

    demandSurgeFactor: 2.1,

    expectedShortage: {

      generalBeds: 18,

      icuBeds: 3,

      ventilators: 2,

      oxygenCylinders: 15,

    },

    riskLevel: 'HIGH',

    confidenceScore: 90.5,

    generatedAt: '2026-09-20T21:40:00Z',

    remedyAction: 'Reinforce maternal and pediatric triage; establish high-ground backup power for neonatal warmers.',

  },

  {

    id: 'pred_007',

    eventId: 'evt_001',

    hospitalId: 'hosp_7',

    hospitalName: 'Tambaram Apex Trauma & Critical Care',

    demandSurgeFactor: 2.45,

    expectedShortage: {

      generalBeds: 30,

      icuBeds: 8,

      ventilators: 5,

      oxygenCylinders: 45,

    },

    riskLevel: 'EXTREME',

    confidenceScore: 93.8,

    generatedAt: '2026-09-20T21:40:00Z',

    remedyAction: 'South highway trauma corridor activation; mobilize blood bank surge reserves and standby surgery teams.',

  },

];



export const INITIAL_APPOINTMENTS: Appointment[] = [

  {

    id: 'apt_101',

    patientId: 'user_pat_1',

    patientName: 'Ananya Sharma',

    patientPhone: '+91 98401 23456',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    doctorId: 'doc_hosp_1_2',

    doctorName: 'Dr. Priya Nambiar',

    doctorSpecialty: 'Critical Care & Pulmonology',

    slot: '10:30 AM',

    date: '2026-09-22',

    type: 'PREVENTIVE',

    status: 'DEFERRED',

    approvalType: 'AUTO_EVENT_CONDITIONED',

    automationReason: 'Event Policy #C19-SURGE: Non-urgent preventive pulmonary checkup automatically deferred due to active Cyclone Michaung Level-4 Trauma Redirection Protocol at Metro Apex.',

    symptoms: 'Follow-up for mild seasonal wheezing and peak flow rate check',

    createdAt: '2026-09-19T08:30:00Z',

  },

  {

    id: 'apt_102',

    patientId: 'pat_guest_2',

    patientName: 'Karthik Raman',

    patientPhone: '+91 94440 55123',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    doctorId: 'doc_hosp_1_1',

    doctorName: 'Dr. Arvind Swaminathan',

    doctorSpecialty: 'Emergency Medicine',

    slot: '11:15 AM',

    date: '2026-09-21',

    type: 'URGENT',

    status: 'CONFIRMED',

    approvalType: 'AUTO_EVENT_CONDITIONED',

    automationReason: 'Event Policy #C19-URGENT: High triage priority granted immediately; acute trauma / laceration symptoms match crisis response intake criteria.',

    symptoms: 'Deep laceration sustained from windborne storm debris',

    createdAt: '2026-09-20T16:15:00Z',

  },

  {

    id: 'apt_103',

    patientId: 'pat_guest_3',

    patientName: 'Lakshmi Narayanan',

    patientPhone: '+91 98841 87654',

    hospitalId: 'hosp_3',

    hospitalName: 'Apollo Regional Health Sciences',

    doctorId: 'doc_hosp_3_5',

    doctorName: 'Dr. Rohan Kulkarni',

    doctorSpecialty: 'Interventional Cardiology',

    slot: '02:00 PM',

    date: '2026-09-21',

    type: 'SPECIALIST',

    status: 'CONFIRMED',

    approvalType: 'MANUAL_REVIEW',

    symptoms: 'Post-angioplasty telemetry review and ECG stress assessment',

    createdAt: '2026-09-19T11:20:00Z',

  },

{
  id: 'apt_104',
  patientId: 'pat_guest_4',
  patientName: 'Devanathan Pillai',
  patientPhone: '+91 91760 33445',
  hospitalId: 'hosp_5',
  hospitalName: 'Highland Suburban Medical Center',
  doctorId: 'doc_hosp_5_2',
  doctorName: 'Dr. Ananya Verma',
  doctorSpecialty: 'General Medicine',
  slot: '09:00 AM',
  date: '2026-09-22',
  type: 'ROUTINE',
  status: 'CONFIRMED',
  approvalType: 'AUTO_EVENT_CONDITIONED',
  automationReason: 'Event Policy #DIVERT-FLOW: Diverted from Metro Apex to Highland Suburban sanctuary clinic with zero wait times and guaranteed bed reservation.',
  symptoms: 'Hypertension prescription refill and metabolic blood work review',
  createdAt: '2026-09-20T17:00:00Z',
},

];



export const INITIAL_EMERGENCIES: Emergency[] = [

  {

    id: 'emg_901',

    patientId: 'pat_emg_1',

    patientName: 'Murugan Selvam',

    patientPhone: '+91 98409 11223',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    severity: 'CRITICAL',

    conditionDescription: 'Severe blunt chest trauma from collapsed masonry; oxygen saturation dropping below 82%',

    resourceRequired: 'ICU',

    coordinates: { lat: 13.0721, lng: 80.2589 },

    distanceKm: 3.4,

    etaMinutes: 7,

    status: 'IN_TRANSIT',

    dispatchedAt: '2026-09-20T22:04:00Z',

    trackingUpdates: [

      '22:04 - SOS Triggered: Nearest ambulance Amb-04 dispatched from Metro Apex Depo',

      '22:06 - Haversine/OSRM dynamic routing active: Avoiding inundated EVR Periyar Salai',

      '22:09 - Paramedic vitals stream connected: High flow O2 administered, ICU Bed #04 pre-reserved',

    ],

  },

  {

    id: 'emg_902',

    patientId: 'pat_emg_2',

    patientName: 'Sneha Chawla',

    patientPhone: '+91 99620 44882',

    hospitalId: 'hosp_4',

    hospitalName: 'City Trauma & Infectious Disease Institute',

    severity: 'CRITICAL',

    conditionDescription: 'Severe respiratory distress with acute pulmonary edema exacerbated by water aspiration',

    resourceRequired: 'VENTILATOR',

    coordinates: { lat: 13.1090, lng: 80.2310 },

    distanceKm: 2.1,

    etaMinutes: 4,

    status: 'ACCEPTED',

    dispatchedAt: '2026-09-20T21:58:00Z',

    trackingUpdates: [

      '21:58 - Dispatch confirmed',

      '22:02 - Patient on board, Ventilator Unit V-08 locked in Isolation Resus Room 2',

    ],

  },

  {

    id: 'emg_903',

    patientId: 'pat_emg_3',

    patientName: 'Gopinath Rao',

    patientPhone: '+91 97910 88221',

    hospitalId: 'hosp_2',

    hospitalName: 'St. Jude Memorial Care',

    severity: 'HIGH',

    conditionDescription: 'Elderly hypothermia and cardiac arrhythmia following coastal storm surge evacuation',

    resourceRequired: 'AMBULANCE',

    coordinates: { lat: 13.0310, lng: 80.2710 },

    distanceKm: 4.8,

    etaMinutes: 11,

    status: 'DISPATCHED',

    dispatchedAt: '2026-09-20T22:10:00Z',

    trackingUpdates: [

      '22:10 - Emergency call converted; Amb-02 moving along Coastal Marina corridor with siren strobe',

    ],

  },

];



export const INITIAL_AUDITS: ResourceAudit[] = [

  {

    id: 'aud_801',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    resourceType: 'ICU Beds',

    previousValue: 10,

    newValue: 6,

    delta: -4,

    actor: 'Dr. Arvind Swaminathan (ER Director)',

    reason: 'Emergency admissions from Coastal Flood Zone Sector 3 crush injuries',

    timestamp: '2026-09-20T21:20:00Z',

  },

  {

    id: 'aud_802',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    resourceType: 'Oxygen Cylinders',

    previousValue: 72,

    newValue: 48,

    delta: -24,

    actor: 'Automation Policy Engine (Pipeline #PL-772)',

    reason: 'Auto-reallocated 24 jumbo cylinders to Trauma Resuscitation Bay 1 ahead of cyclone peak landfall',

    timestamp: '2026-09-20T20:15:00Z',

  },

  {

    id: 'aud_803',

    hospitalId: 'hosp_4',

    hospitalName: 'City Trauma & Infectious Disease Institute',

    resourceType: 'Ventilators',

    previousValue: 7,

    newValue: 3,

    delta: -4,

    actor: 'Dr. Priya Nambiar (Pulmonary Chief)',

    reason: 'Critical dengue shock syndrome and respiratory aspiration surge intake',

    timestamp: '2026-09-20T19:40:00Z',

  },

  {

    id: 'aud_804',

    hospitalId: 'hosp_5',

    hospitalName: 'Highland Suburban Medical Center',

    resourceType: 'General Beds',

    previousValue: 135,

    newValue: 110,

    delta: -25,

    actor: 'Central Command Interceptor',

    reason: 'Received diverted non-critical patients from coastal inundation zones',

    timestamp: '2026-09-20T18:00:00Z',

  },

];



export const INITIAL_SNAPSHOTS: ResourceSnapshot[] = [

  {

    id: 'snp_01',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    timestamp: '2026-09-20T16:00:00Z',

    generalBedsOccupied: 160,

    icuOccupied: 28,

    ventilatorsInUse: 18,

    surgeMultiplier: 1.2,

  },

  {

    id: 'snp_02',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    timestamp: '2026-09-20T18:00:00Z',

    generalBedsOccupied: 185,

    icuOccupied: 32,

    ventilatorsInUse: 22,

    surgeMultiplier: 1.8,

  },

  {

    id: 'snp_03',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    timestamp: '2026-09-20T20:00:00Z',

    generalBedsOccupied: 204,

    icuOccupied: 36,

    ventilatorsInUse: 25,

    surgeMultiplier: 2.3,

  },

  {

    id: 'snp_04',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    timestamp: '2026-09-20T22:00:00Z',

    generalBedsOccupied: 216,

    icuOccupied: 39,

    ventilatorsInUse: 26,

    surgeMultiplier: 2.85,

  },

];



export const INITIAL_PIPELINE_EXECUTIONS: PipelineExecution[] = [

  {

    id: 'pipe_exec_01',

    trigger: 'CRISIS_SENSOR_THRESHOLD',

    startTime: '2026-09-20T21:38:12Z',

    endTime: '2026-09-20T21:38:44Z',

    status: 'SUCCESS',

    affectedHospitalsCount: 5,

    autoTriageActionsCount: 42,

    eventId: 'evt_001',

    eventTitle: 'Cyclone Michaung Surge & Flash Inundation',

    logs: [

      '[21:38:12] Pipeline initiated: Open-Meteo API regional weather ingest triggered (Wind 124km/h, Rain 198mm)',

      '[21:38:16] Ingested live baseline metrics from 5 registered hospitals in 38km impact radius',

      '[21:38:22] Python Flask AI Service: Random Forest ensemble executed (100 estimators, depth=14)',

      '[21:38:28] Demand Surge Factor computed: Metro Apex (2.85x), St. Jude (2.35x), City Trauma (2.60x)',

      '[21:38:33] Shortage equation solved: Metro Apex ICU deficit = 14 beds, Highland Suburban safe buffer = +110 beds',

      '[21:38:39] Policy Engine applied: 28 non-urgent appointments auto-deferred; 14 non-critical patients redirected',

      '[21:38:44] Telephony & Push Dispatcher: 42 idempotent SMS/Voice notices sent. Snapshots committed to audit storage.',

    ],

  },

  {

    id: 'pipe_exec_02',

    trigger: 'SCHEDULED',

    startTime: '2026-09-20T18:00:00Z',

    endTime: '2026-09-20T18:00:26Z',

    status: 'SUCCESS',

    affectedHospitalsCount: 5,

    autoTriageActionsCount: 16,

    eventId: 'evt_001',

    eventTitle: 'Cyclone Michaung Surge & Flash Inundation',

    logs: [

      '[18:00:00] Scheduled 6-hour pipeline run triggered by cron',

      '[18:00:10] Random forest inference: Early surge curve detected at coastal edge',

      '[18:00:26] Automated pre-alert notifications delivered to emergency medical directors',

    ],

  },

];



export const INITIAL_NOTIFICATIONS: NotificationRecord[] = [

  {

    id: 'notif_001',

    idempotencyKey: 'REM-24H-APT-101-20260921',

    recipient: 'Ananya Sharma',

    phone: '+91 98401 23456',

    channel: 'SMS Telephony Gateway',

    content: '[AegisHealth Notice] Your appointment for 2026-09-22 has been DEFERRED under Cyclone Michaung Trauma Redirection Policy. Rescheduling link sent.',

    status: 'SIMULATED',

    timestamp: '2026-09-20T21:42:10Z',

    category: 'APPOINTMENT_REMINDER',

  },

  {

    id: 'notif_002',

    idempotencyKey: 'CRISIS-SURGE-HOSP-001-20260920-22',

    recipient: 'Metro Apex ER Command',

    phone: '+91 44 2530 0001',

    channel: 'Voice Telephony API',

    content: 'CRITICAL ALERT: Cyclone Michaung surge factor adjusted to 2.85x. Predicted ICU shortage within 3 hours. Non-urgent divert protocol engaged.',

    status: 'SIMULATED',

    timestamp: '2026-09-20T21:39:00Z',

    category: 'CRISIS_SURGE_ALERT',

  },

  {

    id: 'notif_003',

    idempotencyKey: 'EMG-DISPATCH-EMG-901-20260920',

    recipient: 'Murugan Selvam (Attendant)',

    phone: '+91 98409 11223',

    channel: 'SMS Telephony Gateway',

    content: 'AMBULANCE EN ROUTE: Amb-04 dispatched from Metro Apex. ETA 7 mins. Paramedic contact: +91 98400 99881.',

    status: 'SIMULATED',

    timestamp: '2026-09-20T22:04:15Z',

    category: 'EMERGENCY_DISPATCH',

  },

  {

    id: 'notif_004',

    idempotencyKey: 'REM-5H-APT-102-20260921',

    recipient: 'Karthik Raman',

    phone: '+91 94440 55123',

    channel: 'SMS Telephony Gateway',

    content: 'URGENT APPOINTMENT CONFIRMED: Dr. Arvind Swaminathan is expecting you at 11:15 AM at Metro Apex ER Triage Desk #1.',

    status: 'SIMULATED',

    timestamp: '2026-09-20T20:15:00Z',

    category: 'APPOINTMENT_REMINDER',

  },

];



// Historical model evaluation observations (Section 5: Predicted vs Actual Analysis)

export const INITIAL_MODEL_EVALUATIONS: ModelEvaluationObservation[] = [

  {

    id: 'eval_01',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    timestamp: '2026-09-20T12:00:00Z',

    predictedDemand: 48,

    actualDemand: 51,

    error: 3,

    absoluteError: 3,

    squaredError: 9,

    surgeMultiplier: 2.1,

  },

  {

    id: 'eval_02',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    timestamp: '2026-09-20T16:00:00Z',

    predictedDemand: 62,

    actualDemand: 59,

    error: -3,

    absoluteError: 3,

    squaredError: 9,

    surgeMultiplier: 2.4,

  },

  {

    id: 'eval_03',

    hospitalId: 'hosp_1',

    hospitalName: 'Metro Apex General Hospital',

    timestamp: '2026-09-20T20:00:00Z',

    predictedDemand: 75,

    actualDemand: 78,

    error: 3,

    absoluteError: 3,

    squaredError: 9,

    surgeMultiplier: 2.85,

  },

  {

    id: 'eval_04',

    hospitalId: 'hosp_2',

    hospitalName: 'St. Jude Memorial Care',

    timestamp: '2026-09-20T14:00:00Z',

    predictedDemand: 34,

    actualDemand: 32,

    error: -2,

    absoluteError: 2,

    squaredError: 4,

    surgeMultiplier: 1.9,

  },

  {

    id: 'eval_05',

    hospitalId: 'hosp_2',

    hospitalName: 'St. Jude Memorial Care',

    timestamp: '2026-09-20T19:00:00Z',

    predictedDemand: 46,

    actualDemand: 49,

    error: 3,

    absoluteError: 3,

    squaredError: 9,

    surgeMultiplier: 2.35,

  },

  {

    id: 'eval_06',

    hospitalId: 'hosp_4',

    hospitalName: 'City Trauma & Infectious Disease Institute',

    timestamp: '2026-09-20T16:00:00Z',

    predictedDemand: 54,

    actualDemand: 56,

    error: 2,

    absoluteError: 2,

    squaredError: 4,

    surgeMultiplier: 2.2,

  },

  {

    id: 'eval_07',

    hospitalId: 'hosp_4',

    hospitalName: 'City Trauma & Infectious Disease Institute',

    timestamp: '2026-09-20T21:00:00Z',

    predictedDemand: 68,

    actualDemand: 65,

    error: -3,

    absoluteError: 3,

    squaredError: 9,

    surgeMultiplier: 2.6,

  },

];



// Initial Patient AI Chatbot Triage Records (reflected into SuperAdmin Intelligence Analytics)

export const INITIAL_PATIENT_TRIAGE_SESSIONS: PatientTriageRecord[] = [

  {

    id: 'trg_001',

    patientId: 'user_pat_1',

    patientName: 'Ananya Sharma',

    timestamp: '2026-09-20T21:15:00Z',

    symptomsText: 'Persistent wheezing and chest constriction after walking through waterlogged street; history of asthma.',

    symptomCategory: 'Respiratory',

    urgencyLevel: 'HIGH',

    recommendedAction: 'Immediate nebulization and oxygen saturation check; avoid flood waters.',

    suggestedHospitalId: 'hosp_1',

    suggestedHospitalName: 'Metro Apex General Hospital',

    vitalFlags: ['SpO2 Risk < 94%', 'Asthma Exacerbation'],

    sosDispatched: false,

  },

  {

    id: 'trg_002',

    patientId: 'user_pat_2',

    patientName: 'Karthik Raman',

    timestamp: '2026-09-20T21:40:00Z',

    symptomsText: 'High fever for 4 days, severe retro-orbital eye pain, petechial rash on forearms.',

    symptomCategory: 'Infectious',

    urgencyLevel: 'HIGH',

    recommendedAction: 'Platelet count check & Dengue NS1 antigen panel at City Trauma Epidemic unit.',

    suggestedHospitalId: 'hosp_4',

    suggestedHospitalName: 'City Trauma & Infectious Disease Institute',

    vitalFlags: ['Thrombocytopenia Warning', 'High Fever (103F)'],

    sosDispatched: false,

  },

  {

    id: 'trg_003',

    patientId: 'user_pat_3',

    patientName: 'Suresh Kumar',

    timestamp: '2026-09-20T22:05:00Z',

    symptomsText: 'Sudden crushing retrosternal chest pain radiating to left jaw, diaphoresis and breathlessness.',

    symptomCategory: 'Cardiac',

    urgencyLevel: 'CRITICAL',

    recommendedAction: 'EMERGENCY: Acute Coronary Syndrome protocol initiated. 1-Click SOS Ambulance dispatched.',

    suggestedHospitalId: 'hosp_3',

    suggestedHospitalName: 'Apollo Regional Health Sciences',

    vitalFlags: ['Suspected STEMI', 'Critical Triage'],

    sosDispatched: true,

  },

  {

    id: 'trg_004',

    patientId: 'user_pat_4',

    patientName: 'Meenakshi Sundaram',

    timestamp: '2026-09-20T22:15:00Z',

    symptomsText: 'Deep laceration on right thigh from metal debris in water; active bleeding stopped with tourniquet.',

    symptomCategory: 'Trauma',

    urgencyLevel: 'HIGH',

    recommendedAction: 'Tetanus toxoid booster, surgical debridement and wound closure at Tambaram Apex.',

    suggestedHospitalId: 'hosp_7',

    suggestedHospitalName: 'Tambaram Apex Trauma & Critical Care',

    vitalFlags: ['Debris Contamination', 'Tetanus Risk'],

    sosDispatched: false,

  },

];
