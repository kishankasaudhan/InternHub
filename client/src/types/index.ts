export type UserRole = 'student' | 'coordinator' | 'company' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  studentId?: number;
  companyId?: number;
  coordinatorId?: number;
}

export interface StudentProfile {
  id: number;
  user_id: number;
  name: string;
  email: string;
  roll_no: string;
  branch: string;
  year: number;
  semester: string;
  batch: string;
  cgpa: string | number;
  phone: string;
  personal_email: string;
  address: string;
  skills: string[];
  resume_filename: string;
  resume_path: string;
  faculty_mentor: string;
  is_verified: boolean;
}

export interface Opportunity {
  id: number;
  company_id: number;
  company_name: string;
  industry?: string;
  company_location?: string;
  title: string;
  domain: string;
  description: string;
  mode: 'Remote' | 'Hybrid' | 'On-site';
  duration: string;
  stipend: string;
  location: string;
  skills_required: string[];
  eligible_branches: string[];
  min_cgpa: string | number;
  deadline: string;
  approval_status: 'Pending' | 'Approved' | 'Rejected' | 'Closed';
  applicant_count?: number;
  is_eligible?: boolean;
  is_expired?: boolean;
  already_applied?: boolean;
  application_status?: string | null;
}

export interface Application {
  id: number;
  app_code: string;
  student_id: number;
  opportunity_id: number;
  opportunity_title: string;
  company_name: string;
  company_id: number;
  mode: string;
  stipend: string;
  duration: string;
  deadline: string;
  cover_note: string;
  status: 'Applied' | 'Under Review' | 'Shortlisted' | 'Selected' | 'Rejected' | 'Withdrawn';
  current_stage: string;
  reviewer_notes: string;
  applied_at: string;
  updated_at: string;
  student_name?: string;
  student_email?: string;
  roll_no?: string;
  branch?: string;
  year?: number;
  cgpa?: string | number;
  skills?: string[];
}

export interface InternshipMilestone {
  title: string;
  dueDate: string;
  status: 'Completed' | 'Upcoming' | 'Pending';
}

export interface InternshipRecord {
  id: number;
  student_id: number;
  company_id: number;
  company_name: string;
  company_location: string;
  role_title: string;
  start_date: string;
  end_date: string;
  status: 'Joined' | 'Ongoing' | 'Completed' | 'Terminated';
  industry_mentor: string;
  faculty_mentor: string;
  milestones_json: InternshipMilestone[];
  student_name?: string;
  student_email?: string;
  roll_no?: string;
  branch?: string;
  batch?: string;
  total_logs?: number;
  total_hours?: number;
  approved_logs?: number;
}

export interface AttendanceLog {
  id: number;
  internship_id: number;
  week_number: number;
  deliverable: string;
  hours_logged: number;
  days_present: number;
  mentor_status: 'Draft' | 'Pending' | 'Approved' | 'Rejected';
  mentor_remarks: string;
  submitted_at: string;
}

export interface DocumentItem {
  id: number;
  student_id: number;
  internship_id: number | null;
  title: string;
  category: string;
  file_name: string;
  file_path: string;
  file_size: number;
  status: 'Submitted' | 'Approved' | 'Rejected';
  reviewer_comments: string;
  uploaded_at: string;
  student_name?: string;
  roll_no?: string;
  company_name?: string;
  role_title?: string;
}

export interface EvaluationItem {
  id: number;
  internship_id: number;
  evaluator_id: number;
  evaluator_name: string;
  evaluator_type: 'company' | 'faculty';
  score: number;
  max_score: number;
  grade: string;
  feedback: string;
  submitted_at: string;
  role_title: string;
  student_name: string;
  roll_no: string;
  company_name: string;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}
