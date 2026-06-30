/** ==========================================
 * SEGURIDAD Y SESIÓN
 * ========================================== */
function validarSeguridad() {
    const token = localStorage.getItem('token');
    const usuarioInfoStr = localStorage.getItem('usuarioInfo');

    if (!token || !usuarioInfoStr) {
        window.location.replace('login.html'); 
        return null;
    }

    try {
        const usuario = JSON.parse(usuarioInfoStr);
        return usuario;
    } catch (e) {
        localStorage.clear();
        window.location.replace('login.html');
        return null;
    }
}

function obtenerToken() {
    return localStorage.getItem('token');
}

function cerrarSesionNav() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuarioInfo');
    window.location.replace('login.html');
}

/** ==========================================
 * RENDERIZADO DEL MENÚ (Multi-Rol y Multi-Idioma)
 * ========================================== */
function construirMenuDinamico() {
    const menuContainer = document.getElementById('menuDinamico');
    if (!menuContainer) return;

    const usuarioStr = localStorage.getItem('usuarioInfo');
    if (!usuarioStr) return;
    
    const usuario = JSON.parse(usuarioStr);
    let htmlMenu = '';
    const paginaActual = window.location.pathname.split('/').pop();

    const t = window.DICCIONARIO || {};

    let rutaInicio = 'dashboard_colaborador.html';
    if (usuario.es_admin) {
        rutaInicio = 'dashboard_admin.html';
    } else if (usuario.es_rh) {
        rutaInicio = 'dashboard_rh.html';
    } else if (usuario.es_jefe) {
        rutaInicio = 'dashboard.html'; 
    }

    const activoInicio = (paginaActual === rutaInicio || paginaActual === '') ? 'active fw-bold' : '';
    
    htmlMenu += `
        <li class="nav-item me-1">
            <a class="nav-link px-3 ${activoInicio}" href="${rutaInicio}">
                <i class="bi bi-house-door-fill me-1"></i> ${t.menu_inicio || 'Inicio'}
            </a>
        </li>
    `;

    const esDobleRol = (usuario.tiene_jefe && usuario.es_jefe) || usuario.es_admin;

    // MENÚ DE COLABORADOR
    if (usuario.tiene_jefe || usuario.es_admin) {
        if (esDobleRol) {
            const esPaginaEspacio = ['colaborador_metas.html', 'colaborador_seguimiento.html', 'colaborador_final.html', 'dashboard_colaborador.html'].includes(paginaActual);
            const activo = esPaginaEspacio ? 'active fw-bold' : '';
            
            htmlMenu += `
                <li class="nav-item dropdown me-1">
                    <a class="nav-link dropdown-toggle px-3 ${activo}" href="#" role="button" data-bs-toggle="dropdown">
                        <i class="bi bi-person-workspace me-1"></i> ${t.menu_mi_espacio || 'Mi Espacio'}
                    </a>
                    <ul class="dropdown-menu shadow-sm border-0 mt-2 rounded-3">
                        <li><h6 class="dropdown-header text-primary fw-bold" style="letter-spacing: 0.5px;">${t.menu_mis_evaluaciones || 'Mis Evaluaciones'}</h6></li>
                        <li><a class="dropdown-item py-2" href="colaborador_metas.html"><i class="bi bi-bullseye me-2 text-muted"></i>${t.menu_mis_metas || 'Mis Objetivos'}</a></li>
                        <li><a class="dropdown-item py-2" href="colaborador_seguimiento.html"><i class="bi bi-graph-up-arrow me-2 text-muted"></i>${t.menu_seg_medio || 'Seguimiento'}</a></li>
                        <li><hr class="dropdown-divider opacity-25"></li>
                        <li><a class="dropdown-item py-2" href="colaborador_final.html"><i class="bi bi-award-fill me-2 text-muted"></i>${t.menu_eval_final || 'Eval. Final'}</a></li>
                    </ul>
                </li>
            `;
        } else {
            htmlMenu += `
                <li class="nav-item me-1">
                    <a class="nav-link px-3 ${paginaActual === 'colaborador_metas.html' ? 'active fw-bold' : ''}" href="colaborador_metas.html"><i class="bi bi-bullseye me-1"></i> ${t.menu_mis_metas || 'Mis Metas'}</a>
                </li>
                <li class="nav-item me-1">
                    <a class="nav-link px-3 ${paginaActual === 'colaborador_seguimiento.html' ? 'active fw-bold' : ''}" href="colaborador_seguimiento.html"><i class="bi bi-graph-up-arrow me-1"></i> ${t.menu_seg_medio || 'Seguimiento'}</a>
                </li>
                <li class="nav-item me-1">
                    <a class="nav-link px-3 ${paginaActual === 'colaborador_final.html' ? 'active fw-bold' : ''}" href="colaborador_final.html"><i class="bi bi-award-fill me-1"></i> ${t.menu_eval_final || 'Evaluación'}</a>
                </li>
            `;
        }
    }

    // MENÚ DE LÍDER (JEFES)
    if (usuario.es_jefe || usuario.es_admin) {
        if (esDobleRol) {
            const esPaginaEquipo = ['dashboard_Objetivos.html', 'lista_seguimiento.html', 'lista_final.html', 'lista_retos.html', 'lista_funciones.html', 'asignar_retos.html', 'asignar_funcionales.html'].includes(paginaActual);
            const activo = esPaginaEquipo ? 'active fw-bold' : '';
            
            htmlMenu += `
                <li class="nav-item dropdown me-1">
                    <a class="nav-link dropdown-toggle px-3 ${activo}" href="#" role="button" data-bs-toggle="dropdown">
                        <i class="bi bi-people-fill me-1"></i> ${t.menu_mi_equipo || 'Mi Equipo'}
                    </a>
                    <ul class="dropdown-menu shadow-sm border-0 mt-2 rounded-3">
                        <li><h6 class="dropdown-header text-primary fw-bold" style="letter-spacing: 0.5px;">${t.menu_gestion || 'Gestión de Equipo'}</h6></li>
                        <li><a class="dropdown-item py-2" href="dashboard_Objetivos.html"><i class="bi bi-list-check me-2 text-muted"></i>${t.menu_plan_metas || 'Planeación'}</a></li>
                        <li><a class="dropdown-item py-2" href="lista_seguimiento.html"><i class="bi bi-graph-up me-2 text-muted"></i>${t.menu_seg_medio || 'Seguimiento'}</a></li>
                        <li><hr class="dropdown-divider opacity-25"></li>
                        <li><a class="dropdown-item py-2" href="lista_final.html"><i class="bi bi-award me-2 text-muted"></i>${t.menu_eval_final || 'Evaluación'}</a></li>
                    </ul>
                </li>
            `;
        } else {
            const activoPlan = ['dashboard_Objetivos.html', 'lista_retos.html', 'lista_funciones.html', 'asignar_retos.html', 'asignar_funcionales.html'].includes(paginaActual) ? 'active fw-bold' : '';
            
            htmlMenu += `
                <li class="nav-item me-1">
                    <a class="nav-link px-3 ${activoPlan}" href="dashboard_Objetivos.html"><i class="bi bi-list-check me-1"></i> ${t.menu_asignar_metas || 'Asignar Metas'}</a>
                </li>
                <li class="nav-item me-1">
                    <a class="nav-link px-3 ${paginaActual === 'lista_seguimiento.html' ? 'active fw-bold' : ''}" href="lista_seguimiento.html"><i class="bi bi-graph-up me-1"></i> ${t.menu_seg_medio || 'Seguimiento'}</a>
                </li>
                <li class="nav-item me-1">
                    <a class="nav-link px-3 ${paginaActual === 'lista_final.html' ? 'active fw-bold' : ''}" href="lista_final.html"><i class="bi bi-award me-1"></i> ${t.menu_eval_anual || 'Evaluación Anual'}</a>
                </li>
            `;
        }
    }

    // MENÚ DE ADMIN / RH
    if (usuario.es_rh || usuario.es_admin) {
        const esPaginaGestion = ['dashboard_rh.html', 'dashboard_admin.html'].includes(paginaActual);
        const activo = esPaginaGestion ? 'active fw-bold' : '';
        
        htmlMenu += `
            <li class="nav-item dropdown">
                <a class="nav-link dropdown-toggle px-3 ${activo}" href="#" role="button" data-bs-toggle="dropdown">
                    <i class="bi bi-gear-fill me-1"></i> ${t.menu_admin || 'Administración'}
                </a>
                <ul class="dropdown-menu shadow-sm border-0 mt-2 rounded-3">
                    ${usuario.es_rh ? `
                        <li><a class="dropdown-item py-2" href="dashboard_rh.html">
                            <i class="bi bi-briefcase-fill me-2 text-success"></i>${t.menu_panel_rh || 'Dashboard RH'}
                        </a></li>
                    ` : ''}
                    
                    ${usuario.es_admin ? `
                        <li><a class="dropdown-item py-2" href="dashboard_admin.html">
                            <i class="bi bi-shield-lock-fill me-2 text-danger"></i>${t.menu_panel_ti || 'Panel TI'}
                        </a></li>
                    ` : ''}
                </ul>
            </li>
        `;
    }

    menuContainer.innerHTML = htmlMenu;
}
    
// Renderizado rápido de utilidades que no dependen del idioma
document.addEventListener("DOMContentLoaded", () => {
    const spanAnio = document.getElementById('ui_anio');
    if (spanAnio) spanAnio.textContent = new Date().getFullYear();
});