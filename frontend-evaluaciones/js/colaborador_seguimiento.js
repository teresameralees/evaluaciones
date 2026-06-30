/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let datosUsuarioActual = null; // Guardamos el número de empleado para recargar el feedback al cambiar idioma

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    datosUsuarioActual = usuario.numero_empleado;
    construirMenuDinamico();
    
    const spanNombreNav = document.getElementById('nav_nombre_colaborador');
    if (spanNombreNav) {
        spanNombreNav.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${usuario.nombre.split(' ')[0]}`;
    }

    const uiNombreTarjeta = document.getElementById('ui_nombre_colaborador');
    if (uiNombreTarjeta) {
        uiNombreTarjeta.textContent = usuario.nombre_completo || usuario.nombre;
    }
    
    const uiPuesto = document.getElementById('puestoEmpleado');
    if (uiPuesto) uiPuesto.textContent = usuario.puesto || "Colaborador"; 
            
    const uiAnio = document.getElementById('ui_anio');
    if (uiAnio) {
        uiAnio.textContent = new Date().getFullYear();
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    cargarMinuta(datosUsuarioActual);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    if (datosUsuarioActual) {
        cargarMinuta(datosUsuarioActual); 
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function cargarMinuta(numEmpleado) {
    try {
        const token = obtenerToken();

        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        const contenedorFeedback = document.getElementById('contenido_feedback');
        document.getElementById('pantalla_carga').classList.add('d-none');
        contenedorFeedback.classList.remove('d-none');

        if (res.status === 404) {
            contenedorFeedback.innerHTML = `
                <div class="text-center text-muted" style="margin-top: 15px;">
                    <i class="bi bi-journal-x fs-2 opacity-25 d-block mb-2"></i>
                    <h6 class="fw-bold text-dark">${window.DICCIONARIO.err_no_eval_tit || 'Sin Evaluación'}</h6>
                    <p class="fst-italic small">${window.DICCIONARIO.err_no_eval_desc || 'Aún no hay resultados.'}</p>
                </div>`;
            return;
        }

        if (!res.ok) throw new Error("No se pudo cargar o acceso denegado");
        
        const data = await res.json();
        
        const retos = data.evaluacion.comentario_retos;
        const funcionales = data.evaluacion.comentario_funcionales;
        const competencias = data.evaluacion.comentario_competencias;

        if ((retos && retos.trim() !== "") || (funcionales && funcionales.trim() !== "") || (competencias && competencias.trim() !== "")) {
            
            let htmlConstruido = "";

            if (retos && retos.trim() !== "") {
                htmlConstruido += `
                    <div class="mb-4">
                        <h6 class="fw-bold" style="color: var(--accent-blue);"><i class="bi bi-bullseye me-2"></i>${window.DICCIONARIO.cat_retos || 'Objetivos de Reto'}</h6>
                        <div class="p-3 bg-light border rounded-3 shadow-sm" style="color: var(--geni-gray); font-size: 0.95rem;">
                            ${retos.replace(/\n/g, '<br>')}
                        </div>
                    </div>`;
            }

            if (funcionales && funcionales.trim() !== "") {
                htmlConstruido += `
                    <div class="mb-4">
                        <h6 class="fw-bold" style="color: var(--accent-green);"><i class="bi bi-briefcase me-2"></i>${window.DICCIONARIO.cat_funcionales || 'Objetivos Funcionales'}</h6>
                        <div class="p-3 bg-light border rounded-3 shadow-sm" style="color: var(--geni-gray); font-size: 0.95rem;">
                            ${funcionales.replace(/\n/g, '<br>')}
                        </div>
                    </div>`;
            }

            if (competencias && competencias.trim() !== "") {
                htmlConstruido += `
                    <div class="mb-4">
                        <h6 class="fw-bold text-info"><i class="bi bi-people-fill me-2"></i>${window.DICCIONARIO.cat_competencias || 'Competencias'}</h6>
                        <div class="p-3 bg-light border rounded-3 shadow-sm" style="color: var(--geni-gray); font-size: 0.95rem;">
                            ${competencias.replace(/\n/g, '<br>')}
                        </div>
                    </div>`;
            }

            contenedorFeedback.innerHTML = htmlConstruido;

        } else {
            contenedorFeedback.innerHTML = `
                <div class="text-center text-muted" style="margin-top: 50px;">
                    <i class="bi bi-pencil-square fs-1 opacity-25 d-block mb-3"></i>
                    <h6 class="fw-bold text-dark">${window.DICCIONARIO.err_no_feedback_tit || 'Sin Retroalimentación'}</h6>
                    <p class="fst-italic">${window.DICCIONARIO.err_no_feedback_desc || 'Aún no se han redactado comentarios de desempeño.'}</p>
                </div>`;
        }

    } catch (error) {
        console.error(error);
        const contenedorFeedback = document.getElementById('contenido_feedback');
        document.getElementById('pantalla_carga').classList.add('d-none');
        contenedorFeedback.classList.remove('d-none');
        contenedorFeedback.innerHTML = `<p class="text-danger text-center mt-4"><i class="bi bi-exclamation-triangle-fill me-2"></i>${window.DICCIONARIO.err_conexion || 'Error de conexión'}</p>`;
    }
}