'use client';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { SEMESTERS } from '../utils/academicTerms';
import {
  GraduationCap,
  LayoutDashboard,
  FileText,
  Users,
  Calendar,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  Briefcase,
  User,
  Bell,
  ChevronLeft,
  ChevronRight,
  CheckSquare
} from 'lucide-react';

export type NavTab =
  | 'student_dashboard'
  | 'student_requests'
  | 'student_leaves'
  | 'student_internships'
  | 'student_rep_dashboard'
  | 'student_profile'
  | 'advisor_dashboard'
  | 'advisor_students'
  | 'advisor_deadlines'
  | 'advisor_requests'
  | 'advisor_leaves'
  | 'advisor_proofs'
  | 'advisor_internships'
  | 'advisor_profile';

interface SidebarLayoutProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  children: React.ReactNode;
}

export const SidebarLayout: React.FC<SidebarLayoutProps> = ({
  activeTab,
  setActiveTab,
  children
}) => {
  const {
    role,
    logout,
    academicYear,
    semester,
    setSemester,
    activeTermRange,
    currentStudent,
    currentAdvisor,
    students,
    odRequests,
    leaveApplications,
    internships,
    deadlines
  } = useApp();

  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isAdvisor = role === 'ADVISOR';
  const isTutor = currentAdvisor?.title === 'tutor';

  // Role-specific theme tokens (Student = Violet/Indigo, Advisor = Teal/Emerald)
  const theme = isAdvisor
    ? {
        sidebarBg: 'bg-[#FAF6F2]',
        sidebarBorder: 'border-[#E8D8C8]',
        brandBg: 'bg-[#78350F]',
        brandSubtitle: 'text-[#92400E]',
        activePill:
          'bg-gradient-to-r from-[#92400E] to-[#78350F] text-white shadow-md shadow-amber-800/20 font-semibold',
        inactiveItem:
          'text-slate-600 hover:bg-[#EFE3D5] hover:text-[#78350F]',
        inactiveIcon: 'text-slate-500',
        badgeActive: 'bg-white/20 text-white',
        badgeInactive: 'bg-[#F3EAE1] text-[#78350F]',
        avatarBg: 'bg-[#92400E]',
        modePillBg: 'bg-[#F3EAE1] border-[#E8D8C8]',
        modePillActive: 'bg-[#92400E] text-white shadow-sm',
        bellDot: 'bg-rose-500'
      }
    : {
        sidebarBg: 'bg-[#EFF6FF]',
        sidebarBorder: 'border-[#DBEAFE]',
        brandBg: 'bg-[#18181B]',
        brandSubtitle: 'text-[#2563EB]',
        activePill:
          'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-md shadow-blue-500/25 font-semibold',
        inactiveItem:
          'text-slate-600 hover:bg-[#E0ECFF] hover:text-[#1E3A8A]',
        inactiveIcon: 'text-slate-500',
        badgeActive: 'bg-white/20 text-white',
        badgeInactive: 'bg-[#E8E4FC] text-[#1D4ED8]',
        avatarBg: 'bg-[#2563EB]',
        modePillBg: 'bg-[#E0ECFF] border-[#DDD8FB]',
        modePillActive: 'bg-[#2563EB] text-white shadow-sm',
        bellDot: 'bg-rose-500'
      };

  // Check if a student belongs to the tutor's cohort/batch
  const isBatchStudent = (studentId: string, studentRoll?: string) => {
    if (!currentAdvisor) return false;
    if (
      studentId &&
      students.some(
        (s) =>
          s.id === studentId &&
          (s.tutor_id === currentAdvisor.id || s.advisor_id === currentAdvisor.id)
      )
    ) {
      return true;
    }
    const s = students.find((st) => st.id === studentId);
    const roll = (studentRoll || s?.roll_no || '').trim().toUpperCase();
    if (roll && currentAdvisor.email) {
      if (
        currentAdvisor.email.includes('kirubakaran') &&
        /^24CS0(7[1-9]|8[0-9]|9[0-4])$/.test(roll)
      ) {
        return true;
      }
      if (
        currentAdvisor.email.includes('geetha') &&
        (/^24CS0(9[5-9])$/.test(roll) || /^24CS1(0[1-9]|1[0-9]|20)$/.test(roll))
      ) {
        return true;
      }
    }
    return false;
  };

  // Pending counts for badges
  const pendingODCount = (odRequests || []).filter(
    (od) => od.advisor_status === 'PENDING'
  ).length;

  const pendingLeaveCount = (leaveApplications || []).filter((l) => {
    if (l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED') return false;
    if (l.tutor_id === currentAdvisor.id && l.tutor_status === 'PENDING') return true;
    if (isBatchStudent(l.student_id, l.student_roll) && l.tutor_status === 'PENDING') return true;
    if (l.advisor_id === currentAdvisor.id && l.advisor_status === 'PENDING') return true;
    return false;
  }).length;

  const isCohortInternship = (internship: any) => {
    if (!currentAdvisor) return false;
    if (
      internship.student_advisor_id === currentAdvisor.id ||
      internship.student_tutor_id === currentAdvisor.id
    ) {
      return true;
    }
    if (isBatchStudent(internship.student_id, internship.student_roll)) return true;
    if (
      students.some(
        (s) =>
          s.id === internship.student_id &&
          (s.advisor_id === currentAdvisor.id || s.tutor_id === currentAdvisor.id)
      )
    ) {
      return true;
    }
    return false;
  };

  // Student notification count (pending ODs + upcoming deadlines)
  const studentPendingODs = (odRequests || []).filter(
    (od) =>
      (od.student_id === currentStudent?.id ||
        od.team_members?.some((m) => m.student_id === currentStudent?.id)) &&
      od.advisor_status === 'PENDING'
  ).length;

  const upcomingDeadlinesCount = (deadlines || []).filter((d) => {
    if (d.advisor_id !== currentStudent?.advisor_id) return false;
    const due = new Date(d.due_date);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    return due >= now;
  }).length;

  const notificationCount = isAdvisor
    ? pendingODCount + pendingLeaveCount
    : studentPendingODs + upcomingDeadlinesCount;

  const cohortInternships = (internships || []).filter(isCohortInternship);
  const activeInternshipsCount = cohortInternships.filter(
    (i) => (i.advisor_status || 'PENDING') === 'PENDING'
  ).length;


  const handleNavClick = (tab: NavTab) => {
    setActiveTab(tab);
    setMobileSidebarOpen(false);
  };

  const displayName = isAdvisor
    ? currentAdvisor?.name || 'Advisor'
    : currentStudent?.name || 'Student';
  const firstName = displayName.split(' ')[0];
  const displaySub = isAdvisor
    ? currentAdvisor?.email || `${currentAdvisor?.department || ''} Faculty`
    : currentStudent?.email || currentStudent?.roll_no || '';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  return (
    <div className="flex min-h-screen lg:h-screen lg:overflow-hidden bg-[#FFFFFF] text-slate-900 font-sans">
      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation (FinSet-inspired soft tinted rail) */}
      <aside
        className={`fixed lg:relative top-0 left-0 z-50 h-screen ${theme.sidebarBg} border-r ${theme.sidebarBorder} flex flex-col transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? 'lg:w-20' : 'w-64'
        } ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Collapse Toggle Button on Right Border (Desktop) */}
        <button
          onClick={() => setSidebarCollapsed((prev) => !prev)}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex absolute -right-3.5 top-16 w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm items-center justify-center text-slate-500 hover:text-slate-900 transition-colors cursor-pointer z-50"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-3.5 h-3.5" />
          ) : (
            <ChevronLeft className="w-3.5 h-3.5" />
          )}
        </button>

        {/* Brand Header */}
        <div
          className={`px-5 pt-6 pb-5 flex items-center ${
            sidebarCollapsed ? 'lg:justify-center lg:px-2' : 'justify-between'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-10 h-10 ${theme.brandBg} rounded-2xl flex items-center justify-center text-white shadow-sm shrink-0`}
            >
              <GraduationCap className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
                  Stud360
                </h1>
                <p
                  className={`text-[10px] ${theme.brandSubtitle} font-bold uppercase tracking-wider mt-1`}
                >
                  {isAdvisor
                    ? isTutor
                      ? 'Tutor Portal'
                      : 'Advisor Portal'
                    : 'Student Portal'}
                </p>
              </div>
            )}
          </div>
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sidebar Navigation Items */}
        <div className="flex-1 overflow-y-auto px-3.5 py-2 space-y-1.5">
          {role === 'STUDENT' && (
            <>
              <button
                id="nav-student-dashboard"
                onClick={() => handleNavClick('student_dashboard')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'student_dashboard'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <LayoutDashboard
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'student_dashboard' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && <span>Dashboard</span>}
              </button>

              <button
                id="nav-student-requests"
                onClick={() => handleNavClick('student_requests')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'student_requests'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <FileText
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'student_requests' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && <span>My OD Requests</span>}
              </button>

              <button
                id="nav-student-leaves"
                onClick={() => handleNavClick('student_leaves')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'student_leaves'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <Calendar
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'student_leaves' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && <span>My Leaves</span>}
              </button>

              <button
                id="nav-student-internships"
                onClick={() => handleNavClick('student_internships')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'student_internships'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <Briefcase
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'student_internships' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && <span>My Internships</span>}
              </button>

              {currentStudent?.is_representative && (
                <button
                  id="nav-student-rep-dashboard"
                  onClick={() => handleNavClick('student_rep_dashboard')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                    sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                  } ${
                    activeTab === 'student_rep_dashboard'
                      ? theme.activePill
                      : theme.inactiveItem
                  }`}
                >
                  <Users
                    className={`w-[18px] h-[18px] shrink-0 ${
                      activeTab === 'student_rep_dashboard'
                        ? 'text-white'
                        : theme.inactiveIcon
                    }`}
                  />
                  {!sidebarCollapsed && <span>Class Dashboard</span>}
                </button>
              )}

              <button
                id="nav-student-profile"
                onClick={() => handleNavClick('student_profile')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'student_profile'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <User
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'student_profile' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && <span>Profile Settings</span>}
              </button>
            </>
          )}

          {role === 'ADVISOR' && (
            <>
              <button
                id="nav-advisor-dashboard"
                onClick={() => handleNavClick('advisor_dashboard')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'advisor_dashboard'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <LayoutDashboard
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'advisor_dashboard' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && (
                  <span>{isTutor ? 'Tutor Dashboard' : 'Advisor Dashboard'}</span>
                )}
              </button>

              <button
                id="nav-advisor-students"
                onClick={() => handleNavClick('advisor_students')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'advisor_students'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <Users
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'advisor_students' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && <span>My Students Cohort</span>}
              </button>

              <button
                id="nav-advisor-requests"
                onClick={() => handleNavClick('advisor_requests')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'advisor_requests'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText
                    className={`w-[18px] h-[18px] shrink-0 ${
                      activeTab === 'advisor_requests' ? 'text-white' : theme.inactiveIcon
                    }`}
                  />
                  {!sidebarCollapsed && <span className="truncate">OD Applications</span>}
                </div>
                {!sidebarCollapsed && pendingODCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeTab === 'advisor_requests'
                        ? theme.badgeActive
                        : theme.badgeInactive
                    }`}
                  >
                    {pendingODCount}
                  </span>
                )}
              </button>

              <button
                id="nav-advisor-leaves"
                onClick={() => handleNavClick('advisor_leaves')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'advisor_leaves'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Calendar
                    className={`w-[18px] h-[18px] shrink-0 ${
                      activeTab === 'advisor_leaves' ? 'text-white' : theme.inactiveIcon
                    }`}
                  />
                  {!sidebarCollapsed && <span className="truncate">Leave Applications</span>}
                </div>
                {!sidebarCollapsed && pendingLeaveCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeTab === 'advisor_leaves'
                        ? theme.badgeActive
                        : theme.badgeInactive
                    }`}
                  >
                    {pendingLeaveCount}
                  </span>
                )}
              </button>

              <button
                id="nav-advisor-proofs"
                onClick={() => handleNavClick('advisor_proofs')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'advisor_proofs'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <CheckSquare
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'advisor_proofs' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && <span>Proof Submissions</span>}
              </button>

              <button
                id="nav-advisor-internships"
                onClick={() => handleNavClick('advisor_internships')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'advisor_internships'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Briefcase
                    className={`w-[18px] h-[18px] shrink-0 ${
                      activeTab === 'advisor_internships' ? 'text-white' : theme.inactiveIcon
                    }`}
                  />
                  {!sidebarCollapsed && <span className="truncate">Student Internships</span>}
                </div>
                {!sidebarCollapsed && activeInternshipsCount > 0 && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      activeTab === 'advisor_internships'
                        ? theme.badgeActive
                        : theme.badgeInactive
                    }`}
                  >
                    {activeInternshipsCount}
                  </span>
                )}
              </button>

              <button
                id="nav-advisor-deadlines"
                onClick={() => handleNavClick('advisor_deadlines')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'advisor_deadlines'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <Calendar
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'advisor_deadlines' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && <span>Manage Deadlines</span>}
              </button>

              <button
                id="nav-advisor-profile"
                onClick={() => handleNavClick('advisor_profile')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-[13px] transition-all cursor-pointer ${
                  sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
                } ${
                  activeTab === 'advisor_profile'
                    ? theme.activePill
                    : theme.inactiveItem
                }`}
              >
                <User
                  className={`w-[18px] h-[18px] shrink-0 ${
                    activeTab === 'advisor_profile' ? 'text-white' : theme.inactiveIcon
                  }`}
                />
                {!sidebarCollapsed && <span>Profile Settings</span>}
              </button>
            </>
          )}
        </div>

        {/* Bottom Utility Links & Portal Pill (FinSet-inspired) */}
        <div className="p-4 space-y-3">
          <div className="space-y-1">
            <button
              id="btn-sidebar-signout"
              onClick={logout}
              className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-full text-[13px] font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50/80 transition-all cursor-pointer ${
                sidebarCollapsed ? 'lg:justify-center lg:px-0' : ''
              }`}
            >
              <LogOut className="w-[18px] h-[18px] shrink-0" />
              {!sidebarCollapsed && <span>Log out</span>}
            </button>
          </div>

          {!sidebarCollapsed && (
            <div
              className={`inline-flex items-center gap-1.5 p-1 rounded-full border ${theme.modePillBg}`}
            >
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 ${theme.modePillActive}`}
              >
                {isAdvisor ? (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {isTutor ? 'Tutor' : 'Advisor'}
                  </>
                ) : (
                  <>
                    <GraduationCap className="w-3.5 h-3.5" />
                    Student
                  </>
                )}
              </span>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                aria-label="Select semester"
                className="px-2 py-1 text-[11px] font-semibold text-slate-600 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="ALL">All Semesters</option>
                {SEMESTERS.map((sem) => (
                  <option key={sem} value={sem}>
                    {sem}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#FFFFFF] lg:h-screen lg:overflow-y-auto">
        {/* Top Bar Header (FinSet clean greeting + circular action icons + profile pill) */}
        <header className="px-4 sm:px-8 pt-5 pb-3 bg-[#FFFFFF] flex items-center justify-between gap-4 sticky top-0 z-30 border-b border-slate-100/80">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-full border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 truncate">
                Welcome back, {firstName}!
              </h2>
              <p className="text-xs text-slate-400 font-medium truncate">
                {isAdvisor
                  ? `Manage your ${isTutor ? 'batch' : 'cohort'} approvals • AY ${academicYear} • ${
                      semester === 'ALL' ? 'All Semesters' : `${semester} (${activeTermRange.label})`
                    }`
                  : `Track your OD requests, leaves & internships • AY ${academicYear} • ${
                      semester === 'ALL' ? 'All Semesters' : `${semester} (${activeTermRange.label})`
                    }`}
              </p>
            </div>
          </div>

          {/* Right Header Actions: Notification Bell + User Profile Pill */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => {
                if (isAdvisor) {
                  if (isTutor) {
                    handleNavClick(
                      pendingLeaveCount > 0 || pendingODCount === 0
                        ? 'advisor_leaves'
                        : 'advisor_requests'
                    );
                  } else {
                    handleNavClick(
                      pendingODCount > 0 || pendingLeaveCount === 0
                        ? 'advisor_requests'
                        : 'advisor_leaves'
                    );
                  }
                } else {
                  handleNavClick(
                    studentPendingODs === 0 && upcomingDeadlinesCount > 0
                      ? 'student_dashboard'
                      : 'student_requests'
                  );
                }
              }}
              title={
                isAdvisor
                  ? `${notificationCount} pending approvals`
                  : `${notificationCount} active items`
              }
              className="relative w-10 h-10 rounded-full border border-slate-200/90 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {notificationCount > 0 && (
                <span
                  className={`absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full ${theme.bellDot} text-white text-[10px] font-bold flex items-center justify-center`}
                >
                  {notificationCount > 9 ? '9+' : notificationCount}
                </span>
              )}
            </button>

            {/* User Profile Pill */}
            <button
              onClick={() =>
                handleNavClick(isAdvisor ? 'advisor_profile' : 'student_profile')
              }
              className="hidden sm:flex items-center gap-2.5 pl-1.5 pr-4 py-1 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 transition-colors cursor-pointer text-left"
            >
              <div
                className={`w-8 h-8 rounded-full ${theme.avatarBg} text-white flex items-center justify-center font-bold text-xs shrink-0`}
              >
                {initials || 'U'}
              </div>
              <div className="min-w-0 max-w-[160px]">
                <p className="text-xs font-bold text-slate-900 truncate leading-tight">
                  {displayName}
                </p>
                <p className="text-[10px] text-slate-400 font-medium truncate">
                  {displaySub}
                </p>
              </div>
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
