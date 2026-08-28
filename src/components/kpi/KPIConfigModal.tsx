import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, Check, AlertTriangle, HelpCircle, Activity, 
  Calendar, Layers, Clock, Settings, Sparkles, Filter,
  ArrowRight, ShieldCheck, Eye, Compass, Info, CheckCircle2,
  Sliders, Database, Calculator, Play
} from 'lucide-react';
import { 
  KPIConfiguration, 
  KPIDirection, 
  KPIMeasurementType, 
  KPIComparisonOperator, 
  KPICalculationMethod, 
  KPISourceModule, 
  KPIMeasurementPeriod, 
  KPIStatus,
  Project,
  User,
  ProjectCategory
} from '../../types';
import { 
  MASTER_KPI_CATEGORIES, 
  MEASUREMENT_TYPE_UNITS, 
  MODULE_SOURCE_FIELDS, 
  validateKPIThresholds, 
  evaluateKPIStatus, 
  formatKPIValue,
  DEFAULT_WORKING_CALENDAR
} from '../../services/kpiConfigService';

interface KPIConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (configData: Partial<KPIConfiguration>) => Promise<boolean>;
  initialConfig?: KPIConfiguration | null;
  isDuplicate?: boolean;
  projects: Project[];
  categories: ProjectCategory[];
  users: User[];
  existingConfigs: KPIConfiguration[];
}

type FormTab = 
  | 'basic' 
  | 'measurement' 
  | 'target' 
  | 'calendar' 
  | 'datasource' 
  | 'scope' 
  | 'display' 
  | 'preview';

export const KPIConfigModal: React.FC<KPIConfigModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialConfig,
  isDuplicate = false,
  projects,
  categories,
  users,
  existingConfigs
}) => {
  const [activeTab, setActiveTab] = useState<FormTab>('basic');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form States - 1. Basic Info
  const [kpiCode, setKpiCode] = useState('');
  const [kpiName, setKpiName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Service Request');
  const [subCategory, setSubCategory] = useState('');
  const [owner, setOwner] = useState('');
  const [status, setStatus] = useState<KPIStatus>('ACTIVE');

  // 2. Measurement
  const [measurementType, setMeasurementType] = useState<KPIMeasurementType>('Duration');
  const [unit, setUnit] = useState('Business Hours');
  const [direction, setDirection] = useState<KPIDirection>('LOWER_IS_BETTER');
  const [calculationMethod, setCalculationMethod] = useState<KPICalculationMethod>('Duration');

  // 3. Target & Thresholds
  const [targetOperator, setTargetOperator] = useState<KPIComparisonOperator>('<=');
  const [targetValue, setTargetValue] = useState<string>('8');
  const [warningOperator, setWarningOperator] = useState<KPIComparisonOperator>('>');
  const [warningValue, setWarningValue] = useState<string>('6');
  const [criticalOperator, setCriticalOperator] = useState<KPIComparisonOperator>('>');
  const [criticalValue, setCriticalValue] = useState<string>('8');

  // 4. Time & Calendar
  const [measurementPeriod, setMeasurementPeriod] = useState<KPIMeasurementPeriod>('Monthly');
  const [workingCalendarType, setWorkingCalendarType] = useState<'Calendar Default' | '24/7' | 'Business Days' | 'Custom'>('Business Days');
  const [workingHoursStart, setWorkingHoursStart] = useState('08:00');
  const [workingHoursEnd, setWorkingHoursEnd] = useState('17:00');

  // 5. Data Source
  const [sourceModule, setSourceModule] = useState<KPISourceModule>('Service Request');
  const [sourceEntity, setSourceEntity] = useState('');
  const [sourceField, setSourceField] = useState('');
  const [startField, setStartField] = useState('created_at');
  const [endField, setEndField] = useState('resolved_at');
  const [calculationField, setCalculationField] = useState('resolved_at - created_at');

  // 6. Filter Scope
  const [scopeProject, setScopeProject] = useState('ALL');
  const [scopeCategory, setScopeCategory] = useState('ALL');
  const [scopeDepartment, setScopeDepartment] = useState('ALL');
  const [scopePriority, setScopePriority] = useState('ALL');

  // 7. Display
  const [decimalPlaces, setDecimalPlaces] = useState<number>(1);
  const [displayFormat, setDisplayFormat] = useState<'Number' | 'Percentage' | 'Duration' | 'Currency' | 'Date'>('Duration');
  const [dashboardVisibility, setDashboardVisibility] = useState(true);
  const [reportVisibility, setReportVisibility] = useState(true);

  // 8. Live Simulator
  const [simulatorTestValue, setSimulatorTestValue] = useState<string>('7.5');

  // Departments list from users
  const departments = useMemo(() => {
    return Array.from(new Set(users.map(u => u.department).filter(Boolean)));
  }, [users]);

  // Reset or Populate form when modal opens or initialConfig changes
  useEffect(() => {
    if (initialConfig) {
      setKpiCode(isDuplicate ? '' : initialConfig.kpiCode);
      setKpiName(isDuplicate ? `${initialConfig.kpiName} (Copy)` : initialConfig.kpiName);
      setDescription(initialConfig.description || '');
      setCategory(initialConfig.category || 'Service Request');
      setSubCategory(initialConfig.subCategory || '');
      setOwner(initialConfig.owner || '');
      setStatus(initialConfig.status || 'ACTIVE');

      setMeasurementType(initialConfig.measurementType || 'Percentage');
      setUnit(initialConfig.unit || '%');
      setDirection(initialConfig.direction || 'HIGHER_IS_BETTER');
      setCalculationMethod(initialConfig.calculationMethod || 'Percentage');

      setTargetOperator(initialConfig.targetOperator || '>=');
      setTargetValue(String(initialConfig.targetValue ?? 90));
      setWarningOperator(initialConfig.warningOperator || '<');
      setWarningValue(String(initialConfig.warningValue ?? 90));
      setCriticalOperator(initialConfig.criticalOperator || '<');
      setCriticalValue(String(initialConfig.criticalValue ?? 75));

      setMeasurementPeriod(initialConfig.measurementPeriod || 'Monthly');
      setWorkingCalendarType(initialConfig.workingCalendarType || 'Business Days');
      setWorkingHoursStart(initialConfig.workingHoursStart || '08:00');
      setWorkingHoursEnd(initialConfig.workingHoursEnd || '17:00');

      setSourceModule(initialConfig.sourceModule || 'Project');
      setSourceEntity(initialConfig.sourceEntity || '');
      setSourceField(initialConfig.sourceField || '');
      setStartField(initialConfig.startField || 'created_at');
      setEndField(initialConfig.endField || 'resolved_at');
      setCalculationField(initialConfig.calculationField || '');

      setScopeProject(initialConfig.filterScope?.projectId || 'ALL');
      setScopeCategory(initialConfig.filterScope?.projectCategory || 'ALL');
      setScopeDepartment(initialConfig.filterScope?.department || 'ALL');
      setScopePriority(initialConfig.filterScope?.priority || 'ALL');

      setDecimalPlaces(initialConfig.decimalPlaces ?? 1);
      setDisplayFormat(initialConfig.displayFormat || 'Percentage');
      setDashboardVisibility(initialConfig.dashboardVisibility ?? true);
      setReportVisibility(initialConfig.reportVisibility ?? true);

      setSimulatorTestValue(String(initialConfig.targetValue ?? 90));
    } else {
      // Default new KPI
      setKpiCode('');
      setKpiName('');
      setDescription('');
      setCategory('Service Request');
      setSubCategory('');
      setOwner('');
      setStatus('ACTIVE');

      setMeasurementType('Duration');
      setUnit('Business Hours');
      setDirection('LOWER_IS_BETTER');
      setCalculationMethod('Duration');

      setTargetOperator('<=');
      setTargetValue('8');
      setWarningOperator('>');
      setWarningValue('6');
      setCriticalOperator('>');
      setCriticalValue('8');

      setMeasurementPeriod('Monthly');
      setWorkingCalendarType('Business Days');
      setWorkingHoursStart('08:00');
      setWorkingHoursEnd('17:00');

      setSourceModule('Service Request');
      setSourceEntity('Service Request Ticket');
      setSourceField('created_at');
      setStartField('created_at');
      setEndField('resolved_at');
      setCalculationField('resolved_at - created_at');

      setScopeProject('ALL');
      setScopeCategory('ALL');
      setScopeDepartment('ALL');
      setScopePriority('ALL');

      setDecimalPlaces(1);
      setDisplayFormat('Duration');
      setDashboardVisibility(true);
      setReportVisibility(true);

      setSimulatorTestValue('7.5');
    }
    setActiveTab('basic');
    setFormError(null);
  }, [initialConfig, isDuplicate, isOpen]);

  // Dynamic unit adaptation when measurement type changes
  const availableUnits = useMemo(() => {
    return MEASUREMENT_TYPE_UNITS[measurementType] || ['Units'];
  }, [measurementType]);

  const handleMeasurementTypeChange = (newType: KPIMeasurementType) => {
    setMeasurementType(newType);
    const units = MEASUREMENT_TYPE_UNITS[newType] || ['Units'];
    setUnit(units[0]);

    if (newType === 'Percentage') {
      setDisplayFormat('Percentage');
      setDirection('HIGHER_IS_BETTER');
      setTargetOperator('>=');
      setWarningOperator('<');
      setCriticalOperator('<');
      setCalculationMethod('Percentage');
    } else if (newType === 'Duration') {
      setDisplayFormat('Duration');
      setDirection('LOWER_IS_BETTER');
      setTargetOperator('<=');
      setWarningOperator('>');
      setCriticalOperator('>');
      setCalculationMethod('Duration');
    } else {
      setDisplayFormat('Number');
    }
  };

  const handleDirectionChange = (newDir: KPIDirection) => {
    setDirection(newDir);
    if (newDir === 'HIGHER_IS_BETTER') {
      setTargetOperator('>=');
      setWarningOperator('<');
      setCriticalOperator('<');
    } else if (newDir === 'LOWER_IS_BETTER') {
      setTargetOperator('<=');
      setWarningOperator('>');
      setCriticalOperator('>');
    } else {
      setTargetOperator('=');
      setWarningOperator('!=');
      setCriticalOperator('!=');
    }
  };

  const handleSourceModuleChange = (newModule: KPISourceModule) => {
    setSourceModule(newModule);
    const moduleMeta = MODULE_SOURCE_FIELDS[newModule];
    if (moduleMeta) {
      setSourceEntity(moduleMeta.entities[0] || '');
      setSourceField(moduleMeta.fields[0] || '');
      setStartField(moduleMeta.startEvents[0] || '');
      setEndField(moduleMeta.endEvents[0] || '');
      if (newModule === 'Service Request') {
        setCalculationField('resolved_at - created_at');
      } else if (newModule === 'Document') {
        setCalculationField('approved_at - submitted_at');
      } else {
        setCalculationField(`${moduleMeta.fields[0] || 'value'}`);
      }
    }
  };

  // Real-time Threshold Validation Engine
  const thresholdValidation = useMemo(() => {
    const tVal = parseFloat(targetValue);
    const wVal = parseFloat(warningValue);
    const cVal = parseFloat(criticalValue);
    return validateKPIThresholds(
      direction,
      targetOperator,
      tVal,
      warningOperator,
      wVal,
      criticalOperator,
      cVal
    );
  }, [direction, targetOperator, targetValue, warningOperator, warningValue, criticalOperator, criticalValue]);

  // Real-time Simulation Status
  const simulatedResult = useMemo(() => {
    const testNum = parseFloat(simulatorTestValue);
    if (isNaN(testNum)) return null;

    const mockConfig: KPIConfiguration = {
      id: 'mock',
      kpiCode: kpiCode || 'KPI-001',
      kpiName: kpiName || 'Preview KPI',
      description,
      category,
      measurementType,
      unit,
      direction,
      calculationMethod,
      targetOperator,
      targetValue: parseFloat(targetValue) || 0,
      warningOperator,
      warningValue: parseFloat(warningValue) || 0,
      criticalOperator,
      criticalValue: parseFloat(criticalValue) || 0,
      measurementPeriod,
      workingCalendar: DEFAULT_WORKING_CALENDAR,
      sourceModule,
      decimalPlaces,
      displayFormat,
      dashboardVisibility,
      reportVisibility,
      status,
      version: 1,
      createdAt: '',
      updatedAt: ''
    };

    const statusResult = evaluateKPIStatus(testNum, mockConfig);
    return {
      status: statusResult,
      formattedValue: formatKPIValue(testNum, mockConfig)
    };
  }, [
    simulatorTestValue, kpiCode, kpiName, description, category,
    measurementType, unit, direction, calculationMethod,
    targetOperator, targetValue, warningOperator, warningValue,
    criticalOperator, criticalValue, measurementPeriod, sourceModule,
    decimalPlaces, displayFormat, dashboardVisibility, reportVisibility, status
  ]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const cleanCode = kpiCode.trim().toUpperCase();
    const cleanName = kpiName.trim();
    const cleanCat = category.trim();

    if (!cleanCode) {
      setFormError('KPI Code wajib diisi.');
      setActiveTab('basic');
      return;
    }
    if (!cleanName) {
      setFormError('KPI Name wajib diisi.');
      setActiveTab('basic');
      return;
    }
    if (!cleanCat) {
      setFormError('Category wajib dipilih.');
      setActiveTab('basic');
      return;
    }

    // Uniqueness check for new or duplicated
    if (!initialConfig || isDuplicate || (initialConfig && initialConfig.kpiCode.toUpperCase() !== cleanCode)) {
      if (existingConfigs.some(c => c.kpiCode.toUpperCase() === cleanCode && c.id !== initialConfig?.id)) {
        setFormError(`KPI Code "${cleanCode}" sudah terdaftar. Harap gunakan code unik.`);
        setActiveTab('basic');
        return;
      }
    }

    // Threshold check
    if (!thresholdValidation.isValid) {
      setFormError(thresholdValidation.errorMessage || 'Konfigurasi threshold target tidak logis.');
      setActiveTab('target');
      return;
    }

    const payload: Partial<KPIConfiguration> = {
      kpiCode: cleanCode,
      kpiName: cleanName,
      description: description.trim(),
      category: cleanCat,
      subCategory: subCategory.trim() || undefined,
      owner: owner.trim() || undefined,
      status,

      measurementType,
      unit,
      direction,
      calculationMethod,

      targetOperator,
      targetValue: parseFloat(targetValue) || 0,
      warningOperator,
      warningValue: parseFloat(warningValue) || 0,
      criticalOperator,
      criticalValue: parseFloat(criticalValue) || 0,

      measurementPeriod,
      workingCalendarType,
      workingHoursStart,
      workingHoursEnd,

      sourceModule,
      sourceEntity: sourceEntity.trim() || undefined,
      sourceField: sourceField.trim() || undefined,
      startField: startField.trim() || undefined,
      endField: endField.trim() || undefined,
      calculationField: calculationField.trim() || undefined,

      filterScope: {
        projectId: scopeProject !== 'ALL' ? scopeProject : undefined,
        projectCategory: scopeCategory !== 'ALL' ? scopeCategory : undefined,
        department: scopeDepartment !== 'ALL' ? scopeDepartment : undefined,
        priority: scopePriority !== 'ALL' ? scopePriority : undefined,
      },

      decimalPlaces,
      displayFormat,
      dashboardVisibility,
      reportVisibility,
    };

    setIsSubmitting(true);
    try {
      const ok = await onSave(payload);
      if (ok) {
        onClose();
      }
    } catch (err: any) {
      setFormError(err?.message || 'Gagal menyimpan KPI Configuration.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const tabs: { id: FormTab; label: string; icon: any }[] = [
    { id: 'basic', label: '1. KPI Information', icon: Settings },
    { id: 'measurement', label: '2. Measurement & Direction', icon: Sliders },
    { id: 'target', label: '3. Target & Thresholds', icon: Calculator },
    { id: 'calendar', label: '4. Time & Calendar', icon: Clock },
    { id: 'datasource', label: '5. Data Source', icon: Database },
    { id: 'scope', label: '6. Filter Scope', icon: Filter },
    { id: 'display', label: '7. Display & Visibility', icon: Eye },
    { id: 'preview', label: '8. Live Preview & Test', icon: Play },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden animate-fade-in my-6">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                {initialConfig && !isDuplicate ? `Edit KPI: ${initialConfig.kpiCode}` : isDuplicate ? `Duplicate KPI: ${initialConfig?.kpiCode}` : 'Create KPI Configuration'}
              </h2>
              <p className="text-xs text-slate-400">
                Master Data Definisi KPI, Target, Direction, Formula, dan Thresholds Otomatis
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Step Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto p-2.5 border-b border-slate-800/80 bg-slate-950/40 text-xs font-semibold scrollbar-thin">
          {tabs.map(t => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all flex-shrink-0 ${
                  isActive
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {formError && (
            <div className="p-3.5 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* TAB 1: BASIC INFO */}
          {activeTab === 'basic' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">
                    KPI Code <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={kpiCode}
                    onChange={e => setKpiCode(e.target.value.toUpperCase())}
                    placeholder="e.g. SR-001, DOC-001, PRJ-001"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white font-mono text-xs focus:border-amber-400 focus:outline-none"
                  />
                  <span className="text-[10px] text-slate-500 mt-1 block">
                    Must be uppercase, unique identifier for master configuration.
                  </span>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">
                    KPI Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={kpiName}
                    onChange={e => setKpiName(e.target.value)}
                    placeholder="e.g. Service Request Resolution Time"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">
                    Category <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    {MASTER_KPI_CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Sub Category</label>
                  <input
                    type="text"
                    value={subCategory}
                    onChange={e => setSubCategory(e.target.value)}
                    placeholder="e.g. Incident & SLA, Portfolio"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Owner / Custodian</label>
                  <input
                    type="text"
                    value={owner}
                    onChange={e => setOwner(e.target.value)}
                    placeholder="e.g. PMO Lead, Service Desk Manager"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 text-xs font-semibold mb-1">Description & Operational Meaning</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Jelaskan apa yang diukur dan tujuan objektif dari KPI ini..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-300 text-xs font-semibold mb-1">Status</label>
                <div className="flex items-center gap-4 pt-1">
                  {(['ACTIVE', 'INACTIVE', 'ARCHIVED'] as KPIStatus[]).map(s => (
                    <label key={s} className="flex items-center gap-2 cursor-pointer text-xs">
                      <input
                        type="radio"
                        name="kpiStatus"
                        checked={status === s}
                        onChange={() => setStatus(s)}
                        className="text-amber-500 focus:ring-amber-400"
                      />
                      <span className={`font-semibold ${
                        s === 'ACTIVE' ? 'text-emerald-400' : s === 'INACTIVE' ? 'text-amber-400' : 'text-slate-400'
                      }`}>
                        {s}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MEASUREMENT & DIRECTION */}
          {activeTab === 'measurement' && (
            <div className="space-y-5 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">
                    Measurement Type <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={measurementType}
                    onChange={e => handleMeasurementTypeChange(e.target.value as KPIMeasurementType)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none font-semibold"
                  >
                    <option value="Percentage">Percentage (%)</option>
                    <option value="Duration">Duration (Hours / Days)</option>
                    <option value="Number">Number</option>
                    <option value="Count">Count</option>
                    <option value="Average">Average</option>
                    <option value="Ratio">Ratio</option>
                    <option value="Score">Score (Points)</option>
                    <option value="Currency">Currency (IDR / USD)</option>
                    <option value="Date">Date</option>
                    <option value="Boolean">Boolean (Pass/Fail)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">
                    Measurement Unit <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={unit}
                    onChange={e => setUnit(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none font-mono"
                  >
                    {availableUnits.map(u => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* DIRECTION SETTING */}
              <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-800 space-y-3">
                <div>
                  <label className="block text-slate-200 text-xs font-bold mb-1">
                    KPI Direction & Optimization Objective <span className="text-rose-400">*</span>
                  </label>
                  <p className="text-[11px] text-slate-400 mb-2">
                    Menentukan apakah KPI bernilai baik saat angkanya semakin tinggi (*Higher is Better*) atau semakin kecil (*Lower is Better*).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { id: 'HIGHER_IS_BETTER', label: 'Higher is Better', desc: 'Contoh: Accomplishment rate ≥ 90%', color: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' },
                    { id: 'LOWER_IS_BETTER', label: 'Lower is Better', desc: 'Contoh: Resolution time ≤ 8 Business Hours', color: 'border-cyan-500/50 bg-cyan-500/10 text-cyan-300' },
                    { id: 'EQUAL_IS_BETTER', label: 'Equal is Better', desc: 'Contoh: Exact baseline SLA match', color: 'border-violet-500/50 bg-violet-500/10 text-violet-300' },
                  ].map(d => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleDirectionChange(d.id as KPIDirection)}
                      className={`p-3 rounded-xl border text-left transition-all ${
                        direction === d.id ? d.color : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-xs">{d.label}</div>
                      <div className="text-[10px] text-slate-400 mt-1">{d.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-300 text-xs font-semibold mb-1">
                  Calculation Method <span className="text-rose-400">*</span>
                </label>
                <select
                  value={calculationMethod}
                  onChange={e => setCalculationMethod(e.target.value as KPICalculationMethod)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                >
                  <option value="Duration">Duration (End Event - Start Event)</option>
                  <option value="Percentage">Percentage (Part / Total * 100)</option>
                  <option value="Average">Average (Mean value)</option>
                  <option value="Weighted Average">Weighted Average (Score Matrix)</option>
                  <option value="Sum">Sum (Total Aggregate)</option>
                  <option value="Count">Count (Frequency)</option>
                  <option value="Distinct Count">Distinct Count</option>
                  <option value="Ratio">Ratio</option>
                  <option value="Custom Formula">Custom Predefined Formula</option>
                </select>
              </div>
            </div>
          )}

          {/* TAB 3: TARGET & THRESHOLDS */}
          {activeTab === 'target' && (
            <div className="space-y-5 animate-fade-in">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Target (GOOD) */}
                <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                      <span>Target (GOOD)</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">Optimal</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Operator</label>
                      <select
                        value={targetOperator}
                        onChange={e => setTargetOperator(e.target.value as KPIComparisonOperator)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs font-mono font-bold"
                      >
                        <option value=">=">&gt;=</option>
                        <option value=">">&gt;</option>
                        <option value="=">=</option>
                        <option value="<=">&lt;=</option>
                        <option value="<">&lt;</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Target Value</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={targetValue}
                        onChange={e => setTargetValue(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="text-[11px] text-emerald-300 font-mono">
                    Target: {targetOperator} {targetValue} {unit}
                  </div>
                </div>

                {/* 2. Warning */}
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                      <span>Warning Threshold</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">Caution</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Operator</label>
                      <select
                        value={warningOperator}
                        onChange={e => setWarningOperator(e.target.value as KPIComparisonOperator)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs font-mono font-bold"
                      >
                        <option value="<">&lt;</option>
                        <option value="<=">&lt;=</option>
                        <option value=">">&gt;</option>
                        <option value=">=">&gt;=</option>
                        <option value="=">=</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Warning Value</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={warningValue}
                        onChange={e => setWarningValue(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="text-[11px] text-amber-300 font-mono">
                    Warning: {warningOperator} {warningValue} {unit}
                  </div>
                </div>

                {/* 3. Critical */}
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                      <span>Critical Threshold</span>
                    </span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300">Severe</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Operator</label>
                      <select
                        value={criticalOperator}
                        onChange={e => setCriticalOperator(e.target.value as KPIComparisonOperator)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs font-mono font-bold"
                      >
                        <option value="<">&lt;</option>
                        <option value="<=">&lt;=</option>
                        <option value=">">&gt;</option>
                        <option value=">=">&gt;=</option>
                        <option value="=">=</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">Critical Value</label>
                      <input
                        type="number"
                        step="any"
                        required
                        value={criticalValue}
                        onChange={e => setCriticalValue(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white text-xs font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div className="text-[11px] text-rose-300 font-mono">
                    Critical: {criticalOperator} {criticalValue} {unit}
                  </div>
                </div>
              </div>

              {/* Threshold Validation Feedback */}
              <div className={`p-3.5 rounded-2xl border text-xs flex items-center gap-2.5 ${
                thresholdValidation.isValid 
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
              }`}>
                {thresholdValidation.isValid ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>Threshold logic is valid according to "{direction.replace(/_/g, ' ')}" policy.</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                    <span>{thresholdValidation.errorMessage}</span>
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: TIME & CALENDAR */}
          {activeTab === 'calendar' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">
                    Measurement Period <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={measurementPeriod}
                    onChange={e => setMeasurementPeriod(e.target.value as KPIMeasurementPeriod)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Yearly">Yearly</option>
                    <option value="Custom">Custom Scope</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Working Calendar Policy</label>
                  <select
                    value={workingCalendarType}
                    onChange={e => setWorkingCalendarType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    <option value="Business Days">Business Days (Monday-Friday 08:00-17:00, Exclude Holidays)</option>
                    <option value="Calendar Default">Calendar Default (Standard 7 Days)</option>
                    <option value="24/7">24/7 Non-Stop Continuous SLA</option>
                    <option value="Custom">Custom Working Hours</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-850/60 border border-slate-800">
                <div>
                  <label className="block text-slate-400 text-xs font-semibold mb-1">Working Hours Start</label>
                  <input
                    type="time"
                    value={workingHoursStart}
                    onChange={e => setWorkingHoursStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white font-mono text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 text-xs font-semibold mb-1">Working Hours End</label>
                  <input
                    type="time"
                    value={workingHoursEnd}
                    onChange={e => setWorkingHoursEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white font-mono text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: DATA SOURCE */}
          {activeTab === 'datasource' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">
                    Source Module <span className="text-rose-400">*</span>
                  </label>
                  <select
                    value={sourceModule}
                    onChange={e => handleSourceModuleChange(e.target.value as KPISourceModule)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none font-semibold"
                  >
                    {Object.keys(MODULE_SOURCE_FIELDS).map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Source Entity</label>
                  <input
                    type="text"
                    value={sourceEntity}
                    onChange={e => setSourceEntity(e.target.value)}
                    placeholder="e.g. Service Request Ticket, Requirement Document"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              {calculationMethod === 'Duration' && (
                <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-800 space-y-3">
                  <span className="text-xs font-bold text-amber-400 font-mono uppercase">
                    Duration Event Timing Configuration
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-slate-300 text-xs font-semibold mb-1">Start Event Timestamp</label>
                      <input
                        type="text"
                        value={startField}
                        onChange={e => setStartField(e.target.value)}
                        placeholder="e.g. submitted_at, created_at"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 text-xs font-semibold mb-1">End Event Timestamp</label>
                      <input
                        type="text"
                        value={endField}
                        onChange={e => setEndField(e.target.value)}
                        placeholder="e.g. approved_at, resolved_at"
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-750 text-white font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-300 text-xs font-semibold mb-1">Calculation Expression / Formula</label>
                <input
                  type="text"
                  value={calculationField}
                  onChange={e => setCalculationField(e.target.value)}
                  placeholder="e.g. approved_at - submitted_at"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white font-mono text-xs focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* TAB 6: SCOPE */}
          {activeTab === 'scope' && (
            <div className="space-y-4 animate-fade-in">
              <p className="text-xs text-slate-400">
                Batasi scope KPI ini hanya berlaku untuk Project, Department, atau Priority tertentu (Biarkan ALL jika berlaku global).
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Project Scope</label>
                  <select
                    value={scopeProject}
                    onChange={e => setScopeProject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    <option value="ALL">All Projects (Global)</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>[{p.code}] {p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Project Category Scope</label>
                  <select
                    value={scopeCategory}
                    onChange={e => setScopeCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    <option value="ALL">All Categories</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>{c.name} ({c.code})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Department Scope</label>
                  <select
                    value={scopeDepartment}
                    onChange={e => setScopeDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    <option value="ALL">All Departments</option>
                    {departments.map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Priority Scope</label>
                  <select
                    value={scopePriority}
                    onChange={e => setScopePriority(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none"
                  >
                    <option value="ALL">All Priorities</option>
                    <option value="CRITICAL">CRITICAL only</option>
                    <option value="HIGH">HIGH only</option>
                    <option value="MEDIUM">MEDIUM only</option>
                    <option value="LOW">LOW only</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TAB 7: DISPLAY & VISIBILITY */}
          {activeTab === 'display' && (
            <div className="space-y-4 animate-fade-in">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Decimal Places</label>
                  <select
                    value={decimalPlaces}
                    onChange={e => setDecimalPlaces(parseInt(e.target.value, 10))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none font-mono"
                  >
                    <option value="0">0 (e.g. 90%)</option>
                    <option value="1">1 (e.g. 90.5%)</option>
                    <option value="2">2 (e.g. 90.25%)</option>
                    <option value="3">3 (e.g. 90.125%)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 text-xs font-semibold mb-1">Display Format</label>
                  <select
                    value={displayFormat}
                    onChange={e => setDisplayFormat(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-750 text-white text-xs focus:border-amber-400 focus:outline-none font-semibold"
                  >
                    <option value="Percentage">Percentage (90%)</option>
                    <option value="Duration">Duration (8.0 Business Hours / 2.0 Days)</option>
                    <option value="Number">Number (100 Units)</option>
                    <option value="Currency">Currency (IDR 50.000.000)</option>
                    <option value="Date">Date</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-850/60 border border-slate-800 space-y-3">
                <span className="text-xs font-bold text-slate-300">Visibility Switches</span>
                <div className="space-y-2">
                  <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dashboardVisibility}
                      onChange={e => setDashboardVisibility(e.target.checked)}
                      className="rounded text-amber-500 focus:ring-amber-400"
                    />
                    <span>Show on KPI Command Center Dashboard</span>
                  </label>

                  <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reportVisibility}
                      onChange={e => setReportVisibility(e.target.checked)}
                      className="rounded text-amber-500 focus:ring-amber-400"
                    />
                    <span>Include in Executive Performance Reports & AI Analytics</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 8: LIVE PREVIEW & SIMULATOR */}
          {activeTab === 'preview' && (
            <div className="space-y-5 animate-fade-in">
              {/* Summary Card */}
              <div className="p-5 rounded-3xl bg-slate-950 border border-slate-800 space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="px-2.5 py-1 rounded-md bg-amber-500/20 text-amber-400 font-mono text-xs font-bold border border-amber-500/30">
                      {kpiCode || 'CODE-001'}
                    </span>
                    <h3 className="text-base font-bold text-white mt-1.5">{kpiName || 'KPI Name Preview'}</h3>
                    <p className="text-xs text-slate-400">{description || 'No description provided.'}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono ${
                    status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {status}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-850">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-mono">Category</span>
                    <span className="text-slate-200 font-semibold">{category}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-mono">Measurement</span>
                    <span className="text-slate-200 font-semibold">{measurementType} ({unit})</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-mono">Direction</span>
                    <span className="text-amber-400 font-semibold">{direction.replace(/_/g, ' ')}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-mono">Period</span>
                    <span className="text-slate-200 font-semibold">{measurementPeriod}</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 p-3 rounded-2xl bg-slate-900 border border-slate-800 text-xs font-mono">
                  <div>
                    <span className="text-emerald-400 font-bold block text-[10px]">🟢 GOOD</span>
                    <span className="text-white font-bold">{targetOperator} {targetValue} {unit}</span>
                  </div>
                  <div>
                    <span className="text-amber-400 font-bold block text-[10px]">🟡 WARNING</span>
                    <span className="text-white font-bold">{warningOperator} {warningValue} {unit}</span>
                  </div>
                  <div>
                    <span className="text-rose-400 font-bold block text-[10px]">🔴 CRITICAL</span>
                    <span className="text-white font-bold">{criticalOperator} {criticalValue} {unit}</span>
                  </div>
                </div>

                <div className="text-xs text-slate-400 font-mono">
                  <span>Calculation: </span>
                  <strong className="text-slate-200">{calculationField || 'N/A'}</strong>
                </div>
              </div>

              {/* Interactive Value Simulator */}
              <div className="p-5 rounded-3xl bg-slate-850/60 border border-amber-500/30 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400" />
                    <span>Interactive KPI Status Simulator</span>
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">Live Rule Testing</span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <label className="block text-[11px] text-slate-400 mb-1">Enter Test Actual Value</label>
                    <input
                      type="number"
                      step="any"
                      value={simulatorTestValue}
                      onChange={e => setSimulatorTestValue(e.target.value)}
                      placeholder="e.g. 8.5"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-750 text-white font-mono font-bold text-sm focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div className="flex-1 p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-center">
                    <span className="text-[10px] text-slate-500 uppercase font-mono block">Simulated Output</span>
                    {simulatedResult ? (
                      <div className="mt-1 flex items-center justify-center gap-2">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono ${
                          simulatedResult.status === 'GOOD' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' :
                          simulatedResult.status === 'WARNING' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
                          'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                        }`}>
                          {simulatedResult.status === 'GOOD' ? '🟢 GOOD' : simulatedResult.status === 'WARNING' ? '🟡 WARNING' : '🔴 CRITICAL'}
                        </span>
                        <span className="text-xs font-mono font-bold text-white">
                          ({simulatedResult.formattedValue})
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">Enter a number</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-semibold transition-colors"
            >
              Cancel
            </button>

            <div className="flex items-center gap-2">
              {activeTab !== 'preview' && (
                <button
                  type="button"
                  onClick={() => {
                    const currentIndex = tabs.findIndex(t => t.id === activeTab);
                    if (currentIndex < tabs.length - 1) {
                      setActiveTab(tabs[currentIndex + 1].id);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold transition-colors"
                >
                  Next Step →
                </button>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !thresholdValidation.isValid}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition-all shadow-lg shadow-amber-500/20 flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>{isSubmitting ? 'Saving...' : 'Save KPI Configuration'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
