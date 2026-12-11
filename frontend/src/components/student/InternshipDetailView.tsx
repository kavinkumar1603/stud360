'use client';

import React, { useState } from 'react';
import { Internship } from '../../types';
import { ArrowLeft, Briefcase, Calendar, MapPin, Building2, User, Mail, Phone, ExternalLink, Pencil, Trash2, FileText, Download, CheckCircle2, XCircle, Clock, Check, X, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface InternshipDetailViewProps {
  internship: Internship;
  onBack: () => void;
  onEdit?: (internship: Internship) => void;
  canEdit?: boolean;
}

export const InternshipDetailView: React.FC<InternshipDetailViewProps> = ({ internship, onBack, onEdit, canEdit = true }) => {
  const { internships, deleteInternship, advisorReviewInternship, students, role } = useApp();

  // Keep live state in sync after approval/rejection
  const currentInternship = internships.find(i => i.id === internship.id) || internship;
  const approvalStatus = currentInternship.advisor_status || 'PENDING';

  const [remarksInput, setRemarksInput] = useState(currentInternship.advisor_remarks || '');
  const [isReviewPending, setIsReviewPending] = useState(false);

  const isAdvisor = role === 'ADVISOR';
  const theme = isAdvisor
    ? {
        cardBorder: 'border-[#E8D8C8]',
        softBg: 'bg-[#FAF6F2]',
        accentText: 'text-[#92400E]',
        accentHover: 'hover:text-[#78350F]',
        pillBg: 'bg-[#FAF6F2] text-[#78350F] border-[#E8D8C8]',
        avatarGrad: 'from-[#92400E] to-[#78350F]',
        bannerGrad: 'from-[#92400E] to-[#78350F]',
        bannerSub: 'text-amber-100',
        editBtn: 'bg-[#FAF6F2] text-[#78350F] hover:bg-[#EFE3D5]'
      }
    : {
        cardBorder: 'border-[#DCE8FD]',
        softBg: 'bg-[#EFF6FF]',
        accentText: 'text-[#2563EB]',
        accentHover: 'hover:text-[#1D4ED8]',
        pillBg: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
        avatarGrad: 'from-[#2563EB] to-[#1D4ED8]',
        bannerGrad: 'from-[#2563EB] to-[#1D4ED8]',
        bannerSub: 'text-violet-100',
        editBtn: 'bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#E0ECFF]'
      };
  // Resolve student details
  const student = students.find(s => s.id === currentInternship.student_id);
  const studentName = currentInternship.student_name || student?.name || 'Student';
  const studentRoll = currentInternship.student_roll || student?.roll_no || '';
  const studentDept = currentInternship.student_dept || student?.department || '';
  const studentSection = currentInternship.student_section || student?.section || '';
  const studentEmail = student?.email || '';

  const calculateDuration = (start: string, end?: string, status?: string) => {
    if (!start) return '';
    const startDate = new Date(start);
    const endDate = status === 'Ongoing' || !end ? new Date() : new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (status === 'Ongoing') {
      return `${diffDays} Days (Ongoing)`;
    }
    return `${diffDays} Days`;
  };

  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this internship record?')) {
      await deleteInternship(currentInternship.id);
      onBack();
    }
  };

  const handleReview = async (status: 'APPROVED' | 'REJECTED') => {
    setIsReviewPending(true);
    await advisorReviewInternship(
      currentInternship.id,
      status,
      remarksInput.trim() || (status === 'APPROVED' ? 'Approved by Faculty Advisor' : '')
    );
    setIsReviewPending(false);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900 transition-colors w-fit cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Internships
        </button>
        <div className="flex items-center gap-2">
          {canEdit && onEdit && (
            <button
              onClick={() => onEdit(currentInternship)}
              className={`flex items-center gap-2 px-4 py-2 ${theme.editBtn} rounded-full text-xs font-bold transition-colors cursor-pointer`}
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
          )}
          <button
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2 bg-rose-50 text-rose-700 hover:bg-rose-100 rounded-full text-xs font-bold transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Student Profile Card (Shown for Advisor or when student details are available) */}
      {(studentName !== 'Student' || studentRoll) && (
        <div className={`bg-white rounded-3xl border ${theme.cardBorder} p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4`}>
          <div className="flex items-center gap-3.5">
            <div className={`w-12 h-12 rounded-full bg-gradient-to-tr ${theme.avatarGrad} text-white font-bold flex items-center justify-center text-sm`}>
              {studentName.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold text-slate-900">{studentName}</h2>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${theme.pillBg}`}>
                  Student Intern
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Roll: <strong className="text-slate-700">{studentRoll}</strong> • {studentDept} {studentSection ? `(${studentSection})` : ''}
              </p>
            </div>
          </div>
          {studentEmail && (
            <a
              href={`mailto:${studentEmail}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-full text-xs font-semibold text-slate-700 transition-colors w-fit"
            >
              <Mail className="w-3.5 h-3.5 text-slate-500" />
              <span>{studentEmail}</span>
            </a>
          )}
        </div>
      )}

      {/* Advisor Approval Panel */}
      {role === 'ADVISOR' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Advisor Verification & Approval</h3>
                <p className="text-xs text-slate-500">Approve or reject this student internship submission</p>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider w-fit ${
              approvalStatus === 'APPROVED'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : approvalStatus === 'REJECTED'
                  ? 'bg-rose-50 text-rose-700 border border-rose-200'
                  : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}>
              {approvalStatus === 'APPROVED' ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : approvalStatus === 'REJECTED' ? (
                <XCircle className="w-3.5 h-3.5" />
              ) : (
                <Clock className="w-3.5 h-3.5" />
              )}
              {approvalStatus === 'APPROVED' ? 'Approved' : approvalStatus === 'REJECTED' ? 'Rejected' : 'Pending Approval'}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <input
              type="text"
              value={remarksInput}
              onChange={(e) => setRemarksInput(e.target.value)}
              placeholder="Optional verification remarks..."
              className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isReviewPending || approvalStatus === 'APPROVED'}
                onClick={() => handleReview('APPROVED')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{approvalStatus === 'APPROVED' ? 'Approved' : 'Approve'}</span>
              </button>
              <button
                type="button"
                disabled={isReviewPending || approvalStatus === 'REJECTED'}
                onClick={() => handleReview('REJECTED')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 disabled:opacity-50 disabled:cursor-not-allowed text-rose-700 text-xs font-bold transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>{approvalStatus === 'REJECTED' ? 'Rejected' : 'Reject'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Details Card */}
      <div className={`bg-white rounded-3xl border ${theme.cardBorder} overflow-hidden`}>
        
        {/* Banner / Title section */}
        <div className={`bg-gradient-to-r ${theme.bannerGrad} px-6 py-8 text-white relative`}>
          <div className="flex flex-wrap gap-2 mb-4">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur-md border border-white/10 uppercase tracking-wide">
              {currentInternship.internship_type} Internship
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md border uppercase tracking-wide ${
              currentInternship.status === 'Completed' ? 'bg-emerald-500/25 border-emerald-300/30 text-emerald-50' : 'bg-white/20 border-white/20 text-white'
            }`}>
              {currentInternship.status}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md border uppercase tracking-wide ${
              approvalStatus === 'APPROVED'
                ? 'bg-emerald-500/25 border-emerald-300/40 text-emerald-50'
                : approvalStatus === 'REJECTED'
                  ? 'bg-rose-500/25 border-rose-300/40 text-rose-50'
                  : 'bg-white/15 border-white/20 text-white'
            }`}>
              {approvalStatus === 'APPROVED' ? (
                <CheckCircle2 className="w-3.5 h-3.5" />
              ) : approvalStatus === 'REJECTED' ? (
                <XCircle className="w-3.5 h-3.5" />
              ) : (
                <Clock className="w-3.5 h-3.5" />
              )}
              {approvalStatus === 'APPROVED' ? 'Advisor Approved' : approvalStatus === 'REJECTED' ? 'Advisor Rejected' : 'Pending Approval'}
            </span>
          </div>
          
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mb-2">{currentInternship.title}</h1>
          <div className={`flex items-center gap-2 ${theme.bannerSub} font-medium`}>
            <Building2 className="w-5 h-5" />
            <span className="text-base sm:text-lg">{currentInternship.organization}</span>
          </div>
        </div>

        {/* Content Section */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          
          {/* Left Column - Main Details */}
          <div className="md:col-span-2 space-y-8">
            {/* Description */}
            <section>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Description</h2>
              <p className="text-slate-700 text-sm leading-relaxed">
                {internship.description || 'No description provided.'}
              </p>
            </section>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <section>
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Domain</h2>
                <p className="text-slate-900 font-medium">{internship.domain || 'N/A'}</p>
              </section>
              <section>
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Department</h2>
                <p className="text-slate-900 font-medium">{internship.department || 'N/A'}</p>
              </section>
              <section className="sm:col-span-2">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Skills & Technologies</h2>
                <p className="text-slate-900 font-medium">{internship.skills_used || 'N/A'}</p>
              </section>
            </div>
            
            {/* Documents */}
            {(internship.documents?.offer_letter || internship.documents?.completion_certificate || internship.documents?.internship_report) && (
              <section className="pt-6 border-t border-slate-100">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Documents</h2>
                <div className="flex flex-wrap gap-3">
                  {internship.documents?.offer_letter && (
                    <a href={internship.documents.offer_letter} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-all">
                      <FileText className={`w-4 h-4 ${theme.accentText}`} />
                      Offer Letter
                      <ExternalLink className="w-3 h-3 ml-1 text-slate-400" />
                    </a>
                  )}
                  {internship.documents?.completion_certificate && (
                    <a href={internship.documents.completion_certificate} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:border-slate-300 transition-all">
                      <FileText className="w-4 h-4 text-emerald-500" />
                      Completion Certificate
                      <ExternalLink className="w-3 h-3 ml-1 text-slate-400" />
                    </a>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Right Column - Meta Data */}
          <div className="space-y-6 bg-slate-50 p-5 rounded-xl border border-slate-100">
            
            <section>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Calendar className="w-4 h-4" /> Duration
              </h2>
              <div className="space-y-2 text-sm font-medium">
                <div className="flex justify-between text-slate-600">
                  <span>Start:</span>
                  <span className="text-slate-900">{internship.start_date}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>End:</span>
                  <span className="text-slate-900">{internship.status === 'Ongoing' ? 'Present' : internship.end_date}</span>
                </div>
                <div className="pt-2 mt-2 border-t border-slate-200 flex justify-between text-slate-700 font-bold">
                  <span>Total:</span>
                  <span className={theme.accentText}>{calculateDuration(internship.start_date, internship.end_date, internship.status)}</span>
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Location Info
              </h2>
              <div className="space-y-2 text-sm font-medium">
                <div className="flex justify-between text-slate-600">
                  <span>Mode:</span>
                  <span className="text-slate-900">{internship.location_type || 'N/A'}</span>
                </div>
                {internship.company_location && (
                  <div className="flex flex-col gap-1 text-slate-600 mt-2">
                    <span>Address:</span>
                    <span className="text-slate-900 leading-snug">{internship.company_location}</span>
                  </div>
                )}
              </div>
            </section>

            <section>
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <User className="w-4 h-4" /> Mentor Info
              </h2>
              <div className="space-y-4">
                {internship.mentors && internship.mentors.length > 0 ? (
                  internship.mentors.map((mentor, index) => (
                    <div key={index} className="space-y-1.5 text-sm pb-3 border-b border-slate-100 last:border-0 last:pb-0">
                      <div className="font-bold text-slate-900">{mentor.name || 'Not Provided'}</div>
                      {mentor.email && (
                        <a href={`mailto:${mentor.email}`} className={`flex items-center gap-2 text-slate-600 ${theme.accentHover} transition-colors`}>
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {mentor.email}
                        </a>
                      )}
                      {mentor.contact && (
                        <div className="flex items-center gap-2 text-slate-600">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {mentor.contact}
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <div className="text-sm font-bold text-slate-900">Not Provided</div>
                )}
              </div>
            </section>
          </div>

        </div>
      </div>
    </div>
  );
};
