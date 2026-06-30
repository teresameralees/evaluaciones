/** ==========================================
 * INICIALIZACIÓN Y EVENTOS
 * ========================================== */
window.addEventListener("diccionarioListo", function() {
    actualizarPlaceholders();
    
    const togglePassword = document.querySelector('#togglePassword');
    const passwordInput = document.querySelector('#nuevaPassword');

    if (togglePassword && passwordInput) {
        togglePassword.addEventListener('click', function () {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            this.classList.toggle('bi-eye');
            this.classList.toggle('bi-eye-slash');
        });
    }

    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

    if (!token) {
        Swal.fire({
            title: window.DICCIONARIO.err_token_tit || 'Error',
            text: window.DICCIONARIO.err_token_msg || 'Token no válido o expirado.',
            icon: 'error',
            confirmButtonColor: '#0C8382',
            allowOutsideClick: false
        }).then(() => {
            window.location.href = 'login.html'; 
        });
        return;
    }

    const formRestablecer = document.getElementById('formRestablecer');
    if (formRestablecer) {
        formRestablecer.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const nuevaPassword = passwordInput.value.trim();
            const btnGuardar = document.getElementById('btnGuardar');
            const txtOriginal = btnGuardar.innerHTML;
            
            btnGuardar.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span> ${window.DICCIONARIO.msg_procesando || 'Procesando...'}`;
            btnGuardar.disabled = true;

            try {
                const res = await fetch(`${CONFIG.API_URL}/restablecer-password`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ token: token, nueva_password: nuevaPassword })
                });

                const data = await res.json();

                if (res.ok) {
                    Swal.fire({
                        title: window.DICCIONARIO.exito_tit || '¡Éxito!',
                        text: window.DICCIONARIO.exito_msg || 'Contraseña actualizada.',
                        icon: 'success',
                        confirmButtonColor: '#0C8382',
                        allowOutsideClick: false
                    }).then(() => {
                        window.location.href = 'login.html'; 
                    });
                } else {
                    Swal.fire(window.DICCIONARIO.err_gen || 'Error', data.mensaje || window.DICCIONARIO.err_caducado || 'Error al restablecer.', 'error');
                    btnGuardar.innerHTML = txtOriginal;
                    btnGuardar.disabled = false;
                }
            } catch (error) {
                console.error("Error de red:", error);
                Swal.fire(window.DICCIONARIO.err_gen || 'Error', window.DICCIONARIO.err_red || 'Error de conexión.', 'error');
                btnGuardar.innerHTML = txtOriginal;
                btnGuardar.disabled = false;
            }
        });
    }
});

window.addEventListener('idiomaCambiado', () => {
    actualizarPlaceholders();
});

function actualizarPlaceholders() {
    const passInput = document.getElementById('nuevaPassword');
    if (passInput) {
        passInput.placeholder = window.DICCIONARIO.ph_pass || 'Nueva contraseña';
    }
}