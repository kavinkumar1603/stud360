import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

dotenv.config();

const app = express();
const port = process.env.PORT || 5000;

app.use(cors({ origin: process.env.FRONTEND_URL ? [process.env.FRONTEND_URL, 'http://localhost:3000'] : '*' }));
app.use(express.json());

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';

// Health Check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running on Vercel!' });
});

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Authentication required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user; // { id, role }
    next();
  });
};

// Auth Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const input = username.trim();
    const pass = password.trim();

    // 1. Try Advisor
    const { data: advisors, error: advError } = await supabase
      .from('advisors')
      .select('*')
      .eq('email', input);

    if (advError) {
      console.error('Advisor query failed');
      return res.status(500).json({ error: 'Database connection failed' });
    }

    if (advisors && advisors.length > 0) {
      const advisor = advisors[0];
      let isValid = false;
      
      if (advisor.password_hash) {
        isValid = await bcrypt.compare(pass, advisor.password_hash);
      } else {
        isValid = pass === advisor.email;
      }
      
      if (isValid) {
        const token = jwt.sign({ id: advisor.id, role: 'ADVISOR' }, JWT_SECRET, { expiresIn: '24h' });
        // Don't send password hash to client
        const { password_hash, ...userWithoutHash } = advisor;
        return res.json({ token, user: { ...userWithoutHash, role: 'ADVISOR' } });
      }
    }

    // 2. Try Student
    const { data: students, error: stuError } = await supabase
      .from('students')
      .select('*')
      .eq('roll_no', input);

    if (stuError) {
      console.error('Student query failed');
      return res.status(500).json({ error: 'Database connection failed' });
    }

    if (students && students.length > 0) {
      const student = students[0];
      let isValid = false;
      
      if (student.password_hash) {
        isValid = await bcrypt.compare(pass, student.password_hash);
      } else {
        isValid = pass === student.roll_no;
      }
      
      if (isValid) {
        const token = jwt.sign({ id: student.id, role: 'STUDENT' }, JWT_SECRET, { expiresIn: '24h' });
        // Don't send password hash to client
        const { password_hash, ...userWithoutHash } = student;
        return res.json({ token, user: { ...userWithoutHash, role: 'STUDENT' } });
      }
    }

    return res.status(401).json({ error: 'Invalid credentials. Check your username and password.' });
  } catch (error) {
    console.error('Login error occurred');
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Change Password
app.post('/api/auth/change-password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const { id, role } = req.user;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password are required' });
    }

    const table = role === 'STUDENT' ? 'students' : 'advisors';
    const { data: users, error: fetchError } = await supabase
      .from(table)
      .select('*')
      .eq('id', id);

    if (fetchError || !users || users.length === 0) {
      return res.status(500).json({ error: 'User not found' });
    }

    const user = users[0];
    let isCurrentValid = false;
    
    if (user.password_hash) {
      isCurrentValid = await bcrypt.compare(currentPassword, user.password_hash);
    } else {
      isCurrentValid = currentPassword === (role === 'STUDENT' ? user.roll_no : user.email);
    }

    if (!isCurrentValid) {
      return res.status(401).json({ error: 'Incorrect current password' });
    }

    const salt = await bcrypt.genSalt(10);
    const newPasswordHash = await bcrypt.hash(newPassword, salt);

    const { error: updateError } = await supabase
      .from(table)
      .update({ password_hash: newPasswordHash })
      .eq('id', id);

    if (updateError) {
      return res.status(500).json({ error: 'Failed to update password' });
    }

    return res.json({ success: true, message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});


// Fetch user-scoped data
app.get('/api/data', authenticateToken, async (req, res) => {
  try {
    const { id, role } = req.user;
    
    let studentsData = [], advisorsData = [], odData = [], deadlinesData = [], classesData = [], leavesData = [], internshipsData = [];
    
    if (role === 'STUDENT') {
      const { data: studentRes } = await supabase.from('students').select('id, roll_no, name, email, phone, department, section, year, semester, advisor_id, tutor_id, class_id, is_representative, avatar').eq('id', id).single();
      const currentStudent = studentRes;
      
      // Fetch minimal directory data (id, roll_no, name, department, section, year, class_id) for all other students
      // so any student can search and add team members for Team OD requests without exposing private data (email, phone, etc.)
      const { data: allStudentsRes } = await supabase
        .from('students')
        .select('id, roll_no, name, department, section, year, class_id, is_representative')
        .order('roll_no', { ascending: true });

      const otherStudents = (allStudentsRes || []).filter(s => s.id !== id);
      
      // Current student gets their full profile; directory students only contain public directory fields
      studentsData = currentStudent ? [currentStudent, ...otherStudents] : (allStudentsRes || []);
      
      let leavesQuery = supabase.from('leave_applications').select('*').order('created_at', { ascending: false });
      if (currentStudent && currentStudent.is_representative) {
        // Representative gets to see leaves for students in their own class / department
        const sameClassStudents = studentsData.filter(s => currentStudent.class_id ? s.class_id === currentStudent.class_id : (s.department === currentStudent.department));
        const validStudentIds = sameClassStudents.map(s => s.id);
        if (validStudentIds.length > 0) {
            leavesQuery = leavesQuery.in('student_id', validStudentIds);
        } else {
            leavesQuery = leavesQuery.eq('student_id', id); // Fallback
        }
      } else {
        leavesQuery = leavesQuery.eq('student_id', id);
      }

      const [
        { data: odRes },
        { data: leavesRes, error: leavesError },
        { data: internshipsRes }
      ] = await Promise.all([
        supabase.from('od_requests').select('*').or(`student_id.eq.${id},team_members.cs.[{"student_id":"${id}"}]`).order('created_at', { ascending: false }),
        leavesQuery,
        supabase.from('internships').select('*').eq('student_id', id).order('created_at', { ascending: false })
      ]);
      
      const formatOD = (od) => {
        if (!od) return od;
        let cat = od.od_category;
        if (!cat) {
          if (od.description && od.description.includes('OD Scope: Internal OD')) {
            cat = 'Internal';
          } else if (od.description && od.description.includes('OD Scope: External OD')) {
            cat = 'External';
          } else {
            cat = 'External';
          }
        }
        return { ...od, od_category: cat };
      };
      
      odData = (odRes || []).map(formatOD);
      leavesData = leavesRes || [];
      internshipsData = (internshipsRes || []).map(item => ({
        ...item,
        advisor_status: item.advisor_status || 'PENDING',
        student_name: currentStudent?.name || '',
        student_roll: currentStudent?.roll_no || '',
        student_dept: currentStudent?.department || '',
        student_section: currentStudent?.section || '',
        student_avatar: currentStudent?.avatar || '',
      }));
      
      if (studentsData.length > 0) {
          const currentStudent = studentsData.find(s => s.id === id) || studentsData[0];
          const advId = currentStudent.advisor_id;
          const tutId = currentStudent.tutor_id;
          const ids = [advId, tutId].filter(Boolean);
          
          const queries = [];
          if (ids.length > 0) {
            queries.push(supabase.from('advisors').select('id, name, department, title, avatar').in('id', ids));
          } else {
            queries.push(Promise.resolve({ data: [] }));
          }
          
          if (advId) {
            queries.push(supabase.from('classes').select('*').eq('advisor_id', advId).order('created_at', { ascending: true }));
            queries.push(supabase.from('deadlines').select('*').eq('advisor_id', advId).order('due_date', { ascending: true }));
          } else {
            queries.push(Promise.resolve({ data: [] }));
            queries.push(Promise.resolve({ data: [] }));
          }

          const [{ data: advRes }, { data: clRes }, { data: dlRes }] = await Promise.all(queries);
          
          advisorsData = advRes || [];
          classesData = clRes || [];
          deadlinesData = dlRes || [];
        }
    } else if (role === 'ADVISOR') {
      const [
        { data: advRes },
        { data: stRes1 },
        { data: stRes2 },
        { data: lRes1 },
        { data: lRes2 },
        { data: clRes },
        { data: dlRes }
      ] = await Promise.all([
        supabase.from('advisors').select('id, name, department, email, phone, title, avatar'),
        supabase.from('students').select('id, roll_no, name, email, department, section, year, semester, advisor_id, tutor_id, class_id, is_representative, avatar').eq('advisor_id', id),
        supabase.from('students').select('id, roll_no, name, email, department, section, year, semester, advisor_id, tutor_id, class_id, is_representative, avatar').eq('tutor_id', id),
        supabase.from('leave_applications').select('*').eq('advisor_id', id).order('created_at', { ascending: false }),
        supabase.from('leave_applications').select('*').eq('tutor_id', id).order('created_at', { ascending: false }),
        supabase.from('classes').select('*').eq('advisor_id', id).order('created_at', { ascending: true }),
        supabase.from('deadlines').select('*').eq('advisor_id', id).order('due_date', { ascending: true })
      ]);

      advisorsData = advRes || [];
      const currentAdv = advisorsData.find(a => a.id === id);
      const isTutor = currentAdv?.title === 'tutor';
      
      const stMap = new Map();
      (stRes1 || []).forEach(s => stMap.set(s.id, s));
      (stRes2 || []).forEach(s => stMap.set(s.id, s));

      // If tutor, also ensure all department students belonging to their batch are included in studentsData
      const isTutorBatchRoll = (roll) => {
        if (!roll || !currentAdv?.email) return false;
        const r = roll.trim().toUpperCase();
        if (currentAdv.email.includes('kirubakaran') && /^24CS0(7[1-9]|8[0-9]|9[0-4])$/.test(r)) return true;
        if (currentAdv.email.includes('geetha') && (/^24CS0(9[5-9])$/.test(r) || /^24CS1(0[1-9]|1[0-9]|20)$/.test(r))) return true;
        return false;
      };

      if (isTutor && currentAdv?.department) {
        const { data: deptStudents } = await supabase
          .from('students')
          .select('id, roll_no, name, email, department, section, year, semester, advisor_id, tutor_id, class_id, is_representative, avatar')
          .eq('department', currentAdv.department);
        
        (deptStudents || []).forEach(s => {
          if (s.tutor_id === id || isTutorBatchRoll(s.roll_no)) {
            stMap.set(s.id, s);
          }
        });
      }

      studentsData = Array.from(stMap.values());
      const studentIds = Array.from(stMap.keys());

      // Fetch OD requests
      const { data: allOdRes } = await supabase.from('od_requests').select('*').order('created_at', { ascending: false });
      const formatOD = (od) => {
        if (!od) return od;
        let cat = od.od_category;
        if (!cat) {
          if (od.description && od.description.includes('OD Scope: Internal OD')) {
            cat = 'Internal';
          } else if (od.description && od.description.includes('OD Scope: External OD')) {
            cat = 'External';
          } else {
            cat = 'External';
          }
        }
        return { ...od, od_category: cat };
      };
      const allODs = (allOdRes || []).map(formatOD);

      // All OD requests are visible to advisors and tutors
      odData = allODs;
      
      const lMap = new Map();
      (lRes1 || []).forEach(l => lMap.set(l.id, l));
      (lRes2 || []).forEach(l => lMap.set(l.id, l));
      if (isTutor && studentIds.length > 0) {
        const { data: batchLeaves } = await supabase
          .from('leave_applications')
          .select('*')
          .in('student_id', studentIds);
        (batchLeaves || []).forEach(l => lMap.set(l.id, l));
      }
      leavesData = Array.from(lMap.values()).sort((a,b) => new Date(b.created_at) - new Date(a.created_at));
      
      classesData = clRes || [];
      deadlinesData = dlRes || [];

      // Fetch Internships for Advisor
      const { data: allInternshipsRes } = await supabase
        .from('internships')
        .select('*')
        .order('created_at', { ascending: false });

      const internStudentIds = [...new Set((allInternshipsRes || []).map(i => i.student_id))];
      let internStudentsMap = new Map();
      if (internStudentIds.length > 0) {
        const { data: internStudents } = await supabase
          .from('students')
          .select('id, roll_no, name, department, section, year, semester, avatar, advisor_id, tutor_id')
          .in('id', internStudentIds);
        (internStudents || []).forEach(s => internStudentsMap.set(s.id, s));
      }

      internshipsData = (allInternshipsRes || []).map(item => {
        const st = internStudentsMap.get(item.student_id) || stMap.get(item.student_id);
        return {
          ...item,
          advisor_status: item.advisor_status || 'PENDING',
          student_name: st?.name || '',
          student_roll: st?.roll_no || '',
          student_dept: st?.department || '',
          student_section: st?.section || '',
          student_avatar: st?.avatar || '',
          student_advisor_id: st?.advisor_id || '',
          student_tutor_id: st?.tutor_id || '',
        };
      });
    }

    res.json({
      students: studentsData,
      advisors: advisorsData,
      odRequests: odData,
      deadlines: deadlinesData,
      classes: classesData,
      leaveApplications: leavesData,
      internships: internshipsData
    });
  } catch (error) {
    console.error("Error fetching data processing failed");
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/classes', authenticateToken, async (req, res) => {
  try {
    const { data: inserted, error } = await supabase.from('classes').insert(req.body).select().single();
    if (error) throw error;
    res.json(inserted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/classes/:id', authenticateToken, async (req, res) => {
  try {
    // First, unassign students from this class
    const { error: updateError } = await supabase
      .from('students')
      .update({ class_id: null })
      .eq('class_id', req.params.id);
    
    if (updateError) throw updateError;

    const { error } = await supabase.from('classes').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/od-requests', authenticateToken, async (req, res) => {
  try {
    let payload = { ...req.body };

    // Auto-resolve advisor_id if missing but student_id is present
    if (!payload.advisor_id && payload.student_id) {
      const { data: stu } = await supabase.from('students').select('advisor_id').eq('id', payload.student_id).maybeSingle();
      if (stu && stu.advisor_id) {
        payload.advisor_id = stu.advisor_id;
      }
    }

    // Sanitize academic_year for DB enum compatibility
    if (payload.academic_year === '2026-2027') {
      payload.academic_year = '2024-2025';
    }

    // Ensure semester matches enum format (e.g. 'Semester 5')
    if (payload.semester && !payload.semester.toString().startsWith('Semester ')) {
      payload.semester = `Semester ${payload.semester}`;
    }

    let { data: inserted, error } = await supabase.from('od_requests').insert(payload).select().single();
    if (error && (
      error.code === 'PGRST204' ||
      (error.message && (
        error.message.includes('od_category') ||
        error.message.includes('column') ||
        error.message.includes('schema cache') ||
        error.message.includes('does not exist')
      ))
    )) {
      const { od_category, ...fallbackPayload } = payload;
      const resFallback = await supabase.from('od_requests').insert(fallbackPayload).select().single();
      if (resFallback.error) throw resFallback.error;
      inserted = { ...resFallback.data, od_category: payload.od_category || 'External' };
    } else if (error) {
      throw error;
    }
    res.json(inserted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/od-requests/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    let updates = { ...req.body };
    let { data: updated, error } = await supabase.from('od_requests').update(updates).eq('id', id).select().single();
    if (error && (
      error.code === 'PGRST204' ||
      (error.message && (
        error.message.includes('od_category') ||
        error.message.includes('column') ||
        error.message.includes('schema cache') ||
        error.message.includes('does not exist')
      ))
    )) {
      const { od_category, ...fallbackUpdates } = updates;
      const resFallback = await supabase.from('od_requests').update(fallbackUpdates).eq('id', id).select().single();
      if (resFallback.error) throw resFallback.error;
      updated = { ...resFallback.data, od_category: updates.od_category || 'External' };
    } else if (error) {
      throw error;
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/od-requests/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('od_requests').delete().eq('id', id);
    if (error) throw error;
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

  app.post('/api/leave-applications', authenticateToken, async (req, res) => {
    try {
      const leaveData = { ...req.body };
      const roll = (leaveData.student_roll || '').trim().toUpperCase();

      // Auto-resolve tutor if missing
      if (!leaveData.tutor_id && roll) {
        if (/^24CS0(7[1-9]|8[0-9]|9[0-4])$/.test(roll)) {
          const { data: tut } = await supabase.from('advisors').select('id, name').ilike('name', '%kirubakaran%').limit(1).maybeSingle();
          if (tut) {
            leaveData.tutor_id = tut.id;
            if (!leaveData.tutor_name) leaveData.tutor_name = tut.name;
          }
        } else if (/^24CS0(9[5-9])|24CS1(0[1-9]|1[0-9]|20)$/.test(roll)) {
          const { data: tut } = await supabase.from('advisors').select('id, name').ilike('name', '%geetha%').limit(1).maybeSingle();
          if (tut) {
            leaveData.tutor_id = tut.id;
            if (!leaveData.tutor_name) leaveData.tutor_name = tut.name;
          }
        }
      }

      // Auto-resolve advisor if missing
      if (!leaveData.advisor_id) {
        const { data: adv } = await supabase.from('advisors').select('id, name').eq('title', 'advisor').limit(1).maybeSingle();
        if (adv) {
          leaveData.advisor_id = adv.id;
        }
      }

      const { data: inserted, error } = await supabase.from('leave_applications').insert(leaveData).select().single();
      if (error) {
        throw error;
      }
      res.json(inserted);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

app.put('/api/leave-applications/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const { data: updated, error } = await supabase.from('leave_applications').update(updates).eq('id', id).select().single();
    if (error) throw error;
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/leave-applications/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('leave_applications').delete().eq('id', id);
    if (error) throw error;
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/students', authenticateToken, async (req, res) => {
  try {
    const { data: inserted, error } = await supabase.from('students').insert(req.body).select().single();
    if (error) throw error;
    res.json(inserted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/deadlines', authenticateToken, async (req, res) => {
  try {
    const { data: inserted, error } = await supabase.from('deadlines').insert(req.body).select().single();
    if (error) throw error;
    res.json(inserted);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/deadlines/:id', authenticateToken, async (req, res) => {
  try {
    const { error } = await supabase.from('deadlines').delete().eq('id', req.params.id);
    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle Student Representative Status
app.post('/api/students/:id/representative', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { is_representative } = req.body;
    
    // Only ADVISOR can toggle this
    if (req.user.role !== 'ADVISOR') {
      return res.status(403).json({ error: 'Only advisors can assign representatives' });
    }

    const { data, error } = await supabase
      .from('students')
      .update({ is_representative })
      .eq('id', id)
      .select();

    if (error) {
      console.error('Error updating representative status:', error);
      return res.status(500).json({ error: 'Failed to update representative status' });
    }

    res.json({ success: true, student: data[0] });
  } catch (error) {
    console.error('Toggle representative error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/internships', authenticateToken, async (req, res) => {
  try {
    const { data: inserted, error } = await supabase.from('internships').insert(req.body).select().single();
    if (error) throw error;
    res.json(inserted);
  } catch (error) {
    if (error.code === 'PGRST204' || error.code === '42703' || (error.message && (error.message.includes('advisor_status') || error.message.includes('advisor_remarks')))) {
      return res.status(500).json({
        error: "Approval columns do not exist on 'internships' table yet. Please run 'add_internship_approval.sql' in the Supabase SQL Editor."
      });
    }
    if (error.code === 'PGRST205' || (error.message && error.message.includes('schema cache'))) {
      return res.status(500).json({
        error: "Table 'internships' does not exist in Supabase yet. Please run 'internships_schema.sql' in the Supabase SQL Editor."
      });
    }
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/internships/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    const { data: updated, error } = await supabase.from('internships').update(updates).eq('id', id).select().single();
    if (error) throw error;
    res.json(updated);
  } catch (error) {
    if (error.code === 'PGRST204' || error.code === '42703' || (error.message && (error.message.includes('advisor_status') || error.message.includes('advisor_remarks')))) {
      return res.status(500).json({
        error: "Approval columns do not exist on 'internships' table yet. Please run 'add_internship_approval.sql' in the Supabase SQL Editor."
      });
    }
    if (error.code === 'PGRST205' || (error.message && error.message.includes('schema cache'))) {
      return res.status(500).json({
        error: "Table 'internships' does not exist in Supabase yet. Please run 'internships_schema.sql' in the Supabase SQL Editor."
      });
    }
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/internships/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('internships').delete().eq('id', id);
    if (error) throw error;
    res.json({ message: 'Deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, '0.0.0.0', () => {
  console.log(`Backend server running on port ${port}`);
});

export default app;
