export type TenderStatus = 'open' | 'closed' | 'awarded' | 'cancelled';

export interface TenderRecord {
  id: string;
  referenceNo: string;
  title: string;
  category: string;
  status: TenderStatus;
  summary: string;
  requirements: string;
  eligibility: string;
  tenderFee: string;
  closingDate: string; // ISO date string or YYYY-MM-DDTHH:mm
  openingVenue: string;
  submissionInstructions: string;
  documentUrl: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  createdById: string | null;
  createdAt: string;
  updatedAt: string;
}

export const TENDER_CATEGORIES = [
  'Goods & Supplies',
  'Food & Catering',
  'Works & Construction',
  'ICT & Equipment',
  'Uniforms & Stationery',
  'Furniture & Fittings',
  'Services & Maintenance',
  'Consultancy',
] as const;

export const DEFAULT_SUBMISSION_INSTRUCTIONS =
  'Completed tender documents in plain sealed envelopes clearly marked with the Tender Number and Title should be deposited in the Tender Box situated at the Administration Block, Borabu Teachers Training College, or sent to: The Principal, Borabu Teachers Training College, P.O. Box 110 - 40502, Nyansiongo.';

export const DEFAULT_OPENING_VENUE =
  'Borabu Teachers Training College Boardroom, Main Campus';
