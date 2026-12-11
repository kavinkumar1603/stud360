'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Mail,
  Building,
  Phone,
  ShieldCheck,
  Users,
  Copy,
  Check,
  Calendar,
  KeyRound,
  Activity,
  LogOut,
  Printer,
  FileText,
  Briefcase,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { ChangePasswordForm } from '../auth/ChangePasswordForm';

type ProfileTab = 'security' | 'activity';

export const AdvisorProfileView: React.FC = () => {
  const {
    currentAdvisor,
    students,
    odRequests,
    leaveApplications,
    internships,
    academicYear,
    semester,
    addToast,
    logout
  } = useApp();

  const [activeTab, setActiveTab] = useState<ProfileTab>('activity');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  if (!currentAdvisor?.name) return null;

  const isTutor = currentAdvisor.title === 'tutor';
  const myStudents = (students || []).filter(
    (s) => s.advisor_id === currentAdvisor.id || s.tutor_id === currentAdvisor.id
  );
  const myStudentIds = myStudents.map((s) => s.id);

  const cohortODs = odRequests || [];
  const approvedODs = cohortODs.filter((od) => od.advisor_status === 'APPROVED');
  const pendingODs = cohortODs.filter((od) => od.advisor_status === 'PENDING');

  const cohortLeaves = (leaveApplications || []).filter(
    (l) =>
      l.advisor_id === currentAdvisor.id ||
      l.tutor_id === currentAdvisor.id ||
      myStudentIds.includes(l.student_id)
  );
  const cohortInternships = (internships || []).filter(
    (i) =>
      i.student_advisor_id === currentAdvisor.id ||
      i.student_tutor_id === currentAdvisor.id ||
      myStudentIds.includes(i.student_id)
  );

  const clearanceRate =
    cohortODs.length > 0 ? Math.round((approvedODs.length / cohortODs.length) * 100) : 0;

  const initials = currentAdvisor.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  const handleCopy = (label: string, value: string) => {
    if (!value || typeof navigator === 'undefined') return;
    navigator.clipboard?.writeText(value);
    setCopiedField(label);
    addToast(`${label} copied to clipboard`, 'info');
    setTimeout(() => setCopiedField(null), 1800);
  };

  const recentFeed = [
    ...cohortODs.slice(0, 3).map((od) => ({
      id: `od-${od.id}`,
      type: 'OD Application',
      title: `${od.student_name} — ${od.event_name}`,
      date: od.created_at?.split('T')[0] || od.from_date,
      status: od.advisor_status
    })),
    ...cohortLeaves.slice(0, 2).map((l) => ({
      id: `lv-${l.id}`,
      type: 'Leave Request',
      title: `${l.student_name} — ${l.leave_type} Leave`,
      date: l.created_at?.split('T')[0] || l.from_date || l.on_date || '',
      status:
        l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED'
          ? 'APPROVED'
          : isTutor
          ? l.tutor_status || 'PENDING'
          : l.advisor_status
    }))
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Cover Banner + Identity Header (Teal Theme) */}
      <div className="bg-white border border-[#E8D8C8] rounded-3xl overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-[#92400E] via-[#854D0E] to-[#78350F] relative overflow-hidden px-6 flex items-center justify-end">
          <div className="absolute -top-10 -left-10 w-44 h-44 rounded-full bg-white/10 blur-xl" />
          <div className="absolute -bottom-12 right-16 w-52 h-52 rounded-full bg-white/10 blur-xl" />
          <button
            onClick={() => window.print()}
            className="relative z-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-xs text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Summary</span>
          </button>
        </div>

        <div className="px-6 pb-6 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-20 h-20 rounded-3xl bg-white p-1.5 shadow-md border border-[#E8D8C8] shrink-0 -mt-14 relative z-10">
              <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-[#92400E] to-[#78350F] text-white font-extrabold text-2xl flex items-center justify-center">
                {initials || 'A'}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {currentAdvisor.name}
                </h1>
                <span className="px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#FAF6F2] text-[#78350F] border border-[#E8D8C8]">
                  {isTutor ? 'Faculty Tutor' : 'Faculty Advisor'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <button
                  onClick={() => handleCopy('Email', currentAdvisor.email)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 hover:bg-[#FAF6F2] text-slate-600 font-medium transition-colors cursor-pointer"
                >
                  <Mail className="w-3 h-3 text-[#92400E]" />
                  <span>{currentAdvisor.email}</span>
                  {copiedField === 'Email' ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-400" />
                  )}
                </button>
                {currentAdvisor.phone && (
                  <button
                    onClick={() => handleCopy('Phone', currentAdvisor.phone || '')}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 hover:bg-[#FAF6F2] text-slate-600 font-medium transition-colors cursor-pointer"
                  >
                    <Phone className="w-3 h-3 text-[#92400E]" />
                    <span>{currentAdvisor.phone}</span>
                    {copiedField === 'Phone' ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3 text-slate-400" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FAF6F2] border border-[#E8D8C8] text-xs font-semibold text-[#78350F] self-start sm:self-end">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              AY {academicYear} • {semester}
            </span>
          </div>
        </div>
      </div>

      {/* 2-Column Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (5 cols): Department Details & Cohort Snapshot */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-[#E8D8C8] rounded-3xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
              <Building className="w-4 h-4 text-[#92400E]" />
              Department & Role
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Department</span>
                <span className="font-bold text-slate-800">{currentAdvisor.department}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Designation</span>
                <span className="font-bold text-slate-800 capitalize">{currentAdvisor.title}</span>
              </div>
              <div className="flex items-center justify-between py-1.5">
                <span className="text-slate-500">System Access</span>
                <span className="font-bold text-[#78350F] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Administrator
                </span>
              </div>
            </div>
          </div>

          {/* Cohort Snapshot */}
          <div className="bg-white border border-[#E8D8C8] rounded-3xl p-6 space-y-5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#92400E]" />
              Cohort Snapshot
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#FAF6F2] border border-[#E8D8C8]">
                <p className="text-[11px] font-bold text-[#78350F] uppercase tracking-wider">Students</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{myStudents.length}</p>
                <p className="text-[11px] text-[#92400E] font-medium">assigned</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FDFBF9] border border-[#E8D8C8]">
                <p className="text-[11px] font-bold text-[#78350F] uppercase tracking-wider">Pending ODs</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{pendingODs.length}</p>
                <p className="text-[11px] text-slate-500 font-medium">in queue</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FDFBF9] border border-[#E8D8C8]">
                <p className="text-[11px] font-bold text-[#78350F] uppercase tracking-wider">Leaves</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{cohortLeaves.length}</p>
                <p className="text-[11px] text-slate-500 font-medium">cohort total</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#FAF6F2] border border-[#E8D8C8]">
                <p className="text-[11px] font-bold text-[#78350F] uppercase tracking-wider">Internships</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">
                  {cohortInternships.length}
                </p>
                <p className="text-[11px] text-[#92400E] font-medium">logged</p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700">OD Approval Rate</span>
                <span className="font-bold text-[#78350F]">{clearanceRate}%</span>
              </div>
              <div className="w-full h-4 rounded-full bg-[#F5EDE4] p-0.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#92400E] to-[#78350F] transition-all duration-500"
                  style={{ width: `${Math.max(clearanceRate, 8)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (7 cols): Tabbed Security, Preferences & Activity */}
        <div className="lg:col-span-7 space-y-5">
          {/* Pill Tab Bar */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-full bg-[#FAF6F2] border border-[#E8D8C8]">
            <button
              onClick={() => setActiveTab('activity')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'activity'
                  ? 'bg-gradient-to-r from-[#92400E] to-[#78350F] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#78350F]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Cohort Feed
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'security'
                  ? 'bg-gradient-to-r from-[#92400E] to-[#78350F] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#78350F]'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Security & Password
            </button>
          </div>

          {activeTab === 'security' && (
            <div className="space-y-4">
              <ChangePasswordForm />

              <div className="bg-white border border-[#E8D8C8] rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Active Session</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Signed in as <span className="font-semibold text-slate-700">{currentAdvisor.email}</span>
                  </p>
                </div>
                <button
                  onClick={logout}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="bg-white border border-[#E8D8C8] rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Recent Cohort Activity</h3>
                <span className="text-xs font-semibold text-slate-400">Latest 5 items</span>
              </div>

              {recentFeed.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No recent cohort submissions found.
                </div>
              ) : (
                <div className="space-y-3">
                  {recentFeed.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#FDFBF9] border border-[#E8D8C8]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white border border-[#E8D8C8] text-[#92400E] flex items-center justify-center shrink-0">
                          {item.status === 'APPROVED' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : item.type === 'Leave Request' ? (
                            <Briefcase className="w-4 h-4" />
                          ) : item.status === 'PENDING' ? (
                            <Clock className="w-4 h-4 text-amber-600" />
                          ) : (
                            <FileText className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{item.title}</p>
                          <p className="text-[11px] text-slate-400">
                            {item.type} • {item.date}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                          item.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : item.status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
