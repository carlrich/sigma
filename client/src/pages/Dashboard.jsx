// src/pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { Users, CheckCircle, XCircle, AlertTriangle, Calendar, Filter, Eye, Download } from 'lucide-react';
import { EstudianteDetalleDrawer } from '../components/EstudianteDetalleDrawer';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx'

export const Dashboard = () => {
  // Estados para controlar el panel lateral
  const [drawerAbierto, setDrawerAbierto] = useState(false);
  const [estudianteSeleccionado, setEstudianteSeleccionado] = useState(null);

  // Estados para KPIs
  const [kpis, setKpis] = useState(null);
  const [cargandoKpis, setCargandoKpis] = useState(true);
  
  // Estados para la Tabla de Alertas
  const [alertas, setAlertas] = useState([]);
  const [cargandoAlertas, setCargandoAlertas] = useState(true);

  // Filtros
  const hoy = new Date().toISOString().split('T')[0];
  const [fechaFiltro, setFechaFiltro] = useState(hoy);
  const [cicloFiltro, setCicloFiltro] = useState('2026-I');

  // Función para obtener KPIs
  const fetchKPIs = async () => {
    setCargandoKpis(true);
    try {
      const token = localStorage.getItem('sigma_token');
      const response = await fetch(`http://localhost:5000/api/dashboard/kpis?fecha=${fechaFiltro}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setKpis(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setCargandoKpis(false);
    }
  };

  // Función para obtener la Tabla de Alertas
  const fetchAlertas = async () => {
    setCargandoAlertas(true);
    try {
      const token = localStorage.getItem('sigma_token');
      // Pedimos las alertas con límite de 10 como acordamos
      const response = await fetch(`http://localhost:5000/api/dashboard/alertas-criticas?fecha=${fechaFiltro}&limite=10`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setAlertas(data.data || []);
      }
    } catch (error) {
      console.error(error);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'No se pudo cargar la tabla de alertas.',
        confirmButtonColor: '#353a40'
      });
    } finally {
      setCargandoAlertas(false);
    }
  };

  // Función para exportar la tabla actual a Excel
  const exportarExcelAlertas = () => {
    if (alertas.length === 0) return;
    
    const datosPlanos = alertas.map(est => ({
      'DNI': est.dni,
      'Estudiante': est.apellidos_nombres,
      'Facultad': est.matriculas?.[est.matriculas.length - 1]?.facultad || '-',
      'Área': est.matriculas?.[est.matriculas.length - 1]?.id_area || '-',
      'Total Faltas': est.total_faltas,
      'Estado': est.nivel_alerta
    }));

    const worksheet = XLSX.utils.json_to_sheet(datosPlanos);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Top_Alertas");
    XLSX.writeFile(workbook, `Top10_Alertas_${fechaFiltro}.xlsx`);
  };

  // Efecto principal: Carga ambos datos cuando cambia la fecha
  useEffect(() => {
    fetchKPIs();
    fetchAlertas();
  }, [fechaFiltro]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      
      {/* ================= BARRA DE FILTROS ================= */}
      <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-gray-100 gap-4">
        <h2 className="text-xl font-bold text-sigma-dark flex items-center gap-2">
          <Filter size={20} className="text-sigma-muted" />
          Filtros de Monitoreo
        </h2>
        
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <select 
            className="px-4 py-2 border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-2 focus:ring-sigma-dark bg-gray-50 font-medium"
            value={cicloFiltro}
            onChange={(e) => setCicloFiltro(e.target.value)}
          >
            <option value="2026-I">Ciclo 2026-I</option>
            <option value="2025-II">Ciclo 2025-II</option>
          </select>

          <div className="relative">
            <input 
              type="date" 
              value={fechaFiltro}
              onChange={(e) => setFechaFiltro(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-2 focus:ring-sigma-dark bg-gray-50 font-medium cursor-pointer"
            />
            <Calendar size={18} className="absolute left-3 top-2.5 text-sigma-muted pointer-events-none" />
          </div>
        </div>
      </div>

      {/* ================= TARJETAS DE KPIS ================= */}
      {cargandoKpis ? (
        <div className="flex justify-center items-center h-40">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sigma-dark"></div>
        </div>
      ) : kpis ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Tarjetas KPI... (Son exactamente iguales al paso anterior) */}
          <div className="bg-white p-6 rounded-xl shadow-[0_2px_10px_rgb(0,0,0,0.04)] border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-semibold text-sigma-muted mb-1">Total Matriculados</p>
                <h3 className="text-3xl font-bold text-sigma-dark">{kpis.matriculados.toLocaleString()}</h3>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg text-sigma-dark">
                <Users size={24} />
              </div>
            </div>
            <button className="text-sm text-sigma-dark font-medium hover:underline text-left mt-2">
              [Ver Detalle]
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-[0_2px_10px_rgb(0,0,0,0.04)] border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-semibold text-sigma-muted mb-1">Asistencias Hoy</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-bold text-sigma-dark">{kpis.asistencia_dia.total.toLocaleString()}</h3>
                  <span className="text-sm font-bold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                    {kpis.asistencia_dia.porcentaje}%
                  </span>
                </div>
              </div>
              <div className="p-3 bg-green-50 rounded-lg text-green-600">
                <CheckCircle size={24} />
              </div>
            </div>
            <button className="text-sm text-sigma-dark font-medium hover:underline text-left mt-2">
              [Ver Detalle]
            </button>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-[0_2px_10px_rgb(0,0,0,0.04)] border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-semibold text-sigma-muted mb-1">Inasistencias Hoy</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-3xl font-bold text-sigma-dark">{kpis.inasistencia_dia.total.toLocaleString()}</h3>
                  <span className="text-sm font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                    {kpis.inasistencia_dia.porcentaje}%
                  </span>
                </div>
              </div>
              <div className="p-3 bg-red-50 rounded-lg text-red-600">
                <XCircle size={24} />
              </div>
            </div>
            <button className="text-sm text-sigma-dark font-medium hover:underline text-left mt-2">
              [Ver Detalle]
            </button>
          </div>

          <div className="bg-[#851d2e] p-6 rounded-xl shadow-lg flex flex-col justify-between text-white relative overflow-hidden transform transition-transform hover:scale-105">
            <AlertTriangle size={100} className="absolute -bottom-6 -right-6 text-white opacity-10" />
            <div className="relative z-10 flex justify-between items-start mb-4">
              <div>
                <p className="text-sm font-medium text-red-100 mb-1">En Riesgo Crítico</p>
                <h3 className="text-4xl font-extrabold">{kpis.riesgo_critico.toLocaleString()}</h3>
              </div>
              <div className="p-2 bg-white bg-opacity-20 rounded-lg backdrop-blur-sm">
                <AlertTriangle size={24} className="text-white" />
              </div>
            </div>
            <p className="relative z-10 text-xs text-red-100 font-medium mt-2">
              Alumnos con 3 o más faltas
            </p>
          </div>
        </div>
      ) : null}

      {/* ================= TABLA DE ALERTAS DE DESERCIÓN ================= */}
      <div className="mt-8 bg-white p-6 rounded-xl shadow-[0_2px_10px_rgb(0,0,0,0.04)] border border-gray-100">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <h3 className="text-xl font-bold text-sigma-dark">Alertas de Deserción</h3>
            <span className="text-sm font-medium text-sigma-muted bg-gray-100 px-3 py-1 rounded-full">Top 10 casos críticos</span>
          </div>
          
          {/* NUEVO BOTÓN DE EXCEL */}
          <button 
            onClick={exportarExcelAlertas}
            disabled={alertas.length === 0}
            className="flex items-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white px-4 py-2 rounded-lg text-sm font-bold transition-colors shadow-sm disabled:opacity-50"
          >
            <Download size={16} /> Exportar Excel
          </button>
        </div>

        {cargandoAlertas ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sigma-dark"></div>
          </div>
        ) : alertas.length === 0 ? (
          <div className="text-center py-10">
            <AlertTriangle size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sigma-muted font-medium">No hay alumnos en riesgo para la fecha seleccionada.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b-2 border-gray-100 text-xs text-sigma-muted uppercase tracking-wider">
                  <th className="pb-3 font-semibold px-4">Estudiante</th>
                  <th className="pb-3 font-semibold px-4">Área / Facultad</th>
                  <th className="pb-3 font-semibold px-4 text-center">Faltas</th>
                  <th className="pb-3 font-semibold px-4 text-center">Estado</th>
                  <th className="pb-3 font-semibold px-4 text-center">Acción</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {alertas.map((alerta) => {
                  // Lógica para obtener la última matrícula
                  const ultimaMatricula = alerta.matriculas && alerta.matriculas.length > 0 
                    ? alerta.matriculas[alerta.matriculas.length - 1] 
                    : null;

                  // Condicional para colores
                  const esCritico = alerta.total_faltas >= 3;

                  return (
                    <tr key={alerta.dni} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                      {/* Columna 1: Estudiante */}
                      <td className="py-4 px-4">
                        <p className="font-bold text-sigma-dark">{alerta.apellidos_nombres}</p>
                        <p className="text-xs text-sigma-muted mt-0.5">DNI: {alerta.dni}</p>
                      </td>
                      
                      {/* Columna 2: Facultad */}
                      <td className="py-4 px-4">
                        <p className="font-medium text-sigma-dark truncate max-w-[200px]" title={ultimaMatricula?.facultad}>
                          {ultimaMatricula?.facultad || 'Sin facultad asignada'}
                        </p>
                        <p className="text-xs text-sigma-muted mt-0.5">Área {ultimaMatricula?.id_area || '-'}</p>
                      </td>
                      
                      {/* Columna 3: Faltas */}
                      <td className="py-4 px-4 text-center">
                        <span className="font-extrabold text-sigma-dark text-lg">{alerta.total_faltas}</span>
                      </td>
                      
                      {/* Columna 4: Estado (BADGES) */}
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                          esCritico ? 'bg-red-100 text-red-700' : 'bg-[#fff4e5] text-[#d97706]' // Rojo y Naranja elegante
                        }`}>
                          <span className={`w-2 h-2 rounded-full ${esCritico ? 'bg-red-600' : 'bg-[#d97706]'}`}></span>
                          {esCritico ? 'CRÍTICO' : 'ADVERTENCIA'}
                        </span>
                      </td>
                      
                      {/* Columna 5: Acción */}
                      <td className="py-4 px-4 text-center">
                        <button 
                          onClick={() => {
                            setEstudianteSeleccionado(alerta);
                            setDrawerAbierto(true);
                          }}
                          className="bg-sigma-dark hover:bg-sigma-hover text-white px-3 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 shadow-sm"
                        >
                          <Eye size={14} />
                          Ver Detalle
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {/* Renderizamos el Drawer fuera del flujo de la página */}
      <EstudianteDetalleDrawer 
        isOpen={drawerAbierto} 
        onClose={() => setDrawerAbierto(false)} 
        estudiante={estudianteSeleccionado} 
      />
    </div>
  );
};