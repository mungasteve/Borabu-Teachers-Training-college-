'use client';

import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Save, X } from 'lucide-react';
import { useToast } from '@/components/Toast';

interface Requirement {
  meanGrade: string;
  subjects: Record<string, string>;
}

interface Programme {
  id: string;
  name: string;
  code: string;
  level: string;
  duration: string;
  minGradeRequirement: Requirement;
  intakeCapacity: number;
  intakePeriod: string;
  isActive: boolean;
}

const GRADE_OPTIONS = ['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'E', 'P1 Certificate', 'ECDE Certificate', 'Open / Practicing Teacher'];
const LEVEL_OPTIONS = ['Diploma', 'Diploma Upgrade', 'Certificate', 'Short Course'];

export default function AdminRulesPage() {
  const { showToast } = useToast();
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [selectedProg, setSelectedProg] = useState<Programme | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Editable states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [level, setLevel] = useState('Diploma');
  const [duration, setDuration] = useState('3 Years (9 Terms)');
  const [intakeCapacity, setIntakeCapacity] = useState(100);
  const [intakePeriod, setIntakePeriod] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [meanGrade, setMeanGrade] = useState('C');
  const [subjectGrades, setSubjectGrades] = useState<Record<string, string>>({});
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectGrade, setNewSubjectGrade] = useState('C');

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newProg, setNewProg] = useState({
    name: '',
    code: '',
    level: 'Diploma',
    duration: '3 Years (9 Terms)',
    intakePeriod: 'September / May',
    intakeCapacity: 100,
    meanGrade: 'C',
  });

  const selectProgramme = useCallback((prog: Programme) => {
    setSelectedProg(prog);
    setName(prog.name);
    setCode(prog.code);
    setLevel(prog.level);
    setDuration(prog.duration);
    setIntakeCapacity(prog.intakeCapacity);
    setIntakePeriod(prog.intakePeriod);
    setIsActive(prog.isActive);
    setMeanGrade(prog.minGradeRequirement?.meanGrade || 'C');
    setSubjectGrades(prog.minGradeRequirement?.subjects || {});
    setSuccess('');
    setError('');
  }, []);

  const loadProgrammes = useCallback(async (preferredId?: string) => {
    try {
      const res = await fetch('/api/programmes?includeInactive=true', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        const list: Programme[] = data.programmes || [];
        setProgrammes(list);
        if (list.length > 0) {
          const match = preferredId ? list.find((p) => p.id === preferredId) : list[0];
          selectProgramme(match || list[0]);
        } else {
          setSelectedProg(null);
        }
      }
    } catch (err) {
      console.error('Failed to load rules programmes:', err);
      setError('Could not load programmes from the database.');
    } finally {
      setLoading(false);
    }
  }, [selectProgramme]);

  useEffect(() => {
    loadProgrammes();
  }, [loadProgrammes]);

  const handleSubjectRequirementChange = (subject: string, grade: string) => {
    setSubjectGrades({ ...subjectGrades, [subject]: grade });
  };

  const handleRemoveSubject = (subject: string) => {
    const next = { ...subjectGrades };
    delete next[subject];
    setSubjectGrades(next);
  };

  const handleAddSubject = () => {
    const key = newSubjectName.trim().toLowerCase();
    if (!key) return;
    setSubjectGrades({ ...subjectGrades, [key]: newSubjectGrade });
    setNewSubjectName('');
    setNewSubjectGrade('C');
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProg) return;

    setSaving(true);
    setSuccess('');
    setError('');

    const minGradeRequirement = {
      meanGrade,
      subjects: subjectGrades,
    };

    try {
      const res = await fetch(`/api/programmes/${selectedProg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          code,
          level,
          duration,
          intakeCapacity,
          intakePeriod,
          isActive,
          minGradeRequirement,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to update rules.');
      }

      setSuccess('Programme details and entry criteria updated successfully!');
      showToast('Programme updated live!', 'success');
      await loadProgrammes(selectedProg.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error occurred while saving rules.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateProgramme = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/programmes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newProg.name,
          code: newProg.code,
          level: newProg.level,
          duration: newProg.duration,
          intakePeriod: newProg.intakePeriod,
          intakeCapacity: Number(newProg.intakeCapacity) || 100,
          isActive: true,
          minGradeRequirement: { meanGrade: newProg.meanGrade, subjects: {} },
          feesStructure: [],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Failed to create programme.', 'error');
        return;
      }
      showToast(`Added programme ${data.programme.code}!`, 'success');
      setCreateOpen(false);
      setNewProg({
        name: '',
        code: '',
        level: 'Diploma',
        duration: '3 Years (9 Terms)',
        intakePeriod: 'September / May',
        intakeCapacity: 100,
        meanGrade: 'C',
      });
      await loadProgrammes(data.programme.id);
    } catch {
      showToast('Network error while creating programme.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProgramme = async () => {
    if (!selectedProg) return;
    const res = await fetch(`/api/programmes/${selectedProg.id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'Could not delete programme.');
      showToast(data.error || 'Could not delete programme.', 'error');
      return;
    }
    showToast(`Deleted programme ${selectedProg.code}.`, 'success');
    await loadProgrammes();
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px', color: 'var(--text-light)' }}>
        Loading programme configurations...
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '960px' }}>
      <div
        style={{
          marginBottom: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '26px', color: 'var(--primary-navy)' }}>Courses &amp; Entry Rules Editor</h1>
          <p style={{ color: 'var(--text-light)', fontSize: '14px', margin: 0 }}>
            Add new courses, edit capacities, toggle active intake status, and adjust minimum KCSE qualifications.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          <Plus size={15} />
          <span>Add New Course</span>
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px', alignItems: 'start' }}>
        {/* Left Side: Select course tabs */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '280px', width: '100%' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-light)', padding: '6px' }}>
            Select Course ({programmes.length})
          </div>
          {programmes.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectProgramme(p)}
              className="btn"
              style={{
                justifyContent: 'space-between',
                padding: '10px 14px',
                fontSize: '13px',
                borderColor: selectedProg?.id === p.id ? 'var(--primary-blue)' : 'var(--border-light)',
                background: selectedProg?.id === p.id ? 'var(--primary-light)' : 'var(--bg-card)',
                color: selectedProg?.id === p.id ? 'var(--primary-blue)' : 'var(--text-dark)',
              }}
            >
              <span>{p.code}</span>
              <span style={{ fontSize: '10.5px', fontWeight: 700, opacity: 0.8 }}>
                {p.isActive ? 'Active' : 'Closed'}
              </span>
            </button>
          ))}
        </div>

        {/* Right Side: Configuration form */}
        {selectedProg ? (
          <div
            style={{
              gridColumn: 'span 2',
              minWidth: 'min(100%, 340px)',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-light)',
              padding: '28px',
              borderRadius: 'var(--radius-lg)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '20px' }}>
              <h2 style={{ fontSize: '20px', color: 'var(--text-dark)', margin: 0 }}>
                Settings for: {selectedProg.code}
              </h2>
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  background: isActive ? 'hsl(142, 70%, 92%)' : 'hsl(0, 72%, 95%)',
                  color: isActive ? 'hsl(142, 76%, 15%)' : 'hsl(0, 72%, 25%)',
                  padding: '4px 10px',
                  borderRadius: '4px',
                }}
              >
                {isActive ? 'Active on /programmes' : 'Hidden / Closed'}
              </span>
            </div>

            {success && (
              <div className="alert alert-success" style={{ padding: '12px 16px', fontSize: '13px' }}>
                <div>{success}</div>
              </div>
            )}

            {error && (
              <div className="alert alert-danger" style={{ padding: '12px 16px', fontSize: '13px' }}>
                <div>{error}</div>
              </div>
            )}

            <form onSubmit={handleSaveRules} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div className="form-grid">
                <div>
                  <label className="form-label">Full Programme Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Course Code</label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-grid">
                <div>
                  <label className="form-label">Qualification Level</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="form-input"
                  >
                    {LEVEL_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="form-label">Duration</label>
                  <input
                    type="text"
                    required
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-grid">
                <div>
                  <label className="form-label">Intake Capacity (Students)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={intakeCapacity}
                    onChange={(e) => setIntakeCapacity(Number(e.target.value))}
                    className="form-input"
                  />
                </div>
                <div>
                  <label className="form-label">Intake Period</label>
                  <input
                    type="text"
                    required
                    value={intakePeriod}
                    onChange={(e) => setIntakePeriod(e.target.value)}
                    className="form-input"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <input
                  type="checkbox"
                  id="isActive"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                />
                <label htmlFor="isActive" className="form-label" style={{ margin: 0, cursor: 'pointer' }}>
                  Show on public Programmes page &amp; accept online applications
                </label>
              </div>

              {/* Requirements */}
              <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '18px' }}>
                <h3 style={{ fontSize: '15px', color: 'var(--text-dark)', marginBottom: '12px' }}>
                  Minimum Grade Requirements
                </h3>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', alignItems: 'center', gap: '16px' }}>
                    <span style={{ fontSize: '13px' }}>KCSE Minimum Mean Grade / Prior Qualification</span>
                    <select
                      value={meanGrade}
                      onChange={(e) => setMeanGrade(e.target.value)}
                      className="form-input"
                      style={{ fontWeight: 700 }}
                    >
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>

                  {Object.entries(subjectGrades).map(([subject, val]) => (
                    <div
                      key={subject}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1.5fr 1fr auto',
                        alignItems: 'center',
                        gap: '12px',
                        borderTop: '1px solid var(--bg-main)',
                        paddingTop: '10px',
                      }}
                    >
                      <span style={{ fontSize: '13px', textTransform: 'capitalize' }}>
                        Minimum Grade in {subject}
                      </span>
                      <select
                        value={val}
                        onChange={(e) => handleSubjectRequirementChange(subject, e.target.value)}
                        className="form-input"
                      >
                        {GRADE_OPTIONS.slice(0, 12).map((g) => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-danger nav-compact-btn"
                        aria-label={`Remove ${subject}`}
                        onClick={() => handleRemoveSubject(subject)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px dashed var(--border-light)' }}>
                    <input
                      className="form-input"
                      style={{ flex: 1, minWidth: '140px' }}
                      placeholder="Add subject rule (e.g. biology)"
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                    />
                    <select
                      className="form-input"
                      style={{ width: '90px' }}
                      value={newSubjectGrade}
                      onChange={(e) => setNewSubjectGrade(e.target.value)}
                    >
                      {GRADE_OPTIONS.slice(0, 12).map((g) => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                    <button type="button" className="btn btn-secondary nav-compact-btn" onClick={handleAddSubject}>
                      <Plus size={14} />
                      <span>Add Subject</span>
                    </button>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'space-between', flexWrap: 'wrap', marginTop: '8px' }}>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={handleDeleteProgramme}
                >
                  <Trash2 size={14} />
                  <span>Delete Course</span>
                </button>
                <button type="submit" disabled={saving} className="btn btn-primary">
                  <Save size={15} />
                  <span>{saving ? 'Saving changes...' : 'Save Programme Rules'}</span>
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="empty-state-panel" style={{ gridColumn: 'span 2' }}>
            <p style={{ marginBottom: '12px' }}>No programmes found in the database yet.</p>
            <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={15} />
              <span>Add First Course</span>
            </button>
          </div>
        )}
      </div>

      {createOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={() => setCreateOpen(false)}>
          <div className="modal-panel" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '19px', color: 'var(--primary-navy)' }}>Add New Teacher Education Course</h2>
              <button type="button" className="modal-close-btn" onClick={() => setCreateOpen(false)}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleCreateProgramme} className="tender-modal-body" style={{ paddingTop: '14px' }}>
              <div className="form-group">
                <label className="form-label">Programme Full Name *</label>
                <input
                  required
                  className="form-input"
                  placeholder="e.g. Diploma in Teacher Education (Arts)"
                  value={newProg.name}
                  onChange={(e) => setNewProg({ ...newProg, name: e.target.value })}
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Unique Code *</label>
                  <input
                    required
                    className="form-input"
                    placeholder="e.g. DTE-ARTS"
                    value={newProg.code}
                    onChange={(e) => setNewProg({ ...newProg, code: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Level</label>
                  <select
                    className="form-input"
                    value={newProg.level}
                    onChange={(e) => setNewProg({ ...newProg, level: e.target.value })}
                  >
                    {LEVEL_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>{lvl}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Duration</label>
                  <input
                    className="form-input"
                    value={newProg.duration}
                    onChange={(e) => setNewProg({ ...newProg, duration: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Intake Period</label>
                  <input
                    className="form-input"
                    value={newProg.intakePeriod}
                    onChange={(e) => setNewProg({ ...newProg, intakePeriod: e.target.value })}
                  />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Intake Capacity</label>
                  <input
                    type="number"
                    min={1}
                    className="form-input"
                    value={newProg.intakeCapacity}
                    onChange={(e) => setNewProg({ ...newProg, intakeCapacity: Number(e.target.value) })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Minimum Mean Grade</label>
                  <select
                    className="form-input"
                    value={newProg.meanGrade}
                    onChange={(e) => setNewProg({ ...newProg, meanGrade: e.target.value })}
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={creating}>
                  {creating ? 'Creating...' : 'Create Programme'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
