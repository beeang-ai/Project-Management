import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  KPIConfiguration, 
  KPIAuditLog, 
  KPIResultRecord,
  KPIDirection, 
  KPIMeasurementType, 
  KPIComparisonOperator, 
  KPIResultStatus,
  WorkingCalendarConfig 
} from '../types';

export const DEFAULT_WORKING_CALENDAR: WorkingCalendarConfig = {
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  workingHoursStart: '08:00',
  workingHoursEnd: '17:00',
  timezone: 'Asia/Jakarta',
  holidays: [
    '2026-01-01',
    '2026-03-20',
    '2026-05-01',
    '2026-08-17',
    '2026-12-25',
  ]
};

export const MASTER_KPI_CATEGORIES = [
  'Service Request',
  'Project',
  'Task',
  'Deliverable',
  'Change Request',
  'Requirement',
  'Document',
  'Meeting',
  'Productivity',
  'Quality',
  'Other'
];

export const MEASUREMENT_TYPE_UNITS: Record<KPIMeasurementType, string[]> = {
  Percentage: ['%'],
  Duration: ['Hours', 'Business Hours', 'Days', 'Business Days', 'Minutes'],
  Number: ['Number', 'Units', 'Items'],
  Count: ['Count', 'Tickets', 'Tasks', 'Requests', 'Items'],
  Average: ['Hours', 'Days', 'Points', 'Rate', 'Score'],
  Ratio: ['Ratio', '1:1', '%'],
  Score: ['Point', 'Score (0-100)', 'Star (1-5)'],
  Currency: ['IDR', 'USD', 'EUR', 'SGD'],
  Date: ['Days', 'Date'],
  Boolean: ['Pass/Fail', 'Yes/No']
};

export const MODULE_SOURCE_FIELDS: Record<string, { entities: string[]; fields: string[]; startEvents: string[]; endEvents: string[] }> = {
  'Service Request': {
    entities: ['Service Request Ticket', 'Incident Report', 'Service Inquiry'],
    fields: ['created_at', 'acknowledged_at', 'assigned_at', 'in_progress_at', 'resolved_at', 'closed_at', 'due_at'],
    startEvents: ['created_at', 'assigned_at', 'acknowledged_at'],
    endEvents: ['resolved_at', 'closed_at']
  },
  'Document': {
    entities: ['Requirement Document', 'BRD', 'FSD', 'Technical Architecture', 'SOP'],
    fields: ['created_at', 'submitted_at', 'review_started_at', 'approved_at', 'rejected_at'],
    startEvents: ['submitted_at', 'created_at', 'review_started_at'],
    endEvents: ['approved_at', 'rejected_at']
  },
  'Project': {
    entities: ['Project Master', 'Project Portfolio', 'Project Phase'],
    fields: ['start_date', 'planned_end_date', 'actual_end_date', 'budget', 'spent_budget', 'progress_percentage'],
    startEvents: ['start_date'],
    endEvents: ['actual_end_date', 'planned_end_date']
  },
  'Task': {
    entities: ['Task Card', 'Subtask', 'Action Item'],
    fields: ['created_at', 'start_date', 'due_date', 'completed_date', 'progress', 'actual_hours'],
    startEvents: ['start_date', 'created_at'],
    endEvents: ['completed_date', 'due_date']
  },
  'Deliverable': {
    entities: ['Milestone Deliverable', 'Sprint Deliverable', 'Final Release Artifact'],
    fields: ['created_at', 'planned_date', 'baseline_date', 'actual_date', 'submitted_date', 'accepted_date'],
    startEvents: ['planned_date', 'created_at'],
    endEvents: ['actual_date', 'accepted_date']
  },
  'Change Request': {
    entities: ['Change Request', 'Scope Change', 'Emergency Patch'],
    fields: ['request_date', 'submitted_at', 'approved_at', 'rejected_at', 'implemented_at', 'cost_impact'],
    startEvents: ['request_date', 'submitted_at'],
    endEvents: ['approved_at', 'implemented_at', 'rejected_at']
  },
  'Requirement': {
    entities: ['Business Requirement', 'Functional Spec', 'Change Specification'],
    fields: ['created_at', 'submitted_at', 'reviewed_at', 'approved_at', 'signoff_at'],
    startEvents: ['submitted_at'],
    endEvents: ['approved_at', 'signoff_at']
  },
  'Meeting': {
    entities: ['Weekly Sync', 'Steering Committee', 'Review Meeting'],
    fields: ['date', 'start_time', 'end_time', 'action_items_count', 'attendance_rate'],
    startEvents: ['start_time'],
    endEvents: ['end_time']
  },
  'Approval': {
    entities: ['Document Approval', 'Budget Approval', 'Gate Review Sign-off'],
    fields: ['submitted_at', 'review_started_at', 'decided_at', 'approval_tat_hours'],
    startEvents: ['submitted_at'],
    endEvents: ['decided_at']
  },
  'Activity Log': {
    entities: ['Daily Check-in', 'System Event', 'Audit Trail'],
    fields: ['timestamp', 'performed_at', 'progress_logged'],
    startEvents: ['timestamp'],
    endEvents: ['performed_at']
  }
};

/**
 * Standard Default Master Configurations according to Specification Section 37
 */
export const INITIAL_KPI_CONFIGURATIONS: KPIConfiguration[] = [
  // KPI 1: SR-001 (Service Request Resolution Time)
  {
    id: 'kpi-cfg-sr-001',
    kpiCode: 'SR-001',
    kpiKey: 'service_request_resolution_time',
    kpiName: 'Service Request Resolution Time',
    description: 'Measures net business hours taken from service request creation to resolution.',
    category: 'Service Request',
    subCategory: 'Incident & Support',
    owner: 'IT Service Desk Manager',
    measurementType: 'Duration',
    unit: 'Business Hours',
    direction: 'LOWER_IS_BETTER',
    calculationMethod: 'Duration',
    targetOperator: '<=',
    targetValue: 8,
    warningOperator: '>',
    warningValue: 6,
    criticalOperator: '>',
    criticalValue: 8,
    measurementPeriod: 'Monthly',
    workingCalendarType: 'Business Days',
    workingCalendar: DEFAULT_WORKING_CALENDAR,
    workingHoursStart: '08:00',
    workingHoursEnd: '17:00',
    sourceModule: 'Service Request',
    sourceEntity: 'Service Request Ticket',
    startField: 'created_at',
    endField: 'resolved_at',
    calculationField: 'resolved_at - created_at',
    decimalPlaces: 1,
    displayFormat: 'Duration',
    dashboardVisibility: true,
    reportVisibility: true,
    status: 'ACTIVE',
    version: 1,
    createdBy: 'user-ang',
    createdByName: 'Ang Sukarno',
    createdAt: '2026-01-01T00:00:00Z',
    updatedBy: 'user-ang',
    updatedByName: 'Ang Sukarno',
    updatedAt: '2026-08-27T08:00:00Z',
    slaHours: 8,
    warningThresholdPercent: 75,
    criticalThresholdPercent: 100
  },

  // KPI 2: PRJ-001 (Project Accomplishment)
  {
    id: 'kpi-cfg-prj-001',
    kpiCode: 'PRJ-001',
    kpiKey: 'project_accomplishment_score',
    kpiName: 'Project Accomplishment',
    description: 'Deterministic project completion score derived strictly from raw task, milestone, and deliverable event logs.',
    category: 'Project',
    subCategory: 'Portfolio Health',
    owner: 'PMO Lead',
    measurementType: 'Percentage',
    unit: '%',
    direction: 'HIGHER_IS_BETTER',
    calculationMethod: 'Weighted Average',
    targetOperator: '>=',
    targetValue: 90,
    warningOperator: '<',
    warningValue: 90,
    criticalOperator: '<',
    criticalValue: 75,
    measurementPeriod: 'Monthly',
    workingCalendarType: 'Calendar Default',
    workingCalendar: DEFAULT_WORKING_CALENDAR,
    workingHoursStart: '08:00',
    workingHoursEnd: '17:00',
    sourceModule: 'Project',
    sourceEntity: 'Project Master',
    calculationField: 'Completed Weight / Planned Weight * 100',
    decimalPlaces: 0,
    displayFormat: 'Percentage',
    dashboardVisibility: true,
    reportVisibility: true,
    status: 'ACTIVE',
    version: 1,
    createdBy: 'user-ang',
    createdByName: 'Ang Sukarno',
    createdAt: '2026-01-01T00:00:00Z',
    updatedBy: 'user-ang',
    updatedByName: 'Ang Sukarno',
    updatedAt: '2026-08-27T08:00:00Z'
  },

  // KPI 3: DEL-001 (Project Deliverable On Time)
  {
    id: 'kpi-cfg-del-001',
    kpiCode: 'DEL-001',
    kpiKey: 'on_time_deliverables',
    kpiName: 'Project Deliverable On Time',
    description: 'Percentage of project deliverables delivered and accepted on or before approved baseline milestone date.',
    category: 'Deliverable',
    subCategory: 'Milestone Execution',
    owner: 'Project Delivery Lead',
    measurementType: 'Percentage',
    unit: '%',
    direction: 'HIGHER_IS_BETTER',
    calculationMethod: 'Percentage',
    targetOperator: '>=',
    targetValue: 95,
    warningOperator: '<',
    warningValue: 95,
    criticalOperator: '<',
    criticalValue: 85,
    measurementPeriod: 'Monthly',
    workingCalendarType: 'Business Days',
    workingCalendar: DEFAULT_WORKING_CALENDAR,
    workingHoursStart: '08:00',
    workingHoursEnd: '17:00',
    sourceModule: 'Deliverable',
    sourceEntity: 'Milestone Deliverable',
    startField: 'planned_date',
    endField: 'actual_date',
    calculationField: 'On Time Deliverables / Total Deliverables * 100',
    decimalPlaces: 1,
    displayFormat: 'Percentage',
    dashboardVisibility: true,
    reportVisibility: true,
    status: 'ACTIVE',
    version: 1,
    createdBy: 'user-ang',
    createdByName: 'Ang Sukarno',
    createdAt: '2026-01-01T00:00:00Z',
    updatedBy: 'user-ang',
    updatedByName: 'Ang Sukarno',
    updatedAt: '2026-08-27T08:00:00Z'
  },

  // KPI 4: CR-001 (Change Request Approval Time)
  {
    id: 'kpi-cfg-cr-001',
    kpiCode: 'CR-001',
    kpiKey: 'change_request_approval_time',
    kpiName: 'Change Request Approval Time',
    description: 'Turnaround duration in business days for Change Advisory Board (CAB) review and approval.',
    category: 'Change Request',
    subCategory: 'Governance & Control',
    owner: 'Change Manager',
    measurementType: 'Duration',
    unit: 'Business Days',
    direction: 'LOWER_IS_BETTER',
    calculationMethod: 'Duration',
    targetOperator: '<=',
    targetValue: 3,
    warningOperator: '>',
    warningValue: 2,
    criticalOperator: '>',
    criticalValue: 3,
    measurementPeriod: 'Monthly',
    workingCalendarType: 'Business Days',
    workingCalendar: DEFAULT_WORKING_CALENDAR,
    workingHoursStart: '08:00',
    workingHoursEnd: '17:00',
    sourceModule: 'Change Request',
    sourceEntity: 'Change Request',
    startField: 'submitted_at',
    endField: 'approved_at',
    calculationField: 'approved_at - submitted_at',
    decimalPlaces: 1,
    displayFormat: 'Duration',
    dashboardVisibility: true,
    reportVisibility: true,
    status: 'ACTIVE',
    version: 1,
    createdBy: 'user-ang',
    createdByName: 'Ang Sukarno',
    createdAt: '2026-01-01T00:00:00Z',
    updatedBy: 'user-ang',
    updatedByName: 'Ang Sukarno',
    updatedAt: '2026-08-27T08:00:00Z'
  },

  // KPI 5: REQ-001 (Requirement Completion)
  {
    id: 'kpi-cfg-req-001',
    kpiCode: 'REQ-001',
    kpiKey: 'requirement_completion_rate',
    kpiName: 'Requirement Completion',
    description: 'Rate of functional and business requirements approved and signed off without scope rejection.',
    category: 'Requirement',
    subCategory: 'Product Analysis',
    owner: 'Lead Business Analyst',
    measurementType: 'Percentage',
    unit: '%',
    direction: 'HIGHER_IS_BETTER',
    calculationMethod: 'Percentage',
    targetOperator: '>=',
    targetValue: 95,
    warningOperator: '<',
    warningValue: 95,
    criticalOperator: '<',
    criticalValue: 80,
    measurementPeriod: 'Monthly',
    workingCalendarType: 'Calendar Default',
    workingCalendar: DEFAULT_WORKING_CALENDAR,
    workingHoursStart: '08:00',
    workingHoursEnd: '17:00',
    sourceModule: 'Requirement',
    sourceEntity: 'Business Requirement',
    calculationField: 'Approved Requirements / Total Requirements * 100',
    decimalPlaces: 1,
    displayFormat: 'Percentage',
    dashboardVisibility: true,
    reportVisibility: true,
    status: 'ACTIVE',
    version: 1,
    createdBy: 'user-ang',
    createdByName: 'Ang Sukarno',
    createdAt: '2026-01-01T00:00:00Z',
    updatedBy: 'user-ang',
    updatedByName: 'Ang Sukarno',
    updatedAt: '2026-08-27T08:00:00Z'
  },

  // KPI 6: DOC-001 (Time to Approve Document)
  {
    id: 'kpi-cfg-doc-001',
    kpiCode: 'DOC-001',
    kpiKey: 'time_to_approve_document',
    kpiName: 'Time to Approve Document',
    description: 'Measures net business days required from formal document submission to final approval sign-off.',
    category: 'Document',
    subCategory: 'Approval Workflow',
    owner: 'Engineering & QA Lead',
    measurementType: 'Duration',
    unit: 'Business Days',
    direction: 'LOWER_IS_BETTER',
    calculationMethod: 'Duration',
    targetOperator: '<=',
    targetValue: 2,
    warningOperator: '>',
    warningValue: 1.5,
    criticalOperator: '>',
    criticalValue: 2,
    measurementPeriod: 'Monthly',
    workingCalendarType: 'Business Days',
    workingCalendar: DEFAULT_WORKING_CALENDAR,
    workingHoursStart: '08:00',
    workingHoursEnd: '17:00',
    sourceModule: 'Document',
    sourceEntity: 'Requirement Document',
    startField: 'submitted_at',
    endField: 'approved_at',
    calculationField: 'approved_at - submitted_at',
    decimalPlaces: 1,
    displayFormat: 'Duration',
    dashboardVisibility: true,
    reportVisibility: true,
    status: 'ACTIVE',
    version: 1,
    createdBy: 'user-ang',
    createdByName: 'Ang Sukarno',
    createdAt: '2026-01-01T00:00:00Z',
    updatedBy: 'user-ang',
    updatedByName: 'Ang Sukarno',
    updatedAt: '2026-08-27T08:00:00Z',
    slaHours: 18,
    warningThresholdPercent: 75,
    criticalThresholdPercent: 100
  }
];

export const INITIAL_KPI_AUDIT_LOGS: KPIAuditLog[] = [
  {
    id: 'kpi-log-1',
    kpiId: 'kpi-cfg-sr-001',
    kpiCode: 'SR-001',
    kpiName: 'Service Request Resolution Time',
    action: 'CREATE',
    version: 1,
    changedSummary: 'Initial master configuration created with target <= 8 Business Hours.',
    performedBy: 'user-ang',
    performedByName: 'Ang Sukarno',
    performedAt: '2026-01-01T00:00:00Z'
  },
  {
    id: 'kpi-log-2',
    kpiId: 'kpi-cfg-doc-001',
    kpiCode: 'DOC-001',
    kpiName: 'Time to Approve Document',
    action: 'CREATE',
    version: 1,
    changedSummary: 'Master data established with SLA <= 2 Business Days.',
    performedBy: 'user-ang',
    performedByName: 'Ang Sukarno',
    performedAt: '2026-01-01T00:00:00Z'
  }
];

/**
 * Validates threshold logic based on direction.
 * e.g. HIGHER_IS_BETTER -> Target >= Warning >= Critical
 *      LOWER_IS_BETTER -> Target <= Warning <= Critical
 */
export function validateKPIThresholds(
  direction: KPIDirection,
  targetOperator: KPIComparisonOperator,
  targetValue: number,
  warningOperator: KPIComparisonOperator,
  warningValue: number,
  criticalOperator: KPIComparisonOperator,
  criticalValue: number
): { isValid: boolean; errorMessage?: string; warningNotice?: string } {
  if (isNaN(targetValue)) {
    return { isValid: false, errorMessage: 'Target Value wajib diisi dengan angka valid.' };
  }
  if (isNaN(warningValue)) {
    return { isValid: false, errorMessage: 'Warning Value wajib diisi dengan angka valid.' };
  }
  if (isNaN(criticalValue)) {
    return { isValid: false, errorMessage: 'Critical Value wajib diisi dengan angka valid.' };
  }

  if (direction === 'HIGHER_IS_BETTER') {
    // Expected: Target >= Warning > Critical or Target >= Warning >= Critical
    if (criticalValue > warningValue) {
      return { 
        isValid: false, 
        errorMessage: `Invalid threshold logic: Pada KPI "Higher is Better", Critical Value (${criticalValue}) tidak boleh lebih besar dari Warning Value (${warningValue}).`
      };
    }
    if (warningValue > targetValue) {
      return { 
        isValid: false, 
        errorMessage: `Invalid threshold logic: Pada KPI "Higher is Better", Warning Value (${warningValue}) tidak boleh lebih besar dari Target Value (${targetValue}).`
      };
    }
  } else if (direction === 'LOWER_IS_BETTER') {
    // Expected: Target <= Warning < Critical
    if (criticalValue < warningValue) {
      return { 
        isValid: false, 
        errorMessage: `Invalid threshold logic: Pada KPI "Lower is Better", Critical Value (${criticalValue}) tidak boleh lebih kecil dari Warning Value (${warningValue}).`
      };
    }
    if (warningValue < targetValue) {
      return { 
        isValid: false, 
        errorMessage: `Invalid threshold logic: Pada KPI "Lower is Better", Warning Value (${warningValue}) tidak boleh lebih kecil dari Target Value (${targetValue}).`
      };
    }
  }

  return { isValid: true };
}

/**
 * Real-time status evaluator for actual KPI result vs KPIConfiguration
 */
export function evaluateKPIStatus(
  actualValue: number,
  config: KPIConfiguration
): KPIResultStatus {
  const { direction, targetValue, warningValue, criticalValue, targetOperator, warningOperator, criticalOperator } = config;

  if (direction === 'HIGHER_IS_BETTER') {
    // Higher is better:
    // Good if actual meets target
    // Critical if actual crosses critical threshold
    // Otherwise Warning
    if (compareValue(actualValue, criticalOperator, criticalValue)) {
      return 'CRITICAL';
    }
    if (compareValue(actualValue, warningOperator, warningValue)) {
      return 'WARNING';
    }
    if (compareValue(actualValue, targetOperator, targetValue)) {
      return 'GOOD';
    }
    // Fallback based on relative values
    if (actualValue < criticalValue) return 'CRITICAL';
    if (actualValue < warningValue) return 'WARNING';
    return 'GOOD';
  }

  if (direction === 'LOWER_IS_BETTER') {
    // Lower is better:
    // Critical if actual crosses critical threshold (e.g. > 8 or >= 8)
    if (compareValue(actualValue, criticalOperator, criticalValue)) {
      return 'CRITICAL';
    }
    if (compareValue(actualValue, warningOperator, warningValue)) {
      return 'WARNING';
    }
    if (compareValue(actualValue, targetOperator, targetValue)) {
      return 'GOOD';
    }
    if (actualValue > criticalValue) return 'CRITICAL';
    if (actualValue > warningValue) return 'WARNING';
    return 'GOOD';
  }

  // EQUAL_IS_BETTER
  if (Math.abs(actualValue - targetValue) < 0.001) return 'GOOD';
  if (Math.abs(actualValue - targetValue) <= Math.abs(warningValue - targetValue)) return 'WARNING';
  return 'CRITICAL';
}

function compareValue(val: number, op: KPIComparisonOperator, threshold: number): boolean {
  switch (op) {
    case '>=': return val >= threshold;
    case '>': return val > threshold;
    case '<=': return val <= threshold;
    case '<': return val < threshold;
    case '=': return Math.abs(val - threshold) < 0.001;
    default: return false;
  }
}

/**
 * Human-readable display formatting for KPI values
 */
export function formatKPIValue(value: number, config: Partial<KPIConfiguration>): string {
  const decimals = config.decimalPlaces ?? 1;
  const numStr = value.toFixed(decimals);
  const unit = config.unit || '';

  switch (config.displayFormat) {
    case 'Percentage':
      return `${numStr}%`;
    case 'Duration':
      return `${numStr} ${unit || 'Hours'}`;
    case 'Currency':
      return `${unit || 'IDR'} ${Number(numStr).toLocaleString('id-ID')}`;
    case 'Date':
      return `${numStr} Days`;
    case 'Number':
    default:
      return unit ? `${numStr} ${unit}` : numStr;
  }
}

export function formatThresholdDisplay(op: KPIComparisonOperator, val: number, unit?: string): string {
  return `${op} ${val}${unit ? ` ${unit}` : ''}`;
}

export function generateNextKPICode(categoryOrPrefix: string, existing: KPIConfiguration[]): string {
  let prefix = 'KPI';
  const cleanCat = (categoryOrPrefix || '').toUpperCase();
  if (cleanCat.includes('SERVICE') || cleanCat.startsWith('SR')) prefix = 'SR';
  else if (cleanCat.includes('DOC') || cleanCat.includes('REQUIREMENT')) prefix = 'DOC';
  else if (cleanCat.includes('PROJECT') || cleanCat.startsWith('PRJ')) prefix = 'PRJ';
  else if (cleanCat.includes('DELIVERABLE') || cleanCat.startsWith('DEL')) prefix = 'DEL';
  else if (cleanCat.includes('CHANGE') || cleanCat.startsWith('CR')) prefix = 'CR';
  else if (cleanCat.includes('TASK')) prefix = 'TSK';
  else if (cleanCat.includes('MEETING')) prefix = 'MTG';
  else if (cleanCat.length >= 3) prefix = cleanCat.slice(0, 3);

  const matched = existing.filter(c => c.kpiCode.startsWith(prefix));
  let maxSeq = 0;
  matched.forEach(c => {
    const parts = c.kpiCode.split('-');
    if (parts.length === 2) {
      const seq = parseInt(parts[1], 10);
      if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
    }
  });

  const nextSeq = String(maxSeq + 1).padStart(3, '0');
  return `${prefix}-${nextSeq}`;
}

/**
 * Export helpers
 */
export function exportKPIConfigurationsJSON(configs: KPIConfiguration[]): string {
  return JSON.stringify(configs, null, 2);
}

export function exportKPIConfigurationsCSV(configs: KPIConfiguration[]): string {
  const headers = [
    'kpiCode',
    'kpiName',
    'category',
    'measurementType',
    'unit',
    'direction',
    'targetOperator',
    'targetValue',
    'warningOperator',
    'warningValue',
    'criticalOperator',
    'criticalValue',
    'calculationMethod',
    'measurementPeriod',
    'sourceModule',
    'sourceEntity',
    'startField',
    'endField',
    'decimalPlaces',
    'displayFormat',
    'status'
  ];

  const escapeCSV = (val: any) => {
    if (val === undefined || val === null) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = configs.map(c => [
    escapeCSV(c.kpiCode),
    escapeCSV(c.kpiName),
    escapeCSV(c.category),
    escapeCSV(c.measurementType),
    escapeCSV(c.unit),
    escapeCSV(c.direction),
    escapeCSV(c.targetOperator),
    escapeCSV(c.targetValue),
    escapeCSV(c.warningOperator),
    escapeCSV(c.warningValue),
    escapeCSV(c.criticalOperator),
    escapeCSV(c.criticalValue),
    escapeCSV(c.calculationMethod),
    escapeCSV(c.measurementPeriod),
    escapeCSV(c.sourceModule),
    escapeCSV(c.sourceEntity || ''),
    escapeCSV(c.startField || ''),
    escapeCSV(c.endField || ''),
    escapeCSV(c.decimalPlaces),
    escapeCSV(c.displayFormat),
    escapeCSV(c.status)
  ].join(','));

  return [headers.join(','), ...rows].join('\n');
}

/**
 * Import and validator helpers
 */
export function parseAndValidateKPIImportJSON(
  jsonString: string,
  existingConfigs: KPIConfiguration[]
): { validConfigs: KPIConfiguration[]; errors: string[] } {
  const errors: string[] = [];
  const validConfigs: KPIConfiguration[] = [];

  try {
    const parsed = JSON.parse(jsonString);
    const list = Array.isArray(parsed) ? parsed : [parsed];

    const seenCodes = new Set(existingConfigs.map(c => c.kpiCode.toUpperCase()));

    list.forEach((item, index) => {
      const idxStr = `Item #${index + 1}`;
      if (!item.kpiCode || !item.kpiName || !item.category || item.targetValue === undefined) {
        errors.push(`${idxStr}: Field wajib hilang (kpiCode, kpiName, category, targetValue).`);
        return;
      }

      const codeUpper = String(item.kpiCode).trim().toUpperCase();
      if (seenCodes.has(codeUpper)) {
        errors.push(`${idxStr}: KPI Code "${codeUpper}" sudah ada (Duplicate Code).`);
        return;
      }
      seenCodes.add(codeUpper);

      const config: KPIConfiguration = {
        id: item.id || `kpi-cfg-${codeUpper.toLowerCase()}-${Date.now()}`,
        kpiCode: codeUpper,
        kpiKey: item.kpiKey || codeUpper.toLowerCase().replace(/[^a-z0-9]/g, '_'),
        kpiName: String(item.kpiName).trim(),
        description: item.description || '',
        category: item.category || 'Other',
        subCategory: item.subCategory,
        owner: item.owner,
        measurementType: item.measurementType || 'Number',
        unit: item.unit || 'Units',
        direction: item.direction || 'HIGHER_IS_BETTER',
        calculationMethod: item.calculationMethod || 'Average',
        targetOperator: item.targetOperator || '>=',
        targetValue: Number(item.targetValue),
        warningOperator: item.warningOperator || (item.direction === 'LOWER_IS_BETTER' ? '>' : '<'),
        warningValue: Number(item.warningValue ?? item.targetValue),
        criticalOperator: item.criticalOperator || (item.direction === 'LOWER_IS_BETTER' ? '>' : '<'),
        criticalValue: Number(item.criticalValue ?? item.targetValue),
        measurementPeriod: item.measurementPeriod || 'Monthly',
        workingCalendarType: item.workingCalendarType || 'Business Days',
        workingCalendar: item.workingCalendar || DEFAULT_WORKING_CALENDAR,
        workingHoursStart: item.workingHoursStart || '08:00',
        workingHoursEnd: item.workingHoursEnd || '17:00',
        sourceModule: item.sourceModule || 'Project',
        sourceEntity: item.sourceEntity,
        startField: item.startField,
        endField: item.endField,
        calculationField: item.calculationField,
        decimalPlaces: item.decimalPlaces ?? 1,
        displayFormat: item.displayFormat || 'Number',
        dashboardVisibility: item.dashboardVisibility ?? true,
        reportVisibility: item.reportVisibility ?? true,
        status: (item.status === 'INACTIVE' || item.status === 'ARCHIVED') ? item.status : 'ACTIVE',
        version: item.version || 1,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      validConfigs.push(config);
    });
  } catch (err: any) {
    errors.push(`Format JSON tidak valid: ${err?.message || 'Parse error'}`);
  }

  return { validConfigs, errors };
}

export function parseAndValidateKPIImportCSV(
  csvString: string,
  existingConfigs: KPIConfiguration[]
): { validConfigs: KPIConfiguration[]; errors: string[] } {
  const errors: string[] = [];
  const validConfigs: KPIConfiguration[] = [];

  try {
    const lines = csvString.trim().split(/\r?\n/);
    if (lines.length < 2) {
      errors.push('File CSV kosong atau tidak memiliki baris data.');
      return { validConfigs, errors };
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, ''));
    const seenCodes = new Set(existingConfigs.map(c => c.kpiCode.toUpperCase()));

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Simple regex CSV parser supporting quoted strings
      const rowMatches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
      const row = rowMatches.map(v => v.trim().replace(/^"|"$/g, '').replace(/""/g, '"'));

      const getCol = (name: string) => {
        const idx = headers.indexOf(name);
        return idx !== -1 ? row[idx] : undefined;
      };

      const kpiCode = (getCol('kpiCode') || row[0] || '').trim().toUpperCase();
      const kpiName = (getCol('kpiName') || row[1] || '').trim();
      const category = (getCol('category') || row[2] || 'Other').trim();
      const targetVal = parseFloat(getCol('targetValue') || row[7] || '0');

      if (!kpiCode || !kpiName) {
        errors.push(`Baris ${i + 1}: KPI Code dan KPI Name wajib diisi.`);
        continue;
      }

      if (seenCodes.has(kpiCode)) {
        errors.push(`Baris ${i + 1}: KPI Code "${kpiCode}" sudah ada (Duplicate).`);
        continue;
      }
      seenCodes.add(kpiCode);

      const direction = (getCol('direction') || 'HIGHER_IS_BETTER') as KPIDirection;

      const config: KPIConfiguration = {
        id: `kpi-cfg-${kpiCode.toLowerCase()}-${Date.now()}-${i}`,
        kpiCode,
        kpiKey: kpiCode.toLowerCase().replace(/[^a-z0-9]/g, '_'),
        kpiName,
        description: getCol('description') || '',
        category,
        measurementType: (getCol('measurementType') || 'Percentage') as KPIMeasurementType,
        unit: getCol('unit') || '%',
        direction,
        calculationMethod: (getCol('calculationMethod') || 'Percentage') as any,
        targetOperator: (getCol('targetOperator') || '>=') as any,
        targetValue: targetVal,
        warningOperator: (getCol('warningOperator') || (direction === 'LOWER_IS_BETTER' ? '>' : '<')) as any,
        warningValue: parseFloat(getCol('warningValue') || String(targetVal)),
        criticalOperator: (getCol('criticalOperator') || (direction === 'LOWER_IS_BETTER' ? '>' : '<')) as any,
        criticalValue: parseFloat(getCol('criticalValue') || String(targetVal)),
        measurementPeriod: (getCol('measurementPeriod') || 'Monthly') as any,
        workingCalendar: DEFAULT_WORKING_CALENDAR,
        sourceModule: (getCol('sourceModule') || 'Project') as any,
        sourceEntity: getCol('sourceEntity') || '',
        startField: getCol('startField') || '',
        endField: getCol('endField') || '',
        decimalPlaces: parseInt(getCol('decimalPlaces') || '1', 10),
        displayFormat: (getCol('displayFormat') || 'Percentage') as any,
        dashboardVisibility: true,
        reportVisibility: true,
        status: (getCol('status') || 'ACTIVE') as any,
        version: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      validConfigs.push(config);
    }
  } catch (err: any) {
    errors.push(`Gagal memproses file CSV: ${err?.message || 'Format error'}`);
  }

  return { validConfigs, errors };
}

export function getKPIConfiguration(keyOrCode: string, customConfigs: KPIConfiguration[] = []): KPIConfiguration | undefined {
  const custom = customConfigs.find(c => c.kpiKey === keyOrCode || c.kpiCode === keyOrCode || c.id === keyOrCode);
  if (custom) return custom;
  return INITIAL_KPI_CONFIGURATIONS.find(c => c.kpiKey === keyOrCode || c.kpiCode === keyOrCode || c.id === keyOrCode);
}

export const kpiConfigService = {
  async fetchKPIConfigurations(): Promise<KPIConfiguration[]> {
    try {
      if (!isSupabaseConfigured()) return [];

      const { data, error } = await supabase
        .from('kpi_configurations')
        .select('*')
        .order('kpi_code', { ascending: true });

      if (error || !data || data.length === 0) return [];

      return data.map((d: any) => {
        const standard = INITIAL_KPI_CONFIGURATIONS.find(c => c.kpiCode === d.kpi_code || c.id === d.id);
        const config: KPIConfiguration = {
          id: d.id,
          kpiCode: d.kpi_code,
          kpiKey: d.kpi_key || standard?.kpiKey,
          kpiName: d.name || d.kpi_name || standard?.kpiName || d.kpi_code,
          description: d.description || standard?.description || '',
          category: d.category || standard?.category || 'Service Request',
          subCategory: d.sub_category || standard?.subCategory,
          owner: d.owner || standard?.owner,
          measurementType: d.measurement_type || standard?.measurementType || 'Percentage',
          unit: d.unit || standard?.unit || '%',
          direction: d.direction || standard?.direction || 'HIGHER_IS_BETTER',
          calculationMethod: d.calculation_method || standard?.calculationMethod || 'Percentage',
          targetOperator: d.target_operator || standard?.targetOperator || '>=',
          targetValue: Number(d.target_value) ?? (standard?.targetValue || 100),
          targetValueSecondary: d.target_value_secondary ? Number(d.target_value_secondary) : standard?.targetValueSecondary,
          warningOperator: d.warning_operator || standard?.warningOperator || '>=',
          warningValue: Number(d.warning_threshold || d.warning_value) ?? (standard?.warningValue || 80),
          criticalOperator: d.critical_operator || standard?.criticalOperator || '<',
          criticalValue: Number(d.critical_threshold || d.critical_value) ?? (standard?.criticalValue || 60),
          measurementPeriod: d.measurement_period || standard?.measurementPeriod || 'Monthly',
          workingCalendarType: d.working_calendar_type || standard?.workingCalendarType || 'Calendar Default',
          workingCalendar: d.working_calendar || standard?.workingCalendar || DEFAULT_WORKING_CALENDAR,
          sourceModule: d.source_module || standard?.sourceModule || 'Service Request',
          decimalPlaces: d.decimal_places ?? (standard?.decimalPlaces || 1),
          displayFormat: d.display_format || standard?.displayFormat || 'Percentage',
          dashboardVisibility: d.dashboard_visibility ?? true,
          reportVisibility: d.report_visibility ?? true,
          status: d.status || (d.is_active === false ? 'INACTIVE' : 'ACTIVE'),
          version: d.version || 1,
          createdAt: d.created_at,
          updatedAt: d.updated_at,
          updatedBy: d.updated_by
        };
        return config;
      });
    } catch {
      return [];
    }
  },

  async fetchKPIResults(): Promise<KPIResultRecord[]> {
    try {
      if (!isSupabaseConfigured()) return [];

      const { data, error } = await supabase
        .from('kpi_results')
        .select('*')
        .order('period_start', { ascending: false });

      if (error || !data || data.length === 0) return [];

      return data.map((d: any) => ({
        id: d.id,
        kpiConfigurationId: d.kpi_configuration_id || d.kpi_code,
        kpiCode: d.kpi_code,
        kpiVersion: Number(d.kpi_version) || 1,
        periodStart: d.period_start || new Date().toISOString(),
        periodEnd: d.period_end || new Date().toISOString(),
        scope: d.scope || {},
        actualValue: Number(d.actual_value) || 0,
        targetValue: Number(d.target_value) || 100,
        warningValue: Number(d.warning_value) || 80,
        criticalValue: Number(d.critical_value) || 60,
        resultStatus: (d.result_status || (d.rag_status === 'GREEN' ? 'GOOD' : d.rag_status === 'AMBER' ? 'WARNING' : 'CRITICAL')) as KPIResultStatus,
        calculatedAt: d.calculated_at || new Date().toISOString(),
      }));
    } catch {
      return [];
    }
  }
};
