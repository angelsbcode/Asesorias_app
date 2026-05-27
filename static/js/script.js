// static/js/script.js

document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // LÓGICA DEL PANEL ASESOR (Dashboard)
    // ==========================================
    
    // 1. Cargar tarifa actual
    const inputTarifa = document.getElementById('input-tarifa');
    if (inputTarifa) {
        fetch('/api/asesor/tarifa')
            .then(res => res.json())
            .then(data => {
                if (data.success) inputTarifa.value = data.tarifa;
            });
    }

    // 2. Actualizar tarifa
    const formTarifa = document.getElementById('form-tarifa');
    if (formTarifa) {
        formTarifa.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nuevaTarifa = document.getElementById('input-tarifa').value;
            
            const res = await fetch('/api/asesor/tarifa', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nueva_tarifa: nuevaTarifa })
            });
            const data = await res.json();
            if(data.success) alert("Tarifa actualizada correctamente.");
        });
    }

    // 3. Cargar Tablas de Asesorías (Pendientes e Historial)
    const tbodyPendientes = document.getElementById('tbody-pendientes');
    const tbodyHistorial = document.getElementById('tbody-historial');

    async function cargarAsesoriasAsesor() {
        if (!tbodyPendientes || !tbodyHistorial) return; // Si no estamos en el panel asesor, salimos

        // Cargar Pendientes
        let res = await fetch('/api/asesor/pendientes');
        let data = await res.json();
        if (data.success) {
            tbodyPendientes.innerHTML = '';
            if (data.data.length === 0) {
                tbodyPendientes.innerHTML = `<tr><td colspan="5" class="empty-state">No hay asesorías pendientes</td></tr>`;
            } else {
                data.data.forEach(item => {
                    tbodyPendientes.innerHTML += `
                        <tr>
                            <td><strong>${item.asesorado_nombre}</strong></td>
                            <td><span class="tema-tag">${item.tema_nombre}</span></td>
                            <td>${new Date(item.fecha).toLocaleString()}</td>
                            <td><span class="status-badge status-pendiente"><i class="fa-regular fa-clock"></i> Pendiente</span></td>
                            <td class="action-buttons">
                                <button class="btn btn-accept btn-aceptar-asesoria" data-id-asesoria="${item.id_asesoria}">
                                    <i class="fa-solid fa-check"></i> Aceptar
                                </button>
                                <button class="btn btn-decline btn-rechazar-asesoria" data-id-asesoria="${item.id_asesoria}">
                                    <i class="fa-solid fa-xmark"></i> Declinar
                                </button>
                            </td>
                        </tr>
                    `;
                });
            }
        }

        // Cargar Historial
        res = await fetch('/api/asesor/historial');
        data = await res.json();
        if (data.success) {
            tbodyHistorial.innerHTML = '';
            if (data.data.length === 0) {
                tbodyHistorial.innerHTML = `<tr><td colspan="4" class="empty-state">No hay historial de asesorías</td></tr>`;
            } else {
                data.data.forEach(item => {
                    let badgeClass = item.estatus_asesoria === 'Confirmada' ? 'status-aceptado' : 'status-pendiente';
                    let icon = item.estatus_asesoria === 'Confirmada' ? 'fa-check' : 'fa-xmark';
                    tbodyHistorial.innerHTML += `
                        <tr>
                            <td><strong>${item.asesorado_nombre}</strong></td>
                            <td><span class="tema-tag">${item.tema_nombre}</span></td>
                            <td>${new Date(item.fecha).toLocaleString()}</td>
                            <td><span class="status-badge ${badgeClass}"><i class="fa-solid ${icon}"></i> ${item.estatus_asesoria}</span></td>
                        </tr>
                    `;
                });
            }
        }
    }
    
    // Llamamos a la función al cargar la página
    cargarAsesoriasAsesor();


    // ==========================================
    // DELEGACIÓN DE EVENTOS (Botones generados dinámicamente)
    // ==========================================
    document.addEventListener('click', async (e) => {
        
        // Clic en Aceptar Asesoría
        if (e.target.closest('.btn-aceptar-asesoria')) {
            const btn = e.target.closest('.btn-aceptar-asesoria');
            const idAsesoria = btn.dataset.idAsesoria;
            
            const res = await fetch(`/api/asesorias/aceptar/${idAsesoria}`, { method: 'POST' });
            const data = await res.json();
            if (data.success) cargarAsesoriasAsesor();
        }

        // Clic en Rechazar/Cancelar Asesoría
        if (e.target.closest('.btn-rechazar-asesoria') || e.target.closest('.btn-cancelar-solicitud')) {
            const btn = e.target.closest('.btn-rechazar-asesoria') || e.target.closest('.btn-cancelar-solicitud');
            const idAsesoria = btn.dataset.idAsesoria;
            
            if (confirm("¿Estás seguro de cancelar esta asesoría?")) {
                const res = await fetch(`/api/asesorias/cancelar/${idAsesoria}`, { method: 'POST' });
                const data = await res.json();
                if (data.success) {
                    // Recargar tablas dependiendo de quién canceló
                    if(document.getElementById('tbody-pendientes')) cargarAsesoriasAsesor();
                    // Si tienes una función cargarAsesoriasAlumno(), la llamarías aquí.
                }
            }
        }

        // Clic en Eliminar Horario
        if (e.target.closest('.btn-eliminar-horario')) {
            const btn = e.target.closest('.btn-eliminar-horario');
            const idHorario = btn.dataset.idHorario;
            
            const res = await fetch(`/api/asesor/horarios/${idHorario}`, { method: 'DELETE' });
            const data = await res.json();
            if (data.success) cargarHorarios();
        }
    });


    // ==========================================
    // LÓGICA DE DISPONIBILIDAD (Asesor)
    // ==========================================
    const formHorario = document.getElementById('form-agregar-horario');
    const tbodyHorarios = document.getElementById('tbody-horarios');

    async function cargarHorarios() {
        if (!tbodyHorarios) return;

        const res = await fetch('/api/asesor/horarios');
        const data = await res.json();
        
        if (data.success) {
            tbodyHorarios.innerHTML = '';
            if(data.data.length === 0) {
                tbodyHorarios.innerHTML = `<tr><td colspan="4" class="empty-state">No has registrado horarios disponibles.</td></tr>`;
            } else {
                data.data.forEach(item => {
                    tbodyHorarios.innerHTML += `
                        <tr>
                            <td><strong>${item.dia}</strong></td>
                            <td>${item.hora_inicio}</td>
                            <td>${item.hora_fin}</td>
                            <td class="action-buttons">
                                <button class="btn btn-decline btn-eliminar-horario" data-id-horario="${item.id_horario}">
                                    <i class="fa-solid fa-trash"></i> Eliminar
                                </button>
                            </td>
                        </tr>
                    `;
                });
            }
        }
    }

    if (formHorario) {
        cargarHorarios(); // Cargar la primera vez
        
        formHorario.addEventListener('submit', async (e) => {
            e.preventDefault();
            const datos = {
                dia: document.getElementById('select-dia').value,
                hora_inicio: document.getElementById('input-hora-inicio').value,
                hora_fin: document.getElementById('input-hora-fin').value
            };

            const res = await fetch('/api/asesor/horarios', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(datos)
            });
            
            const data = await res.json();
            if (data.success) {
                formHorario.reset();
                cargarHorarios();
            } else {
                alert("Error al agregar horario: " + data.error);
            }
        });
    }

    // ==========================================
    // FORMULARIO DE CONTACTO (Landing Page)
    // ==========================================
    const formContacto = document.getElementById('form-contacto');
    if(formContacto) {
        formContacto.addEventListener('submit', (e) => {
            e.preventDefault();
            alert("¡Mensaje enviado con éxito! Nos pondremos en contacto contigo pronto.");
            formContacto.reset();
        });
    }
});