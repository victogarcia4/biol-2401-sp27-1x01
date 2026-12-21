import {useCallback, useEffect, useMemo, useState} from 'react';
import {AccessibilityDrawer} from './components/AccessibilityDrawer';
import {CreatorGuide} from './components/CreatorGuide';
import {DistributionExplorer} from './components/DistributionExplorer';
import {Footer} from './components/Footer';
import {Header} from './components/Header';
import {NotebookRepository} from './components/NotebookRepository';
import {NotebookSubmissionModal} from './components/NotebookSubmissionModal';
import {StudentSpotlight} from './components/StudentSpotlight';
import {SectionRibbon, TopRibbon} from './components/TopRibbon';
import type {SectionId} from './data/students';
import {useAccessibility} from './hooks/useAccessibility';
import {useNotebookRepository} from './hooks/useNotebookRepository';
import {
  buildDistribution,
  generateRandomSeed,
  type SloAssignment,
} from './utils/distribution';

const MID_RIBBON_ITEMS = [
  '4 Sections Combined = 100% Coverage of All 171 SLOs (Chapters 1–12)',
  '1 Assigned SLO per Student per NLM Period (4 Total per Student)',
  'Phase 1: Locate Your Section & SLO, Then Rename NotebookLM',
  'Phase 2: Upload BIOL 240X Material + 2–3 Vetted YouTube Links',
  'Approved Channels: Khan Academy · Amoeba Sisters · Crash Course',
  'Phase 3: Generate Shorter Version & Publish Link to 4-Section Repository',
];

export default function App() {
  const [liveMessage, setLiveMessage] = useState('');
  const [activeSection, setActiveSection] = useState<SectionId>('1X01');
  const [selectedStudentKey, setSelectedStudentKey] = useState<string | null>(
    null
  );
  const [modalAssignment, setModalAssignment] = useState<SloAssignment | null>(
    null
  );

  const announce = useCallback((message: string) => {
    setLiveMessage('');
    requestAnimationFrame(() => setLiveMessage(message));
  }, []);

  const a11y = useAccessibility(announce);
  const repo = useNotebookRepository(announce);

  const [seed, setSeed] = useState<string>(repo.publishedSeed);

  // Sync active seed if instructor published an official seed in Firestore
  useEffect(() => {
    setSeed(repo.publishedSeed);
  }, [repo.publishedSeed]);

  const distribution = useMemo(() => buildDistribution(seed), [seed]);

  const handleReshuffle = useCallback(() => {
    const nextSeed = generateRandomSeed();
    setSeed(nextSeed);
    announce(
      `Generated 4-section preview distribution with seed ${nextSeed}. All 171 Chapters 1–12 SLOs remain 100% covered.`
    );
  }, [announce]);

  const handleResetOfficialSeed = useCallback(() => {
    setSeed(repo.publishedSeed);
    announce(`Restored official 4-section seed ${repo.publishedSeed}.`);
  }, [repo.publishedSeed, announce]);

  const handleSelectStudentFromMatrix = useCallback(
    (sectionId: SectionId, studentKey: string) => {
      setActiveSection(sectionId);
      setSelectedStudentKey(studentKey);
      const alloc = distribution.byStudentKey[studentKey];
      if (alloc) {
        announce(
          `Opened personal assignment sheet for Section ${sectionId} ${alloc.student.identifier}.`
        );
      }
    },
    [distribution, announce]
  );

  const activeModalRecord = modalAssignment
    ? repo.notebooksById[modalAssignment.notebookKey] ?? null
    : null;

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper-2)] text-[var(--ink)]">
      {/* WCAG 2.4.1 Skip to main content */}
      <a className="lsc-skip" href="#main-content">
        Skip to main content
      </a>

      {/* Screen-reader live announcer */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {liveMessage}
      </div>

      {/* Animated LSC Red Course Ribbon (Cintillo) */}
      <TopRibbon reducedMotion={a11y.effectiveReducedMotion} />

      {/* Strict 3-Zone LSC Navigation Header with Official LSC–North Harris Logo */}
      <Header
        onOpenAccessibility={() => a11y.setIsOpen(true)}
        a11yOpen={a11y.isOpen}
        a11yModified={a11y.isModified}
      />

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-1">
        <StudentSpotlight
          distribution={distribution}
          notebooksById={repo.notebooksById}
          totalPublishedCount={repo.notebookList.length}
          activeSection={activeSection}
          onChangeSection={setActiveSection}
          selectedStudentKey={selectedStudentKey}
          onSelectStudent={setSelectedStudentKey}
          onOpenSubmitModal={setModalAssignment}
          onAnnounce={announce}
        />

        <SectionRibbon
          items={MID_RIBBON_ITEMS}
          reducedMotion={a11y.effectiveReducedMotion}
          label="NotebookLM workflow highlights"
        />

        <NotebookRepository
          distribution={distribution}
          notebookList={repo.notebookList}
          notebooksById={repo.notebooksById}
          loading={repo.loadingNotebooks}
          error={repo.repoError}
          user={repo.user}
          isAdmin={repo.isAdmin}
          onSignIn={repo.signIn}
          onSignOut={repo.signOut}
          onOpenSubmitModal={setModalAssignment}
          onAnnounce={announce}
        />

        <DistributionExplorer
          distribution={distribution}
          notebooksById={repo.notebooksById}
          notebookLinksMap={repo.notebookLinksMap}
          seed={seed}
          publishedSeed={repo.publishedSeed}
          isAdmin={repo.isAdmin}
          onChangeSeed={setSeed}
          onReshuffle={handleReshuffle}
          onResetOfficialSeed={handleResetOfficialSeed}
          onPublishOfficialSeed={repo.publishOfficialSeed}
          selectedStudentKey={selectedStudentKey}
          onSelectStudentFromMatrix={handleSelectStudentFromMatrix}
          onOpenSubmitModal={setModalAssignment}
          onAnnounce={announce}
        />

        <CreatorGuide
          distribution={distribution}
          selectedStudentKey={selectedStudentKey}
          onAnnounce={announce}
        />
      </main>

      <Footer onOpenAccessibility={() => a11y.setIsOpen(true)} />

      {/* NotebookLM Link Submission Modal */}
      <NotebookSubmissionModal
        assignment={modalAssignment}
        existingRecord={activeModalRecord}
        user={repo.user}
        isAdmin={repo.isAdmin}
        onClose={() => setModalAssignment(null)}
        onSignIn={repo.signIn}
        onSave={repo.saveNotebook}
        onDelete={repo.removeNotebook}
      />

      {/* WCAG 2.2 AA Accessibility & ADA Drawer + Floating Launcher */}
      <AccessibilityDrawer
        isOpen={a11y.isOpen}
        onClose={() => a11y.setIsOpen(false)}
        onOpen={() => a11y.setIsOpen(true)}
        prefs={a11y.prefs}
        updatePref={a11y.updatePref}
        resetPrefs={a11y.resetPrefs}
        isModified={a11y.isModified}
        effectiveReducedMotion={a11y.effectiveReducedMotion}
      />
    </div>
  );
}
