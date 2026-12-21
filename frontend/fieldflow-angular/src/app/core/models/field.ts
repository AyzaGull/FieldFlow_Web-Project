// Module 4 contracts. FROZEN — see docs/API_CONTRACTS.md section 12.

export interface DutyState {
  onDuty: boolean;
  sessionId: number | null;
  startedAt: string | null;
}

export interface LocationPingRequest {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
}

export interface LocationPingResponse {
  recordedAt: string;
}

export interface FailJobRequest {
  reason: string;
}

export interface ReportFile {
  id: number;
  kind: 'Photo' | 'Signature';
  /** Relative URL, e.g. "/api/files/17". Needs the Authorization header: use the ffAuthImage pipe. */
  url: string;
  contentType: string;
  sizeBytes: number;
}

export interface JobReport {
  id: number;
  jobId: number;
  notes: string;
  submittedByUserId: number;
  submittedByName: string;
  submittedAt: string;
  photos: ReportFile[];
  signature: ReportFile;
}

/** What the phone sends to POST /api/field/jobs/{id}/complete (multipart/form-data). */
export interface CompleteJobPayload {
  /** GUID created ONCE per report on the phone; a retry reuses it so the server never saves it twice. */
  clientSubmissionId: string;
  notes: string;
  photos: Blob[];       // 1..5, JPEG/PNG/WebP
  signature: Blob;      // PNG
}
