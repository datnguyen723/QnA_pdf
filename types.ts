export interface PDFDocument {
  id: string;
  name: string;
  uploadDate: number;
  size: number;
  textContent: string;
  data: ArrayBuffer; // Stored for visual rendering
}

export enum MessageRole {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system'
}

export interface Citation {
  documentId: string;
  pageNumber: number;
  label: string;
}

export interface ChartData {
  type: 'bar' | 'line' | 'pie' | 'area';
  title: string;
  xKey: string;
  dataKeys: string[];
  data: any[];
}

export interface Message {
  id: string;
  role: MessageRole;
  text: string;
  timestamp: number;
  chart?: ChartData;
  citations?: Citation[];
}