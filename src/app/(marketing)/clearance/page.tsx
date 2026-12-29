'use client';

import { useState } from 'react';
import { Printer, Download, FileText, Loader2, RotateCcw } from 'lucide-react';
import { COLLEGE_INFO } from '@/lib/collegeInfo';
import { CLEARANCE_DEPARTMENTS } from '@/lib/clearanceConstants';

export default function ClearancePage() {
  const [form, setForm] = useState({
    fullName: '',
    admissionNo: '',
    idNumber: '',
    phone: '',
    programme: 'DPTE (Diploma in Primary Teacher Education)',
    yearOfStudy: 'Year 3',
    reason: 'Completion / Graduation',
    clearanceDate: new Date().toISOString().split('T')[0],
  });
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  const escapeHtml = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    setDownloadError('');
    try {
      const params = new URLSearchParams({
        fullName: form.fullName,
        admissionNo: form.admissionNo,
        idNumber: form.idNumber,
        phone: form.phone,
        programme: form.programme,
        yearOfStudy: form.yearOfStudy,
        reason: form.reason,
        clearanceDate: form.clearanceDate,
      });

      const res = await fetch(`/api/clearance/pdf?${params.toString()}`, {
        method: 'GET',
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to generate clearance PDF.');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const safeAdm = (form.admissionNo || 'blank').replace(/[^a-zA-Z0-9_-]/g, '') || 'blank';
      link.download = `Borabu-TTC-Student-Clearance-Form-${safeAdm}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to download PDF right now. Please try again.'
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadWordDoc = () => {
    const rowsHtml = CLEARANCE_DEPARTMENTS.map(
      (d) => `
      <tr>
        <td style="border:1px solid #1e293b;padding:8px;text-align:center;">${d.no}</td>
        <td style="border:1px solid #1e293b;padding:8px;"><strong>${escapeHtml(d.department)}</strong><br/><span style="font-size:10pt;color:#475569;">${escapeHtml(d.item)}</span></td>
        <td style="border:1px solid #1e293b;padding:8px;width:110px;"></td>
        <td style="border:1px solid #1e293b;padding:8px;width:120px;"></td>
        <td style="border:1px solid #1e293b;padding:8px;width:90px;"></td>
        <td style="border:1px solid #1e293b;padding:8px;width:90px;"></td>
      </tr>`
    ).join('');

    const html = `
<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word">
<head><meta charset="utf-8"><title>Borabu TTC Student Clearance Form</title></head>
<body style="font-family:Calibri,Arial,sans-serif;font-size:11pt;color:#0f172a;">
  <div style="text-align:center;border-bottom:2px solid #142439;padding-bottom:10px;margin-bottom:16px;">
    <h1 style="margin:0;font-size:18pt;color:#142439;">BORABU TEACHERS TRAINING COLLEGE</h1>
    <p style="margin:4px 0 0;font-size:10pt;">${escapeHtml(COLLEGE_INFO.postalAddress)} | ${escapeHtml(COLLEGE_INFO.county)} | Tel: ${escapeHtml(COLLEGE_INFO.phones.slice(0, 2).join(' / '))}</p>
    <h2 style="margin:10px 0 0;font-size:14pt;text-decoration:underline;">STUDENT CLEARANCE FORM</h2>
  </div>
  <table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:10.5pt;">
    <tr>
      <td style="padding:5px;width:50%;"><strong>Student Full Name:</strong> ${escapeHtml(form.fullName || '______________________________')}</td>
      <td style="padding:5px;width:50%;"><strong>Admission No:</strong> ${escapeHtml(form.admissionNo || '_______________________')}</td>
    </tr>
    <tr>
      <td style="padding:5px;"><strong>National ID No:</strong> ${escapeHtml(form.idNumber || '______________________________')}</td>
      <td style="padding:5px;"><strong>Phone Number:</strong> ${escapeHtml(form.phone || '_______________________')}</td>
    </tr>
    <tr>
      <td style="padding:5px;"><strong>Programme:</strong> ${escapeHtml(form.programme)}</td>
      <td style="padding:5px;"><strong>Year / Class:</strong> ${escapeHtml(form.yearOfStudy)}</td>
    </tr>
    <tr>
      <td style="padding:5px;"><strong>Reason for Clearance:</strong> ${escapeHtml(form.reason)}</td>
      <td style="padding:5px;"><strong>Date:</strong> ${escapeHtml(form.clearanceDate)}</td>
    </tr>
  </table>
  <p style="font-size:10pt;margin-bottom:10px;"><em>This student must obtain clearance signatures and official rubber stamps from every department listed below before collecting certificates, transcripts, or transfer documents.</em></p>
  <table style="width:100%;border-collapse:collapse;font-size:10pt;">
    <thead>
      <tr style="background:#f1f5f9;">
        <th style="border:1px solid #1e293b;padding:8px;">#</th>
        <th style="border:1px solid #1e293b;padding:8px;text-align:left;">Department / Section</th>
        <th style="border:1px solid #1e293b;padding:8px;">Officer Name</th>
        <th style="border:1px solid #1e293b;padding:8px;">Status / Balance</th>
        <th style="border:1px solid #1e293b;padding:8px;">Signature</th>
        <th style="border:1px solid #1e293b;padding:8px;">Date &amp; Stamp</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div style="margin-top:24px;font-size:10.5pt;">
    <p><strong>Student Signature:</strong> ____________________________ &nbsp;&nbsp;&nbsp;&nbsp; <strong>Date:</strong> ___________________</p>
    <p style="margin-top:18px;"><strong>Principal&apos;s Approval &amp; Official Stamp:</strong> ____________________________ &nbsp;&nbsp;&nbsp;&nbsp; <strong>Date:</strong> ___________________</p>
  </div>
</body>
</html>`;

    const blob = new Blob(['\ufeff', html], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeAdm = (form.admissionNo || 'blank').replace(/[^a-zA-Z0-9_-]/g, '');
    link.download = `Borabu-TTC-Student-Clearance-Form-${safeAdm}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="container page-shell">
      <header className="section-header no-print" style={{ marginBottom: '32px' }}>
        <span className="section-tag">Academic Registry &amp; Student Services</span>
        <h1 className="section-title">Student Clearance Form</h1>
        <p className="section-desc">
          Complete your student details below (or leave them blank), then download an official
          print-ready <strong>PDF (.pdf)</strong>, an editable Word document (<code>.doc</code>), or
          print directly to present across all college departments.
        </p>
      </header>

      <div className="clearance-toolbar no-print">
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleDownloadPdf}
          disabled={downloadingPdf}
        >
          {downloadingPdf ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF Form (.pdf)'}</span>
        </button>
        <button type="button" className="btn btn-secondary" onClick={handleDownloadWordDoc}>
          <FileText size={15} />
          <span>Download Word Form (.doc)</span>
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
          <Printer size={15} />
          <span>Print Clearance Form</span>
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            setDownloadError('');
            setForm({
              fullName: '',
              admissionNo: '',
              idNumber: '',
              phone: '',
              programme: 'DPTE (Diploma in Primary Teacher Education)',
              yearOfStudy: 'Year 3',
              reason: 'Completion / Graduation',
              clearanceDate: new Date().toISOString().split('T')[0],
            });
          }}
        >
          <RotateCcw size={15} />
          <span>Clear Fields</span>
        </button>
      </div>

      {downloadError && (
        <div
          role="alert"
          className="no-print"
          style={{
            marginBottom: '20px',
            padding: '12px 16px',
            borderRadius: 'var(--radius-md)',
            background: 'hsl(0, 72%, 96%)',
            border: '1px solid hsl(0, 72%, 80%)',
            color: 'hsl(0, 72%, 32%)',
            fontSize: '13.5px',
          }}
        >
          {downloadError}
        </div>
      )}

      {/* Optional Pre-fill Panel */}
      <section className="card no-print" style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '18px', color: 'var(--primary-navy)', marginBottom: '14px' }}>
          Pre-fill Trainee Details (Optional)
        </h2>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Student Full Name</label>
            <input
              type="text"
              className="form-input"
              placeholder="Enter full name as on ID"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Admission Number</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. BTTC/DPTE/2023/001"
              value={form.admissionNo}
              onChange={(e) => setForm({ ...form, admissionNo: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">National ID Number</label>
            <input
              type="text"
              className="form-input"
              value={form.idNumber}
              onChange={(e) => setForm({ ...form, idNumber: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. 0712 345 678"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Programme</label>
            <select
              className="form-input"
              value={form.programme}
              onChange={(e) => setForm({ ...form, programme: e.target.value })}
            >
              <option>DPTE (Diploma in Primary Teacher Education)</option>
              <option>DECTE (Diploma in Early Childhood Teacher Education)</option>
              <option>DSTE (Diploma in Secondary Teacher Education)</option>
              <option>UDPTE / UDECTE (Upgrade Diploma)</option>
              <option>Certificate in ECDE</option>
              <option>Certificate / Diploma in Special Needs Education</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Year / Class</label>
            <select
              className="form-input"
              value={form.yearOfStudy}
              onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })}
            >
              <option>Year 1</option>
              <option>Year 2</option>
              <option>Year 3</option>
              <option>Upgrade / Holiday Cohort</option>
              <option>Short Course Cohort</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Reason for Clearance</label>
            <select
              className="form-input"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
            >
              <option>Completion / Graduation</option>
              <option>Transfer to Another Institution</option>
              <option>Deferment of Studies</option>
              <option>Withdrawal</option>
              <option>End of Year / Academic Break</option>
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Clearance Date</label>
            <input
              type="date"
              className="form-input"
              value={form.clearanceDate}
              onChange={(e) => setForm({ ...form, clearanceDate: e.target.value })}
            />
          </div>
        </div>
      </section>

      {/* Printable Official Form Preview */}
      <article className="card clearance-sheet">
        <div className="tender-letterhead">
          <p className="tender-letterhead-org">BORABU TEACHERS TRAINING COLLEGE</p>
          <p className="tender-letterhead-sub">
            {COLLEGE_INFO.postalAddress} &middot; {COLLEGE_INFO.county} &middot; Tel:{' '}
            {COLLEGE_INFO.phones.slice(0, 2).join(' / ')}
          </p>
          <h2 className="tender-modal-title" style={{ textDecoration: 'underline' }}>
            STUDENT CLEARANCE FORM
          </h2>
        </div>

        <div className="clearance-meta-grid">
          <div>
            <strong>Student Full Name:</strong>{' '}
            <span>{form.fullName || '______________________________'}</span>
          </div>
          <div>
            <strong>Admission No.:</strong>{' '}
            <span>{form.admissionNo || '______________________'}</span>
          </div>
          <div>
            <strong>National ID No.:</strong>{' '}
            <span>{form.idNumber || '______________________________'}</span>
          </div>
          <div>
            <strong>Phone Number:</strong>{' '}
            <span>{form.phone || '______________________'}</span>
          </div>
          <div>
            <strong>Programme:</strong> <span>{form.programme}</span>
          </div>
          <div>
            <strong>Year / Class:</strong> <span>{form.yearOfStudy}</span>
          </div>
          <div>
            <strong>Reason &amp; Date:</strong>{' '}
            <span>
              {form.reason} &middot; {form.clearanceDate}
            </span>
          </div>
        </div>

        <p style={{ fontSize: '13px', color: 'var(--text-light)', marginBottom: '14px' }}>
          <em>
            Note: All graduating, transferring, or deferring trainees must obtain clearance
            signatures and official rubber stamps from every department listed below.
          </em>
        </p>

        <div className="responsive-table-wrapper">
          <table className="official-fee-table clearance-table">
            <thead>
              <tr>
                <th className="col-sno">#</th>
                <th>Department / Section &amp; Requirement</th>
                <th>Officer Name</th>
                <th>Status / Balance</th>
                <th>Signature</th>
                <th>Date &amp; Stamp</th>
              </tr>
            </thead>
            <tbody>
              {CLEARANCE_DEPARTMENTS.map((dept) => (
                <tr key={dept.no}>
                  <td className="col-sno">{dept.no}.</td>
                  <td>
                    <strong style={{ display: 'block', color: 'var(--text-dark)' }}>
                      {dept.department}
                    </strong>
                    <span style={{ fontSize: '12px', color: 'var(--text-light)' }}>
                      {dept.item}
                    </span>
                  </td>
                  <td className="clearance-blank-cell" />
                  <td className="clearance-blank-cell" />
                  <td className="clearance-blank-cell" />
                  <td className="clearance-blank-cell" />
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="clearance-signoff-row">
          <div>
            <p>
              <strong>Student Signature:</strong> ______________________________
            </p>
            <p style={{ marginTop: '6px', fontSize: '12.5px', color: 'var(--text-light)' }}>
              Date: ______________________
            </p>
          </div>
          <div>
            <p>
              <strong>Principal&apos;s Approval &amp; Stamp:</strong> ________________________
            </p>
            <p style={{ marginTop: '6px', fontSize: '12.5px', color: 'var(--text-light)' }}>
              Date: ______________________
            </p>
          </div>
        </div>
      </article>
    </div>
  );
}
