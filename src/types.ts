export interface Task {
  id: string;
  user_id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'done' | 'stuck';
  eisenhower_q: 1 | 2 | 3 | 4; // Q1=urgent+important, Q2=important, Q3=urgent, Q4=neither
  energy_level: 'high' | 'medium' | 'low';
  category: 'work' | 'learning' | 'personal';
  estimated_min?: number;
  actual_min?: number;
  scheduled_at?: string; // ISO DateTime
  due_at?: string; // ISO DateTime
  completed_at?: string; // ISO DateTime
  deleted_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskHistory {
  id: string;
  task_id: string;
  user_id: string;
  change_type: 'status_change' | 'reschedule' | 'created' | 'deleted' | 'complete';
  old_value?: any;
  new_value?: any;
  changed_at: string;
}

export interface DailySummary {
  id: string;
  user_id: string;
  summary_date: string; // YYYY-MM-DD
  total_tasks: number;
  done_tasks: number;
  work_min: number;
  learning_min: number;
  personal_min: number;
  energy_end?: number; // 0-100
  created_at: string;
}

export interface UserPreferences {
  user_id: string;
  end_of_day_time: string; // e.g. "17:00"
  morning_plan_time: string; // e.g. "06:30"
  timezone: string; // e.g. "Asia/Ho_Chi_Minh"
  notification_muted: boolean;
  mute_until?: string | null; // ISO DateTime
  peak_hours_start?: string | null; // e.g. "09:00"
  peak_hours_end?: string | null; // e.g. "11:00"
  updated_at: string;
}

export interface QuickSuggestResponse {
  suggestions: Task[];
}

export interface ConflictAlert {
  conflict: boolean;
  conflictingTask?: Task;
  overlapMinutes?: number;
  suggestedSlots?: Array<{
    start: string;
    end: string;
  }>;
}
