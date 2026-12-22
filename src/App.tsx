import { Navigate, Route, Routes } from 'react-router';
import Shell from './Shell';
import { Landing, Login, Onboarding, ParentSignup, TeacherSignup, WhoIsLearning } from './pages/public';
import { Checkout, Packages, ParentDashboard, Payments, RecordingLink, TeacherDirectory, TeacherProfile } from './pages/parent';
import Messages from './pages/Messages';
import { DeviceCheck, StudentHome } from './pages/student';
import ClassroomPage from './pages/Classroom';
import { Completed, Earnings, Library, PostLessonReport, Roster, TeacherDashboard } from './pages/teacher';
import {
  AdminHome, ChatAudit, Commission, Content, IncidentDetail, Incidents, RecordingDetail, Recordings, UserDetail, Users,
  Vetting, VettingDetail,
} from './pages/admin';
import ScopeMap from './pages/ScopeMap';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/admin/login" element={<Login admin />} />
      <Route path="/signup/parent" element={<ParentSignup />} />
      <Route path="/signup/teacher" element={<TeacherSignup />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route path="/who" element={<WhoIsLearning />} />
      <Route path="/classroom" element={<ClassroomPage />} />
      <Route path="/recording/:id" element={<RecordingLink />} />
      <Route element={<Shell />}>
        <Route path="/parent" element={<ParentDashboard />} />
        <Route path="/parent/teachers" element={<TeacherDirectory />} />
        <Route path="/parent/teachers/:id" element={<TeacherProfile />} />
        <Route path="/parent/packages" element={<Packages />} />
        <Route path="/parent/checkout" element={<Checkout />} />
        <Route path="/parent/messages" element={<Messages side="parent" />} />
        <Route path="/parent/payments" element={<Payments />} />
        <Route path="/student" element={<StudentHome />} />
        <Route path="/student/check" element={<DeviceCheck />} />
        <Route path="/teacher" element={<TeacherDashboard />} />
        <Route path="/teacher/messages" element={<Messages side="teacher" />} />
        <Route path="/teacher/completed" element={<Completed />} />
        <Route path="/teacher/students" element={<Roster />} />
        <Route path="/teacher/library" element={<Library />} />
        <Route path="/teacher/earnings" element={<Earnings />} />
        <Route path="/teacher/report/:id" element={<PostLessonReport />} />
        <Route path="/admin" element={<AdminHome />} />
        <Route path="/admin/vetting" element={<Vetting />} />
        <Route path="/admin/vetting/:id" element={<VettingDetail />} />
        <Route path="/admin/incidents" element={<Incidents />} />
        <Route path="/admin/incidents/:id" element={<IncidentDetail />} />
        <Route path="/admin/chat-audit" element={<ChatAudit />} />
        <Route path="/admin/recordings" element={<Recordings />} />
        <Route path="/admin/recordings/:id" element={<RecordingDetail />} />
        <Route path="/admin/users" element={<Users />} />
        <Route path="/admin/users/:id" element={<UserDetail />} />
        <Route path="/admin/content" element={<Content />} />
        <Route path="/admin/commission" element={<Commission />} />
        <Route path="/demo/scope" element={<ScopeMap />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
