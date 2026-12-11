'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { LeaveApplication } from '../../types';
import { Clock, CheckCircle2, FileText, CheckCircle, XCircle, Trash2, Calendar, Briefcase, UserCheck } from 'lucide-react';

interface AdvisorLeaveRequestsViewProps {
  onSelectLeaveRequest: (leave: LeaveApplication) => void;
  defaultFilter?: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';
}

export const AdvisorLeaveRequestsView: React.FC<AdvisorLeaveRequestsViewProps> = ({ 
  onSelectLeaveRequest,
  defaultFilter = 'PENDING'
}) => {
  const {
    currentAdvisor,
    scopedLeaveApplications,
    advisors,
    students,
    advisorReviewLeave,
    tutorReviewLeave,
    deleteLeaveApplication,
    updateLeaveInformedStatus,
    semester: globalSem,
    setSemester: setGlobalSem
  } = useApp();
  const [activeFilter, setActiveFilter] = useState(defaultFilter);

  useEffect(() => {
    setActiveFilter(defaultFilter);
  }, [defaultFilter]);
  const selectedSem = globalSem;
  const setSelectedSem = setGlobalSem;
  const [selectedDate, setSelectedDate] = useState<string>('');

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

  const allLeaveRequests = scopedLeaveApplications?.filter(
    (l) => l.advisor_id === currentAdvisor?.id || l.tutor_id === currentAdvisor?.id || isBatchStudent(l.student_id, l.student_roll)
  ) || [];

  const getRelevantStatus = (l: LeaveApplication) => {
    if (l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED') {
      return 'APPROVED';
    }
    if (l.tutor_id === currentAdvisor?.id || isBatchStudent(l.student_id, l.student_roll)) {
      if (l.tutor_status === 'REJECTED') return 'REJECTED';
      if (l.advisor_status === 'REJECTED') return 'REJECTED';
      return l.tutor_status || 'PENDING';
    }
    if (l.advisor_status === 'REJECTED') return 'REJECTED';
    if (l.tutor_status === 'REJECTED') return 'REJECTED';
    return l.advisor_status || 'PENDING';
  };

  const getTutorName = (l: LeaveApplication) => {
    if (l.tutor_name) return l.tutor_name;
    if (l.tutor_id) {
      const tut = advisors?.find(a => a.id === l.tutor_id);
      if (tut) return tut.name;
    }
    const student = students?.find(s => s.id === l.student_id);
    if (student?.tutor_id) {
      const tut = advisors?.find(a => a.id === student.tutor_id);
      if (tut) return tut.name;
    }

    // Roll number fallback allocation
    const roll = (l.student_roll || student?.roll_no || '').trim().toUpperCase();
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

  const displayedLeaves = allLeaveRequests.filter(l => {
    const relevantStatus = getRelevantStatus(l);
    if (activeFilter !== 'ALL' && relevantStatus !== activeFilter) return false;
    
    // Date wise filter
    if (selectedDate) {
      if (l.on_date) {
        if (l.on_date !== selectedDate) return false;
      } else if (l.from_date && l.to_date) {
        if (selectedDate < l.from_date || selectedDate > l.to_date) return false;
      } else {
        if (!l.created_at?.startsWith(selectedDate)) return false;
      }
    }

    return true;
  });

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'APPROVED': return <CheckCircle className="w-4 h-4 text-emerald-500" />;
      case 'REJECTED': return <XCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-amber-500" />;
    }
  };

  const handleDeleteLeave = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to permanently delete this Leave application?')) {
      await deleteLeaveApplication(id);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-2xl bg-[#FAF6F2] text-[#92400E] flex items-center justify-center">
                <Briefcase className="w-4 h-4" />
              </span>
              Leave Applications
            </h2>
            <p className="text-xs text-slate-400 mt-1 mb-2">
              Review and manage student Leave requests
            </p>
          </div>
        </div>

        {/* Global Filters: Semester & Date Filter */}
        <div className="flex flex-col sm:flex-row gap-3 bg-white p-4 rounded-3xl border border-[#E8D8C8]">
          <div className="flex-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Filter by Semester</label>
            <select
              value={selectedSem}
              onChange={(e) => setSelectedSem(e.target.value)}
              className="w-full px-4 py-2.5 rounded-full border border-slate-200 bg-slate-50/70 text-xs text-slate-700 font-medium focus:outline-none focus:border-[#92400E] cursor-pointer"
            >
              <option value="ALL">All Semesters</option>
              <option value="Semester 1">Semester 1</option>
              <option value="Semester 2">Semester 2</option>
              <option value="Semester 3">Semester 3</option>
              <option value="Semester 4">Semester 4</option>
              <option value="Semester 5">Semester 5</option>
              <option value="Semester 6">Semester 6</option>
              <option value="Semester 7">Semester 7</option>
              <option value="Semester 8">Semester 8</option>
            </select>
          </div>

          <div className="flex-1 flex flex-col justify-end">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Filter by Leave Date</label>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full px-4 py-2.5 rounded-full border border-slate-200 bg-slate-50/70 text-xs text-slate-700 font-medium focus:outline-none focus:border-[#92400E] cursor-pointer"
                title="Filter by Leave Date"
              />
              {selectedDate && (
                <button
                  onClick={() => setSelectedDate('')}
                  className="px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors shrink-0"
                >
                  Clear Date
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-2 pt-1 border-t border-slate-100 overflow-x-auto custom-scrollbar pb-2">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map(tab => {
            const count = allLeaveRequests.filter(l => {
              const relevantStatus = getRelevantStatus(l);
              if (selectedSem !== 'ALL' && l.semester !== selectedSem) return false;
              if (selectedDate) {
                if (l.on_date) {
                  if (l.on_date !== selectedDate) return false;
                } else if (l.from_date && l.to_date) {
                  if (selectedDate < l.from_date || selectedDate > l.to_date) return false;
                } else {
                  if (!l.created_at?.startsWith(selectedDate)) return false;
                }
              }
              return tab === 'ALL' || relevantStatus === tab;
            }).length;
            return (
              <button
                key={tab}
                onClick={() => setActiveFilter(tab as any)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  activeFilter === tab
                    ? 'bg-amber-800 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {displayedLeaves.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center shadow-xs">
            <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">No {activeFilter === 'ALL' ? '' : activeFilter.toLowerCase()} leave applications</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              You're all caught up! There are no applications matching your current filters.
            </p>
          </div>
        ) : (
          displayedLeaves.map((l) => {
            const tutorName = getTutorName(l);
            return (
              <div 
                key={l.id}
                onClick={() => onSelectLeaveRequest(l)}
                className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-xs flex flex-col gap-4 cursor-pointer hover:border-amber-300 transition-colors"
              >
                <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                  
                  {/* Left: Student Info & Tutor Name */}
                  <div className="flex items-start gap-4 flex-1">
                    <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-900 font-bold flex items-center justify-center shrink-0">
                      {l.student_name.charAt(0)}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-extrabold text-slate-900">{l.student_name}</h3>
                        {tutorName && (
                          <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded-md text-[10px] font-bold">
                            <UserCheck className="w-3 h-3" />
                            Tutor: {tutorName}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                        <span className="bg-slate-100 px-1.5 py-0.5 rounded-md">{l.student_roll}</span>
                        <span>&bull;</span>
                        <span>{l.semester}</span>
                        <span>&bull;</span>
                        <span className="font-bold text-amber-900">{l.leave_type} Leave</span>
                      </p>
                      <p className="text-xs font-semibold text-slate-700 flex items-center gap-1 mt-1">
                        <Calendar className="w-3.5 h-3.5 text-amber-800" />
                        <span>Date: {l.from_date ? `${l.from_date} to ${l.to_date}` : l.on_date}</span>
                        <span className="text-slate-400">({l.no_of_days} Day{l.no_of_days > 1 ? 's' : ''})</span>
                      </p>
                    </div>
                  </div>

                  {/* Right: Status */}
                  <div className="flex flex-col items-end gap-2 shrink-0 self-end sm:self-auto w-full sm:w-auto">
                    <div className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 ${
                      getRelevantStatus(l) === 'APPROVED' ? 'bg-emerald-100 text-emerald-700' :
                      getRelevantStatus(l) === 'REJECTED' ? 'bg-red-100 text-red-700' :
                      'bg-amber-100 text-amber-700'
                    }`}>
                      {getStatusIcon(getRelevantStatus(l))}
                      <span>{getRelevantStatus(l)}</span>
                    </div>
                  </div>
                </div>

                {/* Purpose Preview */}
                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-600 font-medium line-clamp-2">
                  <span className="font-bold text-slate-800">Purpose: </span>{l.purpose}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100">
                  <label className="flex items-center gap-2 cursor-pointer group" onClick={(e) => e.stopPropagation()}>
                    <div className="relative flex items-center justify-center">
                      <input
                        type="checkbox"
                        checked={l.is_informed || false}
                        onChange={(e) => {
                          updateLeaveInformedStatus(l.id, e.target.checked);
                        }}
                        className="peer sr-only"
                      />
                      <div className={`w-4 h-4 border rounded transition-colors ${l.is_informed ? 'bg-amber-700 border-amber-700' : 'bg-white border-slate-300 group-hover:border-amber-700'}`}></div>
                      {l.is_informed && <CheckCircle2 className="absolute text-white w-3 h-3 pointer-events-none" />}
                    </div>
                    <span className="text-xs font-semibold text-slate-700 select-none">Informed</span>
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => handleDeleteLeave(e, l.id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                      title="Delete Application"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    
                    {getRelevantStatus(l) === 'PENDING' && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            if (currentAdvisor?.title === 'tutor' || l.tutor_id === currentAdvisor?.id || isBatchStudent(l.student_id, l.student_roll)) {
                              tutorReviewLeave(l.id, 'REJECTED');
                            } else {
                              advisorReviewLeave(l.id, 'REJECTED'); 
                            }
                          }}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-red-700 bg-red-50 hover:bg-red-100 transition-colors"
                        >
                          Reject
                        </button>
                        <button
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            if (currentAdvisor?.title === 'tutor' || l.tutor_id === currentAdvisor?.id || isBatchStudent(l.student_id, l.student_roll)) {
                              tutorReviewLeave(l.id, 'APPROVED');
                            } else {
                              advisorReviewLeave(l.id, 'APPROVED'); 
                            }
                          }}
                          disabled={!l.is_informed}
                          title={!l.is_informed ? "Please mark as informed first" : ""}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors flex items-center gap-1 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Approve
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
