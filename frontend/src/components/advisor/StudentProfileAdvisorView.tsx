'use client';

import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { ODRequest, Student, Internship } from '../../types';
import { StatusPill } from '../StatusPill';
import { formatDateRange } from '../../utils/validation';
import { ArrowLeft, FileText, Mail, ChevronRight, Briefcase, Building2, Calendar, MapPin } from 'lucide-react';

interface StudentProfileAdvisorViewProps {
  student: Student;
  onBack: () => void;
  onSelectODRequest: (od: ODRequest) => void;
  onSelectInternship?: (internship: Internship) => void;
}

export const StudentProfileAdvisorView: React.FC<StudentProfileAdvisorViewProps> = ({
  student,
  onBack,
  onSelectODRequest,
  onSelectInternship
}) => {
  const { odRequests, internships } = useApp();

  const [activeTab, setActiveTab] = useState<'od_history' | 'internships'>('od_history');

  // Find all OD history for this student
  const studentODHistory = odRequests.filter(
    (od) => od.student_id === student.id || od.team_members?.some((m) => m.student_id === student.id)
  );

  // Find all Internships for this student
  const studentInternships = (internships || []).filter(
    (i) => i.student_id === student.id
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      
      {/* Top Navigation */}
      <button
        id="btn-back-students-list"
        onClick={onBack}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Advisee List</span>
      </button>

      {/* Student Profile Overview Card */}
      <div className="bg-white border border-[#E8D8C8] rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-6">
        <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#92400E] to-[#78350F] text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-md shadow-amber-800/20">
          {student.name.split(' ').map((n) => n[0]).join('')}
        </div>

        <div className="space-y-1 text-center sm:text-left flex-1">
          <div className="flex items-center justify-center sm:justify-start gap-2">
            <h1 className="text-xl font-bold text-slate-900">{student.name}</h1>
            <span className="px-3 py-0.5 rounded-full text-xs font-bold bg-[#FAF6F2] text-[#78350F] border border-[#E8D8C8]">
              Advisee Profile
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Roll Number: <span className="font-semibold text-slate-800">{student.roll_no}</span> • {student.department} • {student.semester}
          </p>
          <p className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-1">
            <Mail className="w-3.5 h-3.5 text-slate-400" />
            <span>{student.email}</span>
          </p>
        </div>
      </div>

      {/* Tabs: OD History & Internships */}
      <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#FAF6F2] border border-[#E8D8C8]">
        <button
          id="tab-advisor-student-od"
          onClick={() => setActiveTab('od_history')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'od_history'
              ? 'bg-gradient-to-r from-[#92400E] to-[#78350F] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#78350F]'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>OD History ({studentODHistory.length})</span>
        </button>

        <button
          id="tab-advisor-student-internships"
          onClick={() => setActiveTab('internships')}
          className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'internships'
              ? 'bg-gradient-to-r from-[#92400E] to-[#78350F] text-white shadow-xs'
              : 'text-slate-600 hover:text-[#78350F]'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>Internships ({studentInternships.length})</span>
        </button>
      </div>

      {/* Tab Content 1: OD History */}
      {activeTab === 'od_history' && (
        <div>
          {studentODHistory.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2 text-slate-500 text-xs">
              No OD applications on record for this student.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 shadow-xs overflow-hidden">
              {studentODHistory.map((od) => (
                <div
                  key={od.id}
                  onClick={() => onSelectODRequest(od)}
                  className="p-4 hover:bg-slate-50 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
                        {od.request_type}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {od.event_name}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatDateRange(od.from_date, od.to_date)} • {od.academic_year} ({od.semester})
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <StatusPill type="OD" odRequest={od} />
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Content 2: Internships */}
      {activeTab === 'internships' && (
        <div>
          {studentInternships.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2 text-slate-500 text-xs">
              No internship records found for this student.
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 shadow-xs overflow-hidden">
              {studentInternships.map((internship) => (
                <div
                  key={internship.id}
                  onClick={() => onSelectInternship?.(internship)}
                  className="p-4 hover:bg-slate-50 transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
                        {internship.internship_type}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        internship.status === 'Completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}>
                        {internship.status}
                      </span>
                      <h3 className="text-sm font-bold text-slate-900 truncate group-hover:text-amber-700 transition-colors">
                        {internship.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 flex-wrap">
                      <span className="flex items-center gap-1 font-medium text-slate-700">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {internship.organization}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {internship.start_date} → {internship.status === 'Ongoing' ? 'Present' : internship.end_date || 'N/A'}
                      </span>
                      {internship.location_type && (
                        <>
                          <span>•</span>
                          <span>{internship.location_type}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-bold text-amber-700 group-hover:underline">
                      View Details
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
