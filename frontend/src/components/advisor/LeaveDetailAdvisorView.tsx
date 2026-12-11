'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { LeaveApplication } from '../../types';
import {
  ArrowLeft,
  Calendar,
  User,
  CheckCircle2,
  XCircle,
  Clock,
  Trash2,
  Briefcase,
  UserCheck
} from 'lucide-react';
import { format } from 'date-fns';

interface LeaveDetailAdvisorViewProps {
  leaveApplication: LeaveApplication;
  onBack: () => void;
}

export const LeaveDetailAdvisorView: React.FC<LeaveDetailAdvisorViewProps> = ({ leaveApplication, onBack }) => {
  const { currentAdvisor, leaveApplications, advisors, students, advisorReviewLeave, tutorReviewLeave, deleteLeaveApplication, updateLeaveInformedStatus } = useApp();

  // Find live state from context
  const currentLeave = leaveApplications?.find((r) => r.id === leaveApplication.id) || leaveApplication;

  const [isActionPending, setIsActionPending] = useState(false);

  const getTutorName = () => {
    if (currentLeave.tutor_name) return currentLeave.tutor_name;
    if (currentLeave.tutor_id) {
      const tut = advisors?.find(a => a.id === currentLeave.tutor_id);
      if (tut) return tut.name;
    }
    const st = students?.find(s => s.id === currentLeave.student_id);
    if (st?.tutor_id) {
      const tut = advisors?.find(a => a.id === st.tutor_id);
      if (tut) return tut.name;
    }

    const roll = (currentLeave.student_roll || st?.roll_no || '').trim().toUpperCase();
    if (roll) {
      if (/^24CS0(7[1-9]|8[0-9]|9[0-4])$/.test(roll)) {
        const tut = advisors?.find(a => a.name.toLowerCase().includes('kirubakaran') || a.email.includes('kirubakaran'));
        if (tut) return tut.name;
        return 'Kirubakaran K';
      }
      if (/^24CS0(9[5-9])|24CS1(0[1-9]|1[0-9]|20)$/.test(roll)) {
        const tut = advisors?.find(a => a.name.toLowerCase().includes('geetha') || a.email.includes('geetha'));
        if (tut) return tut.name;
        return 'Geetha N';
      }
    }
    return null;
  };

  const tutorName = getTutorName();

  const isBatchStudent = (studentId?: string, studentRoll?: string) => {
    if (!currentAdvisor) return false;
    if (studentId && students?.some(s => s.id === studentId && (s.tutor_id === currentAdvisor.id || s.advisor_id === currentAdvisor.id))) return true;
    const s = students?.find(st => st.id === studentId);
    const roll = (studentRoll || s?.roll_no || '').trim().toUpperCase();
    if (roll && currentAdvisor.email) {
      if (currentAdvisor.email.includes('kirubakaran') && /^24CS0(7[1-9]|8[0-9]|9[0-4])$/.test(roll)) return true;
      if (currentAdvisor.email.includes('geetha') && (/^24CS0(9[5-9])$/.test(roll) || /^24CS1(0[1-9]|1[0-9]|20)$/.test(roll))) return true;
    }
    return false;
  };

  const getRelevantStatus = (l: LeaveApplication) => {
    if (l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED') {
      return 'APPROVED';
    }
    if (currentAdvisor?.title === 'tutor' || l.tutor_id === currentAdvisor?.id || isBatchStudent(l.student_id, l.student_roll)) {
      if (l.tutor_status === 'REJECTED') return 'REJECTED';
      if (l.advisor_status === 'REJECTED') return 'REJECTED';
      return l.tutor_status || 'PENDING';
    }
    if (l.advisor_status === 'REJECTED') return 'REJECTED';
    if (l.tutor_status === 'REJECTED') return 'REJECTED';
    return l.advisor_status || 'PENDING';
  };

  const relevantStatus = getRelevantStatus(currentLeave);

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this leave application? This action cannot be undone.')) {
      setIsActionPending(true);
      await deleteLeaveApplication(currentLeave.id);
      setIsActionPending(false);
      onBack();
    }
  };

  const handleApprove = async () => {
    setIsActionPending(true);
    if (currentAdvisor?.title === 'tutor' || currentLeave.tutor_id === currentAdvisor?.id || isBatchStudent(currentLeave.student_id, currentLeave.student_roll)) {
      await tutorReviewLeave(currentLeave.id, 'APPROVED');
    } else {
      await advisorReviewLeave(currentLeave.id, 'APPROVED');
    }
    setIsActionPending(false);
  };

  const handleReject = async () => {
    setIsActionPending(true);
    if (currentAdvisor?.title === 'tutor' || currentLeave.tutor_id === currentAdvisor?.id || isBatchStudent(currentLeave.student_id, currentLeave.student_roll)) {
      await tutorReviewLeave(currentLeave.id, 'REJECTED');
    } else {
      await advisorReviewLeave(currentLeave.id, 'REJECTED');
    }
    setIsActionPending(false);
  };

  const toggleInformedStatus = async () => {
    setIsActionPending(true);
    await updateLeaveInformedStatus(currentLeave.id, !currentLeave.is_informed);
    setIsActionPending(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED': return <CheckCircle2 className="w-5 h-5 text-emerald-500" />;
      case 'REJECTED': return <XCircle className="w-5 h-5 text-rose-500" />;
      default: return <Clock className="w-5 h-5 text-amber-500" />;
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm sm:p-6">
      {/* Click outside to close */}
      <div className="absolute inset-0" onClick={onBack}></div>
      
      <div className="relative bg-white rounded-3xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-amber-800" />
            Leave Request Details
          </h2>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDelete}
              disabled={isActionPending}
              className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
              title="Delete Request"
            >
              <Trash2 className="w-5 h-5" />
            </button>
            <button
              onClick={onBack}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-xl transition-colors"
            >
              <XCircle className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-6 sm:p-8 overflow-y-auto custom-scrollbar space-y-8">
          
          {/* Title & Status */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-100">
            <div className="space-y-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50 text-amber-900 text-[10px] font-extrabold uppercase tracking-widest border border-amber-100">
                  <Briefcase className="w-3.5 h-3.5" />
                  {currentLeave.leave_type} Leave
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase tracking-widest border border-slate-200">
                  {currentLeave.scholar_type}
                </span>
                {tutorName && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF6F2] text-[#78350F] text-[10px] font-bold uppercase tracking-widest border border-[#E8D8C8]">
                    <UserCheck className="w-3.5 h-3.5" />
                    Tutor: {tutorName}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {currentLeave.student_name}
              </h1>
              <p className="text-sm font-semibold text-slate-500">
                {currentLeave.student_roll} &bull; {currentLeave.semester}
              </p>
            </div>

            <div className="flex flex-col items-end gap-2 shrink-0">
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border ${
                relevantStatus === 'APPROVED' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' :
                relevantStatus === 'REJECTED' ? 'bg-rose-50 border-rose-200 text-rose-800' :
                'bg-amber-50 border-amber-200 text-amber-800'
              }`}>
                {getStatusIcon(relevantStatus)}
                <span className="text-sm uppercase tracking-wide">{relevantStatus}</span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium">
                Submitted {format(new Date(currentLeave.created_at), 'MMM d, yyyy')}
              </p>
            </div>
          </div>

          {/* Leave Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-slate-50/50 p-5 rounded-2xl border border-slate-100">
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Date of Leave
              </p>
              <p className="text-base font-semibold text-slate-900">
                {currentLeave.from_date ? `${currentLeave.from_date} to ${currentLeave.to_date}` : currentLeave.on_date}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                Duration
              </p>
              <p className="text-base font-semibold text-slate-900">
                {currentLeave.no_of_days} Day(s)
              </p>
            </div>
          </div>

          {/* Purpose */}
          <div className="pt-2">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5" />
              Reason / Purpose
            </p>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-4 sm:p-5">
              <p className="text-sm font-medium text-slate-700 whitespace-pre-wrap leading-relaxed">
                {currentLeave.purpose}
              </p>
            </div>
          </div>

          {/* Informed Status */}
          <div className="pt-4 border-t border-slate-100">
            <label className="flex items-center gap-3 cursor-pointer group">
              <div className="relative flex items-center justify-center">
                <input
                  type="checkbox"
                  checked={currentLeave.is_informed || false}
                  onChange={toggleInformedStatus}
                  disabled={isActionPending}
                  className="peer sr-only"
                />
                <div className={`w-5 h-5 border-2 rounded-md transition-colors ${currentLeave.is_informed ? 'bg-amber-700 border-amber-700' : 'bg-white border-slate-300 group-hover:border-amber-700'}`}></div>
                {currentLeave.is_informed && <CheckCircle2 className="absolute text-white w-4 h-4 pointer-events-none" />}
              </div>
              <span className="text-sm font-semibold text-slate-700 select-none">
                Parent/Guardian Informed
              </span>
            </label>
          </div>

          {/* Advisor Actions (Only if PENDING) */}
          {relevantStatus === 'PENDING' && (
            <div className="pt-6 border-t border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Review Decision</h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={handleReject}
                  disabled={isActionPending}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 border-rose-600 text-rose-700 text-sm font-bold hover:bg-rose-50 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <XCircle className="w-5 h-5" />
                  Reject Leave
                </button>
                <button
                  onClick={handleApprove}
                  disabled={isActionPending || !currentLeave.is_informed}
                  title={!currentLeave.is_informed ? "Please inform parents/guardians first" : ""}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  Approve Leave
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
