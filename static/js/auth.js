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
const selectTemasRegistro = document.getElementById('reg-asesor-temas');
if (selectTemasRegistro) {
    fetch('/api/public/temas')
        .then(res => res.json())
        .then(data => {
            if(data.success) {
                data.data.forEach(tema => {
                    selectTemasRegistro.innerHTML += `<option value="${tema.id_tema}">${tema.nombre}</option>`;
                });
            }
        });
}

    // MODIFICACIÓN EN REGISTRO ASESORADO
const formRegAsesorado = document.getElementById('form-registro-asesorado');
if (formRegAsesorado) {
    formRegAsesorado.addEventListener('submit', async (e) => {
        e.preventDefault();

        const contrasenia = document.getElementById('reg-asesorado-contrasenia').value;
        const confirmar = document.getElementById('reg-asesorado-confirmar').value;

        // CRITERIO DE ACEPTACIÓN: Validar contraseña doble (PF01)
        if (contrasenia !== confirmar) {
            alert('Las contraseñas no coinciden. Por favor, verifícalas.');
            return;
        }

        const datos = {
            nombre: document.getElementById('reg-asesorado-nombre').value,
            email: document.getElementById('reg-asesorado-email').value,
            usuario: document.getElementById('reg-asesorado-usuario').value,
            contrasenia: contrasenia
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
                alert(data.message || 'Error al registrar.'); // Muestra mensaje de duplicados
            }
        } catch (error) { console.error("Error:", error); }
    });
}

// MODIFICACIÓN EN REGISTRO ASESOR
const formRegAsesor = document.getElementById('form-registro-asesor');
if (formRegAsesor) {
    formRegAsesor.addEventListener('submit', async (e) => {
        e.preventDefault();

        const contrasenia = document.getElementById('reg-asesor-contrasenia').value;
        const confirmar = document.getElementById('reg-asesor-confirmar').value;

        // CRITERIO DE ACEPTACIÓN: Validar contraseña doble (PF01)
        if (contrasenia !== confirmar) {
            alert('Las contraseñas no coinciden. Por favor, verifícalas.');
            return;
        }

        const temasSeleccionados = Array.from(document.getElementById('reg-asesor-temas').selectedOptions).map(opt => opt.value);

        const datos = {
            nombre: document.getElementById('reg-asesor-nombre').value,
            email: document.getElementById('reg-asesor-email').value,
            usuario: document.getElementById('reg-asesor-usuario').value,
            tarifa: document.getElementById('reg-asesor-tarifa').value,
            contrasenia: contrasenia,
            temas: temasSeleccionados // ¡Nuevo campo!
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
                alert(data.message || 'Error al registrar.'); // Muestra mensaje de duplicados
            }
        } catch (error) { console.error("Error:", error); }
    });
}
});