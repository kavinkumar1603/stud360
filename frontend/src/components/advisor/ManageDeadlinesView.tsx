'use client';

import React, { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2, Clock, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ACADEMIC_YEARS, SEMESTERS, getTermRange } from '../../utils/academicTerms';

export const ManageDeadlinesView: React.FC = () => {
  const {
    deadlines,
    addDeadline,
    deleteDeadline,
    academicYear,
    semester,
    customTerms,
    saveTermRange
  } = useApp();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Semester Period (AY Calendar) state
  const [termAY, setTermAY] = useState(academicYear === 'ALL' ? '2026-2027' : academicYear);
  const [termSem, setTermSem] = useState(semester === 'ALL' ? 'Semester 5' : semester);
  const [termStart, setTermStart] = useState('');
  const [termEnd, setTermEnd] = useState('');

  useEffect(() => {
    const range = getTermRange(termAY, termSem, customTerms);
    setTermStart(range.startDate);
    setTermEnd(range.endDate);
  }, [termAY, termSem, customTerms]);

  const handleSaveTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!termStart || !termEnd) return;
    saveTermRange(termAY, termSem, termStart, termEnd);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !dueDate) return;

    setIsSubmitting(true);
    await addDeadline({ title, description, due_date: dueDate });
    setTitle('');
    setDescription('');
    setDueDate('');
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Manage Deadlines</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#92400E] text-white">{deadlines.length}</span>
          </div>
          <p className="text-xs text-slate-400 font-medium mt-0.5 max-w-2xl">
            Set and manage upcoming deadlines for your assigned cohort. These will appear on the student dashboard.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Form */}
        <div className="bg-white border border-[#E8D8C8] rounded-3xl p-6 h-fit">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-slate-100">
            <Calendar className="w-5 h-5 text-[#92400E]" />
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Add New Deadline</h2>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Title <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. NPTEL Registration"
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#92400E]/20 focus:border-[#92400E] outline-none transition-shadow"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional context or instructions..."
                  rows={3}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#92400E]/20 focus:border-[#92400E] outline-none transition-shadow resize-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Due Date <span className="text-red-500">*</span></label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#92400E]/20 focus:border-[#92400E] outline-none transition-shadow"
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 bg-gradient-to-r from-[#92400E] to-[#78350F] hover:opacity-95 disabled:opacity-50 text-white rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-md shadow-amber-800/20 mt-4 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Publish Deadline
              </button>
            </div>
          </form>
        </div>

        {/* Right Columns: List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white border border-[#E8D8C8] rounded-3xl p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 pb-4 border-b border-slate-100 mb-4">
              Current Deadlines
            </h2>

            {deadlines.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <div className="w-16 h-16 bg-[#FAF6F2] rounded-full flex items-center justify-center mb-3 border border-[#E8D8C8]">
                  <Clock className="w-8 h-8 text-[#92400E]" />
                </div>
                <p className="text-sm font-bold text-slate-900">No active deadlines</p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  You haven't posted any deadlines yet. Create one using the form to notify your students.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {deadlines.map((dl) => (
                  <div key={dl.id} className="flex items-center justify-between p-4 bg-[#FDFBF9] border border-[#E8D8C8] rounded-2xl hover:border-[#D6B89C] transition-all group">
                    <div className="flex gap-4 items-start">
                      <div className="text-center px-3 py-2 bg-white rounded-2xl border border-[#E8D8C8] shrink-0 min-w-[60px]">
                        <span className="text-[10px] font-black uppercase text-[#92400E] block leading-none mb-1">
                          {new Date(dl.due_date).toLocaleString('default', { month: 'short' })}
                        </span>
                        <span className="text-xl font-black text-slate-900 leading-none">
                          {new Date(dl.due_date).getDate().toString().padStart(2, '0')}
                        </span>
                      </div>
                      <div className="pt-0.5">
                        <h4 className="text-sm font-bold text-slate-900 leading-tight">{dl.title}</h4>
                        {dl.description && <p className="text-xs text-slate-600 mt-1 max-w-lg">{dl.description}</p>}
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[#FAF6F2] text-[#78350F]">
                            Upcoming
                          </span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => deleteDeadline(dl.id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100 cursor-pointer"
                      title="Delete Deadline"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Semester Period (Per-AY Calendar Config) */}
      <div className="bg-white border border-[#E8D8C8] rounded-3xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#92400E]" />
              Semester Time Period (Per Academic Year)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure exact start and end dates for each Academic Year &amp; Semester to filter internships and term records accurately.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveTerm} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Academic Year</label>
            <select
              value={termAY}
              onChange={(e) => setTermAY(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:border-[#92400E] outline-none"
            >
              {ACADEMIC_YEARS.map((ay) => (
                <option key={ay} value={ay}>{ay}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Semester</label>
            <select
              value={termSem}
              onChange={(e) => setTermSem(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 focus:border-[#92400E] outline-none"
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Start Date</label>
            <input
              type="date"
              required
              value={termStart}
              onChange={(e) => setTermStart(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:border-[#92400E] outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">End Date</label>
            <input
              type="date"
              required
              value={termEnd}
              min={termStart}
              onChange={(e) => setTermEnd(e.target.value)}
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:border-[#92400E] outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 px-4 bg-gradient-to-r from-[#92400E] to-[#78350F] hover:opacity-95 text-white rounded-full text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-amber-800/20 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            Save Period
          </button>
        </form>
      </div>
    </div>
  );
};
