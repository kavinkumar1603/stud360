'use client';
import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ODRequest } from '../../types';
import { formatDateRange } from '../../utils/validation';
import {
  Plus,
  Search,
  Filter,
  Trophy,
  FlaskConical,
  Gamepad2,
  Megaphone,
  CheckCircle2,
  Clock,
  XCircle,
  ChevronLeft,
  ChevronRight,
  Building2,
  Globe
} from 'lucide-react';

interface ODRequestsListViewProps {
  onSelectODRequest: (od: ODRequest) => void;
  onOpenApplyOD: () => void;
}

export const ODRequestsListView: React.FC<ODRequestsListViewProps> = ({
  onSelectODRequest,
  onOpenApplyOD
}) => {
  const {
    currentStudent,
    academicYear: globalAY,
    setAcademicYear: setGlobalAY,
    semester: globalSem,
    setSemester: setGlobalSem,
    scopedODRequests
  } = useApp();

  const [activeTabFilter, setActiveTabFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'Internal' | 'External'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Filter requests for current student + active AY & Semester
  const myODs = scopedODRequests.filter(
    (od) =>
      od.student_id === currentStudent.id || od.team_members.some((m) => m.student_id === currentStudent.id)
  );

  // Apply tab + search filter
  const filteredODs = myODs.filter((od) => {
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchName = od.event_name.toLowerCase().includes(q);
      const matchCategory = od.event_category?.toLowerCase().includes(q);
      const matchLoc = od.location?.toLowerCase().includes(q);
      const matchId = od.id.toLowerCase().includes(q);
      const matchScope = (od.od_category || '').toLowerCase().includes(q);
      if (!matchName && !matchCategory && !matchLoc && !matchId && !matchScope) return false;
    }

    if (categoryFilter !== 'ALL') {
      const scope = od.od_category || 'External';
      if (scope !== categoryFilter) return false;
    }

    if (activeTabFilter !== 'ALL') {
      return od.advisor_status === activeTabFilter;
    }

    return true;
  });

  const countAll = myODs.length;
  const countPending = myODs.filter((od) => od.advisor_status === 'PENDING').length;
  const countApproved = myODs.filter((od) => od.advisor_status === 'APPROVED').length;
  const countRejected = myODs.filter((od) => od.advisor_status === 'REJECTED').length;
  const countInternal = myODs.filter((od) => (od.od_category || 'External') === 'Internal').length;
  const countExternal = myODs.filter((od) => (od.od_category || 'External') === 'External').length;

  // Render Type Icon based on Category
  const renderCategoryIcon = (category?: string) => {
    const cat = category?.toLowerCase() || '';
    if (cat.includes('hackathon') || cat.includes('tech')) {
      return (
        <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
          <Trophy className="w-5 h-5" />
        </div>
      );
    }
    if (cat.includes('paper') || cat.includes('conference') || cat.includes('research')) {
      return (
        <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
          <FlaskConical className="w-5 h-5" />
        </div>
      );
    }
    if (cat.includes('sport') || cat.includes('athletic')) {
      return (
        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
          <Gamepad2 className="w-5 h-5" />
        </div>
      );
    }
    return (
      <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
        <Megaphone className="w-5 h-5" />
      </div>
    );
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header & New Request Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">On-Duty Requests</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Manage and track your official duty leaves for academic events.
          </p>
        </div>

        <button
          id="btn-od-list-new-request"
          onClick={onOpenApplyOD}
          className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:opacity-95 text-white text-xs font-semibold transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Request</span>
        </button>
      </div>

      {/* Filter Box */}
      <div className="bg-white border border-[#DCE8FD] rounded-3xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          
          {/* Search bar */}
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="input-search-od-requests"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by event name, location, or ID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 bg-slate-50/70 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] font-medium"
            />
          </div>

          {/* Academic Year Select */}
          <select
            value={globalAY}
            onChange={(e) => setGlobalAY(e.target.value)}
            className="w-full px-4 py-2.5 rounded-full border border-slate-200 bg-slate-50/70 text-xs text-slate-700 font-medium focus:outline-none focus:border-[#2563EB] cursor-pointer"
          >
            <option value="ALL">All Academic Years</option>
            <option value="2025-2026">Academic Year: 2025-26</option>
            <option value="2026-2027">Academic Year: 2026-27</option>
            <option value="2027-2028">Academic Year: 2027-28</option>
            <option value="2028-2029">Academic Year: 2028-29</option>
            <option value="2029-2030">Academic Year: 2029-30</option>
          </select>

          {/* Semester Select */}
          <select
            value={globalSem}
            onChange={(e) => setGlobalSem(e.target.value)}
            className="w-full px-4 py-2.5 rounded-full border border-slate-200 bg-slate-50/70 text-xs text-slate-700 font-medium focus:outline-none focus:border-[#2563EB] cursor-pointer"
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

        {/* Tab Pills Row */}
        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 flex-wrap">
          <button
            id="filter-tab-all"
            onClick={() => setActiveTabFilter('ALL')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeTabFilter === 'ALL'
                ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-xs'
                : 'bg-[#EFF6FF] text-slate-600 hover:text-[#1D4ED8]'
            }`}
          >
            All ({countAll})
          </button>

          <button
            id="filter-tab-pending"
            onClick={() => setActiveTabFilter('PENDING')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeTabFilter === 'PENDING'
                ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-xs'
                : 'bg-[#EFF6FF] text-slate-600 hover:text-[#1D4ED8]'
            }`}
          >
            Pending ({countPending})
          </button>

          <button
            id="filter-tab-approved"
            onClick={() => setActiveTabFilter('APPROVED')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeTabFilter === 'APPROVED'
                ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-xs'
                : 'bg-[#EFF6FF] text-slate-600 hover:text-[#1D4ED8]'
            }`}
          >
            Approved ({countApproved})
          </button>

          <button
            id="filter-tab-rejected"
            onClick={() => setActiveTabFilter('REJECTED')}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              activeTabFilter === 'REJECTED'
                ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-xs'
                : 'bg-[#EFF6FF] text-slate-600 hover:text-[#1D4ED8]'
            }`}
          >
            Rejected ({countRejected})
          </button>

          <div className="h-4 w-px bg-slate-200 mx-1 hidden sm:block"></div>

          {/* Scope Filters */}
          <button
            id="filter-scope-internal"
            onClick={() => setCategoryFilter(categoryFilter === 'Internal' ? 'ALL' : 'Internal')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              categoryFilter === 'Internal'
                ? 'bg-[#1D4ED8] text-white shadow-xs'
                : 'bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#E0ECFF] border border-[#BFDBFE]'
            }`}
          >
            <Building2 className="w-3 h-3" />
            Internal ({countInternal})
          </button>

          <button
            id="filter-scope-external"
            onClick={() => setCategoryFilter(categoryFilter === 'External' ? 'ALL' : 'External')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 ${
              categoryFilter === 'External'
                ? 'bg-[#2563EB] text-white shadow-xs'
                : 'bg-[#EFF6FF] text-[#2563EB] hover:bg-[#E0ECFF] border border-[#BFDBFE]'
            }`}
          >
            <Globe className="w-3 h-3" />
            External ({countExternal})
          </button>
        </div>
      </div>

      {/* OD Requests Data Table */}
      <div className="bg-white border border-[#DCE8FD] rounded-3xl overflow-hidden">
        
        {filteredODs.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-xs text-slate-500 font-medium">No OD requests found matching this tab filter.</p>
            <button
              onClick={onOpenApplyOD}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white text-xs font-semibold hover:opacity-95 cursor-pointer shadow-md shadow-blue-500/20"
            >
              <Plus className="w-3.5 h-3.5" /> Apply for New OD
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto p-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] text-[10px] uppercase font-bold text-[#1E40AF] tracking-wider">
                  <th className="py-3 px-5 rounded-l-xl">Type</th>
                  <th className="py-3 px-5">Event Details</th>
                  <th className="py-3 px-5">Date Range</th>
                  <th className="py-3 px-5">Submitted</th>
                  <th className="py-3 px-5 rounded-r-xl text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredODs.map((od, idx) => {
                  const reqCode = `REQ-23-01${42 + idx}`;
                  const isApproved = od.od_final_status === 'APPROVED';
                  const isRejected = od.advisor_status === 'REJECTED' || od.od_final_status === 'REJECTED';

                  return (
                    <tr
                      key={od.id}
                      onClick={() => onSelectODRequest(od)}
                      className="hover:bg-[#F7FAFF] transition-colors cursor-pointer"
                    >
                      {/* TYPE */}
                      <td className="py-4 px-6">
                        {renderCategoryIcon(od.event_category)}
                      </td>

                      {/* EVENT DETAILS */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="font-bold text-slate-900 text-xs">{od.event_name}</span>
                          {(od.od_category || 'External') === 'Internal' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              <Building2 className="w-2.5 h-2.5" /> Internal OD
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                              <Globe className="w-2.5 h-2.5" /> External OD
                            </span>
                          )}
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600">
                            {od.request_type}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {reqCode} • {od.event_category || 'Academic Event'}
                        </div>
                      </td>

                      {/* DATE RANGE */}
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-800">
                          {formatDateRange(od.from_date, od.to_date)}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {od.number_of_days} Day{(od.number_of_days || 0) > 1 ? 's' : ''}
                        </div>
                      </td>

                      {/* SUBMITTED */}
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-800">
                          {od.created_at.split('T')[0]}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Prof. Academic Advisor
                        </div>
                      </td>

                      {/* STATUS */}
                      <td className="py-4 px-6 text-right">
                        {isApproved ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5" /> APPROVED
                          </span>
                        ) : isRejected ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-red-50 text-red-700 border border-red-200">
                            <XCircle className="w-3.5 h-3.5" /> REJECTED
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <Clock className="w-3.5 h-3.5" /> PENDING
                          </span>
                        )}
                      </td>

                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}



      </div>

    </div>
  );
};
