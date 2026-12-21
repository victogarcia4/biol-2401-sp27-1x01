import type {User} from 'firebase/auth';
import {
  CheckSquare,
  ExternalLink,
  Link2,
  LogIn,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {
  type NotebookRecord,
  type SaveNotebookInput,
  validateNotebookUrl,
} from '../hooks/useNotebookRepository';
import {
  NOTEBOOK_LM_TOOLS,
  type NotebookLmTool,
  type SloAssignment,
} from '../utils/distribution';

interface NotebookSubmissionModalProps {
  assignment: SloAssignment | null;
  existingRecord: NotebookRecord | null;
  user: User | null;
  isAdmin: boolean;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSave: (input: SaveNotebookInput) => Promise<void>;
  onDelete: (notebookId: string) => Promise<void>;
}

const ALL_DELIVERABLES: NotebookLmTool[] = [
  'presentation',
  'flashcards',
  'video',
  'audio',
  'infographic',
];

export function NotebookSubmissionModal({
  assignment,
  existingRecord,
  user,
  isAdmin,
  onClose,
  onSignIn,
  onSave,
  onDelete,
}: NotebookSubmissionModalProps) {
  const [notebookUrl, setNotebookUrl] = useState('');
  const [deliverables, setDeliverables] =
    useState<NotebookLmTool[]>(ALL_DELIVERABLES);
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!assignment) return;
    setNotebookUrl(existingRecord?.notebookUrl ?? '');
    setDeliverables(
      existingRecord?.deliverables?.length
        ? existingRecord.deliverables
        : ALL_DELIVERABLES
    );
    setNotes(existingRecord?.notes ?? '');
    setErrorMsg(null);
    setConfirmDelete(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [assignment, existingRecord]);

  useEffect(() => {
    if (!assignment) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [assignment, onClose]);

  if (!assignment) return null;

  const canModifyExisting =
    !existingRecord ||
    isAdmin ||
    (user !== null && existingRecord.authorUid === user.uid);

  const toggleDeliverable = (tool: NotebookLmTool) => {
    setDeliverables((prev) => {
      if (prev.includes(tool)) {
        if (prev.length === 1) return prev; // Keep at least 1 selected
        return prev.filter((item) => item !== tool);
      }
      return [...prev, tool];
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const validationError = validateNotebookUrl(notebookUrl);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        sectionId: assignment.sectionId,
        nlmId: assignment.nlmId,
        slo: assignment.slo,
        student: assignment.student,
        notebookUrl,
        deliverables,
        notes,
      });
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not save the NotebookLM link. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async () => {
    if (!existingRecord) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      await onDelete(assignment.notebookKey);
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not remove this NotebookLM link.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0f1d2b]/65 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="submit-notebook-title"
        className="w-full max-w-xl bg-[var(--paper)] text-[var(--ink)] rounded-2xl border-2 border-[var(--lsc-blue)] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="bg-[var(--lsc-blue)] text-white px-6 py-4 flex items-start justify-between gap-4 border-b-4 border-[var(--lsc-tan)]">
          <div>
            <p className="font-mono text-xs font-bold text-[var(--lsc-tan)] m-0">
              Section {assignment.sectionId} · {assignment.nlmId} · CH{' '}
              {assignment.slo.chapterCode} · SLO {assignment.slo.sloNumber} ·{' '}
              {assignment.student.identifier}
            </p>
            <h2
              id="submit-notebook-title"
              className="font-display text-xl font-extrabold text-white mt-1 mb-0"
            >
              {existingRecord
                ? 'Update NotebookLM Repository Link'
                : 'Publish NotebookLM Link to Repository'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close submission dialog"
            className="min-w-[40px] min-h-[40px] grid place-items-center rounded-lg border border-white/50 text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* SLO Summary Context */}
          <div className="p-4 rounded-xl bg-[var(--paper-2)] border border-[var(--border)]">
            <div className="text-xs font-mono font-bold text-[var(--lsc-red)]">
              Assigned Outcome · Bloom&apos;s: {assignment.slo.bloomsLevel}
            </div>
            <p className="font-display text-base font-bold text-[var(--ink)] mt-1 mb-1">
              {assignment.slo.statement}
            </p>
            <p className="text-xs text-[var(--muted)] m-0">
              Chapter {assignment.slo.chapterNumber}: {assignment.slo.chapterTitle}{' '}
              · Topic: {assignment.slo.topic}
            </p>
          </div>

          {!user ? (
            <div className="p-5 rounded-xl bg-[var(--paper-3)] border border-[var(--border-strong)] space-y-3">
              <h3 className="font-display text-base font-extrabold text-[var(--lsc-blue)] m-0">
                Sign in with Google to Publish
              </h3>
              <p className="text-sm text-[var(--ink)] m-0 leading-relaxed">
                Sign in with your Google account to save your public NotebookLM
                link to the class repository. Your name and email are{' '}
                <strong>never displayed or stored publicly</strong> — only your{' '}
                <span className="font-mono font-bold">
                  Section {assignment.sectionId} · {assignment.student.identifier}
                </span>{' '}
                label appears on the repository card.
              </p>
              <button
                type="button"
                onClick={async () => {
                  setErrorMsg(null);
                  try {
                    await onSignIn();
                  } catch (err) {
                    setErrorMsg(
                      err instanceof Error ? err.message : 'Sign-in failed.'
                    );
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-sm font-bold transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
              {errorMsg && (
                <p role="alert" className="text-sm font-semibold text-[var(--lsc-red)] m-0">
                  {errorMsg}
                </p>
              )}
            </div>
          ) : !canModifyExisting ? (
            <div className="p-5 rounded-xl bg-[var(--paper-2)] border border-[var(--border-strong)] space-y-3">
              <p className="text-sm font-semibold text-[var(--ink)] m-0">
                This SLO already has a published NotebookLM link submitted by its
                assigned creator. Only the original submitter or Dr. Garcia can
                edit or replace this link.
              </p>
              {existingRecord && (
                <a
                  href={existingRecord.notebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[var(--lsc-blue)] text-white text-sm font-bold no-underline"
                >
                  <span>Open Published NotebookLM</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="notebook-url-input"
                  className="block text-xs font-bold text-[var(--ink)] mb-1.5"
                >
                  Public NotebookLM Share URL (Step 8)
                </label>
                <div className="relative">
                  <Link2
                    className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    id="notebook-url-input"
                    type="url"
                    required
                    maxLength={500}
                    value={notebookUrl}
                    onChange={(e) => setNotebookUrl(e.target.value)}
                    placeholder="https://notebooklm.google.com/notebook/..."
                    className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] font-mono text-sm text-[var(--ink)]"
                  />
                </div>
                <p className="text-xs text-[var(--muted)] mt-1 mb-0">
                  Make sure sharing is set to &ldquo;Anyone with the link&rdquo; so
                  classmates and your instructor can open your Notebook.
                </p>
              </div>

              <fieldset className="border-0 p-0 m-0">
                <legend className="text-xs font-bold text-[var(--ink)] mb-2">
                  Included Shorter-Version Deliverables (Step 7)
                </legend>
                <div className="flex flex-wrap gap-2">
                  {NOTEBOOK_LM_TOOLS.map((tool) => {
                    const checked = deliverables.includes(tool.id);
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => toggleDeliverable(tool.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                          checked
                            ? 'lsc-tab-active'
                            : 'bg-[var(--paper-2)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--paper-3)]'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Square className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{tool.label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="notebook-notes-input"
                    className="text-xs font-bold text-[var(--ink)]"
                  >
                    Study Takeaway / Summary Note (Optional)
                  </label>
                  <span className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                    {notes.length}/280
                  </span>
                </div>
                <textarea
                  id="notebook-notes-input"
                  rows={3}
                  maxLength={280}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional: Mention key diagrams, YouTube sources included, or an exam tip for classmates (do NOT include your name)."
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] text-sm text-[var(--ink)] resize-none"
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-[var(--lsc-red)] text-xs font-bold text-[var(--lsc-red)] m-0"
                >
                  {errorMsg}
                </p>
              )}

              <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                {existingRecord ? (
                  confirmDelete ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={handleRemove}
                        className="min-h-[42px] px-3 py-2 rounded-lg bg-[var(--lsc-red)] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        Confirm Remove
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[42px] px-3 py-2 rounded-lg border border-[var(--border-strong)] text-xs font-bold text-[var(--ink)] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-lg border border-[var(--lsc-red)] text-[var(--lsc-red)] hover:bg-red-50 text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove Link</span>
                    </button>
                  )
                ) : (
                  <span className="text-xs text-[var(--muted)]">
                    Published anonymously as{' '}
                    <strong className="font-mono text-[var(--ink)]">
                      Sec {assignment.sectionId} · {assignment.student.identifier}
                    </strong>
                  </span>
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-4 py-2 rounded-lg border border-[var(--border-strong)] bg-[var(--paper)] hover:bg-[var(--paper-2)] text-sm font-bold text-[var(--ink)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="min-h-[44px] px-5 py-2 rounded-lg bg-[var(--lsc-blue)] hover:bg-[var(--lsc-blue-deep)] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {submitting
                      ? 'Saving...'
                      : existingRecord
                        ? 'Save Changes'
                        : 'Publish to Repository'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
