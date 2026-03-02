import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';

export const Login = () => {
  const [credenciales, setCredenciales] = useState({ username: '', password: '' });
  const navigate = useNavigate();

  const handleChange = (e) => {
    setCredenciales({
      ...credenciales,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(credenciales)
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('sigma_token', data.token);

        // Alerta elegante y sobria
        Swal.fire({
          icon: 'success',
          title: 'Acceso Autorizado',
          text: data.mensaje,
          confirmButtonColor: '#353a40', // Tu nuevo color
          timer: 1500,
          showConfirmButton: false
        }).then(() => {
          navigate('/dashboard'); 
        });

      } else {
        Swal.fire({
          icon: 'error',
          title: 'Error de acceso',
          text: data.error || 'Credenciales incorrectas',
          confirmButtonColor: '#353a40'
        });
      }
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'Error del servidor',
        text: 'No se pudo conectar con la base de datos.',
        confirmButtonColor: '#353a40'
      });
    }
  };

  return (
    // Fondo ultra claro para resaltar la tarjeta blanca
    <div className="min-h-screen w-full flex items-center justify-center bg-sigma-light">
      
      {/* Tarjeta con sombra suave y borde superior elegante con tu color */}
      <div className="bg-white p-10 rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] w-full max-w-md border-t-4 border-sigma-dark">
        
        {/* Cabecera */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-sigma-dark tracking-tight mb-2">SIGMA</h1>
          <p className="text-sigma-muted text-sm uppercase tracking-widest font-semibold">Inteligencia Académica</p>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-semibold text-sigma-dark mb-2">
              DNI o Correo Institucional
            </label>
            <input
              type="text"
              name="username"
              value={credenciales.username}
              onChange={handleChange}
              placeholder="Ingrese su usuario"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sigma-dark focus:border-transparent transition-all text-sigma-dark"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-sigma-dark mb-2">
              Contraseña
            </label>
            <input
              type="password"
              name="password"
              value={credenciales.password}
              onChange={handleChange}
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-sigma-dark focus:border-transparent transition-all text-sigma-dark"
              required
            />
          </div>

          {/* Botón principal usando tu nuevo color */}
          <button
            type="submit"
            className="w-full bg-sigma-dark hover:bg-sigma-hover text-white font-bold py-3 px-4 rounded-lg transition-colors duration-300 shadow-sm mt-4"
          >
            INICIAR SESIÓN
          </button>
        </form>

        {/* Pie del Login */}
        <div className="mt-8 text-center text-sm">
          <a href="#" className="text-sigma-muted hover:text-sigma-dark transition-colors font-medium">
            ¿Olvidó su contraseña?
          </a>
        </div>
      </div>
    </div>
  );
};