// src/components/Layout.jsx
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, FileText, Settings, LogOut } from 'lucide-react';
import logoCepre from '../assets/logo-cepre.png'; // Asegúrate de tener tu logo aquí

export const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();

  // Función para saber qué pestaña está activa y pintarla diferente
  const isActive = (path) => location.pathname === path;

  // Función para cerrar sesión
  const handleLogout = () => {
    localStorage.removeItem('sigma_token');
    navigate('/login');
  };

  return (
    <div className="flex h-screen bg-sigma-light font-sans">
      
      {/* ======================= SIDEBAR (Menú Lateral) ======================= */}
      <aside className="w-64 bg-sigma-dark text-white flex flex-col shadow-2xl z-20">
        {/* Logo y Título */}
        <div className="p-6 flex flex-col items-center border-b border-gray-700">
          <img src={logoCepre} alt="Logo CEPRE" className="h-16 mb-3 drop-shadow-md" />
          <h2 className="text-xl font-bold tracking-wider">CEPRE-UNCP</h2>
        </div>

        {/* Enlaces de Navegación */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          <Link to="/dashboard" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive('/dashboard') ? 'bg-sigma-hover border-l-4 border-white' : 'hover:bg-sigma-hover text-gray-300'}`}>
            <LayoutDashboard size={20} />
            <span className="font-medium">Inicio</span>
            {isActive('/dashboard') && <div className="ml-auto w-2 h-2 bg-green-400 rounded-full"></div>}
          </Link>

          <Link to="/estudiantes" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive('/estudiantes') ? 'bg-sigma-hover border-l-4 border-white' : 'hover:bg-sigma-hover text-gray-300'}`}>
            <Users size={20} />
            <span className="font-medium">Asistencia Estudiantes</span>
          </Link>

          <Link to="/reportes" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive('/reportes') ? 'bg-sigma-hover border-l-4 border-white' : 'hover:bg-sigma-hover text-gray-300'}`}>
            <FileText size={20} />
            <span className="font-medium">Reportes</span>
          </Link>

          <Link to="/configuracion" className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive('/configuracion') ? 'bg-sigma-hover border-l-4 border-white' : 'hover:bg-sigma-hover text-gray-300'}`}>
            <Settings size={20} />
            <span className="font-medium">Configuración</span>
          </Link>
        </nav>
      </aside>

      {/* ======================= CONTENIDO PRINCIPAL ======================= */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* HEADER (Cabecera Superior) */}
        <header className="h-16 bg-white shadow-sm flex items-center justify-between px-8 z-10">
          <h1 className="text-xl font-semibold text-sigma-dark">
            {/* Título dinámico según la ruta */}
            {isActive('/dashboard') && 'Dashboard Inteligente'}
            {isActive('/estudiantes') && 'Directorio de Estudiantes'}
          </h1>
          
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-sigma-muted">Admin CEPRE</span>
            <div className="h-8 w-8 bg-gray-200 rounded-full flex items-center justify-center border border-gray-300">
              <Users size={16} className="text-gray-500" />
            </div>
            <button onClick={handleLogout} className="text-red-500 hover:text-red-700 transition-colors ml-4" title="Cerrar Sesión">
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* ÁREA DINÁMICA (Aquí se inyectan las páginas) */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-8">
          <Outlet />
        </main>
      </div>

    </div>
  );
};