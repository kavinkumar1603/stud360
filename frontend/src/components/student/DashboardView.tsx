'use client';

import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ACADEMIC_YEARS, SEMESTERS } from '../../utils/academicTerms';
import { StatusPill } from '../StatusPill';
import { formatDateRange } from '../../utils/validation';
import { ODRequest } from '../../types';
import {
  FileText,
  Plus,
  Calendar,
  ArrowUpRight,
  ChevronRight,
  Briefcase,
  Clock,
  CheckCircle2,
  Users
} from 'lucide-react';
import { ActivityBarChart, BreakdownDonutChart } from '../DashboardCharts';

interface DashboardViewProps {
  onOpenApplyOD: () => void;
  onOpenApplyLeave: () => void;
  onSelectODRequest: (od: ODRequest) => void;
  onNavigateTab: (tab: 'requests' | 'leaves' | 'internships') => void;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  onOpenApplyOD,
  onOpenApplyLeave,
  onSelectODRequest,
  onNavigateTab
}) => {
  const {
    currentStudent,
    academicYear,
    setAcademicYear,
    semester,
    setSemester,
    activeTermRange,
    scopedODRequests,
    scopedLeaveApplications,
    scopedInternships,
    advisors,
    deadlines
  } = useApp();

  const [activityFilter, setActivityFilter] = useState<'ALL' | 'OD' | 'LEAVE'>('ALL');
  const [chartWindow, setChartWindow] = useState<'6M' | 'ALL'>('6M');

  const myAdvisor = advisors.find((a) => a.id === currentStudent?.advisor_id);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const myDeadlines = deadlines.filter((d) => {
    if (d.advisor_id !== currentStudent?.advisor_id) return false;
    const dueDate = new Date(d.due_date);
    dueDate.setHours(0, 0, 0, 0);
    return dueDate >= today;
  });

  // Student-scoped records (filtered by active AY & Semester)
  const studentODs = useMemo(
    () =>
      (scopedODRequests || []).filter(
        (od) =>
          od.student_id === currentStudent?.id ||
          od.team_members?.some((m) => m.student_id === currentStudent?.id)
      ),
    [scopedODRequests, currentStudent?.id]
  );

  const studentLeaves = useMemo(
    () =>
      (scopedLeaveApplications || []).filter(
        (l) => l.student_id === currentStudent?.id
      ),
    [scopedLeaveApplications, currentStudent?.id]
  );

  const studentInternships = useMemo(
    () =>
      (scopedInternships || []).filter(
        (i) => i.student_id === currentStudent?.id
      ),
    [scopedInternships, currentStudent?.id]
  );

  // KPI metrics
  const countODPending = studentODs.filter((od) => od.advisor_status === 'PENDING').length;
  const countODApproved = studentODs.filter((od) => od.advisor_status === 'APPROVED').length;
  const countODVerified = studentODs.filter((od) => od.my_individual_proof_status === 'VERIFIED').length;

  const countLeavesApproved = studentLeaves.filter(
    (l) => l.advisor_status === 'APPROVED' || l.tutor_status === 'APPROVED'
  ).length;
  const countLeavesPending = studentLeaves.filter(
    (l) => l.advisor_status === 'PENDING' && l.tutor_status !== 'APPROVED'
  ).length;
  const totalLeaveDays = studentLeaves.reduce((sum, l) => sum + (l.no_of_days || 0), 0);

  const ongoingInternships = studentInternships.filter((i) => i.status === 'Ongoing').length;

  const approvalRate =
    studentODs.length > 0 ? Math.round((countODApproved / studentODs.length) * 100) : 0;
  const proofRate =
    countODApproved > 0 ? Math.round((countODVerified / countODApproved) * 100) : 0;

  // Monthly Activity Bar Chart Data
  const monthlyChartData = useMemo(() => {
    const map = new Map<number, { month: string; primary: number; secondary: number }>();
    const currentMonth = new Date().getMonth();
    const count = chartWindow === '6M' ? 6 : 12;

    for (let i = count - 1; i >= 0; i--) {
      const mIdx = (currentMonth - i + 12) % 12;
      map.set(mIdx, { month: MONTHS[mIdx], primary: 0, secondary: 0 });
    }

    studentODs.forEach((od) => {
      const d = new Date(od.from_date || od.created_at);
      if (!isNaN(d.getTime())) {
        const entry = map.get(d.getMonth());
        if (entry) entry.primary += 1;
      }
    });

    studentLeaves.forEach((l) => {
      const d = new Date(l.from_date || l.on_date || l.created_at);
      if (!isNaN(d.getTime())) {
        const entry = map.get(d.getMonth());
        if (entry) entry.secondary += 1;
      }
    });

    return Array.from(map.values());
  }, [studentODs, studentLeaves, chartWindow]);

  // Donut Chart Data
  const breakdownData = useMemo(() => {
    const items = [
      { name: 'Approved ODs', value: countODApproved, color: '#2563EB' },
      { name: 'Pending ODs', value: countODPending, color: '#A78BFA' },
      { name: 'Leaves', value: studentLeaves.length, color: '#BFDBFE' },
      { name: 'Internships', value: studentInternships.length, color: '#18181B' }
    ];
    const hasAny = items.some((i) => i.value > 0);
    return hasAny
      ? items.filter((i) => i.value > 0)
      : [{ name: 'No Records', value: 1, color: '#EDE9FE' }];
  }, [countODApproved, countODPending, studentLeaves.length, studentInternships.length]);

  const totalPortfolioItems =
    studentODs.length + studentLeaves.length + studentInternships.length;

  // Combined recent activity list for table
  const recentRows = useMemo(() => {
    const odItems = studentODs.map((od) => ({
      id: `od-${od.id}`,
      kind: 'OD' as const,
      date: od.from_date,
      title: od.event_name,
      sub: od.request_type,
      days: od.number_of_days || 1,
      createdAt: od.created_at,
      rawOD: od,
      statusText: od.advisor_status
    }));

    const leaveItems = studentLeaves.map((l) => {
      const status =
        l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED'
          ? 'APPROVED'
          : l.advisor_status === 'REJECTED' || l.tutor_status === 'REJECTED'
          ? 'REJECTED'
          : 'PENDING';
      return {
        id: `lv-${l.id}`,
        kind: 'LEAVE' as const,
        date: l.from_date || l.on_date || l.created_at,
        title: `${l.leave_type} Leave`,
        sub: l.purpose,
        days: l.no_of_days || 1,
        createdAt: l.created_at,
        rawOD: null as ODRequest | null,
        statusText: status
      };
    });

    const merged =
      activityFilter === 'OD'
        ? odItems
        : activityFilter === 'LEAVE'
        ? leaveItems
        : [...odItems, ...leaveItems];

    return merged
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);
  }, [studentODs, studentLeaves, activityFilter]);

  return (
    <div className="space-y-6">
      {/* Sub-header Toolbar (FinSet style: left context pills, right secondary + primary gradient pill) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-200/90 bg-white text-xs font-semibold text-slate-700">
            <Calendar className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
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
              className="bg-transparent font-semibold text-[#1D4ED8] focus:outline-none cursor-pointer"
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
          {currentStudent?.roll_no && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#EFF6FF] text-xs font-semibold text-[#1D4ED8]">
              <span>{currentStudent.roll_no}</span>
              <span className="text-[#93C5FD]">•</span>
              <span>{currentStudent.department}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onOpenApplyLeave}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>Apply Leave</span>
          </button>
          <button
            onClick={onOpenApplyOD}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:opacity-95 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Apply OD</span>
          </button>
        </div>
      </div>

      {/* Row 1: 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total OD Requests */}
        <div
          onClick={() => onNavigateTab('requests')}
          className="bg-white border border-[#DCE8FD] rounded-3xl p-5 hover:border-[#D5CEFB] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700">Total OD Requests</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-[#EFF6FF] group-hover:text-[#2563EB] group-hover:border-[#BFDBFE] transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {studentODs.length}
            </span>
            <span className="text-lg font-bold text-slate-300">.reqs</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-600 text-[11px] font-bold">
              <Clock className="w-3 h-3" />
              {countODPending} pending
            </span>
            <span className="text-[11px] text-slate-400 font-medium">this semester</span>
          </div>
        </div>

        {/* Card 2: Approved ODs */}
        <div
          onClick={() => onNavigateTab('requests')}
          className="bg-white border border-[#DCE8FD] rounded-3xl p-5 hover:border-[#D5CEFB] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700">Approved ODs</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-[#EFF6FF] group-hover:text-[#2563EB] group-hover:border-[#BFDBFE] transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {countODApproved}
            </span>
            <span className="text-lg font-bold text-slate-300">.ok</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-bold">
              ↑ {approvalRate}%
            </span>
            <span className="text-[11px] text-slate-400 font-medium">approval rate</span>
          </div>
        </div>

        {/* Card 3: Leave Applications */}
        <div
          onClick={() => onNavigateTab('leaves')}
          className="bg-white border border-[#DCE8FD] rounded-3xl p-5 hover:border-[#D5CEFB] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700">Leave Applications</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-[#EFF6FF] group-hover:text-[#2563EB] group-hover:border-[#BFDBFE] transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {studentLeaves.length}
            </span>
            <span className="text-lg font-bold text-slate-300">.{totalLeaveDays}d</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                countLeavesPending > 0
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              {countLeavesPending > 0 ? `${countLeavesPending} pending` : `${countLeavesApproved} cleared`}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">leave days</span>
          </div>
        </div>

        {/* Card 4: Internships */}
        <div
          onClick={() => onNavigateTab('internships')}
          className="bg-white border border-[#DCE8FD] rounded-3xl p-5 hover:border-[#D5CEFB] transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold text-slate-700">Internships</span>
            <span className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 group-hover:bg-[#EFF6FF] group-hover:text-[#2563EB] group-hover:border-[#BFDBFE] transition-colors">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-extrabold tracking-tight text-slate-900">
              {studentInternships.length}
            </span>
            <span className="text-lg font-bold text-slate-300">.log</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#2563EB] text-[11px] font-bold">
              {ongoingInternships} ongoing
            </span>
            <span className="text-[11px] text-slate-400 font-medium">verified records</span>
          </div>
        </div>
      </div>

      {/* Row 2: Asymmetric Charts (Activity Flow + Breakdown Donut) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: Activity Flow Bar Chart */}
        <div className="lg:col-span-8 bg-white border border-[#DCE8FD] rounded-3xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-5">
              <h3 className="text-base font-bold text-slate-900">Activity flow</h3>
              <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
                  OD Requests
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#93C5FD]" />
                  Leaves
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setChartWindow((prev) => (prev === '6M' ? 'ALL' : '6M'))}
                className="px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {chartWindow === '6M' ? 'Last 6 months' : 'Full year'}
              </button>
            </div>
          </div>

          <ActivityBarChart
            data={monthlyChartData}
            primaryColor="#2563EB"
            secondaryColor="#93C5FD"
            primaryLabel="OD"
            secondaryLabel="Leave"
            tooltipBgBorder="border-[#DBEAFE]"
          />
        </div>

        {/* Right 4 cols: Request Breakdown Donut */}
        <div className="lg:col-span-4 bg-white border border-[#DCE8FD] rounded-3xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-base font-bold text-slate-900">Portfolio</h3>
            <button
              onClick={() => onNavigateTab('requests')}
              className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-[#EFF6FF] hover:text-[#2563EB] transition-colors cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 my-auto">
            {/* Vertical Legend */}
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

            {/* Donut Chart */}
            <BreakdownDonutChart
              segments={breakdownData}
              totalLabel="Total records"
              totalValue={totalPortfolioItems}
            />
          </div>
        </div>
      </div>

      {/* Row 3: Recent Applications Table + Deadlines & Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 8 cols: Recent Applications Table */}
        <div className="lg:col-span-8 bg-white border border-[#DCE8FD] rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="text-base font-bold text-slate-900">Recent applications</h3>
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center p-0.5 rounded-full border border-slate-200 bg-white text-[11px] font-semibold">
                {(['ALL', 'OD', 'LEAVE'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActivityFilter(tab)}
                    className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                      activityFilter === tab
                        ? 'bg-[#EFF6FF] text-[#2563EB] font-bold'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab === 'ALL' ? 'All' : tab === 'OD' ? 'OD' : 'Leaves'}
                  </button>
                ))}
              </div>
              <button
                onClick={() => onNavigateTab(activityFilter === 'LEAVE' ? 'leaves' : 'requests')}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <span>See all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {recentRows.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400 font-medium">
              No recent OD or leave applications on record.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFF6FF] text-[10px] font-bold uppercase tracking-wider text-[#1E40AF]">
                    <th className="py-2.5 px-4 rounded-l-xl">Date</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Event / Purpose</th>
                    <th className="py-2.5 px-3">Days</th>
                    <th className="py-2.5 px-4 rounded-r-xl text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {recentRows.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => {
                        if (row.rawOD) onSelectODRequest(row.rawOD);
                        else onNavigateTab('leaves');
                      }}
                      className="hover:bg-[#F7FAFF] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 text-slate-500 font-medium whitespace-nowrap">
                        {row.rawOD
                          ? formatDateRange(row.rawOD.from_date, row.rawOD.to_date)
                          : row.date}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            row.kind === 'OD' ? 'text-[#2563EB]' : 'text-slate-700'
                          }`}
                        >
                          <span className="w-6 h-6 rounded-lg bg-[#EFF6FF] flex items-center justify-center">
                            {row.kind === 'OD' ? (
                              <FileText className="w-3.5 h-3.5 text-[#2563EB]" />
                            ) : (
                              <Briefcase className="w-3.5 h-3.5 text-[#2563EB]" />
                            )}
                          </span>
                          {row.kind}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-slate-900 max-w-[220px] truncate">
                        {row.title}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500 font-medium">
                        {row.days}d
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {row.rawOD ? (
                          <div className="inline-flex justify-end">
                            <StatusPill type="OD" odRequest={row.rawOD} />
                          </div>
                        ) : (
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              row.statusText === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700'
                                : row.statusText === 'REJECTED'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {row.statusText}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right 4 cols: Progress Goals, Deadlines & My Advisor */}
        <div className="lg:col-span-4 bg-white border border-[#DCE8FD] rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Progress & Deadlines</h3>
              <button
                onClick={() => onNavigateTab('requests')}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-[#EFF6FF] hover:text-[#2563EB] transition-colors cursor-pointer"
              >
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>

            {/* Pill Progress Bars (FinSet "Saving goals" style) */}
            <div className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-800">OD Approval Rate</span>
                  <span className="text-slate-400 font-semibold">
                    {countODApproved}/{studentODs.length || 0}
                  </span>
                </div>
                <div className="w-full h-5 rounded-full bg-[#EFF6FF] overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] flex items-center justify-end pr-2 text-[10px] font-bold text-white transition-all duration-500"
                    style={{ width: `${Math.max(approvalRate, 14)}%` }}
                  >
                    {approvalRate}%
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-800">Proof Verification</span>
                  <span className="text-slate-400 font-semibold">
                    {countODVerified}/{countODApproved || 0}
                  </span>
                </div>
                <div className="w-full h-5 rounded-full bg-[#EFF6FF] overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#60A5FA] to-[#2563EB] flex items-center justify-end pr-2 text-[10px] font-bold text-white transition-all duration-500"
                    style={{ width: `${Math.max(proofRate, 14)}%` }}
                  >
                    {proofRate}%
                  </div>
                </div>
              </div>
            </div>

            {/* Upcoming Deadlines */}
            <div className="mt-5 pt-4 border-t border-slate-100 space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Upcoming Deadlines
              </span>
              {myDeadlines.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>All caught up — no upcoming deadlines.</span>
                </div>
              ) : (
                myDeadlines.slice(0, 2).map((dl) => {
                  const date = new Date(dl.due_date);
                  const month = date.toLocaleString('default', { month: 'short' });
                  const day = date.getDate().toString().padStart(2, '0');
                  return (
                    <div
                      key={dl.id}
                      className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#F7FAFF] border border-[#DCE8FD]"
                    >
                      <div className="w-10 h-10 rounded-xl bg-white border border-[#DBEAFE] flex flex-col items-center justify-center shrink-0">
                        <span className="text-[9px] font-bold uppercase text-[#2563EB] leading-none">
                          {month}
                        </span>
                        <span className="text-sm font-extrabold text-slate-900 leading-tight">
                          {day}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{dl.title}</p>
                        {dl.description && (
                          <p className="text-[11px] text-slate-500 truncate">{dl.description}</p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Compact My Advisor Chip */}
          <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#EFF6FF] text-[#2563EB] font-bold text-xs flex items-center justify-center shrink-0 overflow-hidden">
              {myAdvisor?.avatar ? (
                <img src={myAdvisor.avatar} alt="Advisor" className="w-full h-full object-cover" />
              ) : (
                myAdvisor?.name?.charAt(0) || <Users className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB]">
                Faculty Advisor
              </p>
              <p className="text-xs font-bold text-slate-900 truncate">
                {myAdvisor?.name || 'Unassigned'} • {myAdvisor?.department || 'Dept'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
