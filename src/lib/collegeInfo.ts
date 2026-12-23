/**
 * Single source of truth for verified Borabu Teachers Training College (BTTC)
 * institutional information transcribed directly from official college records
 * (Annex 5: Fees Structure for DPTE and DTE - 2025/2026 & Principal's stamp).
 */

export const COLLEGE_INFO = {
  name: 'Borabu Teachers Training College',
  shortName: 'Borabu TTC',
  postalAddress: 'P.O. Box 110 - 40502, Nyansiongo',
  county: 'Nyamira County, Kenya',
  locationNote:
    'Nyamira County, off Kisii–Kericho highway (near Kebirigo / Nyansiongo corridor)',
  phones: ['0746 211 764', '0727 433 205', '0725 533 426'],
  email: 'info@borabuttc.ac.ke',
  bank: {
    bankName: 'Equity Bank',
    branch: 'Keroka Branch',
    accountName: 'Borabu Teachers Training College',
    accountNumber: '1240284816552',
  },
  mpesa: {
    paybill: '247247',
    accountFormat: '816552#ADM.NO',
  },
  officialPhotos: {
    campusCompound: '/assets/aistudio/bttc_1_80ddfb3a.jpeg',
    mainGate: '/assets/aistudio/bttc_2_593c9095.jpeg',
    feeStructureScan: '/assets/aistudio/bttc_3_a9e20919.jpeg',
  },
} as const;

export interface OfficialFeeLine {
  sno: number;
  votehead: string;
  year1: number | null;
  year2: number | null;
  year3: number | null;
  isSubtotal?: boolean;
  isSectionHeader?: boolean;
  isTotal?: boolean;
  isGrandTotal?: boolean;
  isTermRow?: boolean;
  note?: string;
}

export const ANNEX_5_TITLE = 'ANNEX 5: FEES STRUCTURE FOR DPTE AND DTE - 2025/2026';

export const ANNEX_5_CORE_ITEMS: OfficialFeeLine[] = [
  { sno: 1, votehead: 'TUITION', year1: 2000, year2: 2000, year3: 2000 },
  { sno: 2, votehead: 'LT&T (Local Travel & Transport)', year1: 4000, year2: 4000, year3: 4000 },
  { sno: 3, votehead: 'MEDICAL', year1: 1000, year2: 1000, year3: 1000 },
  { sno: 4, votehead: 'ACTIVITY', year1: 2000, year2: 2000, year3: 2000 },
  { sno: 5, votehead: 'RMI (Repair, Maintenance & Improvement)', year1: 3000, year2: 3000, year3: 3000 },
  { sno: 6, votehead: 'VRM / REPLACEMENT', year1: 6000, year2: 6000, year3: 6000 },
  { sno: 7, votehead: 'ADMINISTRATIVE COST', year1: 2500, year2: 2500, year3: 2500 },
  { sno: 8, votehead: 'EWC (Electricity, Water & Conservancy)', year1: 3956, year2: 3956, year3: 3956 },
  { sno: 9, votehead: 'PE SUBSIDY & GRATUITY', year1: 8620, year2: 8620, year3: 8620 },
  { sno: 10, votehead: 'ICT EQUIPMENT & ACCESSORIES', year1: 4000, year2: 4000, year3: 4000 },
  { sno: 11, votehead: 'KNEC ASSESSMENT FEES *', year1: 15700, year2: null, year3: null },
  { sno: 12, votehead: 'PRACTICUM', year1: 2500, year2: null, year3: null },
  { sno: 13, votehead: 'STUDENTS COUNCIL', year1: 600, year2: null, year3: null },
  {
    sno: 14,
    votehead: 'CLUBS, SOCIETIES AND COMMUNITY SERVICE LEARNING',
    year1: 600,
    year2: null,
    year3: null,
  },
  { sno: 15, votehead: 'STUDENT ID', year1: 300, year2: null, year3: null },
  { sno: 16, votehead: 'SUB TOTAL', year1: 56776, year2: 37076, year3: 37076, isSubtotal: true },
  { sno: 17, votehead: 'BOARDING', year1: 30000, year2: 30000, year3: 10000 },
  { sno: 18, votehead: 'TOTAL', year1: 86776, year2: 67076, year3: 47076, isTotal: true },
];

export const ANNEX_5_OTHER_ITEMS: OfficialFeeLine[] = [
  { sno: 20, votehead: 'PRACTICUM ASSESSMENT BOOK', year1: 1200, year2: null, year3: null },
  { sno: 21, votehead: 'KUCCPS', year1: 3000, year2: null, year3: null },
  { sno: 22, votehead: 'HOCKEY STICK', year1: 1000, year2: null, year3: null },
  { sno: 23, votehead: 'SBA', year1: 1000, year2: 1000, year3: 1000 },
  { sno: 24, votehead: 'ADMISSION FEE', year1: 1000, year2: null, year3: null },
  { sno: 25, votehead: 'TRACK-SUIT', year1: 2500, year2: null, year3: null },
  { sno: 26, votehead: 'GAMES KIT', year1: 1000, year2: null, year3: null },
  { sno: 27, votehead: 'GRAND TOTAL', year1: 97476, year2: 68076, year3: 48076, isGrandTotal: true },
];

export const ANNEX_5_TERMLY_BREAKDOWN: OfficialFeeLine[] = [
  { sno: 29, votehead: 'FIRST TERM', year1: 54976, year2: 32076, year3: 48076, isTermRow: true },
  { sno: 30, votehead: 'SECOND TERM', year1: 31500, year2: 25000, year3: null, isTermRow: true },
  { sno: 31, votehead: 'THIRD TERM', year1: 11000, year2: 11000, year3: null, isTermRow: true },
];
