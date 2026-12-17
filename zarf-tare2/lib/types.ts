export type Res = { ok: boolean; msg?: string; data?: any };

export type Settings = {
  id: number;
  loan_days: number;
  renew_days: number;
  whatsapp: string;
  org_url: string;
  terms: string[];
};

export type Category = { id: string; name: string; icon: string; prefix: string; seq: number };

export type Condition = 'new' | 'used' | 'maintenance' | 'scrapped';

export type Device = {
  id: string;
  code: string;
  name: string;
  category_id: string;
  icon: string | null;
  image_path: string | null;
  condition: Condition;
  deposit: number;
};

export type Borrower = {
  id: string;
  user_id: string | null;
  code: string;
  name: string;
  phone: string;
  email: string;
  national_id: string;
  birth_date: string | null;
  address: string;
  job: string;
  family_size: number | null;
  health: string;
  blacklist_reason: string | null;
  provider: string;
  doc_paths: string[];
  created_at: string;
};

export type Followup = {
  id: string;
  loan_id: string;
  status: string;
  note: string;
  by_name: string;
  created_at: string;
};

export type Loan = {
  id: string;
  no: string;
  device_id: string | null;
  device_name: string;
  device_code: string;
  borrower_id: string;
  start_date: string;
  days: number;
  due_date: string;
  deposit: number;
  reason: string;
  accessories: string;
  patient_name: string;
  patient_age: string;
  patient_phone: string;
  device_condition: string;
  reviewer: string;
  guarantor_name: string;
  guarantor_phone: string;
  guarantor_nid: string;
  created_by: string;
  renewals: number;
  returned_at: string | null;
  return_condition: string | null;
  return_outcome: string | null;
  refunded: number;
  donated: number;
  deducted: number;
  return_notes: string;
  returned_late: boolean;
};

export type RequestRow = {
  id: string;
  borrower_id: string;
  device_type: string;
  desired_date: string | null;
  days: number;
  reason: string;
  status: 'new' | 'accepted' | 'rejected';
  reply: string | null;
  created_at: string;
};

export type Availability = {
  name: string;
  category_id: string;
  icon: string | null;
  image_path: string | null;
  deposit: number;
  total: number;
  available: number;
};

export type BorrowerLite = { id: string; name: string; phone: string; code: string };

/** استعارة + بيانات المستعير + المتابعات (للعرض في لوحة المشرف) */
export type LoanView = Loan & { borrower: BorrowerLite | null; followups: Followup[] };

export type RenewalRow = {
  id: string;
  loan_id: string;
  borrower_id: string;
  status: 'new' | 'accepted' | 'rejected';
  reason: string;
  days_granted: number | null;
  reply: string | null;
  created_at: string;
  decided_at: string | null;
};
