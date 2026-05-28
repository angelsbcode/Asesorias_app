// static/js/script.js

document.addEventListener('DOMContentLoaded', () => {

    // Dentro del DOMContentLoaded de static/js/script.js
const selectAsesor = document.getElementById('select-asesor');
const selectTema = document.getElementById('select-tema');
const infoHorarios = document.getElementById('info-horarios-asesor');
const listaHorarios = document.getElementById('lista-horarios');

// Nuevos elementos para controlar la hora exacta
const inputFecha = document.getElementById('input-fecha');
const selectHora = document.getElementById('select-hora');

let horariosAsesorActual = []; // Memoria temporal para validar

function inicializarDashboardAlumno() {
    // Si no estamos en la página del alumno, no hacemos nada
    if (!selectAsesor || !selectTema) return;

    // 1. Cargar la lista inicial de asesores SIEMPRE
    fetch('/api/public/asesores')
        .then(res => res.json())
        .then(response => {
            if (response.success) {
                response.data.forEach(asesor => {
                    selectAsesor.innerHTML += `<option value="${asesor.id_asesor}">${asesor.nombre} - $${asesor.tarifa} MXN</option>`;
                });
            }
        })
        .catch(err => console.error("Error cargando asesores:", err));

    // Bloquear fechas pasadas en el calendario (solo si existe el input)
    if (inputFecha) {
        const hoy = new Date().toISOString().split('T')[0];
        inputFecha.min = hoy;
    }

    // 2. EFECTO CASCADA: Actualizar el repertorio y horarios cuando cambia el asesor
    selectAsesor.addEventListener('change', async (e) => {
        const idAsesor = e.target.value;
        selectTema.innerHTML = '<option value="">Selecciona un Tema...</option>'; 
        infoHorarios.style.display = 'none';
        horariosAsesorActual = [];
        
        // Limpiamos la fecha y hora si cambian de asesor
        if(inputFecha) inputFecha.value = '';
        if(selectHora) {
            selectHora.innerHTML = '<option value="">Selecciona un día primero...</option>';
            selectHora.disabled = true;
        }

        if (!idAsesor) return;

        // Cargar temas desde la tabla repertorio
        try {
            let resTemas = await fetch(`/api/public/asesores/${idAsesor}/temas`);
            let dataTemas = await resTemas.json();
            if (dataTemas.success && dataTemas.data.length > 0) {
                dataTemas.data.forEach(tema => {
                    selectTema.innerHTML += `<option value="${tema.id_tema}">${tema.nombre}</option>`;
                });
            } else {
                selectTema.innerHTML = '<option value="">Este asesor no tiene temas en su repertorio</option>';
            }
        } catch (err) { console.error("Error temas:", err); }

        // Cargar horarios disponibles
        try {
            let resHorarios = await fetch(`/api/public/asesores/${idAsesor}/horarios`);
            let dataHorarios = await resHorarios.json();
            if (dataHorarios.success && dataHorarios.data.length > 0) {
                horariosAsesorActual = dataHorarios.data;
                infoHorarios.style.display = 'block';
                listaHorarios.innerHTML = '';
                dataHorarios.data.forEach(h => {
                    // Quitamos los segundos para que se vea más limpio (ej. 14:00)
                    let inicio = h.hora_inicio.length > 5 ? h.hora_inicio.substring(0,5) : h.hora_inicio;
                    let fin = h.hora_fin.length > 5 ? h.hora_fin.substring(0,5) : h.hora_fin;
                    listaHorarios.innerHTML += `<li>${h.dia} de ${inicio} a ${fin}</li>`;
                });
            }
        } catch (err) { console.error("Error horarios:", err); }
    });

    // 3. CONTROL ESTRICTO DE HORARIOS (Bloques de 1 hora)
    if (inputFecha && selectHora) {
        inputFecha.addEventListener('change', (e) => {
            selectHora.innerHTML = '<option value="">Selecciona una hora...</option>';
            selectHora.disabled = true;

            const fechaStr = e.target.value;
            if(!fechaStr || horariosAsesorActual.length === 0) return;

            // Ajuste para evitar que la zona horaria nos cambie el día
            const fechaObj = new Date(fechaStr + 'T12:00:00');
            const diasSemana = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
            const diaElegidoTexto = diasSemana[fechaObj.getDay()];

            // Buscar si el asesor trabaja el día que el alumno eligió
            const horario = horariosAsesorActual.find(h => h.dia === diaElegidoTexto);

            if (horario) {
                // Extraemos la hora para hacer un ciclo (ej. de "08:00:00" saca el número 8)
                let horaActual = parseInt(horario.hora_inicio.split(':')[0]);
                let horaFin = parseInt(horario.hora_fin.split(':')[0]);

                // Llenamos el select solo con horas exactas dentro del rango
                while (horaActual < horaFin) {
                    let horaFormateada = horaActual.toString().padStart(2, '0') + ':00';
                    selectHora.innerHTML += `<option value="${horaFormateada}">${horaFormateada}</option>`;
                    horaActual++;
                }
                selectHora.disabled = false; // Activamos el campo para que pueda elegir
            } else {
                selectHora.innerHTML = `<option value="">El asesor no trabaja en ${diaElegidoTexto}</option>`;
            }
        });
    }

    // 4. ENVÍO DE SOLICITUD A MYSQL
    const formSolicitarAsesoria = document.getElementById('form-solicitar-asesoria');
    if (formSolicitarAsesoria) {
        formSolicitarAsesoria.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Unimos el campo de fecha y el de hora exacta para mandarlo a MySQL
            const fechaYHoraCombinada = `${inputFecha.value} ${selectHora.value}:00`;

            const datos = {
                id_asesor: selectAsesor.value,
                id_tema: selectTema.value,
                fecha_hora: fechaYHoraCombinada
            };

            try {
                const res = await fetch('/api/asesorias/solicitar', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(datos)
                });
                const data = await res.json();
                
                if (data.success) {
                    alert('¡Asesoría solicitada con éxito!');
                    if (typeof window.cargarMisAsesorias === 'function') {
                        window.cargarMisAsesorias();
                    }
                    formSolicitarAsesoria.reset();
                    selectHora.disabled = true; // Volvemos a bloquear la hora
                    infoHorarios.style.display = 'none';
                } else {
                    alert('Error al enviar solicitud: ' + (data.message || data.error));
                }
            } catch (error) { console.error("Error en solicitud:", error); }
        });
    }
    // ==============================================================
    // NUEVO: CARGAR Y PINTAR LA TABLA DE MIS ASESORÍAS (ALUMNO)
    // ==============================================================
    const tbodyMisAsesorias = document.getElementById('tbody-mis-asesorias');

    // Hacemos la función global asignándola a window para poder llamarla desde otras partes
    window.cargarMisAsesorias = async function() {
        if (!tbodyMisAsesorias) return;

        try {
            let res = await fetch('/api/asesorado/asesorias');
            let data = await res.json();

            if (data.success) {
                tbodyMisAsesorias.innerHTML = '';
                
                if (data.data.length === 0) {
                    tbodyMisAsesorias.innerHTML = `<tr><td colspan="5" class="empty-state">Aún no has solicitado ninguna asesoría.</td></tr>`;
                    return;
                }

                data.data.forEach(item => {
                    let badgeClass = '';
                    let icon = '';
                    let acciones = '';

                    // Lógica visual dependiendo del estatus
                    if (item.estatus_asesoria === 'Pendiente') {
                        badgeClass = 'status-pendiente';
                        icon = 'fa-clock';
                        acciones = `<button class="btn btn-decline btn-cancelar-solicitud" data-id-asesoria="${item.id_asesoria}">
                                        <i class="fa-solid fa-xmark"></i> Cancelar
                                    </button>`;
                    } else if (item.estatus_asesoria === 'Confirmada') {
                        badgeClass = 'status-aceptado';
                        icon = 'fa-circle-check';
                        acciones = `<button class="btn btn-accept">
                                        <i class="fa-solid fa-video"></i> Unirse
                                    </button>`;
                    } else { // Cancelada
                        badgeClass = ''; 
                        icon = 'fa-ban';
                        acciones = `<span style="color: var(--text-muted); font-size: 13px; font-weight: 500;">Finalizada/Cancelada</span>`;
                    }

                    // Formatear la fecha para que se vea bonita (ej. 28 may 2026, 14:00)
                    const fechaObj = new Date(item.fecha);
                    const opcionesFecha = { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' };
                    const fechaStr = fechaObj.toLocaleDateString('es-MX', opcionesFecha);

                    // Insertar la fila en el HTML
                    tbodyMisAsesorias.innerHTML += `
                        <tr>
                            <td><strong>${item.asesor_nombre}</strong></td>
                            <td><span class="tema-tag">${item.tema_nombre}</span></td>
                            <td>${fechaStr}</td>
                            <td><span class="status-badge ${badgeClass}"><i class="fa-solid ${icon}"></i> ${item.estatus_asesoria}</span></td>
                            <td class="action-buttons">${acciones}</td>
                        </tr>
                    `;
                });
            }
        } catch (err) { console.error("Error al cargar mis asesorias:", err); }
    };

    // Llamamos a la función al cargar la página
    window.cargarMisAsesorias();
}

inicializarDashboardAlumno();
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
                        </tr>|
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
                // Si el asesor rechaza, recargamos su tabla
                if(document.getElementById('tbody-pendientes')) cargarAsesoriasAsesor();
                
                // Si el alumno cancela, recargamos la suya
                if (typeof window.cargarMisAsesorias === 'function') window.cargarMisAsesorias();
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