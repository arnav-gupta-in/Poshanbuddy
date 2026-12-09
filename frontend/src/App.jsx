import { Navigate, Route, Routes } from 'react-router-dom';
import { ChildLayout, DashLayout, RequireRole } from './components/Shells.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import { ChildHome, ChildPlay } from './pages/ChildHome.jsx';
import { LessonList, LessonDetail } from './pages/Learn.jsx';
import Quiz from './pages/Quiz.jsx';
import FoodGame from './pages/FoodGame.jsx';
import PlateBuilder from './pages/PlateBuilder.jsx';
import StoryGame from './pages/StoryGame.jsx';
import { ChildProgress, ChildBadges } from './pages/ChildProgress.jsx';
import ParentDashboard from './pages/ParentDashboard.jsx';
import WorkerDashboard from './pages/WorkerDashboard.jsx';
import AdminPage from './pages/AdminPage.jsx';
import Library from './pages/Library.jsx';

const ANY = ['child', 'parent', 'worker', 'admin'];
const GROWNUPS = ['parent', 'worker', 'admin'];

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Child mode (also opened by parents/workers to supervise play) */}
      <Route path="/child/:childId" element={<RequireRole roles={ANY}><ChildLayout /></RequireRole>}>
        <Route index element={<ChildHome />} />
        <Route path="learn" element={<LessonList />} />
        <Route path="learn/:lessonId" element={<LessonDetail />} />
        <Route path="quiz/:lessonId" element={<Quiz />} />
        <Route path="play" element={<ChildPlay />} />
        <Route path="play/food-game" element={<FoodGame />} />
        <Route path="play/plate" element={<PlateBuilder />} />
        <Route path="play/story" element={<StoryGame />} />
        <Route path="progress" element={<ChildProgress />} />
        <Route path="badges" element={<ChildBadges />} />
      </Route>

      {/* Grown-up dashboards */}
      <Route element={<RequireRole roles={GROWNUPS}><DashLayout /></RequireRole>}>
        <Route path="/parent" element={<RequireRole roles={['parent']}><ParentDashboard /></RequireRole>} />
        <Route path="/worker" element={<RequireRole roles={['worker', 'admin']}><WorkerDashboard /></RequireRole>} />
        <Route path="/admin" element={<RequireRole roles={['admin']}><AdminPage /></RequireRole>} />
        <Route path="/library" element={<Library />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
