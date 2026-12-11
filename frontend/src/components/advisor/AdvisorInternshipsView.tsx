'use client';

import React, { useState, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { Internship } from '../../types';
import {
  Briefcase,
  Building2,
  Calendar,
  MapPin,
  Search,
  ExternalLink,
  User,
  Users,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  ArrowUpRight,
  Download,
  Check,
  X,
  XCircle
} from 'lucide-react';

interface AdvisorInternshipsViewProps {
  onSelectInternship: (internship: Internship) => void;
}

export const AdvisorInternshipsView: React.FC<AdvisorInternshipsViewProps> = ({
  onSelectInternship
}) => {
  const { currentAdvisor, scopedInternships: internships, students, advisorReviewInternship } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Ongoing' | 'Completed'>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Internal' | 'External'>('ALL');
  const [approvalFilter, setApprovalFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [scopeFilter, setScopeFilter] = useState<'COHORT' | 'ALL'>('COHORT');
  const [locationTypeFilter, setLocationTypeFilter] = useState<string>('ALL');
  const [reviewingId, setReviewingId] = useState<string | null>(null);

  const isTutor = currentAdvisor?.title === 'tutor';

  // Check if a student belongs to the advisor/tutor's cohort or batch
  const isBatchStudent = (studentId?: string, studentRoll?: string) => {
    if (!currentAdvisor) return false;
    if (studentId && students.some(s => s.id === studentId && (s.tutor_id === currentAdvisor.id || s.advisor_id === currentAdvisor.id))) return true;
    const s = students.find(st => st.id === studentId);
    const roll = (studentRoll || s?.roll_no || '').trim().toUpperCase();
    if (roll && currentAdvisor.email) {
      if (currentAdvisor.email.includes('kirubakaran') && /^24CS0(7[1-9]|8[0-9]|9[0-4])$/.test(roll)) return true;
      if (currentAdvisor.email.includes('geetha') && (/^24CS0(9[5-9])$/.test(roll) || /^24CS1(0[1-9]|1[0-9]|20)$/.test(roll))) return true;
    }
    return false;
  };

  const isCohortInternship = (item: Internship) => {
    if (!currentAdvisor) return true;
    if (item.student_advisor_id === currentAdvisor.id || item.student_tutor_id === currentAdvisor.id) return true;
    if (isBatchStudent(item.student_id, item.student_roll)) return true;
    if (students.some(s => s.id === item.student_id && (s.advisor_id === currentAdvisor.id || s.tutor_id === currentAdvisor.id))) return true;
    return false;
  };

  // Resolve student display information for any internship
  const getStudentInfo = (item: Internship) => {
    const student = students.find(s => s.id === item.student_id);
    return {
      name: item.student_name || student?.name || 'Unknown Student',
      roll: item.student_roll || student?.roll_no || 'N/A',
      dept: item.student_dept || student?.department || '',
      section: item.student_section || student?.section || '',
      avatar: item.student_avatar || student?.avatar || ''
    };
  };

  // Filtered internships
  const filteredInternships = useMemo(() => {
    return (internships || []).filter(item => {
      // Cohort scoping
      if (scopeFilter === 'COHORT' && !isCohortInternship(item)) {
        return false;
      }

      // Status filter
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }

      // Type filter
      if (typeFilter !== 'ALL' && item.internship_type !== typeFilter) {
        return false;
      }

      // Approval filter
      const itemApproval = item.advisor_status || 'PENDING';
      if (approvalFilter !== 'ALL' && itemApproval !== approvalFilter) {
        return false;
      }

      // Location type filter
      if (locationTypeFilter !== 'ALL' && item.location_type !== locationTypeFilter) {
        return false;
      }

      // Text search
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const studentInfo = getStudentInfo(item);
        const matchesStudent = studentInfo.name.toLowerCase().includes(query) || studentInfo.roll.toLowerCase().includes(query);
        const matchesOrg = item.organization?.toLowerCase().includes(query);
        const matchesTitle = item.title?.toLowerCase().includes(query);
        const matchesSkills = item.skills_used?.toLowerCase().includes(query);
        const matchesDomain = item.domain?.toLowerCase().includes(query);
        if (!matchesStudent && !matchesOrg && !matchesTitle && !matchesSkills && !matchesDomain) {
          return false;
        }
      }

      return true;
    });
  }, [internships, scopeFilter, statusFilter, typeFilter, approvalFilter, locationTypeFilter, searchQuery, students, currentAdvisor]);

  const handleQuickReview = async (e: React.MouseEvent, id: string, status: 'APPROVED' | 'REJECTED') => {
    e.stopPropagation();
    setReviewingId(id);
    await advisorReviewInternship(id, status);
    setReviewingId(null);
  };

  // Cohort statistics
  const cohortList = (internships || []).filter(isCohortInternship);
  const totalCohort = cohortList.length;
  const ongoingCount = cohortList.filter(i => i.status === 'Ongoing').length;
  const completedCount = cohortList.filter(i => i.status === 'Completed').length;
  const internalCount = cohortList.filter(i => i.internship_type === 'Internal').length;
  const externalCount = cohortList.filter(i => i.internship_type === 'External').length;

  const calculateDuration = (start: string, end?: string, status?: string) => {
    if (!start) return '';
    const startDate = new Date(start);
    const endDate = status === 'Ongoing' || !end ? new Date() : new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (status === 'Ongoing') {
      return `${diffDays} Days (Active)`;
    }
    return `${diffDays} Days`;
  };

  // CSV export functionality
  const exportToCSV = () => {
    if (!filteredInternships.length) return;
    const headers = ['Student Name', 'Roll Number', 'Department', 'Title', 'Organization', 'Type', 'Status', 'Approval Status', 'Start Date', 'End Date', 'Location Mode', 'Mentor Name', 'Mentor Email'];
    const rows = filteredInternships.map(i => {
      const st = getStudentInfo(i);
      const mentor = i.mentors && i.mentors[0] ? i.mentors[0] : { name: '', email: '' };
      return [
        `"${st.name}"`,
        `"${st.roll}"`,
        `"${st.dept}"`,
        `"${i.title || ''}"`,
        `"${i.organization || ''}"`,
        `"${i.internship_type || ''}"`,
        `"${i.status || ''}"`,
        `"${i.advisor_status || 'PENDING'}"`,
        `"${i.start_date || ''}"`,
        `"${i.end_date || ''}"`,
        `"${i.location_type || ''}"`,
        `"${mentor.name || ''}"`,
        `"${mentor.email || ''}"`
      ].join(',');
    });
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `student_internships_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      
      {/* Page Header */}
      <div className="bg-white p-6 rounded-3xl border border-[#E8D8C8] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#FAF6F2] text-[#92400E] flex items-center justify-center font-bold">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">Student Internships</h1>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Monitor and verify industry internships, practical training, and work experience of students
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={exportToCSV}
            disabled={filteredInternships.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-[#92400E] to-[#78350F] text-white text-xs font-semibold hover:opacity-95 disabled:opacity-50 transition-all cursor-pointer shadow-md shadow-amber-800/20"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="p-5 bg-sky-50/70 rounded-3xl border border-sky-200/80 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-sky-600 uppercase tracking-wider">Cohort Records</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-sky-900">{totalCohort}</span>
            <span className="text-xs font-semibold text-sky-600">Total</span>
          </div>
        </div>

        <div className="p-5 bg-[#FAF6F2] rounded-3xl border border-[#E8D8C8] flex flex-col justify-between">
          <div className="flex items-center justify-between text-[#92400E]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Ongoing</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-[#78350F]">{ongoingCount}</span>
            <span className="text-xs font-semibold text-[#92400E]">Active</span>
          </div>
        </div>

        <div className="p-5 bg-emerald-50/70 rounded-3xl border border-emerald-200/80 flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[11px] font-bold uppercase tracking-wider">Completed</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-emerald-700">{completedCount}</span>
            <span className="text-xs font-semibold text-emerald-600">Finished</span>
          </div>
        </div>

        <div className="p-5 bg-indigo-50/70 rounded-3xl border border-indigo-200/80 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">Internal Training</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-indigo-900">{internalCount}</span>
            <span className="text-xs font-semibold text-indigo-500">In-house</span>
          </div>
        </div>

        <div className="p-5 bg-amber-50/70 rounded-3xl border border-amber-200/80 flex flex-col justify-between">
          <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">External Industry</span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-extrabold text-amber-900">{externalCount}</span>
            <span className="text-xs font-semibold text-amber-600">Industry</span>
          </div>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white p-5 rounded-3xl border border-[#E8D8C8] space-y-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search by student, roll no, company, skills..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#92400E]/20 focus:border-[#92400E] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>

          {/* Cohort Scoping Toggle */}
          <div className="flex items-center gap-1 bg-[#FAF6F2] border border-[#E8D8C8] p-1 rounded-full self-stretch md:self-auto">
            <button
              onClick={() => setScopeFilter('COHORT')}
              className={`flex-1 md:flex-initial px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                scopeFilter === 'COHORT'
                  ? 'bg-[#92400E] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#78350F]'
              }`}
            >
              My Cohort ({totalCohort})
            </button>
            <button
              onClick={() => setScopeFilter('ALL')}
              className={`flex-1 md:flex-initial px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                scopeFilter === 'ALL'
                  ? 'bg-[#92400E] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#78350F]'
              }`}
            >
              All Students ({(internships || []).length})
            </button>
          </div>
        </div>

        {/* Compact Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-100">
          {/* Primary Segmented Approval Bar */}
          <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#FAF6F2] border border-[#E8D8C8] w-fit overflow-x-auto">
            {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((a) => (
              <button
                key={a}
                onClick={() => setApprovalFilter(a)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  approvalFilter === a
                    ? 'bg-gradient-to-r from-[#92400E] to-[#78350F] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#78350F]'
                }`}
              >
                {a === 'ALL' ? 'All Approvals' : a.charAt(0) + a.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {/* Secondary Compact Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'Ongoing' | 'Completed')}
              aria-label="Filter by status"
              className="px-3.5 py-2 bg-[#FDFBF9] border border-[#E8D8C8] rounded-full text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#92400E] cursor-pointer"
            >
              <option value="ALL">Status: All</option>
              <option value="Ongoing">Status: Ongoing</option>
              <option value="Completed">Status: Completed</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | 'Internal' | 'External')}
              aria-label="Filter by type"
              className="px-3.5 py-2 bg-[#FDFBF9] border border-[#E8D8C8] rounded-full text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#92400E] cursor-pointer"
            >
              <option value="ALL">Type: All</option>
              <option value="Internal">Type: Internal</option>
              <option value="External">Type: External</option>
            </select>

            <select
              value={locationTypeFilter}
              onChange={(e) => setLocationTypeFilter(e.target.value)}
              aria-label="Filter by mode"
              className="px-3.5 py-2 bg-[#FDFBF9] border border-[#E8D8C8] rounded-full text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#92400E] cursor-pointer"
            >
              <option value="ALL">Mode: All</option>
              <option value="On-site">Mode: On-site</option>
              <option value="Remote">Mode: Remote</option>
              <option value="Hybrid">Mode: Hybrid</option>
            </select>

            {(statusFilter !== 'ALL' ||
              typeFilter !== 'ALL' ||
              approvalFilter !== 'ALL' ||
              locationTypeFilter !== 'ALL' ||
              searchQuery) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('ALL');
                  setTypeFilter('ALL');
                  setApprovalFilter('ALL');
                  setLocationTypeFilter('ALL');
                }}
                className="px-3.5 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold transition-colors cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Internship Cards Grid */}
      {filteredInternships.length === 0 ? (
        <div className="bg-white border border-dashed border-[#E8D8C8] rounded-3xl p-16 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-full bg-[#FAF6F2] flex items-center justify-center mb-4">
            <Briefcase className="w-8 h-8 text-[#92400E]" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">No internships found</h3>
          <p className="text-xs text-slate-500 max-w-md">
            {searchQuery || statusFilter !== 'ALL' || typeFilter !== 'ALL'
              ? 'No student internship records matched your current filters. Try changing or clearing filters.'
              : 'There are currently no internship submissions logged for your students.'}
          </p>
          {(searchQuery || statusFilter !== 'ALL' || typeFilter !== 'ALL' || approvalFilter !== 'ALL' || locationTypeFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
                setTypeFilter('ALL');
                setApprovalFilter('ALL');
                setLocationTypeFilter('ALL');
              }}
              className="mt-4 px-5 py-2 bg-[#FAF6F2] text-[#78350F] text-xs font-bold rounded-full hover:bg-[#EFE3D5] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredInternships.map((item) => {
            const st = getStudentInfo(item);
            const durationStr = calculateDuration(item.start_date, item.end_date, item.status);
            const hasDocs = !!(item.documents?.offer_letter || item.documents?.completion_certificate || item.documents?.internship_report);
            const approvalStatus = item.advisor_status || 'PENDING';
            const isReviewing = reviewingId === item.id;

            return (
              <div
                key={item.id}
                onClick={() => onSelectInternship(item)}
                className="bg-white rounded-3xl border border-[#E8D8C8] hover:border-[#92400E]/60 hover:shadow-lg hover:shadow-amber-950/5 transition-all duration-200 cursor-pointer flex flex-col justify-between p-5 gap-4 group"
              >
                {/* Top Row: Student + Single Approval Pill */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-[#FAF6F2] border border-[#E8D8C8] text-[#78350F] font-extrabold text-xs flex items-center justify-center shrink-0">
                      {st.name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate group-hover:text-[#78350F] transition-colors">
                        {st.name}
                      </p>
                      <p className="text-[11px] text-slate-400 font-medium truncate">
                        {st.roll} • {st.dept} {st.section ? `(${st.section})` : ''}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                      approvalStatus === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700'
                        : approvalStatus === 'REJECTED'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        approvalStatus === 'APPROVED'
                          ? 'bg-emerald-500'
                          : approvalStatus === 'REJECTED'
                            ? 'bg-rose-500'
                            : 'bg-amber-500'
                      }`}
                    />
                    {approvalStatus === 'APPROVED' ? 'Approved' : approvalStatus === 'REJECTED' ? 'Rejected' : 'Pending'}
                  </span>
                </div>

                {/* Role & Organization Hero */}
                <div className="space-y-1.5">
                  <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#78350F] transition-colors line-clamp-1">
                    {item.title}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 font-semibold">
                    <Building2 className="w-3.5 h-3.5 text-[#92400E] shrink-0" />
                    <span className="truncate">{item.organization}</span>
                    {item.company_website && (
                      <a
                        href={item.company_website.startsWith('http') ? item.company_website : `https://${item.company_website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-slate-400 hover:text-[#92400E] ml-0.5 shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-slate-400 pt-0.5">
                    {item.internship_type}
                    {item.location_type ? ` • ${item.location_type}` : ''}
                    {' • '}
                    <span className={item.status === 'Completed' ? 'text-emerald-600 font-semibold' : 'text-[#92400E] font-semibold'}>
                      {item.status}
                    </span>
                  </p>
                </div>

                {/* Soft Bento Metadata Box */}
                <div className="bg-[#FDFBF9] border border-[#E8D8C8] rounded-2xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-slate-600 font-medium min-w-0 truncate">
                      <Calendar className="w-3.5 h-3.5 text-[#92400E] shrink-0" />
                      <span className="truncate">
                        {item.start_date} → {item.status === 'Ongoing' ? 'Present' : item.end_date || 'N/A'}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-[#78350F] bg-white border border-[#E8D8C8] px-2 py-0.5 rounded-full shrink-0">
                      {durationStr}
                    </span>
                  </div>

                  {(item.mentors?.[0]?.name || hasDocs) && (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E8D8C8] text-[11px]">
                      {item.mentors?.[0]?.name ? (
                        <span className="text-slate-500 truncate">
                          Mentor: <strong className="text-slate-800">{item.mentors[0].name}</strong>
                        </span>
                      ) : (
                        <span className="text-slate-400">No mentor</span>
                      )}

                      {hasDocs && (
                        <div className="flex items-center gap-1 shrink-0">
                          {item.documents?.offer_letter && (
                            <span className="px-2 py-0.5 bg-white border border-[#E8D8C8] text-[#78350F] rounded-full text-[9px] font-bold">
                              Offer
                            </span>
                          )}
                          {item.documents?.completion_certificate && (
                            <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 rounded-full text-[9px] font-bold">
                              Cert
                            </span>
                          )}
                          {item.documents?.internship_report && (
                            <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full text-[9px] font-bold">
                              Report
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Minimalist Footer */}
                <div className="pt-1 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#78350F] group-hover:translate-x-0.5 transition-transform">
                    <span>View Details</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#92400E]" />
                  </span>

                  <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                    {approvalStatus !== 'APPROVED' && (
                      <button
                        type="button"
                        disabled={isReviewing}
                        onClick={(e) => handleQuickReview(e, item.id, 'APPROVED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#92400E] to-[#78350F] hover:opacity-95 disabled:opacity-50 text-white text-[11px] font-bold shadow-xs transition-all cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                    )}
                    {approvalStatus === 'PENDING' && (
                      <button
                        type="button"
                        disabled={isReviewing}
                        onClick={(e) => handleQuickReview(e, item.id, 'REJECTED')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white hover:bg-rose-50 border border-rose-200 disabled:opacity-50 text-rose-600 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
