'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Mail,
  GraduationCap,
  ShieldCheck,
  Copy,
  Check,
  Phone,
  Calendar,
  FileText,
  Briefcase,
  Award,
  KeyRound,
  Activity,
  LogOut,
  Printer,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { ChangePasswordForm } from '../auth/ChangePasswordForm';

type ProfileTab = 'security' | 'activity';

export const StudentProfileView: React.FC = () => {
  const {
    currentStudent,
    advisors,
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

  if (!currentStudent?.name) return null;

  const advisor = advisors.find((a) => a.id === currentStudent.advisor_id);
  const tutor = advisors.find((a) => a.id === currentStudent.tutor_id);

  const myODs = (odRequests || []).filter(
    (od) =>
      od.student_id === currentStudent.id ||
      od.team_members?.some((m) => m.student_id === currentStudent.id)
  );
  const myApprovedODs = myODs.filter((od) => od.advisor_status === 'APPROVED');
  const myVerifiedProofs = myODs.filter((od) => od.my_individual_proof_status === 'VERIFIED');
  const myLeaves = (leaveApplications || []).filter((l) => l.student_id === currentStudent.id);
  const myInternships = (internships || []).filter((i) => i.student_id === currentStudent.id);

  const approvalRate = myODs.length > 0 ? Math.round((myApprovedODs.length / myODs.length) * 100) : 0;

  const initials = currentStudent.name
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
    ...myODs.map((od) => ({
      id: `od-${od.id}`,
      type: 'OD Request',
      title: od.event_name,
      date: od.created_at?.split('T')[0] || od.from_date,
      status: od.advisor_status
    })),
    ...myLeaves.map((l) => ({
      id: `lv-${l.id}`,
      type: 'Leave',
      title: `${l.leave_type} Leave (${l.no_of_days}d)`,
      date: l.created_at?.split('T')[0] || l.from_date || l.on_date || '',
      status:
        l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED'
          ? 'APPROVED'
          : l.advisor_status === 'REJECTED' || l.tutor_status === 'REJECTED'
          ? 'REJECTED'
          : 'PENDING'
    })),
    ...myInternships.map((i) => ({
      id: `int-${i.id}`,
      type: 'Internship',
      title: `${i.title} at ${i.organization}`,
      date: i.start_date,
      status: i.status === 'Completed' ? 'APPROVED' : 'PENDING'
    }))
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Cover Banner + Identity Header */}
      <div className="bg-white border border-[#DCE8FD] rounded-3xl overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-[#2563EB] via-[#1E56D9] to-[#1E40AF] relative overflow-hidden px-6 flex items-center justify-end">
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
            <div className="w-20 h-20 rounded-3xl bg-white p-1.5 shadow-md border border-[#DCE8FD] shrink-0 -mt-14 relative z-10">
              <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-[#2563EB] to-[#1D4ED8] text-white font-extrabold text-2xl flex items-center justify-center">
                {initials || 'S'}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {currentStudent.name}
                </h1>
                <span className="px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                  Student
                </span>
                {currentStudent.is_representative && (
                  <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-[11px] font-bold bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]">
                    <Award className="w-3 h-3" />
                    Class Rep
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <button
                  onClick={() => handleCopy('Roll Number', currentStudent.roll_no)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 hover:bg-[#EFF6FF] text-slate-700 font-semibold transition-colors cursor-pointer"
                >
                  <span>{currentStudent.roll_no}</span>
                  {copiedField === 'Roll Number' ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-400" />
                  )}
                </button>
                <button
                  onClick={() => handleCopy('Email', currentStudent.email)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 hover:bg-[#EFF6FF] text-slate-600 font-medium transition-colors cursor-pointer"
                >
                  <Mail className="w-3 h-3 text-[#2563EB]" />
                  <span>{currentStudent.email}</span>
                  {copiedField === 'Email' ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3 text-slate-400" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-xs font-semibold text-[#1D4ED8] self-start sm:self-end">
            <Calendar className="w-3.5 h-3.5" />
            <span>
              AY {academicYear} • {semester}
            </span>
          </div>
        </div>
      </div>

      {/* 2-Column Bento Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (5 cols): Academic Details & Portfolio Snapshot */}
        <div className="lg:col-span-5 space-y-6">
          {/* Academic Details Card */}
          <div className="bg-white border border-[#DCE8FD] rounded-3xl p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 pb-3 border-b border-slate-100">
              <GraduationCap className="w-4 h-4 text-[#2563EB]" />
              Academic Profile
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Department</span>
                <span className="font-bold text-slate-800">{currentStudent.department}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Semester & Section</span>
                <span className="font-bold text-slate-800">
                  {currentStudent.semester}
                  {currentStudent.section ? ` • Sec ${currentStudent.section}` : ''}
                </span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Faculty Advisor</span>
                <span className="font-bold text-[#1D4ED8] flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {advisor ? advisor.name : 'Unassigned'}
                </span>
              </div>
              {tutor && (
                <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Assigned Tutor</span>
                  <span className="font-bold text-slate-800">{tutor.name}</span>
                </div>
              )}
              {currentStudent.phone && (
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-slate-500">Contact Number</span>
                  <button
                    onClick={() => handleCopy('Phone', currentStudent.phone || '')}
                    className="font-bold text-slate-800 hover:text-[#2563EB] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Phone className="w-3 h-3 text-slate-400" />
                    {currentStudent.phone}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Live Portfolio Snapshot */}
          <div className="bg-white border border-[#DCE8FD] rounded-3xl p-6 space-y-5">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#2563EB]" />
              Academic Activity Snapshot
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE]">
                <p className="text-[11px] font-bold text-[#1D4ED8] uppercase tracking-wider">OD Requests</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{myODs.length}</p>
                <p className="text-[11px] text-[#2563EB] font-medium">{myApprovedODs.length} approved</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F7FAFF] border border-[#DCE8FD]">
                <p className="text-[11px] font-bold text-[#1D4ED8] uppercase tracking-wider">Leaves</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{myLeaves.length}</p>
                <p className="text-[11px] text-slate-500 font-medium">submitted</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#F7FAFF] border border-[#DCE8FD]">
                <p className="text-[11px] font-bold text-[#1D4ED8] uppercase tracking-wider">Internships</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{myInternships.length}</p>
                <p className="text-[11px] text-slate-500 font-medium">logged</p>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#EFF6FF] border border-[#DBEAFE]">
                <p className="text-[11px] font-bold text-[#1D4ED8] uppercase tracking-wider">Proofs</p>
                <p className="text-2xl font-extrabold text-slate-900 mt-1">{myVerifiedProofs.length}</p>
                <p className="text-[11px] text-[#2563EB] font-medium">verified</p>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700">OD Approval Rate</span>
                <span className="font-bold text-[#1D4ED8]">{approvalRate}%</span>
              </div>
              <div className="w-full h-4 rounded-full bg-[#EFF6FF] p-0.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] transition-all duration-500"
                  style={{ width: `${Math.max(approvalRate, 8)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Column (7 cols): Tabbed Security, Preferences & Activity */}
        <div className="lg:col-span-7 space-y-5">
          {/* Pill Tab Bar */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1.5 rounded-full bg-[#EFF6FF] border border-[#DBEAFE]">
            <button
              onClick={() => setActiveTab('activity')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'activity'
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#1D4ED8]'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              Recent Activity
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'security'
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#1D4ED8]'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Security & Password
            </button>
          </div>

          {/* Tab 1: Security & Password */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              <ChangePasswordForm />

              <div className="bg-white border border-[#DCE8FD] rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Active Session</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Signed in as <span className="font-semibold text-slate-700">{currentStudent.roll_no}</span>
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

          {/* Tab 2: Recent Activity */}
          {activeTab === 'activity' && (
            <div className="bg-white border border-[#DCE8FD] rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">Recent Portal Activity</h3>
                <span className="text-xs font-semibold text-slate-400">Latest 5 records</span>
              </div>

              {recentFeed.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No recent OD, leave, or internship records found.
                </div>
              ) : (
                <div className="space-y-3">
                  {recentFeed.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#F7FAFF] border border-[#DCE8FD]"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-white border border-[#DBEAFE] text-[#2563EB] flex items-center justify-center shrink-0">
                          {item.type === 'Internship' ? (
                            <Briefcase className="w-4 h-4" />
                          ) : item.status === 'APPROVED' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Clock className="w-4 h-4 text-amber-600" />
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
