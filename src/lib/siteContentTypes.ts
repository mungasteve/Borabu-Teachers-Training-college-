import {
  ANNEX_5_CORE_ITEMS,
  ANNEX_5_OTHER_ITEMS,
  ANNEX_5_TERMLY_BREAKDOWN,
  ANNEX_5_TITLE,
  COLLEGE_INFO,
  type OfficialFeeLine,
} from '@/lib/collegeInfo';

export const NEWS_CATEGORIES = [
  'Admissions',
  'Procurement',
  'Academic',
  'Workshops',
  'Technology',
  'Events',
  'General',
] as const;

export interface NewsArticleRecord {
  id: string;
  title: string;
  category: string;
  dateLabel: string;
  excerpt: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  isPublished: boolean;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface FeeScheduleContent {
  badgeLabel: string;
  pageTitle: string;
  pageDescription: string;
  sheetCollegeName: string;
  sheetTitle: string;
  sheetSubtitle: string;
  footnote: string;
  scanImageUrl: string;
  scanDownloadName: string;
  coreItems: OfficialFeeLine[];
  otherItems: OfficialFeeLine[];
  termlyBreakdown: OfficialFeeLine[];
  otherProgrammesNote: string;
  otherProgrammesSubnote: string;
  nonBoardingNote: string;
}

export interface CollegeProfileContent {
  name: string;
  shortName: string;
  postalAddress: string;
  physicalLocation: string;
  county: string;
  phones: string[];
  email: string;
  officeHours: string;
  mapsUrl: string;
  bankName: string;
  bankBranch: string;
  accountName: string;
  accountNumber: string;
  mpesaPaybill: string;
  mpesaAccountFormat: string;
  historyParagraph1: string;
  historyParagraph2: string;
  mission: string;
  vision: string;
  motto: string;
  mottoSubtext: string;
  heroAnnouncement: string;
}

export interface LeadershipMember {
  id: string;
  tier: string;
  office: string;
  personName: string;
  statusNote: string;
  unit: string;
  bio: string;
  photoUrl: string;
}

export interface FaqEntry {
  id: string;
  category: 'admissions' | 'fees' | 'programmes' | 'campus' | 'certification';
  question: string;
  answer: string;
}

export const FAQ_CATEGORIES: { key: FaqEntry['category']; label: string }[] = [
  { key: 'admissions', label: 'Admissions & Qualifications' },
  { key: 'fees', label: 'Fees & Payments' },
  { key: 'programmes', label: 'CBC Programmes & Upgrades' },
  { key: 'campus', label: 'Hostels & Campus Life' },
  { key: 'certification', label: 'TSC & Accreditation' },
];

export interface GalleryEntry {
  id: string;
  title: string;
  category: string;
  description: string;
  imageUrl: string;
}

export interface PublicSiteContent {
  feeStructure: FeeScheduleContent;
  collegeProfile: CollegeProfileContent;
  leadership: LeadershipMember[];
  faqs: FaqEntry[];
  gallery: GalleryEntry[];
}

export type SiteSectionKey =
  | 'fee_structure'
  | 'college_profile'
  | 'leadership_directory'
  | 'faqs_list'
  | 'gallery_items';

export const DEFAULT_NEWS_ARTICLES: Array<
  Omit<NewsArticleRecord, 'id' | 'createdById' | 'createdAt' | 'updatedAt'>
> = [
  {
    title: 'September 2026 Student Intake Applications Open',
    category: 'Admissions',
    dateLabel: 'August 10, 2026',
    excerpt:
      'Borabu Teachers Training College is officially welcoming applications for DPTE, DECTE, and CECTE. Eligible candidates are advised to apply via our newly launched digital applicant portal.',
    body: '',
    ctaLabel: 'Apply Online',
    ctaHref: '/register',
    isPublished: true,
  },
  {
    title: 'College Launches Digital Admissions & Tenders Portal',
    category: 'Technology',
    dateLabel: 'August 08, 2026',
    excerpt:
      'In line with national digitisation directives, we have launched our web-based admissions and procurement portal. Applicants can receive eligibility pre-checks and QR-coded letters, and bidders can view official tender notices.',
    body: '',
    ctaLabel: 'View Tenders Portal',
    ctaHref: '/tenders',
    isPublished: true,
  },
  {
    title: 'Capacity Building Workshop for Primary School Educators',
    category: 'Workshops',
    dateLabel: 'July 15, 2026',
    excerpt:
      'Borabu TTC hosted over 200 local primary school heads and teachers for a pedagogical workshop focused on CBC assessment strategies and instructional design tools.',
    body: '',
    ctaLabel: 'Explore Programmes',
    ctaHref: '/programmes',
    isPublished: true,
  },
];

export const DEFAULT_FEE_STRUCTURE: FeeScheduleContent = {
  badgeLabel: 'Official Financial Information · 2025/2026',
  pageTitle: 'College Fees Structure',
  pageDescription:
    'Approved official DPTE and DTE fees structure (Annex 5) for Borabu Teachers Training College, including termly breakdown and verified Equity Bank and M-Pesa payment details.',
  sheetCollegeName: 'BORABU TEACHERS TRAINING COLLEGE',
  sheetTitle: ANNEX_5_TITLE,
  sheetSubtitle: 'All amounts in Kenya Shillings (KES) · Official stamped schedule',
  footnote:
    '* KNEC assessment fees, practicum items, KUCCPS fee, track-suit, hockey stick, games kit, student ID, and admission fee are billed in Year 1 as indicated above.',
  scanImageUrl: COLLEGE_INFO.officialPhotos.feeStructureScan,
  scanDownloadName: 'Borabu-TTC-Annex-5-Fees-Structure-2025-2026.jpeg',
  coreItems: ANNEX_5_CORE_ITEMS,
  otherItems: ANNEX_5_OTHER_ITEMS,
  termlyBreakdown: ANNEX_5_TERMLY_BREAKDOWN,
  otherProgrammesNote:
    'Official stamped fee schedules for Upgrade Diplomas (UDPTE & UDECTE), Certificate in ECDE, and Special Needs / Short Courses will be published here once confirmed by the Finance Office upon resumption of term.',
  otherProgrammesSubnote:
    'In the meantime, please contact the Accounts & Admissions Registry directly for verified term invoices or use the official Equity Bank / Paybill details above.',
  nonBoardingNote: 'See Accounts Office',
};

export const DEFAULT_COLLEGE_PROFILE: CollegeProfileContent = {
  name: COLLEGE_INFO.name,
  shortName: COLLEGE_INFO.shortName,
  postalAddress: COLLEGE_INFO.postalAddress,
  physicalLocation: 'Borabu Constituency, Nyamira County, Kenya (off Kisii–Kericho Highway)',
  county: COLLEGE_INFO.county,
  phones: [...COLLEGE_INFO.phones],
  email: COLLEGE_INFO.email,
  officeHours: 'Monday – Friday: 8:00 AM – 5:00 PM (EAT)',
  mapsUrl: 'https://maps.google.com/?q=Borabu+Teachers+Training+College+Nyamira',
  bankName: COLLEGE_INFO.bank.bankName,
  bankBranch: COLLEGE_INFO.bank.branch,
  accountName: COLLEGE_INFO.bank.accountName,
  accountNumber: COLLEGE_INFO.bank.accountNumber,
  mpesaPaybill: COLLEGE_INFO.mpesa.paybill,
  mpesaAccountFormat: COLLEGE_INFO.mpesa.accountFormat,
  historyParagraph1:
    'Borabu Teachers Training College (BTTC) is a public teacher education institution situated in Borabu Constituency, Nyamira County, Kenya. Registered under the Ministry of Education and aligned with the Teachers Service Commission (TSC) and the Kenya Institute of Curriculum Development (KICD), the college prepares qualified educators for primary and early childhood classrooms across Kenya.',
  historyParagraph2:
    'BTTC implements Competency-Based Teacher Education (CBTE), offering the Diploma in Primary Teacher Education (DPTE), Diploma in Early Childhood Teacher Education (DECTE), DTE, Upgrade Diploma pathways for practicing P1 and ECDE teachers, and Special Needs Education programmes.',
  mission:
    'To prepare competent, ethical, and resourceful teachers through practical pedagogical training, supervised school mentorship, educational inquiry, and community service.',
  vision:
    'To be a premier national center of excellence in Teacher Education, Competency-Based Pedagogy, and Educational Leadership.',
  motto: 'Pedagogy, Integrity, and Excellence in Educational Leadership.',
  mottoSubtext: 'Nurturing head, heart, and hands to serve generations of Kenyan learners.',
  heroAnnouncement: '2025/2026 Academic Year · Official Portal',
};

export const DEFAULT_LEADERSHIP_DIRECTORY: LeadershipMember[] = [
  {
    id: 'ldr-bog',
    tier: 'Executive Governance',
    office: 'Board of Governors (BoG)',
    personName: '',
    statusNote: 'Official Roster Updating',
    unit: 'Institutional Policy, Oversight & Strategic Direction',
    bio: 'Provides statutory governance oversight, approves college budgets and capital projects, and monitors academic and procurement compliance.',
    photoUrl: '',
  },
  {
    id: 'ldr-principal',
    tier: 'Executive Governance',
    office: 'Office of the Chief Principal',
    personName: '',
    statusNote: 'Name & Portrait Pending Official Release',
    unit: 'Secretary to the Board of Governors & Accounting Officer',
    bio: 'Provides executive leadership, institutional accountability, procurement authorization, and primary liaison with the Ministry of Education and TSC.',
    photoUrl: '',
  },
  {
    id: 'ldr-dp-academics',
    tier: 'Senior Management',
    office: 'Deputy Principal (Academics)',
    personName: '',
    statusNote: 'Name & Portrait Pending Official Release',
    unit: 'Curriculum Implementation, Timetabling & KNEC Standards',
    bio: 'Supervises academic departments, micro-teaching clinics, continuous assessment moderation, and DPTE/DECTE/DSTE examination delivery.',
    photoUrl: '',
  },
  {
    id: 'ldr-dp-admin',
    tier: 'Senior Management',
    office: 'Deputy Principal (Administration)',
    personName: '',
    statusNote: 'Name & Portrait Pending Official Release',
    unit: 'Operations, Human Resources & Campus Infrastructure',
    bio: 'Oversees support staff, campus security, boarding facilities, maintenance works, and physical asset stewardship.',
    photoUrl: '',
  },
  {
    id: 'ldr-registrar',
    tier: 'Senior Management',
    office: 'College Registrar',
    personName: '',
    statusNote: 'Name & Portrait Pending Official Release',
    unit: 'Admissions, Student Records & Academic Clearance',
    bio: 'Coordinates online and KUCCPS admissions, credential verification, student registration, admission letters, and trainee clearance.',
    photoUrl: '',
  },
  {
    id: 'ldr-bursar',
    tier: 'Senior Management',
    office: 'Finance Officer / Bursar',
    personName: '',
    statusNote: 'Name & Portrait Pending Official Release',
    unit: 'Accounts, Fee Receipting & Financial Reporting',
    bio: 'Manages tuition and boarding collections through Equity Bank and M-Pesa Paybill, prepares fee statements, and oversees supplier payments.',
    photoUrl: '',
  },
  {
    id: 'ldr-procurement',
    tier: 'Academic, Welfare & Support Offices',
    office: 'Procurement & Supply Chain Officer',
    personName: '',
    statusNote: 'Name & Portrait Pending Official Release',
    unit: 'Tendering, Pre-qualification & PPADA Compliance',
    bio: 'Publishes official tender advertisements, manages the Tender Box, coordinates evaluation committees, and maintains supplier registers.',
    photoUrl: '',
  },
  {
    id: 'ldr-practicum',
    tier: 'Academic, Welfare & Support Offices',
    office: 'Dean of Teaching Practicum',
    personName: '',
    statusNote: 'Name & Portrait Pending Official Release',
    unit: 'School Attachment & Supervision Panels',
    bio: 'Coordinates trainee teaching practice placements across partner schools, practicum assessment books, and field supervision.',
    photoUrl: '',
  },
  {
    id: 'ldr-welfare',
    tier: 'Academic, Welfare & Support Offices',
    office: 'Dean of Trainee Welfare',
    personName: '',
    statusNote: 'Name & Portrait Pending Official Release',
    unit: 'Hostels, Student Council, Sports & Guidance',
    bio: 'Oversees residential hostels, catering liaison, student council governance, KTTCA athletics, clubs, and trainee counseling.',
    photoUrl: '',
  },
  {
    id: 'ldr-hods',
    tier: 'Academic, Welfare & Support Offices',
    office: 'Heads of Academic Departments (HoDs)',
    personName: '',
    statusNote: 'Full Directory Updating Upon Resumption',
    unit: 'Education, Languages, Sciences, Mathematics, ICT & Creative Arts',
    bio: 'Lead subject pedagogy, laboratory and curriculum resources, departmental clearance, and internal academic quality assurance.',
    photoUrl: '',
  },
];

export const DEFAULT_FAQS: FaqEntry[] = [
  {
    id: 'faq-1',
    category: 'admissions',
    question:
      'What is the minimum entry requirement for the Diploma in Primary Teacher Education (DPTE)?',
    answer:
      'The minimum requirement for direct admission into DPTE under the Ministry of Education and KNEC guidelines is a KCSE Mean Grade of C (Plain) or its recognized equivalent. Candidates should also have scored a minimum of C (Plain) in English, Kiswahili, Mathematics, and one Science/Humanities subject. Candidates with special needs (visual/hearing impairment) are eligible with a Mean Grade of C- (Minus).',
  },
  {
    id: 'faq-2',
    category: 'admissions',
    question: 'Can I apply for DPTE if I have a C- (Minus) in KCSE?',
    answer:
      'Direct entry into DPTE requires a C (Plain). However, if you are an applicant with special needs or physical/sensory impairment, the entry benchmark is C- (Minus). Alternatively, applicants with C- or D+ can enroll in our foundational Certificate programmes and later progress to the Diploma level.',
  },
  {
    id: 'faq-3',
    category: 'programmes',
    question: 'What is the difference between DPTE and DECTE?',
    answer:
      'DPTE (Diploma in Primary Teacher Education) prepares educators to teach Grade 1 through Grade 6 in primary schools under the Competency-Based Curriculum (CBC). DECTE (Diploma in Early Childhood Teacher Education) is specialized for Pre-Primary 1 (PP1), Pre-Primary 2 (PP2), and foundational early childhood developmental stages.',
  },
  {
    id: 'faq-4',
    category: 'programmes',
    question: 'How do Upgrade Diplomas (UDPTE & UDECTE) work for practicing P1/ECDE teachers?',
    answer:
      'Upgrade Diplomas are designed specifically for practicing educators holding Primary Teacher (P1) certificates or ECDE Certificates. The training focuses on CBC pedagogy, micro-teaching, continuous assessment methods, and digital literacy. The programme is flexible and can be completed through modular school-holiday sessions (1-2 years).',
  },
  {
    id: 'faq-5',
    category: 'fees',
    question: 'How much are the official DPTE & DTE fees per year at Borabu TTC?',
    answer:
      'Per the official stamped Annex 5 (2025/2026) DPTE & DTE fee structure, the annual grand total (including boarding and other charges) is KES 97,476 in Year 1 (Term 1: 54,976 | Term 2: 31,500 | Term 3: 11,000), KES 68,076 in Year 2 (Term 1: 32,076 | Term 2: 25,000 | Term 3: 11,000), and KES 48,076 in Year 3 (Term 1). Full voteheads are published on the /fees page.',
  },
  {
    id: 'faq-6',
    category: 'fees',
    question: 'What are the official bank account and M-Pesa Paybill details?',
    answer:
      'All official fee and admission payments should be made via Equity Bank, Keroka Branch (Account Name: Borabu Teachers Training College, Account No: 1240284816552) or via M-Pesa Paybill Business No: 247247, Account: 816552#ADM.NO.',
  },
  {
    id: 'faq-7',
    category: 'admissions',
    question: 'What documents do I need to prepare before applying online?',
    answer:
      'You will need clear digital copies (PDF or image) of: 1) Your KCSE Result Slip or Certificate, 2) National ID Card or Birth Certificate, 3) Recent passport-size photograph, 4) Secondary School Leaving Certificate, and 5) Previous teaching certificates (if applying for an Upgrade Diploma).',
  },
  {
    id: 'faq-8',
    category: 'certification',
    question: 'Are Borabu TTC diplomas recognized by the Teachers Service Commission (TSC)?',
    answer:
      'Yes. Borabu Teachers Training College is fully registered and accredited by the Ministry of Education and recognized by the Teachers Service Commission (TSC). Upon graduation, students receive accredited diplomas and are eligible for immediate TSC registration numbers and placement in public and private institutions.',
  },
  {
    id: 'faq-9',
    category: 'campus',
    question: 'Are boarding and hostel facilities available on campus?',
    answer:
      'Yes. Borabu TTC provides modern, secure hostel accommodations for both male and female teacher trainees. Hostels feature 24/7 security, reliable water and power, catering facilities, recreational sports grounds, and quiet study halls.',
  },
  {
    id: 'faq-10',
    category: 'admissions',
    question: 'How do I download and verify my official Admission Letter?',
    answer:
      'Once your application has been reviewed and approved by the admissions desk, an official PDF Admission Letter will be generated in your Portal Dashboard. The letter features a cryptographically secure QR code that can be verified in real-time by employers and education officers at /verify/check.',
  },
];

export const DEFAULT_GALLERY_ITEMS: GalleryEntry[] = [
  {
    id: 'gal-1',
    title: 'Main Academic Block & College Bus',
    description:
      'Actual campus photograph showing the multi-storey academic building, ongoing campus expansion wing, compound, and Borabu Teachers’ College bus.',
    category: 'Actual Campus',
    imageUrl: COLLEGE_INFO.officialPhotos.campusCompound,
  },
  {
    id: 'gal-2',
    title: 'Main Entrance Gate & Perimeter Wall',
    description:
      'Actual photograph of the Borabu Teachers Training College entrance gate and secure stone perimeter wall along the main access road.',
    category: 'Actual Campus',
    imageUrl: COLLEGE_INFO.officialPhotos.mainGate,
  },
  {
    id: 'gal-3',
    title: 'Micro-Teaching Seminar Rooms',
    description:
      'Collaborative teaching clinics where student-teachers refine classroom delivery and peer-reviewed lesson plans.',
    category: 'Classrooms & Pedagogy',
    imageUrl: '/images/micro-teaching.jpg?v=2',
  },
  {
    id: 'gal-4',
    title: 'College Library & Resource Center',
    description:
      'Teacher-education reference volumes, KICD curriculum designs, and quiet study tables for trainees.',
    category: 'Academic Facility',
    imageUrl: '/images/library-center.jpg?v=2',
  },
  {
    id: 'gal-5',
    title: 'ICT & Computer Literacy Lab',
    description:
      'Desktop workstations for digital pedagogy, instructional media design, and online assessments.',
    category: 'Digital Learning',
    imageUrl: '/images/ict-lab.jpg?v=2',
  },
  {
    id: 'gal-6',
    title: 'DPTE Integrated Science Laboratory',
    description:
      'Hands-on laboratory benches with optical microscopes and apparatus for practical science instruction.',
    category: 'Academics',
    imageUrl: '/images/science-lab.jpg?v=2',
  },
  {
    id: 'gal-7',
    title: 'Athletics Track & Sports Grounds',
    description:
      'Grass and red-earth murram athletics track and football pitch supporting KTTCA athletics, football, hockey, volleyball, and netball.',
    category: 'Student Life',
    imageUrl: '/images/sports-grounds.jpg?v=2',
  },
  {
    id: 'gal-8',
    title: 'Annual Congregation & Graduation',
    description:
      'Celebrating accredited Diploma and Certificate educators entering national classroom service.',
    category: 'Graduation',
    imageUrl: '/images/graduation-ceremony.jpg?v=2',
  },
];

export function isSafePublicUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSafeHref(url: string, fallback = '/'): string {
  return isSafePublicUrl(url) && url.trim() ? url.trim() : fallback;
}
