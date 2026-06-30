/** ==========================================
 * INICIALIZACIÓN DE PANTALLA
 * ========================================== */
window.addEventListener("diccionarioListo", async function() {

    const urlParams = new URLSearchParams(window.location.search);
    const empleadoID = urlParams.get('emp');

    if (empleadoID) {
        const linkRetos = document.getElementById('linkRetos');
        const linkFunciones = document.getElementById('linkFunciones');
        if (linkRetos) linkRetos.href = `asignar_retos.html?emp=${empleadoID}`;
        if (linkFunciones) linkFunciones.href = `asignar_funcionales.html?emp=${empleadoID}`; 
    } 
    
    const usuario = validarSeguridad();
    if(!usuario) return;
        
    construirMenuDinamico();
        
    const spanJefe = document.getElementById('nombre_jefe');
    if (spanJefe) {
        const primerNombre = usuario.nombre ? usuario.nombre.split(' ')[0] : 'Líder';
        spanJefe.innerHTML = `<i class="bi bi-person-circle me-1 opacity-75"></i> ${primerNombre}`;
    }

    document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesionNav);
});

window.addEventListener('idiomaCambiado', () => {
    construirMenuDinamico();
});