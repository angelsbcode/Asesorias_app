// static/js/auth.js

document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. LOGIN ---
    // En static/js/auth.js (Sección 1. LOGIN)
const formLogin = document.getElementById('form-login');
if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault(); 

        const identificador = document.getElementById('login-identificador').value;
        const contrasenia = document.getElementById('login-contrasenia').value;

        try {
            const response = await fetch('/api/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                // Ya no enviamos tipo_usuario
                body: JSON.stringify({ identificador, contrasenia }) 
            });

            const data = await response.json();

            if (data.success) {
                window.location.href = data.redirect; 
            } else {
                alert('Error: ' + data.message);
            }
        } catch (error) {
            console.error("Error en el login:", error);
            alert("Hubo un problema de conexión con el servidor.");
        }
    });
}

    // --- 2. REGISTRO ASESORADO ---
    const formRegAsesorado = document.getElementById('form-registro-asesorado');
    if (formRegAsesorado) {
        formRegAsesorado.addEventListener('submit', async (e) => {
            e.preventDefault();

            const datos = {
                nombre: document.getElementById('reg-asesorado-nombre').value,
                email: document.getElementById('reg-asesorado-email').value,
                usuario: document.getElementById('reg-asesorado-usuario').value,
                contrasenia: document.getElementById('reg-asesorado-contrasenia').value
            };

            try {
                const response = await fetch('/api/registro/asesorado', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });
                const data = await response.json();

                if (data.success) {
                    alert('Registro exitoso. Ahora puedes iniciar sesión.');
                    window.location.href = '/login';
                } else {
                    alert('Error al registrar: ' + data.error);
                }
            } catch (error) {
                console.error("Error:", error);
            }
        });
    }

    // --- 3. REGISTRO ASESOR ---
    const formRegAsesor = document.getElementById('form-registro-asesor');
    if (formRegAsesor) {
        formRegAsesor.addEventListener('submit', async (e) => {
            e.preventDefault();

            const datos = {
                nombre: document.getElementById('reg-asesor-nombre').value,
                email: document.getElementById('reg-asesor-email').value,
                usuario: document.getElementById('reg-asesor-usuario').value,
                tarifa: document.getElementById('reg-asesor-tarifa').value,
                contrasenia: document.getElementById('reg-asesor-contrasenia').value
            };

            try {
                const response = await fetch('/api/registro/asesor', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });
                const data = await response.json();

                if (data.success) {
                    alert('Asesor registrado con éxito. Ahora puedes iniciar sesión.');
                    window.location.href = '/login';
                } else {
                    alert('Error al registrar: ' + (data.error || data.message));
                }
            } catch (error) {
                console.error("Error:", error);
            }
        });
    }
});