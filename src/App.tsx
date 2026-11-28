import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { applyPreferences, useSettings } from './store/settings';
import { setSoundEnabled } from './utils/sound';
import Home from './pages/Home';
import History from './pages/History';
import Stats from './pages/Stats';
import Leaderboard from './pages/Leaderboard';
import Trophies from './pages/Trophies';
import Players from './pages/Players';
import NewMatch from './pages/NewMatch';
import LikhaGame from './pages/games/LikhaGame';
import HandSoloGame from './pages/games/HandSoloGame';
import HandPartnersGame from './pages/games/HandPartnersGame';
import TrixGame from './pages/games/TrixGame';
import ComplexGame from './pages/games/ComplexGame';
import TarneebGame from './pages/games/TarneebGame';
import { Onboarding } from './components/Onboarding';

export default function App() {
  const { theme, language, accentColor, soundEnabled, glass } = useSettings();
  const location = useLocation();

  useEffect(() => {
    applyPreferences(theme, language, accentColor, glass);
  }, [theme, language, accentColor, glass]);

  useEffect(() => {
    setSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  return (
    <>
      <Onboarding />
      {/* No fade between pages: fading the whole screen made it go dark for a moment and breaks the glass blur. */}
      <div key={location.pathname} className="page-enter">
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/history" element={<History />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/trophies" element={<Trophies />} />
            <Route path="/players" element={<Players />} />
            <Route path="/new/:kind" element={<NewMatch />} />
            <Route path="/match/:id/likha" element={<LikhaGame />} />
            <Route path="/match/:id/hand-solo" element={<HandSoloGame />} />
            <Route path="/match/:id/hand-partners" element={<HandPartnersGame />} />
            <Route path="/match/:id/trix" element={<TrixGame variant="solo" />} />
            <Route path="/match/:id/trix-solo" element={<TrixGame variant="solo" />} />
            <Route path="/match/:id/trix-partners" element={<TrixGame variant="partners" />} />
            <Route path="/match/:id/complex" element={<ComplexGame variant="solo" />} />
            <Route path="/match/:id/complex-solo" element={<ComplexGame variant="solo" />} />
            <Route path="/match/:id/complex-partners" element={<ComplexGame variant="partners" />} />
            <Route path="/match/:id/tarneeb" element={<TarneebGame variant="regular" />} />
            <Route path="/match/:id/tarneeb-400" element={<TarneebGame variant="400" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
      </div>
    </>
  );
}
