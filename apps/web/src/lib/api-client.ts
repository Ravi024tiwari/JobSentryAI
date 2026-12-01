export interface VerifyUrlInput {
  type: 'URL';
  jobUrl: string;
  companyName?: string;
  recruiterEmail?: string;
}

export interface VerifyTextInput {
  type: 'TEXT';
  companyName: string;
  jobTitle: string;
  description: string;
  salary?: string;
  location?: string;
  employmentType?: 'FULL_TIME' | 'PART_TIME' | 'INTERNSHIP' | 'CONTRACT' | 'REMOTE';
  recruiterEmail?: string;
  recruiterName?: string;
  recruitmentMessage?: string;
}

export type VerifyInput = VerifyUrlInput | VerifyTextInput;

export interface VerificationEvidenceItem {
  id: string;
  type: string;
  sourceUrl?: string;
  sourceTitle: string;
  summary: string;
  isPositiveSignal: boolean;
  credibilityScore: number;
  recordedAt: string;
}

export interface JobAnalysisResult {
  jobId: string;
  verdict: 'LIKELY_LEGITIMATE' | 'SUSPICIOUS' | 'LIKELY_FRAUDULENT' | 'UNABLE_TO_VERIFY';
  riskScore: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  confidenceScore: number;
  positiveSignals: string[];
  negativeSignals: string[];
  evidenceSummary: string;
  recommendations: string[];
  evidenceList: VerificationEvidenceItem[];
}

export interface VerifyJobResponse {
  success: boolean;
  isCacheHit: boolean;
  message: string;
  job: {
    id: string;
    title: string;
    description: string;
    companyId?: string;
    jobUrl?: string;
  };
  analysis: JobAnalysisResult;
  error?: string;
}

function resolveApiBase(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) {
    const clean = configured.replace(/\/+$/, '');
    return clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;
  }
  return typeof window !== 'undefined' ? '/api/v1' : 'http://localhost:5000/api/v1';
}

export const API_BASE = resolveApiBase();

async function parseJsonResponse<T = any>(response: Response): Promise<T> {
  const rawText = await response.text();
  try {
    return JSON.parse(rawText) as T;
  } catch {
    if (response.status === 502 || response.status === 504) {
      throw new Error(
        'Backend server is waking up from sleep (Render cold start). Please wait 20–30 seconds and try again.'
      );
    }
    if (response.status === 404) {
      throw new Error(
        'API endpoint returned 404 HTML instead of JSON. Please check your Vercel BACKEND_API_URL setting.'
      );
    }
    throw new Error(
      `Server returned non-JSON response (HTTP ${response.status}). Please try again.`
    );
  }
}

export interface User {
  id: string;
  name: string;
  email: string;
  image?: string;
  createdAt?: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: User;
}

export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE}/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(input),
  });

  const data = await parseJsonResponse<AuthResponse>(response);
  if (!response.ok) {
    throw new Error(data.message || 'Registration failed');
  }

  return data;
}

export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const response = await fetch(`${API_BASE}/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    credentials: 'include',
    body: JSON.stringify(input),
  });

  const data = await parseJsonResponse<AuthResponse>(response);
  if (!response.ok) {
    throw new Error(data.message || 'Login failed');
  }

  return data;
}

export async function logoutUser(): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_BASE}/logout`, {
    method: 'POST',
    credentials: 'include',
  });

  const data = await parseJsonResponse<{ success: boolean; message: string }>(response);
  return data;
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const headers: Record<string, string> = {};
    if (typeof window !== 'undefined') {
      try {
        const cached = localStorage.getItem('jobsentry_user');
        const parsed = cached ? JSON.parse(cached) : null;
        if (parsed?.id) headers['x-user-id'] = parsed.id;
      } catch {}
    }

    const response = await fetch(`${API_BASE}/me`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      return null;
    }

    const data = await parseJsonResponse<{ user?: User }>(response);
    return data.user || null;
  } catch (err) {
    return null;
  }
}

export async function verifyJobDirect(input: VerifyInput): Promise<VerifyJobResponse> {
  const response = await fetch(`${API_BASE}/jobs/verify-direct`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });

  const data = await parseJsonResponse<VerifyJobResponse>(response);

  if (!response.ok) {
    throw new Error(data.error || 'Failed to verify job listing');
  }

  return data;
}
