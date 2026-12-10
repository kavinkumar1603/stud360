import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { LeaveApplication } from '../../types';
import { Plus, Search, Calendar, Clock, CheckCircle2, XCircle } from 'lucide-react';

interface LeaveApplicationsListViewProps {
  onOpenApplyLeave: () => void;
}

export const LeaveApplicationsListView: React.FC<LeaveApplicationsListViewProps> = ({ onOpenApplyLeave }) => {
  const { currentStudent, scopedLeaveApplications, advisors } = useApp();
  const [activeTabFilter, setActiveTabFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Fallback to empty array if scopedLeaveApplications is undefined
  const safeLeaves = scopedLeaveApplications || [];
  const myLeaves = safeLeaves.filter((l) => l.student_id === currentStudent.id);

  const getTutorName = (l: LeaveApplication) => {
    if (l.tutor_name) return l.tutor_name;
    if (l.tutor_id) {
      const tut = advisors?.find(a => a.id === l.tutor_id);
      if (tut) return tut.name;
    }
    if (currentStudent?.tutor_id) {
      const tut = advisors?.find(a => a.id === currentStudent.tutor_id);
      if (tut) return tut.name;
    }

    const roll = (l.student_roll || currentStudent?.roll_no || '').trim().toUpperCase();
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

  const getFinalStatus = (l: LeaveApplication) => {
    if (l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED') return 'APPROVED';
    if (l.tutor_status === 'REJECTED' && l.advisor_status === 'REJECTED') return 'REJECTED';
    if (l.tutor_status === 'REJECTED' || l.advisor_status === 'REJECTED') return 'REJECTED';
    return 'PENDING';
  };

  const filteredLeaves = myLeaves.filter((l) => {
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchPurpose = l.purpose.toLowerCase().includes(q);
      const matchType = l.leave_type.toLowerCase().includes(q);
      if (!matchPurpose && !matchType) return false;
    }
    if (activeTabFilter !== 'ALL' && getFinalStatus(l) !== activeTabFilter) return false;
    return true;
  });

  const getDisplayStatus = (l: LeaveApplication) => {
    if (l.tutor_status === 'APPROVED' || l.advisor_status === 'APPROVED') {
      return 'APPROVED';
    }
    if (l.tutor_status === 'REJECTED' && l.advisor_status === 'REJECTED') {
      return 'REJECTED';
    }
    if (l.tutor_status === 'REJECTED') return 'REJECTED (Tutor)';
    if (l.advisor_status === 'REJECTED') return 'REJECTED (Advisor)';
    return 'PENDING';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 ">Leave Applications</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">Manage and track your leave requests.</p>
        </div>
        <button
          onClick={onOpenApplyLeave}
          className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:opacity-95 text-white text-xs font-semibold transition-all shadow-md shadow-blue-500/20 flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Leave Request</span>
        </button>
      </div>

      <div className="bg-white border border-[#DCE8FD] rounded-3xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by purpose or type..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-slate-200 bg-slate-50/70 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 focus:border-[#2563EB] font-medium"
            />
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] overflow-x-auto">
          {['ALL', 'PENDING', 'APPROVED', 'REJECTED'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTabFilter(tab as any)}
              className={`${activeTabFilter === tab ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-xs' : 'text-slate-600 hover:text-[#1D4ED8]'} px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Table View */}
      <div className="bg-white border border-[#DCE8FD] rounded-3xl overflow-hidden">
        {filteredLeaves.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-xs text-slate-500 font-medium">No leave applications found matching this filter.</p>
            <button
              onClick={onOpenApplyLeave}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white text-xs font-semibold hover:opacity-95 cursor-pointer shadow-md shadow-blue-500/20"
            >
              <Plus className="w-3.5 h-3.5" /> Apply for Leave
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto p-2">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] text-[10px] uppercase font-bold text-[#1E40AF] tracking-wider">
                  <th className="py-3 px-5 rounded-l-xl">Leave Type</th>
                  <th className="py-3 px-5">Purpose</th>
                  <th className="py-3 px-5">Date Range</th>
                  <th className="py-3 px-5 rounded-r-xl text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredLeaves.map((l) => (
                  <tr key={l.id} className="hover:bg-[#F7FAFF] transition-colors">
                    {/* LEAVE TYPE */}
                    <td className="py-4 px-5">
                      <div className="font-bold text-slate-900 text-xs">{l.leave_type} Leave</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{l.scholar_type}</div>
                      {getTutorName(l) && (
                        <div className="text-[10px] text-[#2563EB] font-semibold mt-1">
                          Tutor: {getTutorName(l)}
                        </div>
                      )}
                    </td>

                    {/* PURPOSE */}
                    <td className="py-4 px-6">
                      <div className="text-slate-600 line-clamp-2 max-w-xs">{l.purpose}</div>
                    </td>

                    {/* DATE RANGE */}
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-800">
                        {l.from_date ? `${l.from_date} to ${l.to_date}` : l.on_date}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {l.no_of_days} Day(s)
                      </div>
                    </td>

                    {/* STATUS */}
                    <td className="py-4 px-6 text-right">
                      <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        getFinalStatus(l) === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                        getFinalStatus(l) === 'REJECTED' ? 'bg-rose-100 text-rose-800' :
                        'bg-amber-100 text-amber-800'
                      }`}>
                        {getFinalStatus(l) === 'APPROVED' && <CheckCircle2 className="w-3 h-3" />}
                        {getFinalStatus(l) === 'REJECTED' && <XCircle className="w-3 h-3" />}
                        {getFinalStatus(l) === 'PENDING' && <Clock className="w-3 h-3" />}
                        <span>{getDisplayStatus(l)}</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
