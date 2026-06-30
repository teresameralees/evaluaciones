// Archivo: js/i18n.js

const TraductorGeNI = {
    // Por defecto será español si el usuario no ha elegido nada antes
    idiomaActual: localStorage.getItem('idiomaGeNI') || 'es',
    diccionario: {},

    async inicializar() {
        await this.cargarDiccionario(this.idiomaActual);
        this.traducirDOM();
        this.configurarSelectores();
    
        window.dispatchEvent(new Event('diccionarioListo'));
    },

    async cargarDiccionario(lang) {
        try {
            const response = await fetch(`locales/${lang}.json`); 
            this.diccionario = await response.json();
            
            window.DICCIONARIO = this.diccionario; 
            
            localStorage.setItem('idiomaGeNI', lang);
            this.idiomaActual = lang;
        } catch (error) {
            console.error('Error cargando el archivo de idioma:', error);
        }
    },

    traducirDOM() {
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (this.diccionario[key]) {
                el.innerHTML = this.diccionario[key];
            }
        });

        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (this.diccionario[key]) {
                el.setAttribute('placeholder', this.diccionario[key]);
            }
        });

        const spanIdioma = document.getElementById('textoIdiomaActual');
        if (spanIdioma) {
            spanIdioma.textContent = this.idiomaActual === 'es' ? 'Español' : 'English';
        }
    },

    configurarSelectores() {
        document.querySelectorAll('.opcion-idioma').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.preventDefault();
                const nuevoIdioma = btn.getAttribute('data-lang');
                
                if (nuevoIdioma !== this.idiomaActual) {
                    await this.cargarDiccionario(nuevoIdioma);
                    this.traducirDOM();
                    
                    window.dispatchEvent(new Event('idiomaCambiado'));
                }
            });
        });
    }
};

document.addEventListener('DOMContentLoaded', () => {
    TraductorGeNI.inicializar();
});