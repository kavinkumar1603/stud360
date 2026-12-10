'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Internship } from '../../types';
import { Plus, Briefcase, Building2, MapPin, Calendar, ArrowUpRight, User } from 'lucide-react';

interface InternshipsListViewProps {
  onOpenAddInternship: () => void;
  onSelectInternship: (internship: Internship) => void;
}

export const InternshipsListView: React.FC<InternshipsListViewProps> = ({
  onOpenAddInternship,
  onSelectInternship
}) => {
  const { scopedInternships: internships } = useApp();
  const [filter, setFilter] = useState<'All' | 'Internal' | 'External' | 'Ongoing' | 'Completed'>('All');

  const total = internships.length;
  const internal = internships.filter((i) => i.internship_type === 'Internal').length;
  const external = internships.filter((i) => i.internship_type === 'External').length;
  const ongoing = internships.filter((i) => i.status === 'Ongoing').length;
  const completed = internships.filter((i) => i.status === 'Completed').length;

  const filteredInternships = internships.filter((i) => {
    if (filter === 'All') return true;
    if (filter === 'Internal') return i.internship_type === 'Internal';
    if (filter === 'External') return i.internship_type === 'External';
    if (filter === 'Ongoing') return i.status === 'Ongoing';
    if (filter === 'Completed') return i.status === 'Completed';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-2xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </span>
            My Internships
          </h1>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Track and manage your professional and academic internship experience
          </p>
        </div>
        <button
          onClick={onOpenAddInternship}
          className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:opacity-95 text-white text-xs font-semibold shadow-md shadow-blue-500/20 transition-all active:scale-95 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Internship
        </button>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="p-5 rounded-3xl border border-[#DCE8FD] bg-white">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total</p>
          <p className="text-3xl font-extrabold text-slate-900">{total}</p>
        </div>
        <div className="p-5 rounded-3xl border border-[#DBEAFE] bg-[#EFF6FF]/70">
          <p className="text-[11px] font-bold text-[#2563EB] uppercase tracking-wider mb-1">Internal</p>
          <p className="text-3xl font-extrabold text-[#1D4ED8]">{internal}</p>
        </div>
        <div className="p-5 rounded-3xl border border-[#DCE8FD] bg-white">
          <p className="text-[11px] font-bold text-[#60A5FA] uppercase tracking-wider mb-1">External</p>
          <p className="text-3xl font-extrabold text-slate-900">{external}</p>
        </div>
        <div className="p-5 rounded-3xl border border-[#DCE8FD] bg-white">
          <p className="text-[11px] font-bold text-amber-600 uppercase tracking-wider mb-1">Ongoing</p>
          <p className="text-3xl font-extrabold text-amber-700">{ongoing}</p>
        </div>
        <div className="p-5 rounded-3xl border border-[#DCE8FD] bg-white">
          <p className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider mb-1">Completed</p>
          <p className="text-3xl font-extrabold text-emerald-700">{completed}</p>
        </div>
      </div>

      {/* Pill Filters */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-full bg-[#EFF6FF] border border-[#DBEAFE]">
        {(['All', 'Internal', 'External', 'Ongoing', 'Completed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
              filter === f
                ? 'bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-white shadow-sm'
                : 'text-slate-600 hover:text-[#1D4ED8]'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* List */}
      {filteredInternships.length === 0 ? (
        <div className="bg-white border border-dashed border-[#BFDBFE] rounded-3xl p-12 text-center flex flex-col items-center">
          <div className="w-14 h-14 bg-[#EFF6FF] rounded-full flex items-center justify-center mb-4">
            <Briefcase className="w-6 h-6 text-[#2563EB]" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">No internships found</h3>
          <p className="text-xs text-slate-500 max-w-sm mb-6">
            You don&apos;t have any {filter !== 'All' ? filter.toLowerCase() : ''} internship records yet. Click below to add one.
          </p>
          <button
            onClick={onOpenAddInternship}
            className="px-5 py-2.5 bg-[#EFF6FF] text-[#1D4ED8] font-bold rounded-full hover:bg-[#E0ECFF] transition-colors text-xs cursor-pointer"
          >
            + Add New Record
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredInternships.map((internship) => (
            <div
              key={internship.id}
              onClick={() => onSelectInternship(internship)}
              className="bg-white rounded-3xl border border-[#DCE8FD] hover:border-[#93C5FD] transition-all cursor-pointer group flex flex-col overflow-hidden"
            >
              {/* Card Header */}
              <div className="p-5 border-b border-slate-100">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-[#EFF6FF] text-[#1D4ED8] text-[10px] font-bold uppercase tracking-wider rounded-full">
                      {internship.internship_type}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full ${
                        internship.status === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {internship.status}
                    </span>
                    <span className={`px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-md ${
                      internship.advisor_status === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                        : internship.advisor_status === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700 border border-rose-200/60'
                          : 'bg-slate-100 text-slate-600'
                    }`}>
                      {internship.advisor_status === 'APPROVED' ? 'Approved' : internship.advisor_status === 'REJECTED' ? 'Rejected' : 'Pending'}
                    </span>
                  </div>
                  <div className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 group-hover:bg-[#EFF6FF] group-hover:text-[#2563EB] group-hover:border-[#BFDBFE] transition-colors shrink-0">
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                </div>
                <h3 className="text-base font-bold text-slate-900 line-clamp-2 leading-snug mb-1 group-hover:text-[#1D4ED8] transition-colors">
                  {internship.title}
                </h3>
                <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
                  <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{internship.organization}</span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 bg-[#F7FAFF] flex-1 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-slate-600 font-medium">
                    <Calendar className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{internship.start_date}</span>
                  </div>
                  <span className="text-slate-300">→</span>
                  <div className="text-slate-600 font-semibold">
                    {internship.status === 'Ongoing' ? (
                      <span className="text-[#2563EB]">Present</span>
                    ) : (
                      <span>{internship.end_date}</span>
                    )}
                  </div>
                </div>

                {internship.domain && (
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-medium truncate">{internship.domain}</span>
                  </div>
                )}

                {internship.mentors && internship.mentors.length > 0 && internship.mentors[0].name && (
                  <div className="flex items-center gap-1.5 text-slate-600">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-medium truncate">
                      {internship.mentors[0].name}
                      {internship.mentors.length > 1 && (
                        <span className="text-slate-400 ml-1">(+{internship.mentors.length - 1})</span>
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
