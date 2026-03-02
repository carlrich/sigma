// client/src/pages/AsistenciaEstudiantes.jsx (actualización completa)
import { useState, useEffect } from 'react';
import { Search, Filter, Eye, Users, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { EstudianteDetalleDrawer } from '../components/EstudianteDetalleDrawer';
import * as XLSX from 'xlsx';

export const AsistenciaEstudiantes = () => {
  const [estudiantes, setEstudiantes] = useState([]);
  const [cargando, setCargando] = useState(false);
  
  // Estados para búsqueda y filtros
  const [terminoBusqueda, setTerminoBusqueda] = useState('');
  const [areaSeleccionada, setAreaSeleccionada] = useState('');
  const [facultadSeleccionada, setFacultadSeleccionada] = useState('');
  
  // Estados para paginación
  const [paginaActual, setPaginaActual] = useState(1);
  const [totalPaginas, setTotalPaginas] = useState(1);
  const [limitePorPagina, setLimitePorPagina] = useState(10); // Puedes hacerlo ajustable luego

  // Estados para el Drawer (¡Reutilización!)
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [estudianteSeleccionado, setEstudianteSeleccionado] = useState(null);

  // Función para llamar a la nueva API (actualizada para paginación)
  const buscarEstudiantes = async (busqueda = terminoBusqueda, pagina =paginaActual, area = areaSeleccionada, facultad = facultadSeleccionada) => {
    setCargando(true);
    try {
      const token = localStorage.getItem('sigma_token');
      // Llamamos a la API enviando TODOS los parámetros de búsqueda, filtros y paginación
      const response = await fetch(`http://localhost:5000/api/estudiantes?busqueda=${busqueda}&area=${area}&facultad=${facultad}&pagina=${pagina}&limite=${limitePorPagina}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setEstudiantes(data.data || []);
        setTotalPaginas(data.total_paginas);
        setPaginaActual(data.pagina_actual);
      }
    } catch (error) {
      console.error("Error al buscar:", error);
    } finally {
      setCargando(false);
    }
  };

  // Función para exportar la búsqueda actual a Excel
  const exportarExcelDirectorio = async () => {
    // Usamos Swal para avisar que está descargando
    Swal.fire({ title: 'Generando Excel...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });
    
    try {
      const token = localStorage.getItem('sigma_token');
      // Pedimos los datos con un límite alto (1000) para exportar toda la búsqueda actual
      const response = await fetch(`http://localhost:5000/api/estudiantes?busqueda=${terminoBusqueda}&area=${areaSeleccionada}&facultad=${facultadSeleccionada}&limite=1000`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await response.json();
      const datosExportar = data.data || [];

      if (datosExportar.length === 0) {
        return Swal.fire('Sin datos', 'No hay estudiantes para exportar con estos filtros.', 'info');
      }

      const datosPlanos = datosExportar.map(est => ({
        'DNI': est.dni,
        'Estudiante': est.apellidos_nombres,
        'Facultad': est.matriculas?.[est.matriculas.length - 1]?.facultad || '-',
        'Sección': est.matriculas?.[est.matriculas.length - 1]?.seccion_info?.nombre_seccion || '-',
        'Área': est.matriculas?.[est.matriculas.length - 1]?.id_area || '-',
        'Faltas': est.total_faltas,
        'Nivel de Riesgo': est.nivel_alerta
      }));

      const worksheet = XLSX.utils.json_to_sheet(datosPlanos);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Directorio");
      XLSX.writeFile(workbook, `Directorio_Estudiantes.xlsx`);
      
      Swal.close(); // Cerramos el mensaje de carga
    } catch (error) {
      console.error(error);
      Swal.fire('Error', 'No se pudo generar el Excel', 'error');
    }
  };

  // Cargar estudiantes al entrar o cuando cambia algún filtro/página
  useEffect(() => {
    buscarEstudiantes();
  }, [paginaActual, areaSeleccionada, facultadSeleccionada]); // Se ejecuta al cambiar página o filtros

  // Manejar el envío del buscador (reseteamos a la página 1)
  const handleSearch = (e) => {
    e.preventDefault();
    setPaginaActual(1); // Importante resetear la página al buscar de nuevo
    buscarEstudiantes(terminoBusqueda, 1);
  };

  const abrirDetalle = (estudiante) => {
    setEstudianteSeleccionado(estudiante);
    setDrawerAbierto(true);
  };

  return (
    <div className="max-w-7xl mx-auto pb-10">
      
      {/* Encabezado... */}
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-sigma-dark flex items-center gap-3">
          <Users className="text-sigma-muted" size={28} /> Directorio de Estudiantes
        </h2>
        <p className="text-sigma-muted mt-1 font-medium">Busque y consulte el historial de asistencia de cualquier alumno.</p>
      </div>

      {/* Tarjeta principal */}
      <div className="bg-white rounded-xl shadow-[0_2px_10px_rgb(0,0,0,0.04)] border border-gray-100 overflow-hidden">
        
        {/* ================= ZONA DE BÚSQUEDA Y FILTROS ================= */}
        <div className="p-6 border-b border-gray-100 bg-gray-50/50 flex flex-col md:flex-row gap-4 justify-between items-center">
          
          <form onSubmit={handleSearch} className="relative w-full md:w-1/2">
            <input 
              type="text" 
              placeholder="Buscar por DNI o Nombre..." 
              className="w-full pl-11 pr-4 py-3 border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-2 focus:ring-sigma-dark bg-white shadow-sm font-medium transition-shadow"
              value={terminoBusqueda}
              onChange={(e) => setTerminoBusqueda(e.target.value)}
            />
            <Search size={20} className="absolute left-4 top-3.5 text-sigma-muted" />
            <button type="submit" className="hidden"></button>
          </form>

          {/* === FILTROS DE ÁREA Y FACULTAD... === */}
          <div className="flex gap-2 w-full md:w-auto">
            <select 
              className="w-1/2 md:w-32 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-1 focus:ring-sigma-dark text-sm shadow-sm"
              value={areaSeleccionada}
              onChange={(e) => {
                setAreaSeleccionada(e.target.value);
                setPaginaActual(1); // Reseteamos al cambiar filtro
              }}
            >
              <option value="">Área: Todas</option>
              {/* Aquí podrías mapear las áreas reales de tu BD */}
              <option value="1">Área 1</option>
              <option value="2">Área 2</option>
              <option value="3">Área 3</option>
              <option value="4">Área 4</option>
              <option value="5">Área 5</option>
            </select>

            <select 
              className="w-1/2 md:w-56 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-1 focus:ring-sigma-dark text-sm shadow-sm"
              value={facultadSeleccionada}
              onChange={(e) => {
                setFacultadSeleccionada(e.target.value);
                setPaginaActual(1); // Reseteamos al cambiar filtro
              }}
            >
              <option value="">Facultad: Todas</option>
              <option value="">Todas las Facultades</option>
              <option value="ARQUITECTURA">ARQUITECTURA</option>
              <option value="CIENCIAS DE LA COMUNICACIÓN">CIENCIAS DE LA COMUNICACIÓN</option>
              <option value="CIENCIAS FORESTALES Y DEL AMBIENTE">CIENCIAS FORESTALES Y DEL AMBIENTE</option>
              <option value="CONTABILIDAD">CONTABILIDAD</option>
              <option value="DERECHO Y CIENCIAS POLÍTICAS">DERECHO Y CIENCIAS POLÍTICAS</option>
              <option value="ECONOMÍA">ECONOMÍA</option>
              <option value="EDUCACIÓN FÍSICA Y PSICOMOTRICIDAD">EDUCACIÓN FÍSICA Y PSICOMOTRICIDAD</option>
              <option value="EDUCACIÓN INICIAL">EDUCACIÓN INICIAL</option>
              <option value="EDUCACIÓN PRIMARIA">EDUCACIÓN PRIMARIA</option>
              <option value="EDUCACIÓN SECUNDARIA: CIENCIAS MATEMÁTICAS E INFORMÁTICA">EDUCACIÓN SECUNDARIA: CIENCIAS MATEMÁTICAS E INFORMÁTICA</option>
              <option value="EDUCACIÓN SECUNDARIA: FILOSOFÍA, CIENCIAS SOCIALES Y RELACIONES HUMANAS">EDUCACIÓN SECUNDARIA: FILOSOFÍA, CIENCIAS SOCIALES Y RELACIONES HUMANAS</option>
              <option value="ENFERMERÍA">ENFERMERÍA</option>
              <option value="INGENIERÍA CIVIL">INGENIERÍA CIVIL</option>
              <option value="INGENIERÍA DE MINAS">INGENIERÍA DE MINAS</option>
              <option value="INGENIERÍA DE MINAS">INGENIERÍA DE MINAS</option>
              <option value="INGENIERÍA DE SISTEMAS">INGENIERÍA DE SISTEMAS</option>
              <option value="INGENIERÍA ELÉCTRICA">INGENIERÍA ELÉCTRICA</option>
              <option value="INGENIERÍA EN INDUSTRIAS ALIMENTARIAS">INGENIERÍA EN INDUSTRIAS ALIMENTARIAS</option>
              <option value="INGENIERÍA MECÁNICA">INGENIERÍA MECÁNICA</option>
              <option value="INGENIERÍA METALÚRGICA Y DE MATERIALES">INGENIERÍA METALÚRGICA Y DE MATERIALES</option>
              <option value="INGENIERÍA QUÍMICA">INGENIERÍA QUÍMICA</option>
              <option value="INGENIERÍA QUÍMICA AMBIENTAL">INGENIERÍA QUÍMICA AMBIENTAL</option>
              <option value="INGENIERÍA QUÍMICA INDUSTRIAL">INGENIERÍA QUÍMICA INDUSTRIAL</option>
              <option value="MEDICINA HUMANA">MEDICINA HUMANA</option>
              <option value="SOCIOLOGÍA">SOCIOLOGÍA</option>
              <option value="TRABAJO SOCIAL">TRABAJO SOCIAL</option>
              <option value="ZOOTECNIA">ZOOTECNIA</option>
            </select>
            <button 
              onClick={exportarExcelDirectorio}
              className="flex items-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white px-4 py-2.5 rounded-lg text-sm font-bold shadow-sm transition-colors"
            >
              <Download size={16} /> Excel
            </button>
          </div>
        </div>

        {/* ================= TABLA DE RESULTADOS ================= */}
        <div className="p-6 overflow-x-auto">
          {cargando ? (
            <div className="flex justify-center py-12"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-sigma-dark"></div></div>
          ) : estudiantes.length === 0 ? (
            <div className="text-center py-12"><Search size={40} className="mx-auto text-gray-300 mb-3" /><p className="text-sigma-dark font-semibold text-lg">No se encontraron estudiantes</p></div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-100 text-xs text-sigma-muted uppercase tracking-wider">
                  <th className="pb-4 font-bold px-4">DNI</th>
                  <th className="pb-4 font-bold px-4">Estudiante</th>
                  <th className="pb-4 font-bold px-4">Facultad</th>
                  <th className="pb-4 font-bold px-4 text-center">Sección</th>
                  <th className="pb-4 font-bold px-4 text-center">Área</th>
                  {/* === COLUMNA FALTAS... === */}
                  <th className="pb-4 font-bold px-4 text-center">Faltas</th>
                  <th className="pb-4 font-bold px-4 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {estudiantes.map((est) => {
                  const ultimaMatricula = est.matriculas?.[est.matriculas.length - 1];
                  
                  // === COLORCITO CRÍTICO... ===
                  const esCritico = est.total_faltas >= 3;

                  return (
                    <tr key={est.dni} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-4 font-semibold text-sigma-muted">{est.dni}</td>
                      <td className="py-4 px-4 font-bold text-sigma-dark">{est.apellidos_nombres}</td>
                      <td className="py-4 px-4 text-sigma-dark max-w-[200px] truncate" title={ultimaMatricula?.facultad}>{ultimaMatricula?.facultad || '-'}</td>
                      <td className="py-4 px-4 text-center font-medium text-sigma-dark">{ultimaMatricula?.seccion_info?.nombre_seccion || '-'}</td>
                      <td className="py-4 px-4 text-center"><span className="bg-gray-100 text-sigma-dark px-2.5 py-1 rounded font-bold text-xs">{ultimaMatricula?.id_area || '-'}</span></td>
                      
                      {/* === PINTAMOS FALTAS... === */}
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                          esCritico ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-700'
                        }`}>
                          <span className={`w-2 h-2 rounded-full ${esCritico ? 'bg-red-600' : 'bg-gray-500'}`}></span>
                          {est.total_faltas} - {est.nivel_alerta}
                        </span>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <button onClick={() => abrirDetalle(est)} className="bg-sigma-dark hover:bg-sigma-hover text-white px-3 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 shadow-sm">
                          <Eye size={14} /> Ver Historial
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        
        {/* ================= PAGINACIÓN (Navegación) ================= */}
        {!cargando && totalPaginas > 1 && (
          <div className="bg-gray-50 border-t border-gray-100 px-6 py-4 flex justify-between items-center text-sm text-sigma-muted">
            <span className="font-medium">Página {paginaActual} de {totalPaginas}</span>
            <div className="flex gap-2">
              <button 
                onClick={() => setPaginaActual(prev => Math.max(prev - 1, 1))}
                disabled={paginaActual === 1}
                className={`p-2 rounded-lg border transition-colors ${
                  paginaActual === 1 ? 'bg-gray-200 text-gray-400' : 'bg-white border-gray-200 text-sigma-dark hover:bg-gray-50'
                }`}
              >
                <ChevronLeft size={16} />
              </button>
              <button 
                onClick={() => setPaginaActual(prev => Math.min(prev + 1, totalPaginas))}
                disabled={paginaActual === totalPaginas}
                className={`p-2 rounded-lg border transition-colors ${
                  paginaActual === totalPaginas ? 'bg-gray-200 text-gray-400' : 'bg-white border-gray-200 text-sigma-dark hover:bg-gray-50'
                }`}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>

      <EstudianteDetalleDrawer isOpen={drawerAbierto} onClose={() => setDrawerAbierto(false)} estudiante={estudianteSeleccionado} />
    </div>
  );
};