// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Layout } from './components/Layout';
import { AsistenciaEstudiantes } from './pages/AsistenciaEstudiantes';
import { Reportes } from './pages/Reportes';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Ruta pública */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />

        {/* Rutas privadas (Envueltas en el Layout) */}
        <Route element={<Layout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/estudiantes" element={<AsistenciaEstudiantes />} />
          <Route path="/reportes" element={<Reportes />} />
          <Route path="/configuracion" element={<div className="text-2xl text-sigma-dark">Configuración en construcción...</div>} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;