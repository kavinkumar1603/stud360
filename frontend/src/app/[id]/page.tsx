'use client';
import React, { useState, useEffect, use } from 'react';
import { useApp } from '@/context/AppContext';
import { SidebarLayout, NavTab } from '@/components/SidebarLayout';
import { DashboardView } from '@/components/student/DashboardView';
import { ODRequestsListView } from '@/components/student/ODRequestsListView';
import { ODDetailView } from '@/components/student/ODDetailView';
import { StudentProfileView } from '@/components/student/StudentProfileView';
import { ApplyODModal } from '@/components/student/ApplyODModal';
import { ApplyLeaveModal } from '@/components/student/ApplyLeaveModal';
import { LeaveApplicationsListView } from '@/components/student/LeaveApplicationsListView';
import { RepresentativeDashboardView } from '@/components/student/RepresentativeDashboardView';
import { InternshipsListView } from '@/components/student/InternshipsListView';
import { InternshipDetailView } from '@/components/student/InternshipDetailView';
import { AddInternshipModal } from '@/components/student/AddInternshipModal';
import { MyStudentsView } from '@/components/advisor/MyStudentsView';
import { AdvisorODRequestsView } from '@/components/advisor/AdvisorODRequestsView';
import { AdvisorLeaveRequestsView } from '@/components/advisor/AdvisorLeaveRequestsView';
import { StudentProfileAdvisorView } from '@/components/advisor/StudentProfileAdvisorView';
import { ODDetailAdvisorView } from '@/components/advisor/ODDetailAdvisorView';
import { AdvisorProfileView } from '@/components/advisor/AdvisorProfileView';
import { AdvisorDashboardView } from '@/components/advisor/AdvisorDashboardView';
import { ManageDeadlinesView } from '@/components/advisor/ManageDeadlinesView';
import { AdvisorODProofsView } from '@/components/advisor/AdvisorODProofsView';
import { LeaveDetailAdvisorView } from '@/components/advisor/LeaveDetailAdvisorView';
import { AdvisorInternshipsView } from '@/components/advisor/AdvisorInternshipsView';
import { ODRequest, Student, LeaveApplication, Internship } from '@/types';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function DashboardRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { isAuthenticated, isInitializing, role, currentStudent, currentAdvisor } = useApp();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<NavTab>(role === 'ADVISOR' ? 'advisor_dashboard' : 'student_dashboard');
  const [selectedOD, setSelectedOD] = useState<ODRequest | null>(null);
  const [selectedLeave, setSelectedLeave] = useState<LeaveApplication | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedInternship, setSelectedInternship] = useState<Internship | null>(null);
  const [internshipToEdit, setInternshipToEdit] = useState<Internship | null>(null);
  const [advisorReqFilter, setAdvisorReqFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');

  const [isApplyODOpen, setIsApplyODOpen] = useState(false);
  const [isApplyLeaveOpen, setIsApplyLeaveOpen] = useState(false);
  const [isAddInternshipOpen, setIsAddInternshipOpen] = useState(false);
  // Sync tab state with browser history to fix back button bug
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.history.replaceState({ tab: activeTab }, '', window.location.href);

      const handlePopState = (event: PopStateEvent) => {
        if (event.state && event.state.tab) {
          setActiveTab(event.state.tab as NavTab);
        }
      };
      
      window.addEventListener('popstate', handlePopState);
      return () => window.removeEventListener('popstate', handlePopState);
    }
  }, []);

  // Security checks
  useEffect(() => {
    if (isInitializing) return;

    if (!isAuthenticated) {
      router.push('/');
      return;
    }

    if (role === 'STUDENT' && currentStudent?.roll_no) {
      if (id.toLowerCase() !== currentStudent.roll_no.toLowerCase()) {
        router.push('/');
      }
    } else if (role === 'ADVISOR') {
      if (id.toLowerCase() !== 'advisor') {
        router.push('/');
      }
    }
  }, [isInitializing, isAuthenticated, role, currentStudent, id, router]);

  useEffect(() => {
    if (role === 'STUDENT' && (activeTab.startsWith('advisor_'))) {
      setActiveTab('student_dashboard');
    } else if (role === 'ADVISOR' && (activeTab.startsWith('student_'))) {
      setActiveTab('advisor_dashboard');
    }
  }, [role, activeTab]);

  const handleTabChange = (tab: NavTab) => {
    setActiveTab(tab);
    setSelectedOD(null);
    setSelectedStudent(null);
    setSelectedInternship(null);
    if (typeof window !== 'undefined') {
      // Use URL constructor to only change search params if we wanted, or just replace state. We'll just pushState.
      window.history.pushState({ tab }, '', window.location.href);
    }
  };

  if (isInitializing || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <p className="text-sm font-semibold text-slate-500">Loading your profile...</p>
      </div>
    );
  }

  // Prevent rendering if the route is incorrect for the user
  if (role === 'STUDENT' && id.toLowerCase() !== currentStudent?.roll_no?.toLowerCase()) {
    return null;
  }
  if (role === 'ADVISOR' && id.toLowerCase() !== 'advisor') {
    return null;
  }

  return (
    <SidebarLayout activeTab={activeTab} setActiveTab={handleTabChange}>
      {selectedOD ? (
        role === 'ADVISOR' ? (
          <ODDetailAdvisorView odRequest={selectedOD} onBack={() => setSelectedOD(null)} />
        ) : (
          <ODDetailView odRequest={selectedOD} onBack={() => setSelectedOD(null)} />
        )
      ) : selectedInternship ? (
        <InternshipDetailView
          internship={selectedInternship}
          onBack={() => setSelectedInternship(null)}
          canEdit={role === 'STUDENT'}
          onEdit={(internship) => {
            setInternshipToEdit(internship);
            setIsAddInternshipOpen(true);
          }}
        />
      ) : selectedStudent ? (
        <StudentProfileAdvisorView
          student={selectedStudent}
          onBack={() => setSelectedStudent(null)}
          onSelectODRequest={(od) => setSelectedOD(od)}
          onSelectInternship={(internship) => setSelectedInternship(internship)}
        />
      ) : activeTab === 'student_dashboard' ? (
        <DashboardView
          onOpenApplyOD={() => setIsApplyODOpen(true)}
          onOpenApplyLeave={() => setIsApplyLeaveOpen(true)}
          onSelectODRequest={(od) => setSelectedOD(od)}
          onNavigateTab={(tab) => {
            if (tab === 'requests') setActiveTab('student_requests');
            if (tab === 'leaves') setActiveTab('student_leaves');
            if (tab === 'internships') setActiveTab('student_internships');
          }}
        />
      ) : activeTab === 'student_requests' ? (
        <ODRequestsListView
          onSelectODRequest={(od) => setSelectedOD(od)}
          onOpenApplyOD={() => setIsApplyODOpen(true)}
        />
      ) : activeTab === 'student_leaves' ? (
        <LeaveApplicationsListView
          onOpenApplyLeave={() => setIsApplyLeaveOpen(true)}
        />
      ) : activeTab === 'student_internships' ? (
        <InternshipsListView
          onOpenAddInternship={() => {
            setInternshipToEdit(null);
            setIsAddInternshipOpen(true);
          }}
          onSelectInternship={(internship) => setSelectedInternship(internship)}
        />
      ) : activeTab === 'student_rep_dashboard' && currentStudent?.is_representative ? (
        <RepresentativeDashboardView />
      ) : activeTab === 'student_profile' ? (
        <StudentProfileView />
      ) : activeTab === 'advisor_profile' && role === 'ADVISOR' ? (
        <AdvisorProfileView />
      ) : activeTab === 'advisor_dashboard' && role === 'ADVISOR' ? (
        <AdvisorDashboardView
          onSelectODRequest={(od) => setSelectedOD(od)}
          onSelectLeaveRequest={(l) => setSelectedLeave(l)}
          onSelectInternship={(internship) => setSelectedInternship(internship)}
          onNavigateTab={(tab) => {
            if (tab === 'requests') {
              setAdvisorReqFilter(currentAdvisor?.title === 'tutor' ? 'APPROVED' : 'PENDING');
              setActiveTab('advisor_requests');
            }
            if (tab === 'all_requests') {
              setAdvisorReqFilter(currentAdvisor?.title === 'tutor' ? 'APPROVED' : 'ALL');
              setActiveTab('advisor_requests');
            }
            if (tab === 'leaves') {
              setAdvisorReqFilter('PENDING');
              setActiveTab('advisor_leaves');
            }
            if (tab === 'all_leaves') {
              setAdvisorReqFilter('ALL');
              setActiveTab('advisor_leaves');
            }
            if (tab === 'students') setActiveTab('advisor_students');
            if (tab === 'internships') setActiveTab('advisor_internships');
          }}
        />
      ) : activeTab === 'advisor_students' && role === 'ADVISOR' ? (
        <MyStudentsView onSelectStudent={(st) => setSelectedStudent(st)} />
      ) : activeTab === 'advisor_requests' && role === 'ADVISOR' ? (
        <AdvisorODRequestsView onSelectODRequest={(od) => setSelectedOD(od)} defaultFilter={advisorReqFilter} />
      ) : activeTab === 'advisor_leaves' && role === 'ADVISOR' ? (
        <AdvisorLeaveRequestsView onSelectLeaveRequest={(l) => setSelectedLeave(l)} defaultFilter={advisorReqFilter} />
      ) : activeTab === 'advisor_internships' && role === 'ADVISOR' ? (
        <AdvisorInternshipsView onSelectInternship={(internship) => setSelectedInternship(internship)} />
      ) : activeTab === 'advisor_deadlines' && role === 'ADVISOR' ? (
        <ManageDeadlinesView />
      ) : activeTab === 'advisor_proofs' && role === 'ADVISOR' ? (
        <AdvisorODProofsView />
      ) : (
        <DashboardView
          onOpenApplyOD={() => setIsApplyODOpen(true)}
          onOpenApplyLeave={() => setIsApplyLeaveOpen(true)}
          onSelectODRequest={(od) => setSelectedOD(od)}
          onNavigateTab={(tab) => {
            if (tab === 'requests') setActiveTab('student_requests');
            if (tab === 'leaves') setActiveTab('student_leaves');
            if (tab === 'internships') setActiveTab('student_internships');
          }}
        />
      )}

      {selectedLeave && role === 'ADVISOR' && (
        <LeaveDetailAdvisorView leaveApplication={selectedLeave} onBack={() => setSelectedLeave(null)} />
      )}

      <ApplyODModal
        isOpen={isApplyODOpen}
        onClose={() => setIsApplyODOpen(false)}
        onSubmitted={() => {
          setActiveTab('student_requests');
          setSelectedOD(null);
        }}
      />
      <ApplyLeaveModal
        isOpen={isApplyLeaveOpen}
        onClose={() => setIsApplyLeaveOpen(false)}
        onSubmitted={() => {
          setActiveTab('student_leaves');
          setSelectedOD(null);
        }}
      />
      <AddInternshipModal
        isOpen={isAddInternshipOpen}
        onClose={() => {
          setIsAddInternshipOpen(false);
          setInternshipToEdit(null);
        }}
        internshipToEdit={internshipToEdit}
        onSubmitted={() => {
          setActiveTab('student_internships');
          // If editing a selected internship, update the selected view
          if (internshipToEdit) {
            setSelectedInternship(null);
          }
        }}
      />
    </SidebarLayout>
  );
}
