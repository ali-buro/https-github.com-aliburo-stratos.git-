
export enum ReliabilityLevel {
  ESTABLISHED = 'Facts Established',
  PROBABLE = 'Facts Probable',
  UNCERTAIN = 'Uncertain/Contradictory'
}

export enum SourceType {
  OFFICIAL_STATE = 'Niveau 1 (État/Inst.)',
  STRATEGIC_THINKTANK = 'Niveau 2 (Think Tank/Mil)',
  OSINT_VERIFIED = 'Niveau 3 (OSINT/Press)'
}

export enum AnalysisType {
  MILITARY = 'Militaire',
  DIPLOMATIC = 'Diplomatique',
  SECURITY = 'Sécuritaire',
  ENERGY = 'Énergétique',
  HYBRID = 'Hybride'
}

export interface RawEvent {
  id: string;
  date: string;
  source: string;
  sourceType: SourceType;
  content: string;
  location: string;
  type: AnalysisType;
  url?: string;
  coords?: { x: number, y: number };
}

export interface QualifiedFact {
  description: string;
  reliability: ReliabilityLevel;
  sources: string[];
}

export interface Scenario {
  name: string;
  type: 'CONTINUITY' | 'DEGRADATION' | 'RUPTURE' | 'STABILIZATION';
  probability: 'LOW' | 'MODERATE' | 'HIGH';
  triggers: string[];
  consequences: string[];
  description: string;
}

export interface StrategicAnalysis {
  id?: string;
  theaterId: string;
  lastUpdated: string;
  context: string;
  dynamics: {
    actors: string[];
    objectives: string[];
    constraints: string[];
  };
  facts: QualifiedFact[];
  uncertainties: string[];
  scenarios: Scenario[];
  tensionLevel: number;
}

export interface TheaterProfile {
  id: string;
  name: string;
  region: string;
  perimeter: string[];
  axioms: string[];
  indicators: string[];
  languages: string[];
  primarySources: string[];
}

export interface AutomationState {
  isScanning: boolean;
  lastGlobalSync: string;
  activeTasks: string[]; // ids des théâtres en cours
}

export interface ArchiveData {
  version: number;
  lastSaved: string;
  history: Record<string, StrategicAnalysis[]>; // key is theaterId
  eventLogs: Record<string, RawEvent[]>; // key is theaterId
}
