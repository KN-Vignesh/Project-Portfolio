export type DesignDimension = 'visual' | 'sound' | 'camera' | 'lighting';

export type ObservedValue = string | number | boolean;

export type Observation =
  | {
      status: 'observed';
      value: ObservedValue;
      source: string;
      observedAt: string;
      method: string;
    }
  | {
      status: 'unresolved';
      reason: string;
    };

export interface DesignTarget {
  file: string;
  findText: string;
  replaceText: string;
}

export interface RubricItem {
  id: string;
  dimension: DesignDimension;
  element: string;
  property: string;
  observation: Observation;
  target?: DesignTarget;
}

export interface DesignRubric {
  schemaVersion: 1;
  scene: string;
  items: RubricItem[];
}

export type CaptureStatus = 'READY' | 'ALREADY_PASSING' | 'UNRESOLVED';

export interface CapturedItem {
  id: string;
  dimension: DesignDimension;
  element: string;
  property: string;
  observedValue?: ObservedValue;
  evidence?: {
    source: string;
    observedAt: string;
    method: string;
  };
  status: CaptureStatus;
  currentText?: string;
  target?: DesignTarget;
  reason?: string;
}

export interface CaptureSpec {
  schemaVersion: 1;
  iteration: number;
  scene: string;
  capturedAt: string;
  items: CapturedItem[];
}

export interface PlannedChange {
  priority: number;
  itemId: string;
  dimension: DesignDimension;
  element: string;
  property: string;
  expectedValue: ObservedValue;
  file: string;
  fromText: string;
  toText: string;
  reason: string;
}

export interface ChangePlan {
  schemaVersion: 1;
  iteration: number;
  scene: string;
  createdAt: string;
  changes: PlannedChange[];
  feedback: Array<{ itemId: string; status: 'UNRESOLVED'; reason: string }>;
}

export interface ExecutionResult {
  approved: boolean;
  applied: string[];
  status: 'APPLIED' | 'NO_CHANGES' | 'AWAITING_APPROVAL';
}

export interface ItemValidation {
  itemId: string;
  dimension: DesignDimension;
  status: 'PASS' | 'FAIL' | 'UNRESOLVED';
  detail: string;
}

export interface DimensionScore {
  passed: number;
  failed: number;
  unresolved: number;
  score: number | null;
}

export interface ValidationReport {
  iteration: number;
  validatedAt: string;
  allPass: boolean;
  scores: Record<DesignDimension, DimensionScore>;
  items: ItemValidation[];
  remaining: ItemValidation[];
}

export type DesignLoopStatus =
  | 'PASSED'
  | 'AWAITING_APPROVAL'
  | 'NEEDS_CAPTURE'
  | 'NEEDS_REVIEW'
  | 'ITERATION_LIMIT';

export interface DesignLoopResult {
  runId: string;
  scene: string;
  status: DesignLoopStatus;
  iterations: number;
  outputDirectory: string;
  validations: ValidationReport[];
}
