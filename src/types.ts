/**
 * Shared frontend types for events coming from the plugin backend.
 */

export interface OperationEvent {
  type: "install" | "delete";
  status: "start" | "progress" | "complete" | "error";
  gameName: string;
  progress: number;
  message?: string;
}

export interface UploadProgress {
  uploadId: string;
  transferredBytes: number;
  totalBytes: number;
  currentFile?: string;
  percentage: number;
}
