import { GoogleGenAI } from '@google/genai';

export type DocumentScanType =
  | 'id_copy'
  | 'kcse_cert'
  | 'photo'
  | 'birth_cert'
  | 'bank_slip';

export interface DocumentScanContext {
  applicantName?: string;
  idNumber?: string;
  kcseIndexNo?: string;
  kcseMeanGrade?: string;
  expectedBankReference?: string;
  expectedAmount?: number;
}

export interface DocumentScanExtractedDetails {
  fullName?: string;
  idNumber?: string;
  kcseIndexNo?: string;
  kcseYear?: number;
  kcseMeanGrade?: string;
  bankReference?: string;
  amountPaid?: number;
}

export interface DocumentScanResult {
  valid: boolean;
  detectedDocumentType: string;
  confidence: number;
  isReadable: boolean;
  matchesExpectedType: boolean;
  reason: string;
  extractedDetails?: DocumentScanExtractedDetails;
}

export interface ExtractedKcseResult {
  kcseIndexNo: string;
  kcseYear: number;
  kcseMeanGrade: string;
  subjectGrades: {
    english: string;
    kiswahili: string;
    mathematics: string;
    science: string;
  };
  candidateName?: string;
  summary: string;
}

export class DocumentScannerError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.name = 'DocumentScannerError';
    this.status = status;
  }
}

const VALID_GRADES = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'E'];

const EXPECTED_LABELS: Record<DocumentScanType, string> = {
  id_copy: 'Kenyan National ID Card, Waiting Card, Passport, or Birth Certificate',
  kcse_cert: 'KNEC KCSE Certificate or Official KCSE Result Slip',
  photo: 'Passport-size Portrait Photograph of a single person',
  birth_cert: 'Official Kenyan Birth Certificate',
  bank_slip: 'Bank Deposit Slip or Payment Receipt (KES 1,000)',
};

const TYPE_RULES: Record<DocumentScanType, string> = {
  id_copy:
    'MUST show an official Kenyan National ID card (front or back), Kenyan Passport bio page, National ID waiting card, or official Kenyan Birth Certificate. REJECT selfies, memes, landscapes, random objects, screenshots of websites/chats, KCSE slips, bank receipts, blank pages, or unreadable documents.',
  kcse_cert:
    'MUST show a KNEC KCSE Certificate or official KCSE Result Slip (with subjects, grades, index number, or Kenya National Examinations Council markings). REJECT ID cards, birth certificates, bank slips, random photos, screenshots, essays, blank pages, or unreadable documents.',
  photo:
    'MUST be a clear passport-style portrait photo of one single real human (head and shoulders, face clearly visible, reasonably plain background). REJECT documents, ID cards, certificates, group photos, pets, objects, landscapes, cartoons, memes, screenshots, or obscured/unrecognizable faces.',
  birth_cert:
    'MUST show an official Kenyan Birth Certificate (Certificate of Birth / Republic of Kenya / Civil Registration entry). REJECT National ID cards, KCSE slips, bank slips, school leaving certificates, random images, blank pages, or unreadable documents.',
  bank_slip:
    'MUST show a bank deposit slip, bank transfer receipt, Equity Bank slip, or M-Pesa confirmation receipt/screenshot showing a payment reference/transaction code and an amount. REJECT ID cards, KCSE slips, random photos, blank pages, memes, or receipts that clearly show an amount less than the expected KES amount.',
};

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new DocumentScannerError(
      'Document verification service is not configured on this server (missing GEMINI_API_KEY). Please contact the admissions administrator.',
      503
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildMultimodalBlock(buffer: Buffer, mimeType: string) {
  const base64 = buffer.toString('base64');
  if (mimeType === 'application/pdf') {
    return {
      type: 'document' as const,
      mime_type: 'application/pdf',
      data: base64,
    };
  }
  return {
    type: 'image' as const,
    mime_type: mimeType === 'image/png' ? 'image/png' : 'image/jpeg',
    data: base64,
  };
}

function parseJsonObject<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();

  if (!cleaned) {
    throw new DocumentScannerError('Document verification returned an empty response. Please try again.', 502);
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new DocumentScannerError('Could not parse verification result from the document scanner. Please try again.', 502);
  }
}

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '');
}

function extractBaseKcseIndex(value: string): string {
  return value.split('/')[0].replace(/\D/g, '');
}

export async function scanUploadedDocument(
  buffer: Buffer,
  mimeType: string,
  expectedType: DocumentScanType,
  context: DocumentScanContext = {}
): Promise<DocumentScanResult> {
  const ai = getGeminiClient();

  const expectedLabel = EXPECTED_LABELS[expectedType];
  const ruleText = TYPE_RULES[expectedType];

  const contextLines: string[] = [];
  if (context.applicantName) contextLines.push(`Applicant name on form: ${context.applicantName}`);
  if (context.idNumber && (expectedType === 'id_copy' || expectedType === 'birth_cert')) {
    contextLines.push(`ID/Cert number entered on form: ${context.idNumber}`);
  }
  if (context.kcseIndexNo && expectedType === 'kcse_cert') {
    contextLines.push(`KCSE Index No entered on form: ${context.kcseIndexNo}`);
  }
  if (context.kcseMeanGrade && expectedType === 'kcse_cert') {
    contextLines.push(`KCSE Mean Grade entered on form: ${context.kcseMeanGrade}`);
  }
  if (context.expectedBankReference && expectedType === 'bank_slip') {
    contextLines.push(`Transaction reference entered on form: ${context.expectedBankReference}`);
  }
  if (context.expectedAmount && expectedType === 'bank_slip') {
    contextLines.push(`Required minimum amount: KES ${context.expectedAmount}`);
  }

  const systemInstruction = `You are a strict document verification officer for Borabu Teachers Training College (Kenya).
Your job is to visually inspect the uploaded file and determine if it is genuinely the expected admissions document.
Be strict against wrong documents, random images, memes, screenshots, selfies in document slots, blank images, or illegible files.
Be fair to genuine scanned/photographed Kenyan documents taken with a phone camera — accept them if the document is genuinely the right type and reasonably legible.
Do NOT guess details you cannot clearly read; omit them or leave them empty.
Always return valid JSON matching the requested schema.`;

  const prompt = `Inspect this uploaded file for the slot: "${expectedLabel}" (slot key: ${expectedType}).

VALIDATION RULE:
${ruleText}

${contextLines.length > 0 ? `APPLICANT CONTEXT (for sanity checking if legible):\n${contextLines.join('\n')}` : ''}

Check:
1. What does this file actually depict? (detectedDocumentType)
2. Is it reasonably readable/clear enough to verify? (isReadable)
3. Does it genuinely match the expected slot "${expectedLabel}"? (matchesExpectedType)
4. Give a confidence score from 0 to 100 that this is a legitimate match for this slot.
5. Set valid = true ONLY if matchesExpectedType is true AND isReadable is true AND confidence >= 65.
6. Write a short, clear, polite 1-2 sentence reason for the applicant (if rejected, state what was detected and what to upload instead).
7. Extract any clearly readable key details into extractedDetails (leave unreadable fields out).`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      input: [
        buildMultimodalBlock(buffer, mimeType),
        { type: 'text', text: prompt },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            valid: { type: 'boolean' },
            detectedDocumentType: { type: 'string' },
            confidence: { type: 'number', description: 'Percentage from 0 to 100 (e.g. 95 for 95%).' },
            isReadable: { type: 'boolean' },
            matchesExpectedType: { type: 'boolean' },
            reason: { type: 'string' },
            extractedDetails: {
              type: 'object',
              properties: {
                fullName: { type: 'string' },
                idNumber: { type: 'string' },
                kcseIndexNo: { type: 'string' },
                kcseYear: { type: 'integer' },
                kcseMeanGrade: { type: 'string' },
                bankReference: { type: 'string' },
                amountPaid: { type: 'number' },
              },
            },
          },
          required: ['valid', 'detectedDocumentType', 'confidence', 'isReadable', 'matchesExpectedType', 'reason'],
        },
      },
    });

    const parsed = parseJsonObject<DocumentScanResult>(interaction.output_text);
    const rawConfidence = Number(parsed.confidence) || 0;
    // Normalize 0..1 probabilities (e.g. 0.95) to 0..100 percentages
    const scaledConfidence = rawConfidence > 0 && rawConfidence <= 1 ? rawConfidence * 100 : rawConfidence;
    const confidence = Math.max(0, Math.min(100, Math.round(scaledConfidence)));
    const isReadable = Boolean(parsed.isReadable);
    const matchesExpectedType = Boolean(parsed.matchesExpectedType);
    let valid = Boolean(parsed.valid) && matchesExpectedType && isReadable && confidence >= 65;
    let reason = (parsed.reason || '').trim() || (valid ? 'Document verified successfully.' : `Please upload a clear ${expectedLabel}.`);

    const extracted = parsed.extractedDetails || {};

    // Deterministic server-side cross-checks when values are clearly extracted
    if (valid && expectedType === 'bank_slip') {
      const requiredAmount = context.expectedAmount ?? 1000;
      if (typeof extracted.amountPaid === 'number' && extracted.amountPaid > 0 && extracted.amountPaid < requiredAmount) {
        valid = false;
        reason = `The uploaded payment slip shows KES ${extracted.amountPaid.toLocaleString()}, which is below the required KES ${requiredAmount.toLocaleString()} application fee.`;
      }
    }

    if (valid && expectedType === 'id_copy' && context.idNumber && extracted.idNumber) {
      const formDigits = digitsOnly(context.idNumber);
      const docDigits = digitsOnly(extracted.idNumber);
      if (formDigits.length >= 6 && docDigits.length >= 6 && formDigits !== docDigits) {
        valid = false;
        reason = `The ID number on this document (${extracted.idNumber}) does not match the ID number you entered in Step 1 (${context.idNumber}). Please upload your own matching ID or update Step 1.`;
      }
    }

    if (valid && expectedType === 'kcse_cert' && context.kcseIndexNo && extracted.kcseIndexNo) {
      const formIdx = extractBaseKcseIndex(context.kcseIndexNo);
      const docIdx = extractBaseKcseIndex(extracted.kcseIndexNo);
      if (formIdx.length === 11 && docIdx.length === 11 && formIdx !== docIdx) {
        valid = false;
        reason = `The KCSE index number on this document (${extracted.kcseIndexNo}) does not match the index number you entered in Step 2 (${context.kcseIndexNo}). Please upload your own matching result slip or update Step 2.`;
      }
    }

    return {
      valid,
      detectedDocumentType: (parsed.detectedDocumentType || 'Unknown document').trim(),
      confidence,
      isReadable,
      matchesExpectedType,
      reason,
      extractedDetails: extracted,
    };
  } catch (err) {
    if (err instanceof DocumentScannerError) {
      throw err;
    }
    const status = (err as { status?: number })?.status;
    console.error('Gemini document scan error:', err);
    if (status === 401 || status === 403 || status === 400) {
      throw new DocumentScannerError(
        'Document verification service encountered a configuration error. Please ask the administrator to check the GEMINI_API_KEY setting.',
        503
      );
    }
    if (status === 429) {
      throw new DocumentScannerError(
        'Document scanner is temporarily busy. Please wait a moment and try uploading again.',
        429
      );
    }
    throw new DocumentScannerError(
      'Unable to scan your document right now. Please try again in a few seconds.',
      502
    );
  }
}

export async function extractKcseDetailsFromDocument(
  buffer: Buffer,
  mimeType: string
): Promise<ExtractedKcseResult> {
  const ai = getGeminiClient();

  const systemInstruction = `You are a KNEC KCSE transcript OCR extractor for Borabu Teachers Training College.
Extract only what is visibly printed on the uploaded KCSE Certificate or Result Slip.
If the document is NOT a KCSE Certificate/Result Slip or is unreadable, set isValidKcse to false.
Return valid JSON matching the schema.`;

  const prompt = `Read this uploaded KCSE Certificate or Result Slip and extract:
- isValidKcse: true only if it genuinely shows a KCSE certificate or result slip with grades.
- rejectionReason: if isValidKcse is false, explain briefly what the image actually is.
- kcseIndexNo: the 11-digit index number (with or without /year).
- kcseYear: 4-digit examination year (integer).
- kcseMeanGrade: overall mean grade (one of A, A-, B+, B, B-, C+, C, C-, D+, D, D-, E).
- english, kiswahili, mathematics: subject grades if visible.
- science: best visible science grade among Biology, Chemistry, Physics.
- candidateName: student name if visible.`;

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction: systemInstruction,
      generation_config: { thinking_level: 'low' },
      input: [
        buildMultimodalBlock(buffer, mimeType),
        { type: 'text', text: prompt },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            isValidKcse: { type: 'boolean' },
            rejectionReason: { type: 'string' },
            kcseIndexNo: { type: 'string' },
            kcseYear: { type: 'integer' },
            kcseMeanGrade: { type: 'string' },
            english: { type: 'string' },
            kiswahili: { type: 'string' },
            mathematics: { type: 'string' },
            science: { type: 'string' },
            candidateName: { type: 'string' },
          },
          required: ['isValidKcse'],
        },
      },
    });

    const data = parseJsonObject<{
      isValidKcse: boolean;
      rejectionReason?: string;
      kcseIndexNo?: string;
      kcseYear?: number;
      kcseMeanGrade?: string;
      english?: string;
      kiswahili?: string;
      mathematics?: string;
      science?: string;
      candidateName?: string;
    }>(interaction.output_text);

    if (!data.isValidKcse) {
      throw new DocumentScannerError(
        data.rejectionReason || 'The uploaded file does not appear to be a valid KCSE Certificate or Result Slip.',
        400
      );
    }

    const normGrade = (g?: string) => {
      const upper = (g || '').trim().toUpperCase().replace(/\s+/g, '');
      return VALID_GRADES.includes(upper) ? upper : '';
    };

    const kcseIndexNo = (data.kcseIndexNo || '').trim().replace(/\s+/g, '');
    const kcseYear =
      typeof data.kcseYear === 'number' && data.kcseYear >= 1980 && data.kcseYear <= 2026
        ? data.kcseYear
        : 0;
    const kcseMeanGrade = normGrade(data.kcseMeanGrade);

    return {
      kcseIndexNo,
      kcseYear,
      kcseMeanGrade,
      subjectGrades: {
        english: normGrade(data.english),
        kiswahili: normGrade(data.kiswahili),
        mathematics: normGrade(data.mathematics),
        science: normGrade(data.science),
      },
      candidateName: data.candidateName?.trim() || undefined,
      summary: kcseMeanGrade
        ? `Extracted Mean Grade ${kcseMeanGrade}${kcseYear ? ` (${kcseYear})` : ''}.`
        : 'KCSE slip scanned. Please verify and complete any blank fields.',
    };
  } catch (err) {
    if (err instanceof DocumentScannerError) {
      throw err;
    }
    console.error('Gemini OCR extract error:', err);
    throw new DocumentScannerError(
      'Unable to extract grades from your KCSE slip right now. Please enter them manually or try again.',
      502
    );
  }
}
