import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  calculateBackupRequirements,
  calculateCostAndSavings,
  calculateSolarPotential,
  generateSystemOptions,
} from './engine/solarCalculator';
import {
  createDefaultBackupInput,
  createDefaultHouseholdInput,
  getPresetById,
} from './engine/solarCatalog';
import {
  AiAdvisoryBrief,
  BackupInput,
  EvaluationMode,
  HouseholdInput,
  NavSectionId,
  SystemOptionComparison,
  ToastMessage,
} from './types/solar';
import { AboutSection } from './components/AboutSection';
import { AppHeader } from './components/AppHeader';
import { AppSidebar } from './components/AppSidebar';
import { BackupAdvisorSection } from './components/BackupAdvisorSection';
import { CostEstimatorSection } from './components/CostEstimatorSection';
import { DashboardView } from './components/DashboardView';
import { HeroSolarStage } from './components/HeroSolarStage';
import { RecommendationsSection } from './components/RecommendationsSection';
import { SolarAnalysisSection } from './components/SolarAnalysisSection';
import { ToastStack } from './components/ToastStack';

const STORAGE_KEY = 'solarwise_v2_state';

interface PersistedState {
  evaluationMode: EvaluationMode;
  activeSection: NavSectionId;
  household: HouseholdInput;
  backupInput: BackupInput;
  selectedOptionId: SystemOptionComparison['id'];
}

function loadInitialState(): PersistedState {
  const defaultHousehold = createDefaultHouseholdInput('bengaluru_in');
  const defaultBackup = createDefaultBackupInput(4);

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        evaluationMode: 'empty',
        activeSection: 'dashboard',
        household: defaultHousehold,
        backupInput: defaultBackup,
        selectedOptionId: 'hybrid_essential',
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      evaluationMode: parsed.evaluationMode ?? 'empty',
      activeSection: parsed.activeSection ?? 'dashboard',
      household: { ...defaultHousehold, ...(parsed.household ?? {}) },
      backupInput: { ...defaultBackup, ...(parsed.backupInput ?? {}) },
      selectedOptionId: parsed.selectedOptionId ?? 'hybrid_essential',
    };
  } catch {
    return {
      evaluationMode: 'empty',
      activeSection: 'dashboard',
      household: defaultHousehold,
      backupInput: defaultBackup,
      selectedOptionId: 'hybrid_essential',
    };
  }
}

export default function App() {
  const [initial] = useState<PersistedState>(loadInitialState);

  const [evaluationMode, setEvaluationMode] = useState<EvaluationMode>(initial.evaluationMode);
  const [activeSection, setActiveSection] = useState<NavSectionId>(initial.activeSection);
  const [household, setHousehold] = useState<HouseholdInput>(initial.household);
  const [backupInput, setBackupInput] = useState<BackupInput>(initial.backupInput);
  const [selectedOptionId, setSelectedOptionId] = useState<SystemOptionComparison['id']>(
    initial.selectedOptionId
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [aiBrief, setAiBrief] = useState<AiAdvisoryBrief | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        evaluationMode,
        activeSection,
        household,
        backupInput,
        selectedOptionId,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [evaluationMode, activeSection, household, backupInput, selectedOptionId]);

  const pushToast = (type: ToastMessage['type'], title: string, detail?: string) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, title, detail }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const solarResult = useMemo(() => calculateSolarPotential(household), [household]);
  const backupResult = useMemo(
    () => calculateBackupRequirements(household, backupInput),
    [household, backupInput]
  );
  const financialsResult = useMemo(
    () =>
      calculateCostAndSavings(household, solarResult, {
        recommendedBatteryKwh: backupResult.recommendedBatteryKwh || 5,
      }),
    [household, solarResult, backupResult.recommendedBatteryKwh]
  );
  const systemOptions = useMemo(
    () =>
      generateSystemOptions(
        household,
        solarResult,
        backupResult,
        backupInput.outageHoursPerDay
      ),
    [household, solarResult, backupResult, backupInput.outageHoursPerDay]
  );

  const scrollToWorkspace = () => {
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectSection = (section: NavSectionId) => {
    setActiveSection(section);
  };

  const handleSelectLocationFromHeader = (nextLocationId: string) => {
    const preset = getPresetById(nextLocationId);
    setHousehold((prev) => ({
      ...prev,
      locationId: preset.id,
      customLocationName: `${preset.name}, ${preset.regionLabel}`,
      pinCode: preset.samplePinCode,
      currency: preset.currency,
      peakSunHours: preset.peakSunHours,
      tariffPerKwh: preset.defaultTariffPerKwh,
      installCostPerKw: preset.installCostPerKw,
      batteryCostPerKwh: preset.batteryCostPerKwh,
      subsidyPercent: preset.defaultSubsidyPercent,
      monthlyBill: Math.round(prev.monthlyKwh * preset.defaultTariffPerKwh),
    }));
    setAiBrief(null);
    pushToast('info', `Region updated to ${preset.name}`, 'Reference presets refreshed.');
  };

  const handleLoadDemo = () => {
    const demoHousehold = createDefaultHouseholdInput('bengaluru_in');
    const demoBackup = createDefaultBackupInput(4);
    setHousehold(demoHousehold);
    setBackupInput(demoBackup);
    setEvaluationMode('demo');
    setSelectedOptionId('hybrid_essential');
    setAiBrief(null);
    setActiveSection('dashboard');
    scrollToWorkspace();
    pushToast(
      'info',
      'DEMO MODE Active',
      'Loaded illustrative Bengaluru household (540 kWh/mo, 600 sq ft roof, 4h outage).'
    );
  };

  const handleResetToEmpty = () => {
    setEvaluationMode('empty');
    setAiBrief(null);
    pushToast('info', 'Demo cleared', 'Enter your household details to compute personalized results.');
  };

  const handleSubmitHousehold = (nextInput: HouseholdInput) => {
    setHousehold(nextInput);
    setEvaluationMode('user');
    setAiBrief(null);
    pushToast(
      'success',
      'Household solar profile updated',
      `Evaluated ${nextInput.customLocationName} (${nextInput.monthlyKwh} kWh/mo).`
    );
  };

  const handleUpdateHouseholdPatch = (patch: Partial<HouseholdInput>) => {
    setHousehold((prev) => ({ ...prev, ...patch }));
    setAiBrief(null);
  };

  return (
    <div className="min-h-screen bg-[#060b18] text-slate-100 flex flex-col">
      {/* 3D Interactive Hero Stage */}
      <div ref={heroRef}>
        <HeroSolarStage
          onAnalyzeHome={() => {
            setActiveSection('solar-analysis');
            scrollToWorkspace();
          }}
          onExploreInsights={() => {
            setActiveSection('dashboard');
            scrollToWorkspace();
          }}
          onLoadDemo={handleLoadDemo}
        />
      </div>

      {/* Main Command-Center Workspace */}
      <div ref={workspaceRef} className="flex flex-1 min-h-[720px] border-t border-white/10">
        <AppSidebar
          activeSection={activeSection}
          onSelectSection={handleSelectSection}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          onLoadDemo={handleLoadDemo}
          onScrollToHero={() => heroRef.current?.scrollIntoView({ behavior: 'smooth' })}
        />

        <div className="flex-1 flex flex-col min-w-0">
          <AppHeader
            locationId={household.locationId}
            pinCode={household.pinCode}
            evaluationMode={evaluationMode}
            activeSection={activeSection}
            onSelectLocation={handleSelectLocationFromHeader}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onReturnDashboard={() => setActiveSection('dashboard')}
            onLoadDemo={handleLoadDemo}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
              >
                {activeSection === 'dashboard' && (
                  <DashboardView
                    evaluationMode={evaluationMode}
                    household={household}
                    solar={solarResult}
                    financials={financialsResult}
                    backup={backupResult}
                    onNavigate={handleSelectSection}
                    onLoadDemo={handleLoadDemo}
                    onResetToEmpty={handleResetToEmpty}
                  />
                )}

                {activeSection === 'solar-analysis' && (
                  <SolarAnalysisSection
                    household={household}
                    solar={solarResult}
                    financials={financialsResult}
                    evaluationMode={evaluationMode}
                    onSubmitHousehold={handleSubmitHousehold}
                    onValidationError={(title, detail) => pushToast('error', title, detail)}
                    onGoCostEstimator={() => handleSelectSection('cost-estimator')}
                  />
                )}

                {activeSection === 'cost-estimator' && (
                  <CostEstimatorSection
                    household={household}
                    solar={solarResult}
                    backup={backupResult}
                    onUpdateHousehold={handleUpdateHouseholdPatch}
                    onGoBackupAdvisor={() => handleSelectSection('backup-advisor')}
                  />
                )}

                {activeSection === 'backup-advisor' && (
                  <BackupAdvisorSection
                    household={household}
                    backupInput={backupInput}
                    backupResult={backupResult}
                    onUpdateBackupInput={(next) => {
                      setBackupInput(next);
                      setAiBrief(null);
                    }}
                    onGoRecommendations={() => handleSelectSection('recommendations')}
                  />
                )}

                {activeSection === 'recommendations' && (
                  <RecommendationsSection
                    household={household}
                    solar={solarResult}
                    financials={financialsResult}
                    backupInput={backupInput}
                    backupResult={backupResult}
                    options={systemOptions}
                    selectedOptionId={selectedOptionId}
                    onSelectOption={setSelectedOptionId}
                    aiBrief={aiBrief}
                    onSetAiBrief={setAiBrief}
                  />
                )}

                {activeSection === 'about' && <AboutSection />}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
