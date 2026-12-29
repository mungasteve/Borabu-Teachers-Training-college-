export interface ClearanceDepartment {
  no: number;
  department: string;
  item: string;
}

export interface ClearanceFormData {
  fullName: string;
  admissionNo: string;
  idNumber: string;
  phone: string;
  programme: string;
  yearOfStudy: string;
  reason: string;
  clearanceDate: string;
}

export const CLEARANCE_DEPARTMENTS: ClearanceDepartment[] = [
  {
    no: 1,
    department: 'Academic Department / Head of Department (HoD)',
    item: 'Coursework, assignments, assessment portfolios, and departmental equipment returned',
  },
  {
    no: 2,
    department: 'College Library & Resource Center',
    item: 'All borrowed textbooks, curriculum designs, journals, and overdue library fines cleared',
  },
  {
    no: 3,
    department: 'Science Laboratories',
    item: 'Lab apparatus, glassware, manuals, and breakage charges cleared',
  },
  {
    no: 4,
    department: 'ICT & Computer Lab',
    item: 'Workstation accessories, headsets, and digital media items returned intact',
  },
  {
    no: 5,
    department: 'Boarding / Hostels (Dean of Trainee Welfare)',
    item: 'Bed, mattress, locker keys, and room inspection completed without damage',
  },
  {
    no: 6,
    department: 'Catering / Dining Hall',
    item: 'Utensils, meal card, and any catering obligations cleared',
  },
  {
    no: 7,
    department: 'Games, Sports & Co-curricular',
    item: 'Jerseys, hockey sticks, balls, track-suits, and college sports equipment returned',
  },
  {
    no: 8,
    department: 'Teaching Practicum Office',
    item: 'Assessment files, observation books, and school attachment records handed in',
  },
  {
    no: 9,
    department: 'Student Council / Clubs & Societies',
    item: 'Student leadership assets, club funds, or society equipment accounted for',
  },
  {
    no: 10,
    department: 'Finance / Accounts Office (Bursar)',
    item: 'All tuition, boarding, KNEC, and other official fee balances settled in full',
  },
  {
    no: 11,
    department: 'Estate & Security Office',
    item: 'Student ID card surrendered / verified and campus property cleared',
  },
  {
    no: 12,
    department: 'College Registrar & Principal',
    item: 'Final verification and approval for certificate / transcript / transfer release',
  },
];
