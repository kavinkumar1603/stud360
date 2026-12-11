'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ACADEMIC_YEARS, SEMESTERS } from '../../utils/academicTerms';
import {
  Clock,
  FileText,
  Briefcase,
  User,
  Users,
  Calendar,
  ArrowUpRight,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import { format } from 'date-fns';
import { ODRequest, LeaveApplication, Internship } from '@/types';
import { formatDateRange } from '../../utils/validation';
import { ActivityBarChart, BreakdownDonutChart } from '../DashboardCharts';

interface AdvisorDashboardViewProps {
  onSelectODRequest: (od: ODRequest) => void;
  onSelectLeaveRequest?: (l: LeaveApplication) => void;
  onSelectInternship?: (internship: Internship) => void;
  onNavigateTab: (
    tab: 'requests' | 'all_requests' | 'students' | 'leaves' | 'all_leaves' | 'internships'
  ) => void;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const AdvisorDashboardView: React.FC<AdvisorDashboardViewProps> = ({
  onSelectODRequest,
  onSelectLeaveRequest,
  onSelectInternship,
  onNavigateTab
}) => {
  const {
    currentAdvisor,
    students,
    advisors,
    scopedODRequests,
    scopedLeaveApplications,
    scopedInternships,
    academicYear,
    setAcademicYear,
    semester,
    setSemester,
    activeTermRange
  } = useApp();

  const isTutor = currentAdvisor?.title === 'tutor';
  const [tableFilter, setTableFilter] = useState<'PENDING' | 'OD' | 'LEAVES' | 'INTERNSHIPS'>(
    'PENDING'
  );
  const [chartWindow, setChartWindow] = useState<'6M' | 'ALL'>('6M');

  const myStudentIds = students
    .filter((s) => s.advisor_id === currentAdvisor?.id || s.tutor_id === currentAdvisor?.id)
    .map((s) => s.id);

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

  const getTutorName = (req: LeaveApplication) => {
    if (req.tutor_name) return req.tutor_name;
    if (req.tutor_id) {
      const tut = advisors.find((a) => a.id === req.tutor_id);
      if (tut) return tut.name;
    }
    const student = students.find((s) => s.id === req.student_id);
    if (student?.tutor_id) {
      const tut = advisors.find((a) => a.id === student.tutor_id);
      if (tut) return tut.name;
    }
    const roll = (req.student_roll || student?.roll_no || '').trim().toUpperCase();
    if (roll) {
      if (/^24CS0(7[1-9]|8[0-9]|9[0-4])$/.test(roll)) {
        const tut = advisors?.find(
          (a) => a.name.toLowerCase().includes('kirubakaran') || a.email.includes('kirubakaran')
        );
        return tut ? tut.name : 'Kirubakaran K';
      }
      if (/^24CS0(9[5-9])|24CS1(0[1-9]|1[0-9]|20)$/.test(roll)) {
        const tut = advisors?.find(
          (a) => a.name.toLowerCase().includes('geetha') || a.email.includes('geetha')
        );
        return tut ? tut.name : 'Geetha N';
      }
    }
    return null;
  };

  // OD metrics (scoped to active AY & Semester)
  const cohortODs = scopedODRequests || [];
  const pendingODs = cohortODs.filter((od) => od.advisor_status === 'PENDING');
  const approvedODs = cohortODs.filter((od) => od.advisor_status === 'APPROVED');

  // Leave metrics (scoped to active AY & Semester)
  const cohortLeaves = (scopedLeaveApplications || []).filter(
    (l) =>
      l.advisor_id === currentAdvisor?.id ||
      l.tutor_id === currentAdvisor?.id ||
      myStudentIds.includes(l.student_id)
  );
  const pendingLeaves = cohortLeaves.filter((l) => {
    if (l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED') return false;
    return isTutor ? l.tutor_status === 'PENDING' : l.advisor_status === 'PENDING';
  });
  const approvedLeaves = cohortLeaves.filter(
    (l) => l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED'
  );

  // Internship metrics
  const isCohortInternship = (internship: Internship) => {
    if (!currentAdvisor) return true;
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
  const cohortInternships = (scopedInternships || []).filter(isCohortInternship);
  const ongoingInternships = cohortInternships.filter((i) => i.status === 'Ongoing');
  const completedInternships = cohortInternships.filter((i) => i.status === 'Completed');

  const odApprovalRate =
    cohortODs.length > 0 ? Math.round((approvedODs.length / cohortODs.length) * 100) : 0;
  const leaveClearanceRate =
    cohortLeaves.length > 0 ? Math.round((approvedLeaves.length / cohortLeaves.length) * 100) : 0;
  const internshipCompletionRate =
    cohortInternships.length > 0
      ? Math.round((completedInternships.length / cohortInternships.length) * 100)
      : 0;

  // Monthly Cohort Flow Chart Data
  const monthlyChartData = useMemo(() => {
    const map = new Map<number, { month: string; primary: number; secondary: number }>();
    const currentMonth = new Date().getMonth();
    const count = chartWindow === '6M' ? 6 : 12;

    for (let i = count - 1; i >= 0; i--) {
      const mIdx = (currentMonth - i + 12) % 12;
      map.set(mIdx, { month: MONTHS[mIdx], primary: 0, secondary: 0 });
    }

    cohortODs.forEach((od) => {
      const d = new Date(od.from_date || od.created_at);
      if (!isNaN(d.getTime())) {
        const entry = map.get(d.getMonth());
        if (entry) entry.primary += 1;
      }
    });

    cohortLeaves.forEach((l) => {
      const d = new Date(l.from_date || l.on_date || l.created_at);
      if (!isNaN(d.getTime())) {
        const entry = map.get(d.getMonth());
        if (entry) entry.secondary += 1;
      }
    });

    return Array.from(map.values());
  }, [cohortODs, cohortLeaves, chartWindow]);

  // Donut Chart Data
  const breakdownData = useMemo(() => {
    const items = [
      { name: 'Approved ODs', value: approvedODs.length, color: '#92400E' },
      { name: 'Pending Queue', value: pendingODs.length + pendingLeaves.length, color: '#F59E0B' },
      { name: 'Leaves', value: cohortLeaves.length, color: '#D6B89C' },
      { name: 'Internships', value: cohortInternships.length, color: '#0F172A' }
    ];
    const hasAny = items.some((i) => i.value > 0);
    return hasAny
      ? items.filter((i) => i.value > 0)
      : [{ name: 'No Records', value: 1, color: '#F3EAE1' }];
  }, [
    approvedODs.length,
    pendingODs.length,
    pendingLeaves.length,
    cohortLeaves.length,
    cohortInternships.length
  ]);

  const totalCohortItems =
    cohortODs.length + cohortLeaves.length + cohortInternships.length;

  const primaryPendingCount = isTutor ? pendingLeaves.length : pendingODs.length;

  return (
    <div className="space-y-6 pb-12">
      {/* Sub-header Toolbar (FinSet style in Teal) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-200/90 bg-white text-xs font-semibold text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-[#92400E] shrink-0" />
            <select
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              aria-label="Academic Year"
              className="bg-transparent font-semibold text-slate-800 focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Years</option>
              {ACADEMIC_YEARS.map((ay) => (
                <option key={ay} value={ay}>
                  AY {ay}
                </option>
              ))}
            </select>
            <span className="text-slate-300">•</span>
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
              aria-label="Semester"
              className="bg-transparent font-semibold text-[#78350F] focus:outline-none cursor-pointer"
            >
              <option value="ALL">All Semesters</option>
              {SEMESTERS.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
            {semester !== 'ALL' && (
              <span className="hidden md:inline text-[11px] text-slate-400 font-medium pl-1 border-l border-slate-200">
                {activeTermRange.label}
              </span>
            )}
          </div>
          <div className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#FAF6F2] text-xs font-semibold text-[#78350F]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{isTutor ? 'Tutor Cohort View' : 'Advisor Cohort View'}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => onNavigateTab('students')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#92400E]" />
            <span>My Students ({myStudentIds.length})</span>
          </button>
          <button
            onClick={() => onNavigateTab(isTutor ? 'leaves' : 'requests')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#92400E] to-[#78350F] hover:opacity-95 text-white text-xs font-semibold shadow-md shadow-amber-800/20 transition-all cursor-pointer"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Review Pending ({primaryPendingCount})</span>
          </button>
        </div>
      </div>

      {/* Row 1: 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Pending Approvals */}
        <div
          onClick={() => onNavigateTab(isTutor ? 'leaves' : 'requests')}
          className="bg-white border border-[#E8D8C8] rounded-3xl p-5 hover:border-[#E8D8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700">
              Pending {isTutor ? 'Leaves' : 'Approvals'}
            </span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-[#FAF6F2] group-hover:text-[#92400E] group-hover:border-[#E8D8C8] transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {primaryPendingCount}
            </span>
            <span className="text-lg font-bold text-slate-300">.queue</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                primaryPendingCount > 0
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {primaryPendingCount > 0 ? 'Action required' : 'All cleared'}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">cohort queue</span>
          </div>
        </div>

        {/* Card 2: OD Applications */}
        <div
          onClick={() => onNavigateTab('all_requests')}
          className="bg-white border border-[#E8D8C8] rounded-3xl p-5 hover:border-[#E8D8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700">OD Applications</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-[#FAF6F2] group-hover:text-[#92400E] group-hover:border-[#E8D8C8] transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {cohortODs.length}
            </span>
            <span className="text-lg font-bold text-slate-300">.total</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-bold">
              ↑ {odApprovalRate}%
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              {approvedODs.length} approved
            </span>
          </div>
        </div>

        {/* Card 3: Leave Applications */}
        <div
          onClick={() => onNavigateTab('all_leaves')}
          className="bg-white border border-[#E8D8C8] rounded-3xl p-5 hover:border-[#E8D8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700">Leave Applications</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-[#FAF6F2] group-hover:text-[#92400E] group-hover:border-[#E8D8C8] transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {cohortLeaves.length}
            </span>
            <span className="text-lg font-bold text-slate-300">.reqs</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FAF6F2] text-[#78350F] text-[11px] font-bold">
              {approvedLeaves.length} cleared
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              {pendingLeaves.length} pending
            </span>
          </div>
        </div>

        {/* Card 4: Student Internships */}
        <div
          onClick={() => onNavigateTab('internships')}
          className="bg-white border border-[#E8D8C8] rounded-3xl p-5 hover:border-[#E8D8C8] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700">Internships</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-[#FAF6F2] group-hover:text-[#92400E] group-hover:border-[#E8D8C8] transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {cohortInternships.length}
            </span>
            <span className="text-lg font-bold text-slate-300">.log</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-[#92400E] text-[11px] font-bold">
              {ongoingInternships.length} ongoing
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              {completedInternships.length} completed
            </span>
          </div>
        </div>
      </div>

      {/* Row 2: Asymmetric Charts (Cohort Request Flow + Breakdown Donut) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: Cohort Request Flow */}
        <div className="lg:col-span-8 bg-white border border-[#E8D8C8] rounded-3xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-5">
              <h3 className="text-base font-bold text-slate-900">Cohort request flow</h3>
              <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#92400E]" />
                  OD Requests
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D6B89C]" />
                  Leaves
                </span>
              </div>
            </div>

            <button
              onClick={() => setChartWindow((prev) => (prev === '6M' ? 'ALL' : '6M'))}
              className="px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {chartWindow === '6M' ? 'Last 6 months' : 'Full year'}
            </button>
          </div>

          <ActivityBarChart
            data={monthlyChartData}
            primaryColor="#92400E"
            secondaryColor="#D6B89C"
            primaryLabel="OD"
            secondaryLabel="Leave"
            tooltipBgBorder="border-[#E8D8C8]"
          />
        </div>

        {/* Right 4 cols: Cohort Breakdown Donut */}
        <div className="lg:col-span-4 bg-white border border-[#E8D8C8] rounded-3xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base font-bold text-slate-900">Cohort overview</h3>
            <button
              onClick={() => onNavigateTab('all_requests')}
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-[#FAF6F2] hover:text-[#92400E] transition-colors cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 my-auto">
            <div className="space-y-2.5 min-w-0">
              {breakdownData.map((entry) => (
                <div key={entry.name} className="flex items-center gap-2 text-xs">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="text-slate-600 font-medium truncate">{entry.name}</span>
                </div>
              ))}
            </div>

            <BreakdownDonutChart
              segments={breakdownData}
              totalLabel="Total records"
              totalValue={totalCohortItems}
            />
          </div>
        </div>
      </div>

      {/* Row 3: Recent Cohort Activity Table + Cohort Clearance Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: Recent Cohort Activity Table */}
        <div className="lg:col-span-8 bg-white border border-[#E8D8C8] rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-bold text-slate-900">Recent cohort activity</h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-0.5 rounded-full border border-slate-200 bg-white text-[11px] font-semibold">
                {(['PENDING', 'OD', 'LEAVES', 'INTERNSHIPS'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setTableFilter(tab)}
                    className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                      tableFilter === tab
                        ? 'bg-[#FAF6F2] text-[#78350F] font-bold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab === 'PENDING'
                      ? 'Pending'
                      : tab === 'OD'
                      ? 'OD'
                      : tab === 'LEAVES'
                      ? 'Leaves'
                      : 'Internships'}
                  </button>
                ))}
              </div>
              <button
                onClick={() =>
                  onNavigateTab(
                    tableFilter === 'INTERNSHIPS'
                      ? 'internships'
                      : tableFilter === 'LEAVES'
                      ? 'all_leaves'
                      : tableFilter === 'OD'
                      ? 'all_requests'
                      : isTutor
                      ? 'leaves'
                      : 'requests'
                  )
                }
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span>See all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Table Content */}
          {tableFilter === 'INTERNSHIPS' ? (
            cohortInternships.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400 font-medium">
                No student internships logged yet for your cohort.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF6F2] text-[10px] font-bold uppercase tracking-wider text-[#78350F]">
                      <th className="py-2.5 px-4 rounded-l-xl">Student</th>
                      <th className="py-2.5 px-3">Role & Org</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-4 rounded-r-xl text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {cohortInternships.slice(0, 5).map((item) => {
                      const student = students.find((s) => s.id === item.student_id);
                      const studentName = item.student_name || student?.name || 'Unknown';
                      return (
                        <tr
                          key={item.id}
                          onClick={() =>
                            onSelectInternship
                              ? onSelectInternship(item)
                              : onNavigateTab('internships')
                          }
                          className="hover:bg-[#FDFBF9] transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                            {studentName}
                          </td>
                          <td className="py-3.5 px-3 text-slate-600 max-w-[220px] truncate">
                            {item.title} • {item.organization}
                          </td>
                          <td className="py-3.5 px-3 text-slate-500 font-medium">
                            {item.internship_type}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                item.status === 'Completed'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-[#FAF6F2] text-[#78350F]'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : (() => {
              const list =
                tableFilter === 'PENDING'
                  ? isTutor
                    ? pendingLeaves
                    : pendingODs
                  : tableFilter === 'LEAVES'
                  ? cohortLeaves
                  : cohortODs;

              if (list.length === 0) {
                return (
                  <div className="py-10 text-center text-xs text-slate-400 font-medium">
                    No matching applications found for your cohort.
                  </div>
                );
              }

              return (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF6F2] text-[10px] font-bold uppercase tracking-wider text-[#78350F]">
                        <th className="py-2.5 px-4 rounded-l-xl">Student</th>
                        <th className="py-2.5 px-3">Category / Event</th>
                        <th className="py-2.5 px-3">Submitted</th>
                        <th className="py-2.5 px-4 rounded-r-xl text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {list.slice(0, 5).map((req) => {
                        const isLeave = 'leave_type' in req;
                        const student = students.find((s) => s.id === req.student_id);
                        const studentName =
                          student?.name ||
                          (req as LeaveApplication).student_name ||
                          (req as ODRequest).student_name ||
                          'Unknown Student';

                        const status = isLeave
                          ? (req as LeaveApplication).tutor_status === 'APPROVED' ||
                            (req as LeaveApplication).advisor_status === 'APPROVED'
                            ? 'APPROVED'
                            : isTutor
                            ? (req as LeaveApplication).tutor_status || 'PENDING'
                            : (req as LeaveApplication).advisor_status
                          : (req as ODRequest).advisor_status;

                        return (
                          <tr
                            key={req.id}
                            onClick={() => {
                              if (isLeave) onSelectLeaveRequest?.(req as LeaveApplication);
                              else onSelectODRequest(req as ODRequest);
                            }}
                            className="hover:bg-[#FDFBF9] transition-colors cursor-pointer"
                          >
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-full bg-[#FAF6F2] text-[#92400E] flex items-center justify-center shrink-0">
                                  <User className="w-3.5 h-3.5" />
                                </span>
                                <span className="font-bold text-slate-900 whitespace-nowrap">
                                  {studentName}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-slate-600 max-w-[220px] truncate">
                              {isLeave
                                ? `${(req as LeaveApplication).leave_type} Leave${
                                    getTutorName(req as LeaveApplication)
                                      ? ` • ${getTutorName(req as LeaveApplication)}`
                                      : ''
                                  }`
                                : `${(req as ODRequest).event_name} (${formatDateRange(
                                    (req as ODRequest).from_date,
                                    (req as ODRequest).to_date
                                  )})`}
                            </td>
                            <td className="py-3.5 px-3 text-slate-400 font-medium whitespace-nowrap">
                              {format(new Date(req.created_at), 'MMM d, yyyy')}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  status === 'APPROVED'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : status === 'REJECTED'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {status || 'PENDING'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
        </div>

        {/* Right 4 cols: Cohort Clearance Progress (FinSet "Saving goals" style) */}
        <div className="lg:col-span-4 bg-white border border-[#E8D8C8] rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Cohort metrics</h3>
              <button
                onClick={() => onNavigateTab('students')}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-[#FAF6F2] hover:text-[#92400E] transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-800">OD Approval Rate</span>
                  <span className="text-slate-400 font-semibold">
                    {approvedODs.length}/{cohortODs.length}
                  </span>
                </div>
                <div className="w-full h-5 rounded-full bg-[#F5EDE4] overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#92400E] to-[#78350F] flex items-center justify-end pr-2 text-[10px] font-bold text-white transition-all duration-500"
                    style={{ width: `${Math.max(odApprovalRate, 14)}%` }}
                  >
                    {odApprovalRate}%
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-800">Leave Clearance</span>
                  <span className="text-slate-400 font-semibold">
                    {approvedLeaves.length}/{cohortLeaves.length}
                  </span>
                </div>
                <div className="w-full h-5 rounded-full bg-[#F5EDE4] overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#92400E] to-[#92400E] flex items-center justify-end pr-2 text-[10px] font-bold text-white transition-all duration-500"
                    style={{ width: `${Math.max(leaveClearanceRate, 14)}%` }}
                  >
                    {leaveClearanceRate}%
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-800">Internships Completed</span>
                  <span className="text-slate-400 font-semibold">
                    {completedInternships.length}/{cohortInternships.length}
                  </span>
                </div>
                <div className="w-full h-5 rounded-full bg-[#F5EDE4] overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D6B89C] to-[#92400E] flex items-center justify-end pr-2 text-[10px] font-bold text-white transition-all duration-500"
                    style={{ width: `${Math.max(internshipCompletionRate, 14)}%` }}
                  >
                    {internshipCompletionRate}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Summary Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-600 font-medium">
              <Briefcase className="w-4 h-4 text-[#92400E]" />
              <span>{ongoingInternships.length} active internships</span>
            </div>
            <button
              onClick={() => onNavigateTab('internships')}
              className="font-bold text-[#92400E] hover:text-[#78350F] cursor-pointer"
            >
              View →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
