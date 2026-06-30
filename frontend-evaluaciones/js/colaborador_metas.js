/** ==========================================
 * VARIABLES GLOBALES
 * ========================================== */
let datosUsuarioActual = null; // Guardamos el número de empleado para poder recargar si cambian el idioma

/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    
    const usuario = validarSeguridad();
    if (!usuario) return;
    
    datosUsuarioActual = usuario.numero_empleado; 
    construirMenuDinamico();

    const spanNombre = document.getElementById('nav_nombre_colaborador');
    if (spanNombre) {
        spanNombre.innerHTML = `<i class="bi bi-person-circle me-2 opacity-75"></i> ${usuario.nombre.split(' ')[0]}`;
    }

    const uiAnio = document.getElementById('ui_anio');
    if (uiAnio) {
        uiAnio.textContent = new Date().getFullYear();
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);

    cargarMetas(datosUsuarioActual);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
    if (datosUsuarioActual) {
        cargarMetas(datosUsuarioActual); 
    }
});

/** ==========================================
 * LÓGICA DE NEGOCIO Y API
 * ========================================== */
async function cargarMetas(numEmpleado) {
    try {
        const token = obtenerToken();

        const res = await fetch(`${CONFIG.API_URL}/evaluaciones/expediente/${numEmpleado}`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.status === 404) {
            const emptyStateHTML = `
                <div class="empty-state p-4 text-center">
                    <i class="bi bi-clipboard-x fs-1 text-muted mb-2 d-block"></i>
                    <h6 class="fw-bold text-dark">${window.DICCIONARIO.vacio_tit_global || 'Expediente Vacío'}</h6>
                    <p class="small mb-0 text-muted">${window.DICCIONARIO.vacio_desc_global || 'Aún no hay objetivos asignados para este periodo.'}</p>
                </div>`;
            
            document.getElementById('lista_retos').innerHTML = emptyStateHTML;
            document.getElementById('lista_funciones').innerHTML = emptyStateHTML;
            return;
        }

        if (!res.ok) throw new Error("No se pudo cargar o sesión inválida");
        
        const data = await res.json();

        // === PINTAR RETOS ===
        const contRetos = document.getElementById('lista_retos');
        contRetos.innerHTML = '';
        
        if (!data.objetivos || data.objetivos.length === 0) {
            contRetos.innerHTML = `
                <div class="empty-state p-4 text-center">
                    <i class="bi bi-clipboard-x fs-1 text-muted mb-2 d-block"></i>
                    <h6 class="fw-bold text-dark">${window.DICCIONARIO.vacio_tit_retos || 'Sin Retos'}</h6>
                    <p class="small mb-0 text-muted">${window.DICCIONARIO.vacio_desc_retos || 'No se te han asignado retos.'}</p>
                </div>`;
        } else {
            data.objetivos.forEach(obj => {
                contRetos.innerHTML += `
                    <div class="obj-item border-blue">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="badge bg-light text-primary border px-2 py-1"><i class="bi bi-rulers me-1 opacity-50"></i>${obj.kpi_medicion || 'KPI'}</span>
                            <span class="badge bg-primary px-2 py-1">${obj.peso_porcentual}%</span>
                        </div>
                        <p class="mb-0 fw-medium lh-base" style="color: var(--geni-navy); font-size: 0.95rem;">${obj.descripcion}</p>
                    </div>
                `;
            });
        }

        // === PINTAR FUNCIONES ===
        const contFunciones = document.getElementById('lista_funciones');
        contFunciones.innerHTML = '';
        
        if (!data.funciones || data.funciones.length === 0) {
            contFunciones.innerHTML = `
                <div class="empty-state p-4 text-center">
                    <i class="bi bi-clipboard-x fs-1 text-muted mb-2 d-block"></i>
                    <h6 class="fw-bold text-dark">${window.DICCIONARIO.vacio_tit_func || 'Sin Funciones'}</h6>
                    <p class="small mb-0 text-muted">${window.DICCIONARIO.vacio_desc_func || 'No se te han asignado funciones operativas.'}</p>
                </div>`;
        } else {
            data.funciones.forEach((func, index) => {
                contFunciones.innerHTML += `
                    <div class="obj-item border-green">
                        <span class="badge bg-light text-success border px-2 py-1 mb-2 d-inline-block">${window.DICCIONARIO.lbl_funcion || 'Función'} ${index + 1}</span>
                        <p class="mb-0 fw-medium lh-base" style="color: var(--geni-navy); font-size: 0.95rem;">${func.descripcion_funcion}</p>
                    </div>
                `;
            });
        }

    } catch (error) {
        console.error("Error:", error);
        const errorHTML = `<div class="alert alert-danger text-center border-0 shadow-sm">${window.DICCIONARIO.err_conexion || 'Error de conexión'}</div>`;
        document.getElementById('lista_retos').innerHTML = errorHTML;
        document.getElementById('lista_funciones').innerHTML = errorHTML;
    }
}