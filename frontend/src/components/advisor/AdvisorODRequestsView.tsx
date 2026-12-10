'use client';

import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { ODRequest } from '../../types';
import { formatDateRange } from '../../utils/validation';
import { Clock, Users, User, ChevronRight, CheckCircle2, FileText, CheckCircle, XCircle, Trash2 } from 'lucide-react';

interface AdvisorODRequestsViewProps {
  onSelectODRequest: (od: ODRequest) => void;
  defaultFilter?: 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';
}

export const AdvisorODRequestsView: React.FC<AdvisorODRequestsViewProps> = ({
  onSelectODRequest,
  defaultFilter = 'PENDING'
}) => {
  const {
    currentAdvisor,
    scopedODRequests,
    students,
    deleteODRequest,
    academicYear: globalAY,
    setAcademicYear: setGlobalAY,
    semester: globalSem,
    setSemester: setGlobalSem
  } = useApp();
  const isTutor = currentAdvisor?.title === 'tutor';
  const [activeFilter, setActiveFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>(defaultFilter);

  useEffect(() => {
    setActiveFilter(defaultFilter);
  }, [defaultFilter]);
  const [activeType, setActiveType] = useState<'ALL' | 'INDIVIDUAL' | 'TEAM'>('ALL');

  // Synced with global Academic Year and Semester context
  const selectedAY = globalAY;
  const setSelectedAY = setGlobalAY;
  const selectedSem = globalSem;
  const setSelectedSem = setGlobalSem;

  // Check if a student belongs to the tutor's cohort/batch
  const isBatchStudent = (studentId: string, studentRoll?: string) => {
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

  // All OD requests scoped to active AY & Semester
  const allRequests = scopedODRequests || [];

  const displayedRequests = allRequests.filter(od => {
    if (activeFilter !== 'ALL' && od.advisor_status !== activeFilter) return false;
    if (activeType === 'INDIVIDUAL' && od.request_type === 'Team') return false;
    if (activeType === 'TEAM' && od.request_type !== 'Team') return false;
    return true;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVED': return <CheckCircle className="w-4 h-4 text-emerald-500" />;
      case 'REJECTED': return <XCircle className="w-4 h-4 text-red-500" />;
      default: return <Clock className="w-4 h-4 text-amber-500" />;
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // prevent opening details
    if (window.confirm('Are you sure you want to permanently delete this OD request?')) {
      await deleteODRequest(id);
    }
  };

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-2xl bg-[#EFF9F7] text-[#0D9488] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </span>
              OD Applications
            </h2>
            <p className="text-xs text-slate-400 mt-1 mb-4">
              Review and track student OD requests
            </p>

            <div className="flex bg-[#EFF9F7] border border-[#CBECE6] p-1 rounded-full w-fit">
              {['ALL', 'INDIVIDUAL', 'TEAM'].map((typeFilter) => (
                <button
                  key={typeFilter}
                  onClick={() => setActiveType(typeFilter as any)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${activeType === typeFilter
                      ? 'bg-gradient-to-r from-[#0D9488] to-[#0F766E] text-white shadow-xs'
                      : 'text-slate-600 hover:text-[#0F766E]'
                    }`}
                >
                  {typeFilter === 'ALL' ? 'All Types' : typeFilter === 'INDIVIDUAL' ? 'Individual' : 'Team'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-3 shrink-0">
            {/* Status Indicator / Filter */}
            <div className="flex bg-[#EFF9F7] border border-[#CBECE6] p-1 rounded-full self-start sm:self-end flex-wrap">
              {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((filter) => {
                const count = allRequests.filter(od => {
                  if (filter !== 'ALL' && od.advisor_status !== filter) return false;
                  if (activeType === 'INDIVIDUAL' && od.request_type === 'Team') return false;
                  if (activeType === 'TEAM' && od.request_type !== 'Team') return false;
                  if (selectedAY !== 'ALL' && od.academic_year !== selectedAY) return false;
                  if (selectedSem !== 'ALL' && od.semester !== selectedSem) return false;
                  return true;
                }).length;
                return (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter as any)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${activeFilter === filter
                        ? 'bg-gradient-to-r from-[#0D9488] to-[#0F766E] text-white shadow-xs'
                        : 'text-slate-600 hover:text-[#0F766E]'
                      }`}
                  >
                    {filter === 'ALL' ? 'All Status' : filter.charAt(0) + filter.slice(1).toLowerCase()} ({count})
                  </button>
                );
              })}
            </div>

            {/* AY & Semester Filters */}
            <div className="flex gap-2 self-start sm:self-end">
              <select
                value={selectedAY}
                onChange={(e) => setSelectedAY(e.target.value)}
                className="px-4 py-2 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#0D9488] transition-colors cursor-pointer"
              >
                {['ALL', '2026-2027', '2027-2028', '2028-2029', '2029-2030'].map(ay => (
                  <option key={ay} value={ay}>{ay === 'ALL' ? 'All Years' : ay}</option>
                ))}
              </select>

              <select
                value={selectedSem}
                onChange={(e) => setSelectedSem(e.target.value)}
                className="px-4 py-2 rounded-full border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#0D9488] transition-colors cursor-pointer"
              >
                {['ALL', 'Semester 1', 'Semester 2', 'Semester 3', 'Semester 4', 'Semester 5', 'Semester 6', 'Semester 7', 'Semester 8'].map(sem => (
                  <option key={sem} value={sem}>{sem === 'ALL' ? 'All Semesters' : sem}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* List or Empty State */}
      {displayedRequests.length === 0 ? (
        <div className="bg-white border border-[#DCEEEB] rounded-3xl p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-[#EFF9F7] text-[#0D9488] mx-auto flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            No {activeFilter === 'ALL' ? '' : activeFilter.toLowerCase()} OD requests found
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            There are currently no OD applications matching this filter.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#DCEEEB] rounded-3xl divide-y divide-slate-100 overflow-hidden">
          {displayedRequests.map((od) => {
            const isPrimary = isBatchStudent(od.student_id, od.student_roll);
            const batchTeamMember = isTutor && !isPrimary && Array.isArray(od.team_members)
              ? od.team_members.find(m => isBatchStudent(m.student_id, m.roll_no))
              : null;

            return (
              <div
                key={od.id}
                onClick={() => onSelectODRequest(od)}
                className="p-4 sm:p-5 hover:bg-slate-50 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${od.request_type === 'Team'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-slate-100 text-slate-700'
                        }`}
                    >
                      {od.request_type === 'Team' ? <Users className="w-3 h-3" /> : <User className="w-3 h-3" />}
                      {od.request_type}
                    </span>

                    {batchTeamMember && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                        Batch Member: {batchTeamMember.name} ({batchTeamMember.roll_no})
                      </span>
                    )}

                    <h3 className="text-base font-bold text-slate-900 truncate">
                      {od.event_name}
                    </h3>
                  </div>

                  <p className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-800">
                      Requester: {od.student_name} ({od.student_roll})
                    </span>
                    <span>•</span>
                    <span>{formatDateRange(od.from_date, od.to_date)}</span>
                    <span>•</span>
                    <span>{od.academic_year}</span>
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0 self-end sm:self-center">
                  <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold capitalize bg-white shadow-sm">
                    {getStatusIcon(od.advisor_status)}
                    <span className={
                      od.advisor_status === 'APPROVED' ? 'text-emerald-700' :
                        od.advisor_status === 'REJECTED' ? 'text-red-700' : 'text-amber-700'
                    }>
                      {od.advisor_status.toLowerCase()}
                    </span>
                  </div>

                  {!isTutor && (
                    <button
                      onClick={(e) => handleDelete(e, od.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Remove Request"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
