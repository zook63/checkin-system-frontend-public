import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import EmployeeHome from './pages/EmployeeHome.jsx';
import MySchedule from './pages/MySchedule.jsx';
import MyAttendance from './pages/MyAttendance.jsx';
import EmployerDashboard from './pages/EmployerDashboard.jsx';
import EmployeeManagement from './pages/EmployeeManagement.jsx';
import Reports from './pages/Reports.jsx';
import OrgSchedule from './pages/OrgSchedule.jsx';
import AdminMonitoring from './pages/AdminMonitoring.jsx';
import ParentDashboard from './pages/ParentDashboard.jsx';
import ParentLiveVideo from './pages/ParentLiveVideo.jsx';
import ParentRecordings from './pages/ParentRecordings.jsx';
import { useAuth } from './context/AuthContext.jsx';

function RequireAuth({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
}

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'employer') return <Navigate to="/dashboard" replace />;
  if (user.role === 'parent') return <Navigate to="/parent" replace />;
  return <Navigate to="/checkin" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<HomeRedirect />} />
        <Route path="checkin" element={<EmployeeHome />} />
        <Route path="schedule" element={<MySchedule />} />
        <Route path="attendance" element={<MyAttendance />} />
        <Route
          path="dashboard"
          element={
            <RequireAuth role="employer">
              <EmployerDashboard />
            </RequireAuth>
          }
        />
        <Route
          path="employees"
          element={
            <RequireAuth role="employer">
              <EmployeeManagement />
            </RequireAuth>
          }
        />
        <Route
          path="org-schedule"
          element={
            <RequireAuth role="employer">
              <OrgSchedule />
            </RequireAuth>
          }
        />
        <Route
          path="reports"
          element={
            <RequireAuth role="employer">
              <Reports />
            </RequireAuth>
          }
        />
        <Route
          path="monitoring"
          element={
            <RequireAuth role="employer">
              <AdminMonitoring />
            </RequireAuth>
          }
        />
        <Route
          path="parent"
          element={
            <RequireAuth role="parent">
              <ParentDashboard />
            </RequireAuth>
          }
        />
        <Route
          path="parent/live/:cameraId"
          element={
            <RequireAuth role="parent">
              <ParentLiveVideo />
            </RequireAuth>
          }
        />
        <Route
          path="parent/recordings"
          element={
            <RequireAuth role="parent">
              <ParentRecordings />
            </RequireAuth>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
