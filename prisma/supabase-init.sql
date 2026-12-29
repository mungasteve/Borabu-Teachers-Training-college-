-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE IF NOT EXISTS "User" (
    "id" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "mailingAddress" TEXT,
    "kinName" TEXT,
    "kinPhone" TEXT,
    "kinRelation" TEXT,
    "mfaEnabled" BOOLEAN NOT NULL DEFAULT false,
    "mfaSecret" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Programme" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "minGradeRequirement" TEXT NOT NULL,
    "intakeCapacity" INTEGER NOT NULL,
    "intakePeriod" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "feesStructure" TEXT NOT NULL,

    CONSTRAINT "Programme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Application" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "programmeId" TEXT NOT NULL,
    "secondaryProgrammeId" TEXT,
    "status" TEXT NOT NULL,
    "personalDetails" TEXT NOT NULL,
    "kcseIndexNo" TEXT NOT NULL,
    "kcseYear" INTEGER NOT NULL,
    "kcseMeanGrade" TEXT NOT NULL,
    "subjectGrades" TEXT NOT NULL,
    "eligibilityResult" TEXT,
    "paymentStatus" TEXT NOT NULL DEFAULT 'unpaid',
    "paymentMethod" TEXT,
    "paymentReference" TEXT,
    "paymentAmount" DOUBLE PRECISION,
    "paymentVerifiedAt" TIMESTAMP(3),
    "paymentSlipUrl" TEXT,
    "paymentReceiptUrl" TEXT,
    "summaryReceiptUrl" TEXT,
    "submittedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Application_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Document" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "Document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AdmissionLetter" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "serialNumber" TEXT NOT NULL,
    "pdfUrl" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reportingDate" TEXT NOT NULL,
    "generatedById" TEXT NOT NULL,

    CONSTRAINT "AdmissionLetter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "subject" TEXT,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "ipAddress" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Ticket" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "TicketMessage" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TicketMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "NewsArticle" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'General',
    "dateLabel" TEXT NOT NULL,
    "excerpt" TEXT NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "ctaLabel" TEXT NOT NULL DEFAULT 'Read More',
    "ctaHref" TEXT NOT NULL DEFAULT '/news',
    "isPublished" INTEGER NOT NULL DEFAULT 1,
    "createdById" TEXT,
    "createdAt" TEXT NOT NULL,
    "updatedAt" TEXT NOT NULL,

    CONSTRAINT "NewsArticle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "SiteContent" (
    "key" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "updatedById" TEXT,
    "updatedAt" TEXT NOT NULL,

    CONSTRAINT "SiteContent_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "MediaAsset" (
    "id" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "data" TEXT NOT NULL,
    "uploadedById" TEXT,
    "createdAt" TEXT NOT NULL,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "Tender" (
    "id" TEXT NOT NULL,
    "referenceNo" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'open',
    "summary" TEXT NOT NULL,
    "requirements" TEXT NOT NULL DEFAULT '',
    "eligibility" TEXT NOT NULL DEFAULT 'Open to All Qualified Bidders',
    "tenderFee" TEXT NOT NULL DEFAULT 'Free Download / KES 1,000 Hard Copy',
    "closingDate" TEXT NOT NULL,
    "openingVenue" TEXT NOT NULL DEFAULT 'Borabu Teachers Training College Boardroom, Main Campus',
    "submissionInstructions" TEXT NOT NULL DEFAULT '',
    "documentUrl" TEXT NOT NULL DEFAULT '',
    "contactPerson" TEXT NOT NULL DEFAULT 'Procurement Office',
    "contactEmail" TEXT NOT NULL DEFAULT 'info@borabuttc.ac.ke',
    "contactPhone" TEXT NOT NULL DEFAULT '0746 211 764',
    "createdById" TEXT,
    "createdAt" TEXT NOT NULL,
    "updatedAt" TEXT NOT NULL,

    CONSTRAINT "Tender_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Programme_code_key" ON "Programme"("code");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AdmissionLetter_applicationId_key" ON "AdmissionLetter"("applicationId");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AdmissionLetter_serialNumber_key" ON "AdmissionLetter"("serialNumber");

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "Tender_referenceNo_key" ON "Tender"("referenceNo");

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "Application" ADD CONSTRAINT "Application_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "Application" ADD CONSTRAINT "Application_programmeId_fkey" FOREIGN KEY ("programmeId") REFERENCES "Programme"("id") ON DELETE RESTRICT ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "Application" ADD CONSTRAINT "Application_secondaryProgrammeId_fkey" FOREIGN KEY ("secondaryProgrammeId") REFERENCES "Programme"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "Application" ADD CONSTRAINT "Application_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "Document" ADD CONSTRAINT "Document_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "AdmissionLetter" ADD CONSTRAINT "AdmissionLetter_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "Application"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "AdmissionLetter" ADD CONSTRAINT "AdmissionLetter_generatedById_fkey" FOREIGN KEY ("generatedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "Ticket" ADD CONSTRAINT "Ticket_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "TicketMessage" ADD CONSTRAINT "TicketMessage_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- AddForeignKey
DO $$ BEGIN ALTER TABLE "TicketMessage" ADD CONSTRAINT "TicketMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- Seed official Borabu TTC Programmes (idempotent)
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('e52771eb-87d9-4834-9f04-9c537a911576', 'Diploma in Primary Teacher Education (DPTE)', 'DPTE', 'Diploma', '3 Years (9 Terms)', '{"meanGrade":"C","subjects":{"english":"C","kiswahili":"C","mathematics":"C"}}', 250, 'September / May', true, '[{"semester":"Year 1 Term 1","tuition":18500,"boarding":12000,"activity":2500,"total":33000},{"semester":"Year 1 Term 2","tuition":16500,"boarding":12000,"activity":1000,"total":29500},{"semester":"Year 1 Term 3","tuition":16500,"boarding":12000,"activity":1000,"total":29500},{"semester":"Year 2 Term 1 (Teaching Practice 1)","tuition":18500,"boarding":12000,"activity":3500,"total":34000},{"semester":"Year 2 Term 2","tuition":16500,"boarding":12000,"activity":1000,"total":29500},{"semester":"Year 2 Term 3 (Teaching Practice 2)","tuition":18500,"boarding":12000,"activity":3500,"total":34000},{"semester":"Year 3 Term 1","tuition":18500,"boarding":12000,"activity":2000,"total":32500},{"semester":"Year 3 Term 2 (Final Practicum)","tuition":18500,"boarding":12000,"activity":3500,"total":34000},{"semester":"Year 3 Term 3 (KNEC Assessments)","tuition":16500,"boarding":12000,"activity":2500,"total":31000}]') ON CONFLICT ("code") DO NOTHING;
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('b0b1dcd8-a0e3-47a8-a84d-86777b94276d', 'Diploma in Early Childhood Teacher Education (DECTE)', 'DECTE', 'Diploma', '3 Years (9 Terms)', '{"meanGrade":"C","subjects":{"english":"C","mathematics":"D+"}}', 160, 'September / May', true, '[{"semester":"Year 1 Term 1","tuition":17500,"boarding":12000,"activity":2500,"total":32000},{"semester":"Year 1 Term 2","tuition":15500,"boarding":12000,"activity":1000,"total":28500},{"semester":"Year 1 Term 3","tuition":15500,"boarding":12000,"activity":1000,"total":28500},{"semester":"Year 2 Term 1 (Practicum 1)","tuition":17500,"boarding":12000,"activity":3000,"total":32500},{"semester":"Year 2 Term 2","tuition":15500,"boarding":12000,"activity":1000,"total":28500},{"semester":"Year 2 Term 3 (Practicum 2)","tuition":17500,"boarding":12000,"activity":3000,"total":32500},{"semester":"Year 3 Term 1","tuition":17500,"boarding":12000,"activity":1500,"total":31000},{"semester":"Year 3 Term 2 (Final Practicum)","tuition":17500,"boarding":12000,"activity":3000,"total":32500},{"semester":"Year 3 Term 3 (KNEC Exam)","tuition":15500,"boarding":12000,"activity":2000,"total":29500}]') ON CONFLICT ("code") DO NOTHING;
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('64d816d7-c669-4771-b44f-6da9a3d28f0d', 'Upgrade Diploma in Primary Teacher Education (UDPTE)', 'UDPTE', 'Diploma Upgrade', '1 Year (4 Terms / School Holidays & Distance)', '{"meanGrade":"P1 Certificate","subjects":{}}', 200, 'April / August / December', true, '[{"semester":"Term 1 (Holiday Module)","tuition":16000,"boarding":6000,"activity":1500,"total":23500},{"semester":"Term 2 (Holiday Module)","tuition":16000,"boarding":6000,"activity":1000,"total":23000},{"semester":"Term 3 (Teaching Practicum)","tuition":18000,"boarding":6000,"activity":2500,"total":26500},{"semester":"Term 4 (KNEC Evaluation)","tuition":16000,"boarding":6000,"activity":1500,"total":23500}]') ON CONFLICT ("code") DO NOTHING;
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('daf8c2d0-47b0-41b4-8888-218cccb5452d', 'Upgrade Diploma in Early Childhood Teacher Education (UDECTE)', 'UDECTE', 'Diploma Upgrade', '1 Year (4 Terms / School Holidays & Distance)', '{"meanGrade":"ECDE Certificate","subjects":{}}', 150, 'April / August / December', true, '[{"semester":"Term 1 (Holiday Module)","tuition":15000,"boarding":6000,"activity":1500,"total":22500},{"semester":"Term 2 (Holiday Module)","tuition":15000,"boarding":6000,"activity":1000,"total":22000},{"semester":"Term 3 (Teaching Practicum)","tuition":17000,"boarding":6000,"activity":2500,"total":25500},{"semester":"Term 4 (KNEC Evaluation)","tuition":15000,"boarding":6000,"activity":1500,"total":22500}]') ON CONFLICT ("code") DO NOTHING;
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('abd6d62e-81be-4d84-ac33-7d8357fd09be', 'Diploma in Secondary Teacher Education (DSTE - Junior School)', 'DSTE', 'Diploma', '3 Years (9 Terms)', '{"meanGrade":"C+","subjects":{"subject1":"C+","subject2":"C+"}}', 180, 'September / January', true, '[{"semester":"Year 1 Term 1","tuition":19500,"boarding":12000,"activity":2500,"total":34000},{"semester":"Year 1 Term 2","tuition":17500,"boarding":12000,"activity":1000,"total":30500},{"semester":"Year 1 Term 3","tuition":17500,"boarding":12000,"activity":1000,"total":30500},{"semester":"Year 2 Term 1 (TP Practicum 1)","tuition":19500,"boarding":12000,"activity":3500,"total":35000},{"semester":"Year 2 Term 2","tuition":17500,"boarding":12000,"activity":1000,"total":30500},{"semester":"Year 2 Term 3 (TP Practicum 2)","tuition":19500,"boarding":12000,"activity":3500,"total":35000},{"semester":"Year 3 Term 1","tuition":19500,"boarding":12000,"activity":2000,"total":33500},{"semester":"Year 3 Term 2 (Final Practicum)","tuition":19500,"boarding":12000,"activity":3500,"total":35000},{"semester":"Year 3 Term 3 (KNEC Exams)","tuition":17500,"boarding":12000,"activity":2500,"total":32000}]') ON CONFLICT ("code") DO NOTHING;
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('ef6280ab-13fc-47ff-a03b-50b82ecec85a', 'Diploma in Special Needs Education (SNE - Primary/Inclusive Option)', 'SNE', 'Diploma', '2 Years (6 Terms)', '{"meanGrade":"C","subjects":{"english":"C"}}', 120, 'September / January', true, '[{"semester":"Year 1 Term 1","tuition":18000,"boarding":12000,"activity":2500,"total":32500},{"semester":"Year 1 Term 2","tuition":16000,"boarding":12000,"activity":1000,"total":29000},{"semester":"Year 1 Term 3","tuition":16000,"boarding":12000,"activity":1000,"total":29000},{"semester":"Year 2 Term 1 (Special School Practicum)","tuition":19000,"boarding":12000,"activity":3500,"total":34500},{"semester":"Year 2 Term 2","tuition":16000,"boarding":12000,"activity":1000,"total":29000},{"semester":"Year 2 Term 3 (Final Assessment)","tuition":16000,"boarding":12000,"activity":2500,"total":30500}]') ON CONFLICT ("code") DO NOTHING;
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('7a4e14cb-74f6-4614-8f51-8f56c47bc0ae', 'Certificate in Early Childhood Development Education (ECDE)', 'CECDE', 'Certificate', '2 Years (6 Terms)', '{"meanGrade":"D+","subjects":{"english":"D+"}}', 140, 'September / January / May', true, '[{"semester":"Year 1 Term 1","tuition":14000,"boarding":11000,"activity":2000,"total":27000},{"semester":"Year 1 Term 2","tuition":12500,"boarding":11000,"activity":1000,"total":24500},{"semester":"Year 1 Term 3","tuition":12500,"boarding":11000,"activity":1000,"total":24500},{"semester":"Year 2 Term 1 (Teaching Practicum)","tuition":15000,"boarding":11000,"activity":2500,"total":28500},{"semester":"Year 2 Term 2","tuition":12500,"boarding":11000,"activity":1000,"total":24500},{"semester":"Year 2 Term 3 (KNEC Exam)","tuition":12500,"boarding":11000,"activity":2000,"total":25500}]') ON CONFLICT ("code") DO NOTHING;
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('98c36458-1b2c-46e5-9865-36c0e12e3cdd', 'Proficiency Certificate in CBC Pedagogical Approaches & Digital Literacy', 'CBC-PDL', 'Short Course', '3 Months (Continuous / Weekends)', '{"meanGrade":"Open / Practicing Teacher","subjects":{}}', 100, 'Monthly Intake', true, '[{"semester":"Module 1: CBC Rubrics & Formative Assessment","tuition":8000,"boarding":0,"activity":1000,"total":9000},{"semester":"Module 2: Educational Digital Tools & Interactive Media","tuition":8000,"boarding":0,"activity":1000,"total":9000}]') ON CONFLICT ("code") DO NOTHING;
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('3fae7f7d-bd9d-41ea-bce3-8e6055b236b6', 'Certificate in Educational Leadership, Management & School Governance', 'CELM', 'Short Course', '6 Months (School Holidays)', '{"meanGrade":"Certificate/Diploma/Degree in Education","subjects":{}}', 80, 'April & August Holidays', true, '[{"semester":"Term 1: Strategic Planning & Financial Governance","tuition":12000,"boarding":5000,"activity":1000,"total":18000},{"semester":"Term 2: Staff Appraisal (TPAD) & CBC Leadership","tuition":12000,"boarding":5000,"activity":1000,"total":18000}]') ON CONFLICT ("code") DO NOTHING;
INSERT INTO "Programme" ("id", "name", "code", "level", "duration", "minGradeRequirement", "intakeCapacity", "intakePeriod", "isActive", "feesStructure") VALUES ('3c51ae98-6e91-49d0-9575-32861f7f9516', 'Certificate in Guidance, Counseling & Child Protection in Schools', 'CGCP', 'Short Course', '6 Months', '{"meanGrade":"D+","subjects":{}}', 80, 'April & August Holidays', true, '[{"semester":"Term 1: Adolescent Psychology & Crisis Counseling","tuition":11000,"boarding":5000,"activity":1000,"total":17000},{"semester":"Term 2: Child Rights, Safety & Case Management","tuition":11000,"boarding":5000,"activity":1000,"total":17000}]') ON CONFLICT ("code") DO NOTHING;

-- Note: Default NewsArticle entries seed automatically on first visit.
-- Note: Create staff accounts (superadmin@borabuttc.ac.ke & officer@borabuttc.ac.ke) with your own strong passwords using:
--   DATABASE_URL="YOUR_SUPABASE_DIRECT_URL" SEED_ADMIN_PASSWORD="..." SEED_OFFICER_PASSWORD="..." npm run db:seed:postgres
