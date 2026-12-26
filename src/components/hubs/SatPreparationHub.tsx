import React from 'react';
import { SatHubShell } from '../satHub/SatHubShell';
import { SatHubTabId } from '../satHub/SatDashboardView';
import { StudyTheorySection } from '../satHub/SatStudyTheoryView';

export type MainCategory = 'reading' | 'writing' | 'math' | 'drills' | 'stats' | 'calculator';

interface SatPreparationHubProps {
  initialCategory?: MainCategory;
  initialTab?: SatHubTabId;
  onBackToHome?: () => void;
  user?: { email: string; id: string } | null;
  onOpenAuth?: (message?: string) => void;
}

export const SatPreparationHub: React.FC<SatPreparationHubProps> = ({
  initialCategory,
  initialTab,
  onBackToHome,
  user,
  onOpenAuth,
}) => {
  const resolvedTab: SatHubTabId = (() => {
    if (initialTab) return initialTab;
    if (initialCategory === 'drills') return 'practice-tests';
    if (initialCategory === 'calculator') return 'formula-sheet';
    if (
      initialCategory === 'reading' ||
      initialCategory === 'writing' ||
      initialCategory === 'math' ||
      initialCategory === 'stats'
    ) {
      return 'study-theory';
    }
    return 'dashboard';
  })();

  const resolvedTheorySection: StudyTheorySection = (() => {
    if (initialCategory === 'writing') return 'writing';
    if (initialCategory === 'math' || initialCategory === 'stats') return 'math';
    return 'reading';
  })();

  return (
    <SatHubShell
      initialTab={resolvedTab}
      initialTheorySection={resolvedTheorySection}
      onBackToHome={onBackToHome || (() => {})}
      user={user}
      onOpenAuth={onOpenAuth}
    />
  );
};
