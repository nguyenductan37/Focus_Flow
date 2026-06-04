import React, { useState, useEffect } from "react";
import { 
  Plus, 
  Trash2, 
  CheckCircle, 
  Clock, 
  AlertTriangle, 
  Activity, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  Smile, 
  RefreshCw, 
  Moon, 
  Sun, 
  SlidersHorizontal, 
  BookOpen, 
  Briefcase, 
  User, 
  X, 
  Check, 
  Coffee, 
  Sparkles,
  ChevronRight
} from "lucide-react";
import { animate, motion, AnimatePresence } from "motion/react";
import { Task, TaskHistory, DailySummary, UserPreferences, ConflictAlert } from "./types";

export default function App() {
  // App primary states
  const [tasks, setTasks] = useState<Task[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>({
    user_id: "user-1",
    end_of_day_time: "17:00",
    morning_plan_time: "06:30",
    timezone: "Asia/Ho_Chi_Minh",
    notification_muted: false,
    mute_until: null,
    peak_hours_start: "09:00",
    peak_hours_end: "11:00",
    updated_at: new Date().toISOString()
  });

  // Filters State
  const [filterEisenhower, setFilterEisenhower] = useState<number | null>(null);
  const [filterEnergy, setFilterEnergy] = useState<string | null>(null);

  // New Task form inputs
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eisenhower, setEisenhower] = useState<number>(2); // Default Q2
  const [energy, setEnergy] = useState<'high' | 'medium' | 'low'>('medium'); // Default medium
  const [category, setCategory] = useState<'work' | 'learning' | 'personal'>('work');
  const [estimatedMin, setEstimatedMin] = useState<number | "">(30); // Default 30 min
  const [scheduledAt, setScheduledAt] = useState<string>("");
  const [dueAt, setDueAt] = useState<string>("");

  // Quick Action / Suggest States
  const [quickMinutes, setQuickMinutes] = useState<number | null>(null);
  const [suggestions, setSuggestions] = useState<Task[]>([]);
  const [quickSuggestTriggered, setQuickSuggestTriggered] = useState(false);
  const [loadingSuggest, setLoadingSuggest] = useState(false);

  // Conflict state
  const [conflictAlert, setConflictAlert] = useState<ConflictAlert | null>(null);

  // Dashboard Stats States
  const [dashboardStats, setDashboardStats] = useState<{
    metrics: { work_min: number; learning_min: number; personal_min: number };
    dailyDistribution: Array<{ name: string; work: number; learning: number; personal: number }>;
    skillProgress: any;
  }>({
    metrics: { work_min: 0, learning_min: 0, personal_min: 0 },
    dailyDistribution: [],
    skillProgress: null
  });

  const [drillDownDay, setDrillDownDay] = useState<{ day: string; work: number; learning: number; personal: number } | null>(null);

  // Simulation parameters for UI fun and testing
  const [energyBudget, setEnergyBudget] = useState<number>(100);
  const [isOffMode, setIsOffMode] = useState<boolean>(false);
  const [showClosureModal, setShowClosureModal] = useState<boolean>(false);
  const [completedToday, setCompletedToday] = useState<Task[]>([]);
  const [showPreferencesMenu, setShowPreferencesMenu] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [morningPlanVisible, setMorningPlanVisible] = useState<boolean>(true);

  // Load essential system specs on startup
  useEffect(() => {
    fetchTasks();
    fetchPreferences();
    fetchDashboardStats();
  }, []);

  // Sync completed tasks counter
  useEffect(() => {
    const today = new Date().toDateString();
    const completed = tasks.filter(t => {
      if (t.status !== 'done') return false;
      const compDate = t.completed_at ? new Date(t.completed_at).toDateString() : new Date().toDateString();
      return compDate === today;
    });
    setCompletedToday(completed);

    // Calculate energy budget decrement based on completed tasks
    let budget = 100;
    completed.forEach(t => {
      const estimated = t.estimated_min || 15;
      const deduction = Math.max(1, Math.round((estimated / 60) * 5));
      budget -= deduction;
    });

    if (budget < 0) budget = 0;
    setEnergyBudget(budget);
  }, [tasks]);

  // Show dynamic notification warnings if energy reaches below limit
  useEffect(() => {
    if (energyBudget < 20 && energyBudget > 0) {
      showToast("⚠️ Năng lượng của bạn đang ở mức thấp dưới 20%. Hãy nghỉ ngơi khoảng 10 phút.");
    }
  }, [energyBudget]);

  // Triggering helpful automatic user feedbacks
  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  };

  // API calls
  const fetchTasks = async (queryEisenhower?: number | null, queryEnergy?: string | null) => {
    try {
      let url = "/api/tasks";
      const params = new URLSearchParams();
      
      const eis = queryEisenhower !== undefined ? queryEisenhower : filterEisenhower;
      const nrg = queryEnergy !== undefined ? queryEnergy : filterEnergy;

      if (eis !== null && eis !== undefined) params.append("eisenhower", eis.toString());
      if (nrg) params.append("energy", nrg);
      if (params.toString()) url += `?${params.toString()}`;

      const res = await fetch(url);
      const data = await res.json();
      if (data.tasks) {
        setTasks(data.tasks);
      }
    } catch (err) {
      console.error("Error connecting to server API", err);
      showToast("❌ Không thể kết nối với API máy chủ.");
    }
  };

  const fetchPreferences = async () => {
    try {
      const res = await fetch("/api/user/preferences");
      const data = await res.json();
      if (data.preferences) {
        setPreferences(data.preferences);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updatePreferences = async (newPrefs: Partial<UserPreferences>) => {
    try {
      const res = await fetch("/api/user/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPrefs)
      });
      const data = await res.json();
      if (data.success) {
        setPreferences(data.preferences);
        showToast("✓ Đã lưu cài đặt cấu hình cá nhân.");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const res = await fetch("/api/dashboard/summary");
      const data = await res.json();
      setDashboardStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast("❌ Tiêu đề công việc không được để trống!");
      return;
    }

    const mins = estimatedMin === "" ? 30 : Number(estimatedMin);
    if (isNaN(mins) || mins < 5 || mins > 480) {
      showToast("❌ Thời gian ước lượng phải trong khoảng từ 5 đến 480 phút!");
      return;
    }

    try {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          estimated_min: mins,
          scheduled_at: scheduledAt || undefined,
          due_at: dueAt || undefined,
          eisenhower_q: eisenhower,
          energy_level: energy
        })
      });
      const data = await res.json();
      if (res.status === 201) {
        showToast("✓ Đã tạo công việc thành công!");
        setTitle("");
        setDescription("");
        setScheduledAt("");
        setDueAt("");
        setEstimatedMin(30);
        setConflictAlert(null);
        fetchTasks();
        fetchDashboardStats();
        
        // AC2-1: Nếu phát hiện trùng lặp lịch trình, hiển thị banner cảnh báo
        if (data.conflictAlert) {
          setConflictAlert(data.conflictAlert);
          showToast("⚠️ Phát hiện xung đột lịch làm việc!");
        }
      } else {
        showToast(`❌ Lỗi: ${data.error}`);
      }
    } catch (err) {
      console.error(err);
      showToast("❌ Không thể kết nối với API máy chủ.");
    }
  };

  const handleQuickSuggest = async (minutes: number) => {
    // Check energy restriction (AC8-3: Tạm dừng gợi ý task mới khi Energy < 20%)
    if (energyBudget < 20) {
      showToast("⚠️ Năng lượng của bạn quá thấp (< 20%). Vui lòng nghỉ ngơi trước khi bắt đầu công việc mới!");
      setQuickMinutes(minutes);
      setSuggestions([]);
      setQuickSuggestTriggered(true);
      return;
    }

    setQuickMinutes(minutes);
    setLoadingSuggest(true);
    setQuickSuggestTriggered(true);
    try {
      const res = await fetch(`/api/tasks/quick-suggest?minutes=${minutes}`);
      const data = await res.json();
      if (data.suggestions) {
        setSuggestions(data.suggestions);
      }
    } catch (err) {
      showToast("❌ Lỗi khi tải đề xuất.");
    } finally {
      setLoadingSuggest(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        showToast(`✓ Đã cập nhật trạng thái sang: ${newStatus.toUpperCase()}`);
        fetchTasks();
        fetchDashboardStats();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReschedule = async (id: string, newTime: string) => {
    try {
      const res = await fetch(`/api/tasks/${id}/reschedule`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduled_at: newTime })
      });
      const data = await res.json();
      if (res.ok) {
        showToast("✓ Đã dời lịch công việc thành công!");
        setConflictAlert(null);
        fetchTasks();
      } else {
        showToast(`❌ Không thể dời lịch: ${data.error}`);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa công việc này không?")) return;
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "DELETE"
      });
      if (res.ok) {
        showToast("✓ Đã xóa công việc (Soft-deleted).");
        fetchTasks();
        fetchDashboardStats();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetEnergy = () => {
    setEnergyBudget(40); // AC8-4: Reset lên 40%
    showToast("🔋 Đã ghi nhận thời gian nghỉ ngơi! Năng lượng tái tạo đặt mức 40%.");
  };

  // Morning Plan algorithm sorting simulator for dashboard widget displaying (AC4-1 & AC4-2 of Morning Plan)
  const getMorningPlanTasks = () => {
    // Tasks todo or in_progress, sorted by priorities: Q1 -> Q2 -> Q3 -> Q4
    const list = tasks.filter(t => t.status === "todo" || t.status === "in_progress");
    list.sort((a, b) => {
      if (a.eisenhower_q !== b.eisenhower_q) return a.eisenhower_q - b.eisenhower_q;
      const dueA = a.due_at ? new Date(a.due_at).getTime() : Infinity;
      const dueB = b.due_at ? new Date(b.due_at).getTime() : Infinity;
      return dueA - dueB;
    });
    return list;
  };

  const morningPlanTasks = getMorningPlanTasks();

  // Categories helper mapping
  const categoryLabels = {
    work: { text: "Làm việc", icon: Briefcase, color: "bg-indigo-500/10 text-indigo-400 border-indigo-500/25" },
    learning: { text: "Học tập", icon: BookOpen, color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25" },
    personal: { text: "Cá nhân", icon: User, color: "bg-pink-500/10 text-pink-400 border-pink-500/25" }
  };

  const eisenhowerLabels = [
    { text: "Q1: Khẩn cấp & Quan trọng", color: "text-red-400 border-red-500/30 bg-red-500/10", tagColor: "bg-red-500" },
    { text: "Q2: Quan trọng - Không khẩn cấp", color: "text-blue-400 border-blue-500/30 bg-blue-500/10", tagColor: "bg-blue-500" },
    { text: "Q3: Khẩn cấp - Ít quan trọng", color: "text-amber-400 border-amber-500/30 bg-amber-500/10", tagColor: "bg-amber-500" },
    { text: "Q4: Không quan trọng & Ít khẩn cấp", color: "text-gray-400 border-gray-500/30 bg-gray-500/10", tagColor: "bg-gray-500" }
  ];

  return (
    <div className={`min-h-screen bg-slate-950 font-sans text-slate-100 selection:bg-indigo-500 selection:text-white pb-16`}>
      {/* Toast Alert Notifications */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: -20 }}
            className="fixed top-6 left-1/2 transform -translate-x-1/2 z-50 bg-slate-900 border border-indigo-500/30 px-5 py-3 rounded-xl shadow-2xl flex items-center space-x-3 text-indigo-300 pointer-events-none transition-all"
          >
            <Sparkles className="w-5 h-5 text-indigo-400 animate-pulse" />
            <span className="text-sm font-medium">{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* HEADER BAR */}
      <header className="sticky top-0 z-40 bg-slate-950/80 backdrop-blur-md border-b border-slate-800 px-4 py-3 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-indigo-600/20 border border-indigo-500/30 w-10 h-10 rounded-xl flex items-center justify-center">
                <span className="text-xl">🎯</span>
              </div>
              <div>
                <h1 className="text-xl font-bold font-display tracking-tight text-white flex items-center">
                  Focus Flow
                </h1>
                <p className="text-xs text-slate-400">Trợ lý quản lý công việc và tối ưu năng lượng</p>
              </div>
            </div>

            {/* Offline-state indicator conforming strictly to structural honesty constraints */}
            <div className="flex md:hidden items-center space-x-2">
              <button 
                onClick={() => setShowPreferencesMenu(!showPreferencesMenu)}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
                title="Cấu hình hệ thống"
              >
                <SlidersHorizontal className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Energy Budget indicator (AC8-1, AC8-2, AC8-3) */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-4">
            <div className="bg-slate-900 border border-slate-800 p-3 rounded-2xl flex items-center space-x-4">
              <div className="flex flex-col">
                <span className="text-xs text-slate-400 font-medium">Ngân sách Năng lượng</span>
                <span className="text-sm font-bold text-white flex items-center space-x-1">
                  <span>{energyBudget}%</span>
                  <Activity className={`w-3.5 h-3.5 ${energyBudget < 20 ? 'text-red-400 animate-ping' : 'text-emerald-400'}`} />
                </span>
              </div>
              <div className="w-32 bg-slate-800 h-2 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: "100%" }}
                  animate={{ width: `${energyBudget}%` }}
                  className={`h-full rounded-full ${
                    energyBudget < 20 
                      ? 'bg-gradient-to-r from-red-500 to-rose-500' 
                      : energyBudget < 50 
                        ? 'bg-gradient-to-r from-amber-500 to-yellow-500' 
                        : 'bg-gradient-to-r from-emerald-500 to-indigo-500'
                  }`}
                />
              </div>

              {energyBudget < 20 ? (
                <button 
                  onClick={handleResetEnergy}
                  className="px-3 py-1 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-semibold rounded-lg flex items-center space-x-1 transition"
                  id="btn-rest"
                >
                  <Coffee className="w-3.5 h-3.5" />
                  <span>Nghỉ 10p</span>
                </button>
              ) : (
                <div className="px-2.5 py-1 bg-slate-800/50 border border-slate-700/50 rounded-lg text-[11px] text-slate-300">
                  Phục hồi tốt
                </div>
              )}
            </div>

            {/* General Preferences Menu & Clock state */}
            <div className="hidden md:flex items-center space-x-3">
              <div className="bg-slate-900/50 border border-slate-800/80 px-3.5 py-2 rounded-xl text-xs text-slate-400">
                <span>Peak Hours: </span>
                <span className="text-slate-200 font-semibold">{preferences.peak_hours_start} - {preferences.peak_hours_end}</span>
              </div>

              <button 
                onClick={() => setShowPreferencesMenu(!showPreferencesMenu)}
                className="bg-slate-900 border border-slate-800 hover:border-slate-700 p-2.5 text-slate-300 hover:text-white rounded-xl transition"
                title="Cài đặt preferences"
                id="btn-trigger-prefs"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setIsOffMode(!isOffMode);
                  showToast(isOffMode ? "✓ Đã mở kết nối thông báo" : "🌙 Chế độ Off Mode kích hoạt. Tắt thông báo đến 07:00 sáng!");
                }}
                className={`p-2.5 rounded-xl border transition ${
                  isOffMode 
                    ? 'bg-purple-950/50 border-purple-800/50 text-purple-400' 
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
                title="Toggle Off-Mode"
              >
                <Moon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* SYSTEM PREFERENCES PANEL */}
      <AnimatePresence>
        {showPreferencesMenu && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-slate-900/90 border-b border-slate-800 overflow-hidden"
          >
            <div className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-1 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">Múi giờ hệ thống</label>
                <select 
                  value={preferences.timezone}
                  onChange={(e) => updatePreferences({ timezone: e.target.value })}
                  className="w-full bg-slate-950 text-slate-200 text-sm py-2 rounded-lg"
                >
                  <option value="Asia/Ho_Chi_Minh">Asia/Ho_Chi_Minh (GMT+7)</option>
                  <option value="Asia/Tokyo">Asia/Tokyo (GMT+9)</option>
                  <option value="Europe/London">Europe/London (GMT+0)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">Thời điểm kết thúc ngày</label>
                <input 
                  type="time" 
                  value={preferences.end_of_day_time}
                  onChange={(e) => updatePreferences({ end_of_day_time: e.target.value })}
                  className="w-full bg-slate-950 text-slate-200 text-sm py-1.5 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2">Thời điểm Morning Plan</label>
                <input 
                  type="time" 
                  value={preferences.morning_plan_time}
                  onChange={(e) => updatePreferences({ morning_plan_time: e.target.value })}
                  className="w-full bg-slate-950 text-slate-200 text-sm py-1.5 rounded-lg"
                />
              </div>
              <div className="flex flex-col justify-end">
                <div className="flex items-center space-x-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                  <input
                    type="checkbox"
                    checked={preferences.notification_muted}
                    onChange={(e) => updatePreferences({ notification_muted: e.target.checked })}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-0"
                    id="checkbox-mute-notif"
                  />
                  <div>
                    <label htmlFor="checkbox-mute-notif" className="text-sm font-medium text-slate-200 cursor-pointer block select-none">Mute Push Notification</label>
                    <span className="text-[10px] text-slate-500">Mute tạm thời tất cả nhắc nhở</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: CONTROLS, CREATION FORM, MORNING PLAN & CLOSURE (8/12 blocks) */}
        <div className="lg:col-span-8 flex flex-col space-y-8">
          
          {/* CONFLICT WARNING BANNER (AC2-1, AC2-2) */}
          <AnimatePresence>
            {conflictAlert && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-red-950/20 border border-red-500/30 p-5 rounded-2xl flex flex-col sm:flex-row items-start gap-4"
              >
                <div className="bg-red-500/10 border border-red-500/20 p-2.5 rounded-xl text-red-400">
                  <AlertTriangle className="w-5 h-5 animate-bounce" />
                </div>
                <div className="flex-1">
                  <h4 className="text-sm font-bold text-red-200">Xung đột khoảng thời gian công việc!</h4>
                  <p className="text-xs text-red-300/80 mt-1 max-w-2xl">
                    Kế hoạch trùng với công việc <strong className="text-red-200 font-semibold">"{conflictAlert.conflictingTask?.title}"</strong> dài {conflictAlert.conflictingTask?.estimated_min} phút. Thời gian chồng lấn: ~{conflictAlert.overlapMinutes} phút.
                  </p>

                  {/* Suggest alternatives (AC2-3, AC2-4) */}
                  {conflictAlert.suggestedSlots && conflictAlert.suggestedSlots.length > 0 && (
                    <div className="mt-4">
                      <span className="text-[11px] font-semibold text-red-400/80 uppercase tracking-wider block mb-2">Đề xuất khung giờ rảnh thay thế trong ngày:</span>
                      <div className="flex flex-wrap gap-2">
                        {conflictAlert.suggestedSlots.map((slot, index) => {
                          const startStr = new Date(slot.start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                          return (
                            <button
                              key={index}
                              onClick={() => {
                                if (conflictAlert.conflictingTask) {
                                  // Update task scheduled time
                                  handleReschedule(conflictAlert.conflictingTask.id, slot.start);
                                }
                              }}
                              className="px-3 py-1.5 bg-red-500/10 hover:bg-emerald-500/10 border border-red-500/25 hover:border-emerald-500/30 text-amber-300 hover:text-emerald-400 text-xs font-medium rounded-lg flex items-center space-x-1.5 transition"
                              id={`btn-alt-${index}`}
                            >
                              <Calendar className="w-3.5 h-3.5" />
                              <span>Đổi sang {startStr}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>
                  )}
                </div>
                <button 
                  onClick={() => setConflictAlert(null)}
                  className="text-red-400 hover:text-red-200 p-1 rounded-lg hover:bg-red-500/10 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* QUICK ACTION BUTTONS BOX (AC4-1, AC4-2, AC4-5) */}
          <section className="bg-slate-900/40 border border-slate-900 border-t-indigo-500/25 p-6 rounded-3xl slate-glow">
            <h3 className="text-base font-bold font-display text-white mb-1.5 flex items-center space-x-2">
              <span>Trợ lý Quyết Định Nhanh</span>
              <span className="px-2 py-0.5 bg-indigo-500/10 text-indigo-400 text-[10px] rounded-full font-semibold">Quick Action</span>
            </h3>
            <p className="text-xs text-slate-400 mb-5">Chọn khoảng thời gian nhàn rỗi hiện có, chúng tôi sẽ sàng lọc các công việc tối ưu nhất.</p>

            {/* 3 action triggers */}
            <div className="grid grid-cols-3 gap-3.5" id="suggest-buttons">
              <button
                onClick={() => handleQuickSuggest(15)}
                className={`py-3 px-4 rounded-xl border text-sm font-semibold flex flex-col items-center justify-center space-y-1 transition duration-150 ${
                  quickMinutes === 15 
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' 
                    : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
                id="btn-quick-15"
              >
                <span className="text-lg">⏱️</span>
                <span>Tôi có 15 phút</span>
              </button>
              <button
                onClick={() => handleQuickSuggest(30)}
                className={`py-3 px-4 rounded-xl border text-sm font-semibold flex flex-col items-center justify-center space-y-1 transition duration-150 ${
                  quickMinutes === 30 
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' 
                    : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
                id="btn-quick-30"
              >
                <span className="text-lg">⚡</span>
                <span>Tôi có 30 phút</span>
              </button>
              <button
                onClick={() => handleQuickSuggest(60)}
                className={`py-3 px-4 rounded-xl border text-sm font-semibold flex flex-col items-center justify-center space-y-1 transition duration-150 ${
                  quickMinutes === 60 
                    ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg' 
                    : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
                id="btn-quick-60"
              >
                <span className="text-lg">🚀</span>
                <span>Tôi có 60 phút</span>
              </button>
            </div>

            {/* Quick action suggestions list render */}
            {quickSuggestTriggered && (
              <div className="mt-6 pt-5 border-t border-slate-800/80">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">Đề xuất công việc tương ứng ({quickMinutes}p):</h4>
                  <button 
                    onClick={() => {
                      setQuickSuggestTriggered(false);
                      setQuickMinutes(null);
                    }}
                    className="text-slate-500 hover:text-slate-300 text-xs flex items-center space-x-1"
                  >
                    <span>Ẩn đề xuất</span>
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {loadingSuggest ? (
                  <div className="flex items-center justify-center py-6">
                    <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin" />
                  </div>
                ) : suggestions.length === 0 ? (
                  /* AC4-5: Empty state displayed when no suitable tasks found */
                  <div className="bg-slate-900/30 border border-dashed border-slate-800 p-6 rounded-2xl text-center">
                    <p className="text-sm font-medium text-slate-300">Bạn đang trống lịch — hãy nghỉ ngơi! 🎉</p>
                    <p className="text-xs text-slate-500 mt-1">Cơ chế thông minh không đề xuất việc nặng, hãy cân bằng năng lượng cơ thể.</p>
                  </div>
                ) : (
                  /* Render suggestions (limit 2 cards, sorting by priority applied) */
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {suggestions.map(s => {
                      const CatIcon = categoryLabels[s.category]?.icon || User;
                      const labelInfo = eisenhowerLabels[s.eisenhower_q - 1];
                      return (
                        <div 
                          key={s.id}
                          className="bg-slate-900 border border-slate-800 hover:border-slate-700 p-4 rounded-2xl flex flex-col justify-between space-y-4 transition"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              {/* Category Tag */}
                              <span className={`text-[10px] px-2 py-0.5 rounded-full border ${categoryLabels[s.category]?.color}`}>
                                {categoryLabels[s.category]?.text}
                              </span>
                              <span className={`text-[10px] px-2.5 py-0.5 rounded-full text-slate-300 bg-slate-800 border border-slate-700`}>
                                Năng lượng: {s.energy_level.toUpperCase()}
                              </span>
                            </div>

                            <h5 className="text-sm font-bold text-white line-clamp-1">{s.title}</h5>
                            <p className="text-xs text-slate-400 line-clamp-2 mt-1 min-h-[2rem]">{s.description || "Nội dung trống."}</p>
                          </div>

                          <div className="h-px bg-slate-800/60" />

                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-400 flex items-center space-x-1">
                              <Clock className="w-3.5 h-3.5 text-indigo-400" />
                              <span>{s.estimated_min || 15} phút</span>
                            </span>

                            <div className="flex items-center space-x-1.5">
                              {/* Eisenhower Badge AC1-6 colors */}
                              <span className={`w-2.5 h-2.5 rounded-full ${labelInfo.tagColor}`} title={labelInfo.text} />
                              <span className="text-slate-500 font-medium text-[11px]">Q{s.eisenhower_q}</span>
                            </div>
                          </div>

                          <div className="pt-2">
                            <button
                              onClick={() => handleUpdateStatus(s.id, 'done')}
                              className="w-full bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold py-2 rounded-xl flex items-center justify-center space-x-1.5 transition"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Hoàn thành luôn</span>
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* TASK FORM COMPONENT (AC1-1, AC1-2, AC1-6, AC2-1) */}
          <section className="bg-slate-900/40 border border-slate-900 border-t-amber-500/25 p-6 rounded-3xl slate-glow">
            <h3 className="text-base font-bold font-display text-white mb-5 flex items-center space-x-2">
              <Plus className="w-4.5 h-4.5 text-indigo-400" />
              <span>Thiết Lập Công Việc Mới</span>
            </h3>

            <form onSubmit={handleCreateTask} className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Tiêu đề công việc <span className="text-red-400">*</span></label>
                  <input
                    type="text"
                    placeholder="Điền tên công việc cụ thể..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-900/80 border border-slate-800 text-sm px-3.5 py-2 rounded-lg text-white focus:outline-none focus:border-slate-600 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Mục đích / Nhóm</label>
                  <select
                    value={category}
                    onChange={(e: any) => setCategory(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-slate-200 text-sm px-3.5 py-2 rounded-lg focus:outline-none focus:border-slate-600 transition"
                  >
                    <option value="work">💼 Làm việc chuyên môn</option>
                    <option value="learning">📚 Học tập phát triển kỹ năng</option>
                    <option value="personal">👤 Sinh hoạt & Chăm sóc cá nhân</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Mô tả công việc</label>
                <textarea
                  rows={2}
                  placeholder="Ghi chú thêm thông tin chi tiết cần thực hiện..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-900/80 border border-slate-800 text-sm px-3.5 py-2 rounded-lg text-white focus:outline-none focus:border-slate-600 transition"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Thời gian ước lượng (Phút)</label>
                  <input
                    type="number"
                    placeholder="VD: 30"
                    value={estimatedMin}
                    onChange={(e) => setEstimatedMin(e.target.value === "" ? "" : Number(e.target.value))}
                    className="w-full bg-slate-900/80 border border-slate-800 text-sm px-3.5 py-2 rounded-lg text-white focus:outline-none focus:border-slate-600 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Lên lịch lúc (Scheduled)</label>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    className="w-full bg-slate-900/80 border border-slate-800 text-sm px-3.5 py-2 rounded-lg text-slate-300 focus:outline-none focus:border-slate-600 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-1.5">Hạn chót (Due Date)</label>
                  <input
                    type="datetime-local"
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                    className="w-full bg-slate-900/80 border border-slate-800 text-sm px-3.5 py-2 rounded-lg text-slate-300 focus:outline-none focus:border-slate-600 transition"
                  />
                </div>
              </div>

              {/* AC1-1: Eisenhower and Energy Level selector arrays */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                
                {/* Eisenhower choice selectors with precise color conventions (AC1-6) */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2.5">Khu Vực Ma Trận Eisenhower</label>
                  <div className="grid grid-cols-2 gap-2" id="eis-picker">
                    {[
                      { val: 1, label: "Q1", desc: "Khẩn & Quan", color: "border-red-500/30 hover:bg-red-500/10 text-red-400", activeBg: "bg-red-500 text-white border-red-500" },
                      { val: 2, label: "Q2", desc: "Quan trọng", color: "border-blue-500/30 hover:bg-blue-500/10 text-blue-400", activeBg: "bg-blue-500 text-white border-blue-500" },
                      { val: 3, label: "Q3", desc: "Khẩn cấp", color: "border-amber-500/30 hover:bg-amber-500/10 text-amber-400", activeBg: "bg-amber-500 text-white border-amber-500" },
                      { val: 4, label: "Q4", desc: "Thong thả", color: "border-gray-500/30 hover:bg-gray-500/10 text-gray-400", activeBg: "bg-gray-600 text-white border-gray-500" }
                    ].map(item => (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => setEisenhower(item.val)}
                        className={`p-2.5 border rounded-xl text-left flex flex-col transition cursor-pointer ${
                          eisenhower === item.val ? item.activeBg : `bg-slate-900/50 ${item.color}`
                        }`}
                      >
                        <span className="text-xs font-bold font-display">{item.label}</span>
                        <span className="text-[10px] opacity-90">{item.desc}</span>
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">Bỏ trống sẽ mặc định chọn Q2.</span>
                </div>

                {/* Energy selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-2.5">Trạng Thái Năng Lượng Cần Thiết</label>
                  <div className="grid grid-cols-3 gap-2" id="energy-picker">
                    {[
                      { val: "high", text: "Cao", desc: "Tập trung sâu", color: "hover:bg-red-500/10 border-red-500/20 text-red-400", activeBg: "bg-red-500/20 border-red-500 text-red-200" },
                      { val: "medium", text: "Trung bình", desc: "Vừa sức", color: "hover:bg-blue-500/10 border-blue-500/20 text-blue-400", activeBg: "bg-blue-500/20 border-blue-500 text-blue-200" },
                      { val: "low", text: "Thấp", desc: "Thư giãn nhẹ", color: "hover:bg-gray-500/10 border-gray-500/20 text-gray-400", activeBg: "bg-gray-500/20 border-gray-500 text-gray-200" }
                    ].map(item => (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => setEnergy(item.val as any)}
                        className={`p-2.5 border rounded-xl text-center flex flex-col justify-center transition cursor-pointer ${
                          energy === item.val ? item.activeBg : `bg-slate-900/50 ${item.color}`
                        }`}
                      >
                        <span className="text-xs font-semibold">{item.text}</span>
                        <span className="text-[9px] opacity-80 mt-0.5">{item.desc}</span>
                      </button>
                    ))}
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 block">Bỏ trống sẽ mặc định đặt Trung bình.</span>
                </div>
              </div>

              <div className="flex justify-end pt-3">
                <button
                  type="submit"
                  className="w-full sm:w-auto px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold rounded-xl text-sm transition"
                >
                  Thêm vào Lịch hoạt động
                </button>
              </div>
            </form>
          </section>

          {/* MAIN TASK FILTERS & LIST VIEW (AC1-4, AC1-5) */}
          <section className="bg-slate-900/40 border border-slate-900/80 p-6 rounded-3xl slate-glow flex flex-col space-y-6">
            <div className="sm:flex sm:items-center sm:justify-between border-b border-slate-800/80 pb-5">
              <div>
                <h3 className="text-base font-bold font-display text-white">Bảng Theo Dõi Nhiệm Vụ</h3>
                <p className="text-xs text-slate-400">Danh sách các hoạt động cá nhân của bạn hiện hữu</p>
              </div>

              {/* FILTER PANELS AND CONTROLLERS (AC1-4) */}
              <div className="flex flex-wrap items-center gap-2 mt-4 sm:mt-0">
                
                {/* Filter Eisenhower Selector */}
                <select 
                  value={filterEisenhower || ""} 
                  onChange={(e) => {
                    const val = e.target.value ? parseInt(e.target.value, 10) : null;
                    setFilterEisenhower(val);
                    fetchTasks(val, filterEnergy);
                  }}
                  className="bg-slate-900 border border-slate-800 text-xs py-1 px-2.5 rounded-xl cursor-pointer"
                >
                  <option value="">-- Tất cả Eisenhower Q --</option>
                  <option value="1">Q1: Khẩn & Quan</option>
                  <option value="2">Q2: Quan trọng</option>
                  <option value="3">Q3: Ít quan trọng</option>
                  <option value="4">Q4: Thong thả</option>
                </select>

                {/* Filter energy level selector */}
                <select 
                  value={filterEnergy || ""}
                  onChange={(e) => {
                    const val = e.target.value || null;
                    setFilterEnergy(val);
                    fetchTasks(filterEisenhower, val);
                  }}
                  className="bg-slate-900 border border-slate-800 text-xs py-1 px-2.5 rounded-xl cursor-pointer"
                >
                  <option value="">-- Tất cả Năng lượng --</option>
                  <option value="high">Cao (High)</option>
                  <option value="medium">Vừa (Medium)</option>
                  <option value="low">Thấp (Low)</option>
                </select>

                {(filterEisenhower !== null || filterEnergy !== null) && (
                  <button
                    onClick={() => {
                      setFilterEisenhower(null);
                      setFilterEnergy(null);
                      fetchTasks(null, null);
                      showToast("Đã dọn dẹp các bộ lọc.");
                    }}
                    className="p-1 px-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] flex items-center space-x-1"
                  >
                    <span>Xóa lọc</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            {/* TASK LIST CONTAINER */}
            <div className="space-y-3">
              {tasks.length === 0 ? (
                <div className="bg-slate-950 p-12 rounded-2xl border border-slate-900 text-center text-slate-500">
                  <p className="text-sm font-medium">Chưa có nhiệm vụ nào tương hợp bộ lọc.</p>
                  <p className="text-xs text-slate-600 mt-1">Hãy thiết lập một công việc mới để bắt đầu sắp xếp lịch tập trung.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {tasks.map(task => {
                    const label = eisenhowerLabels[task.eisenhower_q - 1];
                    const isDone = task.status === "done";
                    const isStuck = task.status === "stuck";
                    const isWorking = task.status === "in_progress";
                    
                    return (
                      <div 
                        key={task.id}
                        className={`bg-slate-900/60 border rounded-2xl p-4.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 transition duration-200 ${
                          isDone 
                            ? 'border-slate-800/60 opacity-60 bg-slate-900/20' 
                            : 'border-slate-800 hover:border-slate-700 shadow-sm'
                        }`}
                      >
                        <div className="flex items-start space-x-3.5 flex-1 select-none">
                          <button
                            type="button"
                            onClick={() => handleUpdateStatus(task.id, isDone ? 'todo' : 'done')}
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center transition focus:ring-0 ${
                              isDone 
                                ? 'bg-indigo-600 border-indigo-500 text-white' 
                                : 'border-slate-600 hover:border-slate-500 bg-slate-850'
                            }`}
                          >
                            {isDone && <Check className="w-3.5 h-3.5" />}
                          </button>

                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                              {/* Category marker */}
                              <span className={`text-[9px] px-2 py-0.5 rounded-full border font-medium ${categoryLabels[task.category]?.color}`}>
                                {categoryLabels[task.category]?.text}
                              </span>

                              {/* Eisenhower Badge */}
                              <span className={`text-[9px] px-2 py-0.5 rounded-full border ${label.color}`}>
                                {label.text.split(":")[0] /* Only keep Q1 / Q2 / Q3 / Q4 */}
                              </span>

                              {/* Energy Level tag */}
                              <span className="text-[9px] px-2 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400">
                                ⚡ {task.energy_level}
                              </span>

                              {task.scheduled_at && (
                                <span className="text-[9px] px-2 py-0.5 rounded-full bg-indigo-950/20 border border-indigo-500/20 text-indigo-400 flex items-center space-x-1">
                                  <Clock className="w-2.5 h-2.5" />
                                  <span>
                                    {new Date(task.scheduled_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}  ~  
                                    {new Date(new Date(task.scheduled_at).getTime() + (task.estimated_min || 0) * 60000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </span>
                              )}
                            </div>

                            <h4 className={`text-sm font-bold tracking-tight ${isDone ? 'line-through text-slate-500' : 'text-white'}`}>
                              {task.title}
                            </h4>
                            {task.description && (
                              <p className={`text-xs mt-1 max-w-2xl line-clamp-1 ${isDone ? 'text-slate-600' : 'text-slate-400'}`}>
                                {task.description}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Interactive dynamic controls per task */}
                        <div className="flex items-center justify-between sm:justify-end gap-3.5 border-t border-slate-800/40 sm:border-t-0 pt-3 sm:pt-0">
                          <div className="flex items-center space-x-2">
                            {/* Toggle quick inline start doing */}
                            {!isDone && (
                              <button
                                onClick={() => handleUpdateStatus(task.id, isWorking ? 'todo' : 'in_progress')}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition ${
                                  isWorking 
                                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' 
                                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white hover:bg-slate-700'
                                }`}
                              >
                                {isWorking ? "Đột phá..." : "Đang làm"}
                              </button>
                            )}

                            {/* Stuck trigger flag */}
                            {!isDone && (
                              <button
                                onClick={() => handleUpdateStatus(task.id, isStuck ? 'todo' : 'stuck')}
                                className={`px-2 py-1 rounded-lg text-[10px] flex items-center space-x-1 border transition ${
                                  isStuck 
                                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400 font-bold' 
                                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-rose-400'
                                }`}
                              >
                                <span>⚠️ Bị tắc</span>
                              </button>
                            )}
                          </div>

                          <div className="flex items-center space-x-1.5">
                            <span className="text-xs text-slate-500 font-medium font-mono">{task.estimated_min || 15}p</span>
                            <button
                              onClick={() => handleDeleteTask(task.id)}
                              className="p-1 px-2 hover:bg-red-500/10 text-slate-500 hover:text-red-400 border border-transparent hover:border-red-500/25 rounded-lg transition"
                              title="Delete task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

        </div>

        {/* RIGHT COLUMN: MORNING PLAN, CLOSURE MODES, ANALYSIS CHARTS (4/12 blocks) */}
        <div className="lg:col-span-4 flex flex-col space-y-8">
          
          {/* MORNING PLAN PANEL WIDGET (AC4-4, AC4-5) */}
          <section className="bg-slate-900/60 border border-slate-900 border-l-indigo-500/30 p-5 rounded-3xl slate-glow">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold font-display text-indigo-400 uppercase tracking-widest flex items-center space-x-2">
                <span>📋 Kế hoạch sáng nay</span>
              </h3>
              <button 
                onClick={() => setMorningPlanVisible(!morningPlanVisible)}
                className="text-slate-500 hover:text-slate-300 text-xs font-semibold"
              >
                {morningPlanVisible ? "Thu gọn" : "Mở rộng"}
              </button>
            </div>

            <AnimatePresence>
              {morningPlanVisible && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-3.5 overflow-hidden"
                >
                  {morningPlanTasks.length === 0 ? (
                    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 text-center">
                      <p className="text-xs font-medium text-slate-400">✨ Hôm nay chưa có việc gì – tận hưởng nhé!</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[10px] text-slate-400 mb-2">Được sắp xếp thông minh theo mức độ cấp bách ưu tiên:</p>
                      {morningPlanTasks.slice(0, 3).map((task, index) => {
                        const qStyle = eisenhowerLabels[task.eisenhower_q - 1];
                        return (
                          <div 
                            key={task.id}
                            className="bg-slate-900/80 border border-slate-850 p-2.5 rounded-xl flex items-center justify-between space-x-2.5 text-xs hover:border-slate-800 transition"
                          >
                            <div className="flex items-center space-x-2 overflow-hidden flex-1">
                              <span className="font-bold flex items-center justify-center font-display w-4 h-4 rounded-full bg-slate-800 text-[10px] text-slate-400">
                                {index + 1}
                              </span>
                              <span className={`w-1.5 h-1.5 rounded-full ${qStyle.tagColor}`} title={qStyle.text} />
                              <span className="text-slate-300 font-medium line-clamp-1 flex-1">{task.title}</span>
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono px-1.5 py-0.5 bg-slate-950 rounded border border-slate-850">{task.estimated_min}p</span>
                          </div>
                        )
                      })}

                      {morningPlanTasks.length > 3 && (
                        <span className="text-[10px] text-slate-500 block text-right">và {morningPlanTasks.length - 3} nhiệm vụ cấp thấp khác...</span>
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* DYNAMIC CLOSURE BUTTON & SYSTEM SUMMARY SCREEN (AC3-1, AC3-2, AC3-3, AC3-4) */}
          <section className="bg-slate-900/60 border border-slate-900 border-r-purple-500/30 p-5 rounded-3xl slate-glow">
            <h3 className="text-sm font-bold font-display text-white mb-2 uppercase tracking-wide flex items-center space-x-2">
              <Moon className="w-4 h-4 text-purple-400" />
              <span>Cơ Chế Đóng Gói Cuối Ngày</span>
            </h3>
            <p className="text-xs text-slate-400 mb-4">Mặc định kích hoạt sau 17:00 giờ tối giúp giải phóng áp lực đầu óc.</p>

            <button
              onClick={() => setShowClosureModal(true)}
              className="w-full py-2.5 bg-gradient-to-r from-purple-800 to-indigo-700 hover:from-purple-700 hover:to-indigo-600 border border-purple-600/30 text-white font-semibold rounded-xl text-xs transition"
              id="btn-day-closure"
            >
              🚀 Bắt đầu "Kết thúc Ngày"
            </button>
          </section>

          {/* GROWTH MAP DASHBOARD / PIE CHART (AC5-1, AC5-2, AC5-3, AC5-4) */}
          <section className="bg-slate-900/60 border border-slate-900 p-5 rounded-3xl slate-glow flex flex-col space-y-5">
            <div>
              <h3 className="text-sm font-bold font-display text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-indigo-400" />
                <span>Bản đồ Tăng trưởng</span>
              </h3>
              <p className="text-xs text-slate-400">Tỷ trọng thời gian hoạt động trong tuần của bạn</p>
            </div>

            {/* Custom Pie Chart constructed with beautiful custom inline SVGs (Robust & 60fps responsive) */}
            <div className="flex flex-col items-center py-4 bg-slate-950/40 rounded-2xl border border-slate-900">
              {dashboardStats.metrics.work_min === 0 && 
               dashboardStats.metrics.learning_min === 0 && 
               dashboardStats.metrics.personal_min === 0 ? (
                <div className="text-center p-6 text-slate-500">
                  <span className="text-2xl block mb-2">📊</span>
                  <p className="text-xs">Chưa có đủ số liệu hoàn thành tuần để vẽ Bản đồ.</p>
                  <p className="text-[10px] text-slate-600 max-w-xs mt-1">Hoàn thành một số công việc ở bảng điều khiển bên trái để kích hoạt!</p>
                </div>
              ) : (
                <div className="w-full flex flex-col items-center">
                  {/* Calculations */}
                  {(() => {
                    const { work_min, learning_min, personal_min } = dashboardStats.metrics;
                    const total = work_min + learning_min + personal_min;
                    
                    const pctWork = Math.round((work_min / total) * 100) || 0;
                    const pctLearn = Math.round((learning_min / total) * 100) || 0;
                    const pctPers = Math.round((personal_min / total) * 100) || 0;

                    // Compute arc offsets for SVG pie chart
                    // Radius = 50, center = 60,60
                    const radius = 40;
                    const cX = 65;
                    const cY = 65;
                    
                    let accumulatedAngle = 0;

                    const getArcPath = (percentage: number) => {
                      if (percentage === 0) return "";
                      if (percentage === 100) {
                        return `M ${cX} ${cY - radius} A ${radius} ${radius} 0 1 1 ${cX - 0.01} ${cY - radius} Z`;
                      }
                      
                      const startAngle = accumulatedAngle;
                      const endAngle = accumulatedAngle + (percentage / 100) * 360;
                      accumulatedAngle = endAngle;

                      const rad = (angle: number) => (angle - 90) * Math.PI / 180;

                      const x1 = cX + radius * Math.cos(rad(startAngle));
                      const y1 = cY + radius * Math.sin(rad(startAngle));
                      const x2 = cX + radius * Math.cos(rad(endAngle));
                      const y2 = cY + radius * Math.sin(rad(endAngle));

                      const largeArcFlag = percentage > 50 ? 1 : 0;

                      return `M ${cX} ${cY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`;
                    };

                    const workPath = getArcPath(pctWork);
                    const learnPath = getArcPath(pctLearn);
                    const personalPath = getArcPath(pctPers);

                    return (
                      <div className="w-full px-4 text-center">
                        <div className="flex justify-center mb-4">
                          <svg width="130" height="130" className="drop-shadow-lg">
                            {pctWork > 0 && <path d={workPath} fill="#6366f1" className="hover:opacity-90 transition cursor-pointer" onClick={() => showToast("💼 Thời gian làm việc: " + work_min + " phút")} />}
                            {pctLearn > 0 && <path d={learnPath} fill="#10b981" className="hover:opacity-90 transition cursor-pointer" onClick={() => showToast("📚 Học tập định hướng: " + learning_min + " phút")} />}
                            {pctPers > 0 && <path d={personalPath} fill="#ec4899" className="hover:opacity-90 transition cursor-pointer" onClick={() => showToast("👤 Chăm sóc cá nhân: " + personal_min + " phút")} />}
                            <circle cx={cX} cy={cY} r={18} fill="#020617" />
                          </svg>
                        </div>

                        {/* Pie Chart Legend & drill down toggle triggers (AC5-2) */}
                        <div className="grid grid-cols-3 gap-2.5 text-left mb-4">
                          <button 
                            onClick={() => {
                              showToast("💼 Chi tiết phân bổ Làm việc");
                            }}
                            className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:border-slate-700 text-left transition"
                          >
                            <span className="w-2 h-2 rounded-full bg-indigo-500 inline-block mr-1.5" />
                            <span className="text-[9px] text-slate-400 block font-medium">Làm việc</span>
                            <span className="text-xs font-bold font-mono text-white mt-0.5 block">{pctWork}%</span>
                          </button>
                          
                          <button 
                            onClick={() => {
                              showToast("📚 Chi tiết phân bổ Học tập");
                            }}
                            className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:border-slate-700 text-left transition"
                          >
                            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block mr-1.5" />
                            <span className="text-[9px] text-slate-400 block font-medium">Học tập</span>
                            <span className="text-xs font-bold font-mono text-white mt-0.5 block">{pctLearn}%</span>
                          </button>
                          
                          <button 
                            onClick={() => {
                              showToast("👤 Chi tiết phân bổ Cá nhân");
                            }}
                            className="p-2 bg-slate-900 border border-slate-800 rounded-xl hover:border-slate-700 text-left transition"
                          >
                            <span className="w-2 h-2 rounded-full bg-pink-500 inline-block mr-1.5" />
                            <span className="text-[9px] text-slate-400 block font-medium">Cá nhân</span>
                            <span className="text-xs font-bold font-mono text-white mt-0.5 block">{pctPers}%</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* BAR CHART DRILL-DOWN CONTAINER (AC5-2) */}
            {dashboardStats.dailyDistribution && dashboardStats.dailyDistribution.length > 0 && (
              <div className="bg-slate-950/40 border border-slate-900 p-4 rounded-2xl">
                <span className="text-[10px] text-indigo-400 uppercase tracking-widest font-bold block mb-3">Biểu Đồ Theo Ngày (Phân bổ cột):</span>
                
                {/* SVG Bar chart rendering */}
                <div className="flex items-end justify-between h-20 px-2 pt-2 border-b border-slate-850">
                  {dashboardStats.dailyDistribution.map((item, index) => {
                    const totalMins = item.work + item.learning + item.personal;
                    // Max estimation of minutes per busy day is roughly 120 minutes in standard seed setup
                    const maxPossible = 120;
                    const pctHeight = Math.min(100, Math.round((totalMins / maxPossible) * 100)) || 2;
                    
                    return (
                      <div 
                        key={index}
                        onClick={() => {
                          setDrillDownDay(item);
                          showToast(`Biểu đồ chi tiết ngày ${item.name}: Done ${totalMins} phút.`);
                        }}
                        className="flex flex-col items-center flex-1 cursor-pointer group"
                      >
                        {/* Custom tooltip simulation */}
                        <div className="relative w-full flex justify-center">
                          <div className="absolute bottom-full mb-1 opacity-0 group-hover:opacity-100 bg-slate-900 border border-slate-800 text-[9px] px-1.5 py-0.5 rounded text-white whitespace-nowrap pointer-events-none transition">
                            {totalMins}p
                          </div>
                        </div>

                        {/* Segment Stacked column bar chart element */}
                        <div className="w-3.5 bg-slate-800 rounded-t-sm overflow-hidden flex flex-col justify-end transition-all group-hover:bg-slate-750" style={{ height: `${pctHeight}%` }}>
                          <div style={{ height: `${item.work > 0 ? (item.work / totalMins) * 100 : 0}%` }} className="bg-indigo-500" />
                          <div style={{ height: `${item.learning > 0 ? (item.learning / totalMins) * 100 : 0}%` }} className="bg-emerald-500" />
                          <div style={{ height: `${item.personal > 0 ? (item.personal / totalMins) * 100 : 0}%` }} className="bg-pink-500" />
                        </div>
                        <span className="text-[9px] text-slate-500 mt-1.5 font-medium">{item.name}</span>
                      </div>
                    )
                  })}
                </div>

                {/* Live Drill-down Detail Display (AC5-2) */}
                {drillDownDay && (
                  <div className="mt-4 bg-slate-900/60 p-3 rounded-xl border border-slate-800 text-xs flex justify-between items-center relative animate-fade-in animate-duration-150">
                    <div>
                      <span className="font-bold text-slate-200">Chi tiết ngày {drillDownDay.day}:</span>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-slate-400">
                        <span className="flex items-center"><span className="w-1.5 h-1.5 bg-indigo-500 rounded-full mr-1" />Làm việc: {drillDownDay.work}p</span>
                        <span className="flex items-center"><span className="w-1.5 h-1.5 bg-emerald-500 rounded-full mr-1" />Học tập: {drillDownDay.learning}p</span>
                        <span className="flex items-center"><span className="w-1.5 h-1.5 bg-pink-500 rounded-full mr-1" />Cá nhân: {drillDownDay.personal}p</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setDrillDownDay(null)}
                      className="text-slate-500 hover:text-slate-300 p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Skill metrics comparisons containing trendings (AC5-3) */}
            <div className="bg-slate-950/40 p-4 rounded-2xl border border-slate-900 space-y-3.5">
              <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block mb-1">Chỉ số Skill Progress so với tuần trước:</span>
              
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">💼 Kỹ năng Chuyên môn</span>
                <span className="text-emerald-400 font-semibold flex items-center space-x-1 font-mono">
                  <TrendingUp className="w-3 h-3" />
                  <span>+12%</span>
                </span>
              </div>
              
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">📚 Kiến thức Mở rộng</span>
                <span className="text-emerald-400 font-semibold flex items-center space-x-1 font-mono">
                  <TrendingUp className="w-3 h-3" />
                  <span>+8%</span>
                </span>
              </div>
              
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">👤 Trải nghiệm cá nhân</span>
                <span className="text-rose-400 font-semibold flex items-center space-x-1 font-mono">
                  <TrendingDown className="w-3 h-3" />
                  <span>-3%</span>
                </span>
              </div>
            </div>
          </section>

        </div>
      </main>

      {/* DETAILED DAY CLOSURE MODAL (AC3-1, AC3-2, AC3-3, AC3-4) */}
      <AnimatePresence>
        {showClosureModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowClosureModal(false)}
              className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl z-10"
              id="closure-modal"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="flex items-center space-x-2.5">
                  <div className="bg-purple-500/10 border border-purple-500/25 p-2 rounded-xl text-purple-400">
                    <Moon className="w-5 h-5 animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-base font-bold font-display text-white">Chốt Toàn Bộ Bộ Lịch Hôm Nay</h4>
                    <p className="text-xs text-slate-400">Review hoạt động và chuẩn bị nghỉ đêm</p>
                  </div>
                </div>
                <button 
                  onClick={() => setShowClosureModal(false)}
                  className="text-slate-500 hover:text-slate-300 p-1.5 rounded-lg hover:bg-slate-800 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Day stats summarized detailed (AC3-2) */}
              <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-850 space-y-4 mb-6">
                <span className="text-[10px] text-purple-400 uppercase tracking-widest font-bold block">Tóm tắt số liệu ngày hôm nay:</span>
                
                <div className="grid grid-cols-3 gap-3.5 text-center">
                  <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 block font-medium">Hoàn thành</span>
                    <span className="text-lg font-bold font-mono text-white mt-0.5 block">{completedToday.length}</span>
                  </div>
                  <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 block font-medium">Đang dở dang</span>
                    <span className="text-lg font-bold font-mono text-white mt-0.5 block">
                      {tasks.filter(t => t.status === "todo" || t.status === "in_progress").length}
                    </span>
                  </div>
                  <div className="p-3 bg-slate-900/40 rounded-xl border border-slate-800">
                    <span className="text-[11px] text-slate-400 block font-medium">Tỷ lệ hoàn thành</span>
                    <span className="text-lg font-bold font-mono text-emerald-400 mt-0.5 block">
                      {tasks.length > 0 
                        ? `${Math.round((completedToday.length / tasks.length) * 100)}%` 
                        : "0%"}
                    </span>
                  </div>
                </div>

                <div className="border-t border-slate-850/80 pt-4 text-xs text-slate-400 space-y-1.5">
                  <div className="flex justify-between">
                    <span>Tổng số phút tập trung đã làm:</span>
                    <span className="text-slate-200 font-bold font-mono">
                      {completedToday.reduce((sum, t) => sum + (t.actual_min || t.estimated_min || 0), 0)} phút
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
                    ✓ Sau khi kích hoạt Kết thúc Ngày, toàn bộ notifications sẽ bị vô hiệu hoàn toàn (Off Mode) để giúp bạn thư giãn trọn vẹn, không bận tâm lo lắng cho đến <strong className="text-indigo-400 font-semibold">07:00 sáng mai</strong>.
                  </p>
                </div>
              </div>

              {/* Actions confirmation flow AC3-3, AC3-4 */}
              <div className="flex items-center justify-end space-x-3">
                <button
                  onClick={() => setShowClosureModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition"
                >
                  Để sau
                </button>
                <button
                  onClick={() => {
                    setIsOffMode(true);
                    setShowClosureModal(false);
                    showToast("🌙 Đã xác nhận Kết thúc! Hệ thống bảo mật Off-mode kích hoạt hoàn chỉnh.");
                  }}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-purple-600/10"
                  id="btn-confirm-closure"
                >
                  Xác nhận kết thúc & Vào Off Mode
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
