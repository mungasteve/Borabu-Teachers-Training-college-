/**
 * Shared client & server types and constants for the Borabu TTC Student Portal Profile.
 * Zero Node-only imports so both React client components and API routes stay in sync.
 */

export const KENYAN_COUNTIES = [
  'Baringo',
  'Bomet',
  'Bungoma',
  'Busia',
  'Elgeyo-Marakwet',
  'Embu',
  'Garissa',
  'Homa Bay',
  'Isiolo',
  'Kajiado',
  'Kakamega',
  'Kericho',
  'Kiambu',
  'Kilifi',
  'Kirinyaga',
  'Kisii',
  'Kisumu',
  'Kitui',
  'Kwale',
  'Laikipia',
  'Lamu',
  'Machakos',
  'Makueni',
  'Mandera',
  'Marsabit',
  'Meru',
  'Migori',
  'Mombasa',
  'Murang\'a',
  'Nairobi',
  'Nakuru',
  'Nandi',
  'Narok',
  'Nyamira',
  'Nyandarua',
  'Nyeri',
  'Samburu',
  'Siaya',
  'Taita-Taveta',
  'Tana River',
  'Tharaka-Nithi',
  'Trans Nzoia',
  'Turkana',
  'Uasin Gishu',
  'Vihiga',
  'Wajir',
  'West Pokot',
] as const;

export const KCSE_GRADES = [
  'A',
  'A-',
  'B+',
  'B',
  'B-',
  'C+',
  'C',
  'C-',
  'D+',
  'D',
  'D-',
  'E',
] as const;

export const GENDER_OPTIONS = ['Male', 'Female', 'Prefer not to say'] as const;

export const KIN_RELATIONS = [
  'Father',
  'Mother',
  'Guardian',
  'Sibling',
  'Spouse',
  'Other',
] as const;

export const PWD_OPTIONS = ['No', 'Yes'] as const;

export interface StudentExtendedProfile {
  dateOfBirth: string;
  gender: string;
  idNumber: string;
  nationality: string;
  county: string;
  subCounty: string;
  altPhone: string;
  bio: string;
  highSchool: string;
  kcseIndexNo: string;
  kcseYear: string;
  kcseMeanGrade: string;
  pwdStatus: string;
  pwdDetails: string;
  kinEmail: string;
  hasAvatar: boolean;
  avatarUrl: string | null;
  avatarUpdatedAt: string | null;
  updatedAt: string | null;
}

export interface FullStudentProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: string;
  isVerified: boolean;
  mailingAddress: string | null;
  kinName: string | null;
  kinPhone: string | null;
  kinRelation: string | null;
  createdAt: string | null;
  // Extended school-portal fields
  dateOfBirth: string;
  gender: string;
  idNumber: string;
  nationality: string;
  county: string;
  subCounty: string;
  altPhone: string;
  bio: string;
  highSchool: string;
  kcseIndexNo: string;
  kcseYear: string;
  kcseMeanGrade: string;
  pwdStatus: string;
  pwdDetails: string;
  kinEmail: string;
  hasAvatar: boolean;
  avatarUrl: string | null;
  avatarUpdatedAt: string | null;
  updatedAt: string | null;
  profileCompletion: number;
  missingSections: string[];
}

export function getInitials(fullName?: string | null): string {
  if (!fullName) return 'ST';
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function computeProfileCompletion(input: {
  fullName?: string | null;
  phone?: string | null;
  mailingAddress?: string | null;
  kinName?: string | null;
  kinPhone?: string | null;
  dateOfBirth?: string | null;
  gender?: string | null;
  idNumber?: string | null;
  county?: string | null;
  highSchool?: string | null;
  kcseIndexNo?: string | null;
  kcseMeanGrade?: string | null;
  hasAvatar?: boolean;
}): { percentage: number; missingSections: string[] } {
  const checks: Array<{ key: string; ok: boolean; label: string }> = [
    { key: 'name', ok: Boolean(input.fullName?.trim()), label: 'Full Name' },
    { key: 'phone', ok: Boolean(input.phone?.trim()), label: 'Primary Phone' },
    { key: 'avatar', ok: Boolean(input.hasAvatar), label: 'Profile Photo' },
    { key: 'dob', ok: Boolean(input.dateOfBirth?.trim()), label: 'Date of Birth' },
    { key: 'gender', ok: Boolean(input.gender?.trim()), label: 'Gender' },
    { key: 'id', ok: Boolean(input.idNumber?.trim()), label: 'ID / Birth Cert No.' },
    { key: 'county', ok: Boolean(input.county?.trim()), label: 'County' },
    { key: 'address', ok: Boolean(input.mailingAddress?.trim()), label: 'Mailing Address' },
    {
      key: 'kin',
      ok: Boolean(input.kinName?.trim() && input.kinPhone?.trim()),
      label: 'Next of Kin',
    },
    {
      key: 'academic',
      ok: Boolean(input.highSchool?.trim() || input.kcseIndexNo?.trim() || input.kcseMeanGrade?.trim()),
      label: 'Academic Background',
    },
  ];

  const completed = checks.filter((c) => c.ok).length;
  const percentage = Math.round((completed / checks.length) * 100);
  const missingSections = checks.filter((c) => !c.ok).map((c) => c.label);

  return { percentage, missingSections };
}
