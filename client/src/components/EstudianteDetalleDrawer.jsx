// client/src/components/EstudianteDetalleDrawer.jsx
import { useState, useEffect } from 'react';
import { X, Phone, User, BookOpen, Calendar as CalendarIcon, MessageCircle, ChevronLeft, ChevronRight } from 'lucide-react';

export const EstudianteDetalleDrawer = ({ isOpen, onClose, estudiante }) => {
  const [historial, setHistorial] = useState([]);
  const [cargando, setCargando] = useState(false);

  // Estados para la navegación (Contexto: 2026 por defecto)
  const fechaActual = new Date();
  const [mesFiltro, setMesFiltro] = useState(fechaActual.getMonth() + 1);
  const [anioFiltro, setAnioFiltro] = useState(fechaActual.getFullYear());

  const fetchHistorial = async () => {
    if (!estudiante) return;
    setCargando(true);
    try {
      const token = localStorage.getItem('sigma_token');
      // Llamada al backend con filtros de mes/año
      const response = await fetch(`http://localhost:5000/api/estudiantes/${estudiante.dni}/asistencia?mes=${mesFiltro}&anio=${anioFiltro}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setHistorial(data.historial);
      }
    } catch (error) {
      console.error("Error cargando historial:", error);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (isOpen && estudiante) {
      fetchHistorial();
    }
  }, [isOpen, estudiante, mesFiltro, anioFiltro]);

  // Funciones de navegación
  const irMesAnterior = () => {
    if (mesFiltro === 1) {
      setMesFiltro(12);
      setAnioFiltro(prev => prev - 1);
    } else {
      setMesFiltro(prev => prev - 1);
    }
  };

  const irMesSiguiente = () => {
    if (mesFiltro === 12) {
      setMesFiltro(1);
      setAnioFiltro(prev => prev + 1);
    } else {
      setMesFiltro(prev => prev + 1);
    }
  };

  if (!isOpen) return null;

  const ultimaMatricula = estudiante?.matriculas?.[estudiante.matriculas.length - 1];
  const tutor = ultimaMatricula?.seccion_info?.tutor_info;

  // Lógica de WhatsApp
  const telefonoTutor = tutor?.telefono ? tutor.telefono.replace(/\s/g, '') : '';
  const mensajeWA = `Estimado(a) ${tutor.apellidos_nombres || 'Tutor'}, le saluda la Dirección Académica del CEPRE-UNCP. Se ha detectado en el sistema que el estudiante ${estudiante?.apellidos_nombres || 'Estudiante'} registra una inasistencia el día de hoy.
                    Por favor, infórmenos si tiene conocimiento del motivo de su falta y si ya logró comunicarse con su apoderado para las acciones pertinentes. Quedamos a la espera de su reporte.`;
  const enlaceWhatsApp = `https://wa.me/51${telefonoTutor}?text=${encodeURIComponent(mensajeWA)}`;

  // =========================================================================
  // === LOGICA AVANZADA DE RENDERIZADO DE CALENDARIO REAL ===
  // =========================================================================
  
  // 1. Días en el mes solicitado
  const diasEnMes = new Date(anioFiltro, mesFiltro, 0).getDate(); 
  const nombresMeses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];

  // 2. Encabezados de los días (L, M, M, J, V, S, D)
  const diasSemana = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  // 3. Calcular en qué día de la semana cae el día 1 (0=Domingo, 1=Lunes, ... 6=Sábado)
  const primerDiaSemanaIndex = new Date(anioFiltro, mesFiltro - 1, 1).getDay();
  
  // Ajustar para que el Lunes sea el primer día (index 0)
  // L=0, M=1, M=2, J=3, V=4, S=5, D=6
  const offset = (primerDiaSemanaIndex + 6) % 7; 
  // =========================================================================

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-40 z-40 transition-opacity" onClick={onClose}></div>

      <div className={`fixed inset-y-0 right-0 max-w-md w-full bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        
        {/* Cabecera del Drawer... */}
        <div className="bg-sigma-dark text-white p-6 flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 bg-gray-200 rounded-full flex items-center justify-center text-sigma-dark overflow-hidden border-2 border-white shadow-sm">
              <User size={30} className="text-gray-500" />
            </div>
            <div>
              <h2 className="text-lg font-bold leading-tight" title={estudiante.apellidos_nombres}>{estudiante.apellidos_nombres}</h2>
              <p className="text-sm text-gray-300 font-medium mt-1">DNI: {estudiante.dni}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-300 hover:text-white transition-colors bg-white/10 p-1.5 rounded-full">
            <X size={20} />
          </button>
        </div>

        {/* Contenido con scroll... */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-sigma-light">
          
          {/* Detalle Académico... */}
          <section className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-bold text-sigma-dark mb-4 flex items-center gap-2 border-b pb-2">
              <BookOpen size={16} className="text-sigma-muted" /> Detalle Académico
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-sigma-muted font-medium">Facultad:</span>
                <span className="font-semibold text-sigma-dark text-right">{ultimaMatricula?.facultad || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sigma-muted font-medium">Área:</span>
                <span className="font-semibold text-sigma-dark">{ultimaMatricula?.id_area || 'N/A'}</span>
              </div>
            </div>
          </section>

          {/* Contacto del Tutor... */}
          <section className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-sm font-bold text-sigma-dark mb-4 flex items-center gap-2 border-b pb-2">
              <Phone size={16} className="text-sigma-muted" /> Contacto del Tutor
            </h3>
            {tutor ? (
              <div className="space-y-4">
                <div>
                  <p className="font-semibold text-sigma-dark">{tutor.apellidos_nombres}</p>
                  <p className="text-sm text-sigma-muted">Tel: {tutor.telefono}</p>
                </div>
                <a href={enlaceWhatsApp} target="_blank" rel="noopener noreferrer" className="w-full bg-[#25D366] hover:bg-[#128C7E] text-white py-2.5 px-4 rounded-lg font-bold flex items-center justify-center gap-2 transition-colors shadow-sm">
                  <MessageCircle size={18} /> Notificar por WhatsApp
                </a>
              </div>
            ) : (
              <p className="text-sm text-sigma-muted italic">No hay tutor asignado.</p>
            )}
          </section>

          {/* === SECCIÓN CALENDARIO REAL (CORREGIDA Y COMPLEJA) === */}
          <section className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm relative">
            
            {/* Cabecera del Calendario con Navegación */}
            <div className="flex justify-between items-center mb-6 border-b pb-3 gap-2">
              <h3 className="text-sm font-bold text-sigma-dark flex items-center gap-2 whitespace-nowrap">
                <CalendarIcon size={16} className="text-sigma-muted" />
                Historial Mensual
              </h3>
              
              {/* Controles de Navegación */}
              <div className="flex items-center gap-2.5 bg-gray-50 border px-2.5 py-1 rounded-full shadow-inner flex-shrink-0">
                <button onClick={irMesAnterior} className="text-sigma-muted hover:text-sigma-dark transition-colors"><ChevronLeft size={16} /></button>
                <span className="text-[11px] font-bold text-sigma-dark uppercase tracking-widest min-w-[100px] text-center">{nombresMeses[mesFiltro - 1]} {anioFiltro}</span>
                <button onClick={irMesSiguiente} className="text-sigma-muted hover:text-sigma-dark transition-colors"><ChevronRight size={16} /></button>
              </div>
            </div>

            {/* Leyenda sobria */}
            <div className="flex items-center gap-2.5 text-[9px] font-bold uppercase text-sigma-muted mb-4 border-b pb-2">
              <span className="flex items-center gap-1.5"><div className="w-2 h-2 bg-[#22c55e] rounded-full"></div> Asistió</span>
              <span className="flex items-center gap-1.5"><div className="w-2 h-2 bg-[#ef4444] rounded-full"></div> Faltó</span>
              <span className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 bg-gray-50 border border-gray-200 rounded"></div> Sin Registro</span>
            </div>

            {cargando ? (
              <div className="flex justify-center py-6">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-sigma-dark"></div>
              </div>
            ) : (
              // Contenedor principal del calendario
              <div className="space-y-1">
                {/* 1. Fila de Encabezados (L M M J V S D) */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {diasSemana.map(day => (
                    <div key={day} className="text-[10px] font-bold text-sigma-muted uppercase tracking-wider pb-1">
                      {day}
                    </div>
                  ))}
                </div>

                {/* 2. Cuadrícula de Fechas (Alineada correctamente) */}
                <div className="grid grid-cols-7 gap-1">
                  
                  {/* === PASO A: Renderizar huecos vacíos (Offset) === */}
                  {Array.from({ length: offset }).map((_, i) => (
                    <div key={`empty-${i}`} className="aspect-square"></div>
                  ))}

                  {/* === PASO B: Renderizar los días reales del mes === */}
                  {Array.from({ length: diasEnMes }, (_, i) => i + 1).map((dia) => {
                    const fechaStr = `${anioFiltro}-${mesFiltro.toString().padStart(2, '0')}-${dia.toString().padStart(2, '0')}`;
                    
                    // Buscamos si hay un registro de asistencia para este día específico
                    const registro = historial.find(h => h.fecha === fechaStr);
                    
                    // Asignamos color condicionalmente respetando tu diseño
                    let colorFondo = 'bg-gray-50 border-gray-100 text-sigma-muted'; // Gris (Sin registro)
                    if (registro?.estado === 'ASISTIÓ') colorFondo = 'bg-[#22c55e] border-[#16a34a] shadow-sm text-white'; // Verde esmeralda (Asistió)
                    if (registro?.estado === 'FALTÓ') colorFondo = 'bg-[#ef4444] border-[#dc2626] shadow-sm text-white'; // Rojo crítico (Faltó)

                    return (
                      <div 
                        key={dia} 
                        className={`aspect-square rounded border ${colorFondo} flex items-center justify-center text-[10px] font-bold transition-all hover:scale-110 cursor-default`}
                        title={`Fecha: ${fechaStr} | Estado: ${registro?.estado || 'Sin registro'}`}
                      >
                        {dia}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
};