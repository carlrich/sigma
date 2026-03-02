// client/src/pages/Reportes.jsx
import { useEffect, useState } from 'react';
import { FileText, Download, FileDown, Calendar, Filter, CheckSquare, Square } from 'lucide-react';
import Swal from 'sweetalert2';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

export const Reportes = () => {
  const [cargando, setCargando] = useState(false);
  const [ciclosBD, setCiclosBD] = useState([]);
  
  // Estados de los filtros
  const [filtros, setFiltros] = useState({
    ciclo: '2026-I',
    area: '',
    facultad: '',
    seccion: '',
    fechaInicio: '',
    fechaFin: '',
    incluirJustificados: false
  });

  useEffect(() => {
    const fetchCiclos = async () => {
      try {
        const token = localStorage.getItem('sigma_token');
        const res = await fetch('http://localhost:5000/api/ciclos', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setCiclosBD(data);
          // Si hay ciclos, seleccionamos el primero por defecto (opcional)
          if (data.length > 0) setFiltros(prev => ({ ...prev, ciclo: data[0].id_ciclo }));
        }
      } catch (error) {
        console.error('Error cargando ciclos', error);
      }
    };
    fetchCiclos();
  }, []);

  // Historial visual de descargas (Simulado para la UI)
  const [archivosGenerados, setArchivosGenerados] = useState([]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFiltros({
      ...filtros,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  // Función genérica para obtener los datos de la API
  const obtenerDatosParaReporte = async () => {
    try {
      const token = localStorage.getItem('sigma_token');
      // Reutilizamos nuestra API poderosa, pidiendo un límite alto (ej. 1000) para el reporte
      // En un caso real masivo, podrías crear un endpoint específico sin límite o por lotes
      const query = `?area=${filtros.area}&facultad=${filtros.facultad}&limite=1000`;
      
      const response = await fetch(`http://localhost:5000/api/estudiantes${query}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (!response.ok) throw new Error('Error al obtener datos');
      const data = await response.json();
      return data.data; // Devuelve el array de estudiantes
    } catch (error) {
      console.error(error);
      Swal.fire({ icon: 'error', title: 'Error', text: 'No se pudieron obtener los datos para el reporte', confirmButtonColor: '#353a40' });
      return null;
    }
  };

  // ==========================================
  // LÓGICA DE EXPORTACIÓN A PDF
  // ==========================================
  const generarPDF = async () => {
    setCargando(true);
    const datos = await obtenerDatosParaReporte();
    setCargando(false);
    if (!datos || datos.length === 0) {
      return Swal.fire({ icon: 'info', title: 'Sin datos', text: 'No hay registros con estos filtros.', confirmButtonColor: '#353a40' });
    }

    const doc = new jsPDF();
    
    // Título y Cabecera del Documento
    doc.setFontSize(18);
    doc.setTextColor(53, 58, 64); // #353a40 en RGB
    doc.text('CEPRE-UNCP: Reporte de Asistencia y Alertas', 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(`Fecha de emisión: ${new Date().toLocaleDateString()}`, 14, 30);
    doc.text(`Filtros: Ciclo ${filtros.ciclo} | Área ${filtros.area || 'Todas'} | Facultad ${filtros.facultad || 'Todas'}`, 14, 35);

    // Preparar datos para la tabla
    const columnas = ["DNI", "Estudiante", "Facultad", "Sección", "Total Faltas", "Estado"];
    const filas = datos.map(est => [
      est.dni,
      est.apellidos_nombres,
      est.matriculas?.[est.matriculas.length - 1]?.facultad || '-',
      est.matriculas?.[est.matriculas.length - 1]?.seccion_info?.nombre_seccion || '-',
      est.total_faltas.toString(),
      est.nivel_alerta
    ]);

    // Generar Tabla
    doc.autoTable({
      startY: 45,
      head: [columnas],
      body: filas,
      theme: 'grid',
      headStyles: { fillColor: [53, 58, 64], textColor: 255 }, // Color corporativo
      alternateRowStyles: { fillColor: [249, 250, 251] },
      didParseCell: function (data) {
        // Pintar de rojo la celda de faltas si es CRÍTICO
        if (data.section === 'body' && data.column.index === 5 && data.cell.raw === 'CRÍTICO') {
          data.cell.styles.textColor = [220, 38, 38]; // text-red-600
          data.cell.styles.fontStyle = 'bold';
        }
      }
    });

    // Guardar Documento
    doc.save('Reporte_Sigma_CEPRE.pdf');
    registrarDescarga('Reporte_Sigma_CEPRE.pdf', 'PDF');
  };

  // ==========================================
  // LÓGICA DE EXPORTACIÓN A EXCEL
  // ==========================================
  const exportarExcel = async () => {
    setCargando(true);
    const datos = await obtenerDatosParaReporte();
    setCargando(false);
    if (!datos || datos.length === 0) {
      return Swal.fire({ icon: 'info', title: 'Sin datos', text: 'No hay registros con estos filtros.', confirmButtonColor: '#353a40' });
    }

    // Aplanar los datos (Excel prefiere una estructura plana, no objetos anidados)
    const datosPlanos = datos.map(est => ({
      'DNI': est.dni,
      'Apellidos y Nombres': est.apellidos_nombres,
      'Teléfono Estudiante': est.telefono_estudiante || '-',
      'Teléfono Apoderado': est.telefono_apoderado || '-',
      'Facultad': est.matriculas?.[est.matriculas.length - 1]?.facultad || '-',
      'Área': est.matriculas?.[est.matriculas.length - 1]?.id_area || '-',
      'Sección': est.matriculas?.[est.matriculas.length - 1]?.seccion_info?.nombre_seccion || '-',
      'Tutor': est.matriculas?.[est.matriculas.length - 1]?.seccion_info?.tutor_info?.apellidos_nombres || '-',
      'Total Faltas': est.total_faltas,
      'Nivel de Riesgo': est.nivel_alerta
    }));

    // Crear la hoja y el libro de Excel
    const worksheet = XLSX.utils.json_to_sheet(datosPlanos);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Reporte_Asistencia");

    // Guardar el archivo
    XLSX.writeFile(workbook, "Data_Asistencia_CEPRE.xlsx");
    registrarDescarga('Data_Asistencia_CEPRE.xlsx', 'Excel');
  };

  // Agrega el archivo a la lista visual de la pantalla
  const registrarDescarga = (nombre, tipo) => {
    const nuevoArchivo = {
      id: Date.now(),
      nombre,
      tipo,
      fecha: new Date().toLocaleString()
    };
    setArchivosGenerados([nuevoArchivo, ...archivosGenerados]);
    Swal.fire({ icon: 'success', title: '¡Descarga Completa!', text: `Se generó el archivo ${nombre}`, timer: 1500, showConfirmButton: false });
  };

  return (
    <div className="max-w-5xl mx-auto pb-10">
      
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-sigma-dark flex items-center gap-3">
          <FileText className="text-sigma-muted" size={28} /> Generación de Reportes Académicos
        </h2>
        <p className="text-sigma-muted mt-1 font-medium">Configure los parámetros para exportar la información del sistema en PDF o Excel.</p>
      </div>

      <div className="bg-white rounded-xl shadow-[0_2px_10px_rgb(0,0,0,0.04)] border border-gray-100 overflow-hidden">
        
        {/* ================= ZONA DE FILTROS ================= */}
        <div className="p-8 border-b border-gray-100 space-y-6">
          
          {/* Fila 1: Ciclo */}
          <div>
            <label className="block text-sm font-bold text-sigma-dark mb-2">Ciclo Académico</label>
            <select 
              name="ciclo"
              value={filtros.ciclo}
              onChange={handleChange}
              className="w-full md:w-1/2 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-2 focus:ring-sigma-dark transition-all font-semibold"
            >
              <option value="">Todos los ciclos históricos</option>
              {ciclosBD.map(c => (
                <option key={c.id_ciclo} value={c.id_ciclo}>
                  {c.nombre_ciclo} ({c.estado.toUpperCase()})
                </option>
              ))}
            </select>
          </div>

          {/* Fila 2: Filtros de Tabla (Área, Facultad, Sección) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-sigma-dark mb-2">Área</label>
              <select name="area" value={filtros.area} onChange={handleChange} className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-2 focus:ring-sigma-dark shadow-sm">
                <option value="">Todas las Áreas</option>
                <option value="1">Área 1</option>
                <option value="2">Área 2 (Ingenierías)</option>
                <option value="3">Área 3</option>
                <option value="4">Área 4</option>
                <option value="5">Área 5</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-sigma-dark mb-2">Facultad</label>
              <select name="facultad" value={filtros.facultad} onChange={handleChange} className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-2 focus:ring-sigma-dark shadow-sm">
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
            </div>
            <div>
              <label className="block text-sm font-semibold text-sigma-dark mb-2">Sección</label>
              <select name="seccion" value={filtros.seccion} onChange={handleChange} className="w-full px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-2 focus:ring-sigma-dark shadow-sm">
                <option value="">Todas las Secciones</option>
              {[...Array(80)].map((_, i) => (
                <option key={i} value={String(189 + i)}>{189 + i}</option>
              ))}
              </select>
            </div>
          </div>

          {/* Fila 3: Fechas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-sigma-dark mb-2">Fecha Inicio</label>
              <div className="relative">
                <input type="date" name="fechaInicio" value={filtros.fechaInicio} onChange={handleChange} className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-2 focus:ring-sigma-dark shadow-sm" />
                <Calendar size={18} className="absolute left-3 top-3 text-sigma-muted pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-sigma-dark mb-2">Fecha Fin</label>
              <div className="relative">
                <input type="date" name="fechaFin" value={filtros.fechaFin} onChange={handleChange} className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sigma-dark focus:outline-none focus:ring-2 focus:ring-sigma-dark shadow-sm" />
                <Calendar size={18} className="absolute left-3 top-3 text-sigma-muted pointer-events-none" />
              </div>
            </div>
          </div>

        </div>

        {/* ================= ZONA DE ACCIONES ================= */}
        <div className="p-6 bg-gray-50 border-b border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex gap-3 w-full sm:w-auto">
            <button 
              onClick={generarPDF}
              disabled={cargando}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-sigma-dark hover:bg-sigma-hover text-white px-6 py-3 rounded-lg font-bold shadow-md transition-all disabled:opacity-70"
            >
              <FileDown size={18} /> {cargando ? 'Procesando...' : 'Generar Reporte PDF'}
            </button>
            <button 
              onClick={exportarExcel}
              disabled={cargando}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-[#16a34a] hover:bg-[#15803d] text-white px-6 py-3 rounded-lg font-bold shadow-md transition-all disabled:opacity-70"
            >
              <Download size={18} /> {cargando ? 'Procesando...' : 'Exportar a Excel'}
            </button>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-sm font-semibold text-sigma-dark">
            <div onClick={() => setFiltros({...filtros, incluirJustificados: !filtros.incluirJustificados})}>
              {filtros.incluirJustificados ? <CheckSquare className="text-sigma-dark" size={20} /> : <Square className="text-gray-300" size={20} />}
            </div>
            Incluir alumnos con justificación
          </label>
        </div>

        {/* ================= VISTA PREVIA / HISTORIAL ================= */}
        <div className="p-8">
          <h3 className="text-sm font-bold text-sigma-dark mb-4 uppercase tracking-wider">Archivos Generados Recientemente</h3>
          
          {archivosGenerados.length === 0 ? (
            <div className="bg-gray-50 border border-dashed border-gray-300 rounded-lg p-10 flex flex-col items-center justify-center text-center">
              <FileText size={40} className="text-gray-300 mb-3" />
              <p className="text-sigma-dark font-semibold">No se han generado reportes en esta sesión.</p>
              <p className="text-sigma-muted text-sm mt-1">Utilice los botones superiores para exportar la data.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {archivosGenerados.map(archivo => (
                <div key={archivo.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-lg hover:bg-gray-50 transition-colors shadow-sm">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${archivo.tipo === 'PDF' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                      <FileDown size={20} />
                    </div>
                    <div>
                      <p className="font-bold text-sigma-dark text-sm">{archivo.nombre}</p>
                      <p className="text-xs text-sigma-muted mt-0.5">{archivo.fecha} - Documento {archivo.tipo}</p>
                    </div>
                  </div>
                  <button className="text-sigma-blue hover:text-blue-800 text-sm font-semibold transition-colors">
                    Ver Archivo
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
};