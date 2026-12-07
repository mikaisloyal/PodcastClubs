import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/Layouts';
import { AuthProvider } from './context/AuthContext';
import ClubPlayer from './pages/ClubPlayer';
import Login from './pages/Login';
import ManageClub from './pages/ManageClub';
import MyClubs, { JoinInvite } from './pages/MyClubs';
import NotFound from './pages/NotFound';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';
import SearchPodcasts from './pages/SearchPodcasts';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/clubs" replace />} />
            <Route path="/clubs" element={<MyClubs />} />
            <Route path="/clubs/:clubId" element={<ClubPlayer />} />
            <Route path="/clubs/:clubId/episodes/:episodeId" element={<ClubPlayer />} />
            <Route path="/clubs/:clubId/manage" element={<ManageClub />} />
            <Route path="/search" element={<SearchPodcasts />} />
            <Route path="/join/:code" element={<JoinInvite />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
