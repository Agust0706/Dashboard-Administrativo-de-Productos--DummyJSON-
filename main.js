class AdministradorDashboard {
    constructor() {

        this.productos = []; 
        this.categorias = []; 
        this.paginaActual = 1; 
        this.totalPaginas = 1; 
        this.totalProductos = 0; 
        this.limite = 10; 
        this.filtrosActuales = { 
            busqueda: '',
            categoria: '',
            campoOrden: '',
            tipoOrden: ''
        };
        this.productoAEliminar = null; 
        this.nombreProductoAEliminar = ''; 
        
        this.inicializarElementosDOM();
        this.configurarEventListeners();
        this.cargarDatosIniciales();
    }


    inicializarElementosDOM() {
        // Elementos de la tabla
        this.tablaBody = document.getElementById('tabla-productos-body');
        this.infoPagina = document.getElementById('info-pagina');
        this.infoTotal = document.getElementById('info-total');
        this.numerosPagina = document.getElementById('numeros-pagina');
        
        // Controles de paginación
        this.botonAnterior = document.getElementById('btn-anterior');
        this.botonSiguiente = document.getElementById('btn-siguiente');
        
        // Filtros y búsqueda
        this.buscador = document.getElementById('buscador');
        this.botonBuscar = document.getElementById('btn-buscar');
        this.filtroCategoria = document.getElementById('filtro-categoria');
        this.ordenarPor = document.getElementById('ordenar-por');
        this.botonLimpiarFiltros = document.getElementById('btn-limpiar-filtros');
        
        // Modal de eliminación
        this.modalEliminar = document.getElementById('modal-eliminar');
        this.confirmarEliminar = document.getElementById('confirmar-eliminar');
        this.mensajeModalEliminar = this.modalEliminar.querySelector('.cuerpo-modal p');
        
        // Toast para mensajes
        this.toast = document.getElementById('toast');
    }

 
    configurarEventListeners() {
        // Eventos de paginación
        this.botonAnterior.addEventListener('click', () => this.paginaAnterior());
        this.botonSiguiente.addEventListener('click', () => this.paginaSiguiente());
        
        // Eventos de búsqueda
        this.botonBuscar.addEventListener('click', () => this.buscarProductos());
        this.buscador.addEventListener('keypress', (evento) => {
            if (evento.key === 'Enter') this.buscarProductos();
        });
        
        // Eventos de filtros
        this.filtroCategoria.addEventListener('change', () => this.filtrarPorCategoria());
        this.ordenarPor.addEventListener('change', () => this.ordenarProductos());
        this.botonLimpiarFiltros.addEventListener('click', () => this.limpiarFiltros());
        
        // Eventos del modal de eliminación
        document.querySelectorAll('.cerrar-modal').forEach(boton => {
            boton.addEventListener('click', () => this.cerrarModalEliminar());
        });
        
        this.confirmarEliminar.addEventListener('click', () => this.eliminarProductoConfirmado());
        
        // Cerrar modal al hacer clic fuera de él
        window.addEventListener('click', (evento) => {
            if (evento.target === this.modalEliminar) {
                this.cerrarModalEliminar();
            }
        });
    }

    cargarDatosIniciales() {
        // Cargar categorías primero
        this.cargarCategorias()
            .then(() => {
                // Cargar productos iniciales
                return this.cargarProductos();
            })
            .catch(error => {
                console.error('Error al cargar datos iniciales:', error);
                this.mostrarError('Error al cargar datos. Por favor, intente nuevamente.');
                this.mostrarToast('Error al cargar datos', 'error');
            });
    }

    cargarCategorias() {
        return fetch('https://dummyjson.com/products/categories')
            .then(respuesta => {
                if (!respuesta.ok) throw new Error('Error al cargar categorías');
                return respuesta.json();
            })
            .then(datos => {
                this.categorias = datos;
                
                // Limpiar y llenar el select de categorías
                this.filtroCategoria.innerHTML = '<option value="">Todas las categorías</option>';
                
                this.categorias.forEach(categoria => {
                    const opcion = document.createElement('option');
                    opcion.value = categoria.slug || categoria;
                    opcion.textContent = this.formatearCategoria(categoria.name || categoria);
                    this.filtroCategoria.appendChild(opcion);
                });
            })
            .catch(error => {
                console.error('Error al cargar categorías:', error);
                throw error;
            });
    }

    cargarProductos() {
        this.mostrarCargando();
        
        // Construir URL según los filtros activos
        let urlBase = 'https://dummyjson.com/products';
        const saltar = (this.paginaActual - 1) * this.limite;
        const parametrosURL = new URLSearchParams();
        
        //Solo 10 productos por página
        parametrosURL.append('limit', this.limite);
        
        //Buscador inteligente
        if (this.filtrosActuales.busqueda) {
            urlBase = 'https://dummyjson.com/products/search';
            parametrosURL.append('q', this.filtrosActuales.busqueda);
        } else if (this.filtrosActuales.categoria) {
            urlBase = `https://dummyjson.com/products/category/${this.filtrosActuales.categoria}`;
            parametrosURL.append('skip', saltar);
        } else {
            //Botones "Anterior" y "Siguiente" que recalculen el skip
            parametrosURL.append('skip', saltar);
        }
        
        // Ordenamiento
        if (this.filtrosActuales.campoOrden && this.filtrosActuales.tipoOrden) {
            parametrosURL.append('sortBy', this.filtrosActuales.campoOrden);
            parametrosURL.append('order', this.filtrosActuales.tipoOrden);
        }
        
        // Construir URL completa
        const urlCompleta = `${urlBase}?${parametrosURL.toString()}`;
        
        return fetch(urlCompleta)
            .then(respuesta => {
                if (!respuesta.ok) throw new Error('Error al cargar productos');
                return respuesta.json();
            })
            .then(datos => {
                this.productos = datos.products || [];
                this.totalProductos = datos.total || this.productos.length;
                
                // Manejar paginación manual para búsqueda
                if (this.filtrosActuales.busqueda) {
                    this.manejarPaginacionManual();
                } else {
                    // Calcular total de páginas
                    this.totalPaginas = Math.max(1, Math.ceil(this.totalProductos / this.limite));
                }
                
                this.renderizarProductos();
                this.actualizarPaginacion();
            })
            .catch(error => {
                console.error('Error al cargar productos:', error);
                this.mostrarError('Error al cargar productos. Por favor, intente nuevamente.');
                this.mostrarToast('Error al cargar productos', 'error');
            });
    }

  
    manejarPaginacionManual() {
        const inicio = (this.paginaActual - 1) * this.limite;
        const fin = inicio + this.limite;
        
        // Paginación manual del array completo
        const productosPaginados = this.productos.slice(inicio, fin);
        this.productos = productosPaginados;
        this.totalPaginas = Math.ceil(this.totalProductos / this.limite);
    }

    renderizarProductos() {
        if (this.productos.length === 0) {
            this.tablaBody.innerHTML = `
                <tr>
                    <td colspan="7" class="sin-resultados">
                        <i class="fas fa-box-open" style="font-size: 3rem; color: #94a3b8; margin-bottom: 15px;"></i>
                        <h3 style="color: #475569; margin-bottom: 10px;">No se encontraron productos</h3>
                        <p style="color: #64748b;">Intenta con otros filtros o crea un nuevo producto</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        this.tablaBody.innerHTML = '';
        
        this.productos.forEach(producto => {
            const fila = this.crearFilaProducto(producto);
            this.tablaBody.appendChild(fila);
        });
    }

crearFilaProducto(producto) {
    const fila = document.createElement('tr');
    
    fila.innerHTML = `
        <td>
            <span class="producto-id">#${producto.id}</span>
        </td>
        <td>
            <img src="${producto.thumbnail}" 
                 alt="${producto.title}" 
                 class="imagen-producto"
                 onerror="this.src='https://via.placeholder.com/100x100?text=Producto'">
        </td>
        <td>
            <div class="titulo-producto" title="${producto.title}">${producto.title}</div>
        </td>
        <td class="precio-producto">$${producto.price.toFixed(2)}</td>
        <td>
            <span class="categoria-producto">
                <i class="fas fa-tag"></i>
                ${this.formatearCategoria(producto.category)}
            </span>
        </td>
        <td>
            <span class="stock-producto">${producto.stock} unidades</span>
        </td>
        <td>
            <div class="acciones">
                <a href="detalle.html?id=${producto.id}" class="boton-accion boton-detalle" title="Ver detalle">
                    <i class="fas fa-eye"></i> Ver
                </a>
                <a href="editar.html?id=${producto.id}" class="boton-accion boton-editar" title="Editar">
                    <i class="fas fa-edit"></i> Editar
                </a>
                <button class="boton-accion boton-eliminar" data-id="${producto.id}" title="Eliminar">
                    <i class="fas fa-trash-alt"></i> Eliminar
                </button>
            </div>
        </td>
    `;
    
    const botonEliminar = fila.querySelector('.boton-eliminar');
    botonEliminar.addEventListener('click', (evento) => {
        evento.stopPropagation();
        this.mostrarModalEliminar(producto.id, producto.title);
    });
    
    return fila;
}

    actualizarPaginacion() {
        // Actualizar información de la página
        this.infoPagina.textContent = `Página ${this.paginaActual} de ${this.totalPaginas}`;
        this.infoTotal.textContent = `Total: ${this.totalProductos} productos`;
        
        // Actualizar estado de los botones
        this.botonAnterior.disabled = this.paginaActual === 1;
        this.botonSiguiente.disabled = this.paginaActual === this.totalPaginas;
        
        // Actualizar números de página
        this.numerosPagina.innerHTML = '';
        
        const paginasVisibles = 5;
        let paginaInicio = Math.max(1, this.paginaActual - Math.floor(paginasVisibles / 2));
        let paginaFin = Math.min(this.totalPaginas, paginaInicio + paginasVisibles - 1);
        
        // Ajustar si no hay suficientes páginas al inicio
        if (paginaFin - paginaInicio + 1 < paginasVisibles) {
            paginaInicio = Math.max(1, paginaFin - paginasVisibles + 1);
        }
        
        // Crear botones de páginas
        for (let i = paginaInicio; i <= paginaFin; i++) {
            const botonPagina = document.createElement('button');
            botonPagina.className = `numero-pagina ${i === this.paginaActual ? 'activa' : ''}`;
            botonPagina.textContent = i;
            botonPagina.addEventListener('click', () => this.irAPagina(i));
            this.numerosPagina.appendChild(botonPagina);
        }
    }

    irAPagina(pagina) {
        if (pagina >= 1 && pagina <= this.totalPaginas && pagina !== this.paginaActual) {
            this.paginaActual = pagina;
            this.cargarProductos();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    paginaAnterior() {
        if (this.paginaActual > 1) {
            this.irAPagina(this.paginaActual - 1);
        }
    }

    paginaSiguiente() {
        if (this.paginaActual < this.totalPaginas) {
            this.irAPagina(this.paginaActual + 1);
        }
    }

    buscarProductos() {
        const termino = this.buscador.value.trim();
        
        if (termino === this.filtrosActuales.busqueda) return;
        
        this.filtrosActuales.busqueda = termino;
        this.filtrosActuales.categoria = '';
        this.filtroCategoria.value = '';
        this.paginaActual = 1;
        
        if (termino) {
            this.mostrarToast(`Buscando: "${termino}"`, 'info');
        }
        
        this.cargarProductos();
    }

    filtrarPorCategoria() {
        const categoria = this.filtroCategoria.value;
        this.filtrosActuales.categoria = categoria;
        this.filtrosActuales.busqueda = '';
        this.buscador.value = '';
        this.paginaActual = 1;
        this.cargarProductos();
    }

    ordenarProductos() {
        const valorOrden = this.ordenarPor.value;
        if (valorOrden) {
            const [campo, orden] = valorOrden.split('_');
            this.filtrosActuales.campoOrden = campo;
            this.filtrosActuales.tipoOrden = orden;
        } else {
            this.filtrosActuales.campoOrden = '';
            this.filtrosActuales.tipoOrden = '';
        }
        this.paginaActual = 1;
        this.cargarProductos();
    }

    limpiarFiltros() {
        this.buscador.value = '';
        this.filtroCategoria.value = '';
        this.ordenarPor.value = '';
        
        this.filtrosActuales = {
            busqueda: '',
            categoria: '',
            campoOrden: '',
            tipoOrden: ''
        };
        
        this.paginaActual = 1;
        this.cargarProductos();
        this.mostrarToast('Filtros limpiados correctamente', 'exito');
    }

    mostrarModalEliminar(productoId, nombreProducto) {
        this.productoAEliminar = productoId;
        this.nombreProductoAEliminar = nombreProducto;
        
        // Actualizar mensaje del modal con el nombre del producto
        this.mensajeModalEliminar.textContent = 
            `¿Estás seguro de que quieres eliminar el producto "${nombreProducto}"?`;
        
        this.modalEliminar.classList.add('mostrar');
    }

    cerrarModalEliminar() {
        this.productoAEliminar = null;
        this.nombreProductoAEliminar = '';
        this.modalEliminar.classList.remove('mostrar');
    }

    eliminarProductoConfirmado() {
        if (!this.productoAEliminar) return;
        
        fetch(`https://dummyjson.com/products/${this.productoAEliminar}`, {
            method: 'DELETE'
        })
            .then(respuesta => {
                if (!respuesta.ok) throw new Error('Error al eliminar producto');
                return respuesta.json();
            })
            .then(productoEliminado => {
                // Eliminar de la lista local
                this.productos = this.productos.filter(producto => producto.id !== this.productoAEliminar);
                this.totalProductos--;
                
                // Ajustar página actual si es necesario
                if (this.productos.length === 0 && this.paginaActual > 1) {
                    this.paginaActual--;
                    return this.cargarProductos();
                } else {
                    this.renderizarProductos();
                    this.actualizarPaginacion();
                }
                
                this.cerrarModalEliminar();
                this.mostrarToast('Producto eliminado correctamente', 'exito');
            })
            .catch(error => {
                console.error('Error al eliminar producto:', error);
                this.mostrarToast('Error al eliminar producto', 'error');
            });
    }

    mostrarCargando() {
        this.tablaBody.innerHTML = `
            <tr id="cargando-fila">
                <td colspan="7">
                    <div class="estado-cargando">
                        <div class="spinner"></div>
                        <p>Cargando productos...</p>
                    </div>
                </td>
            </tr>
        `;
    }

    mostrarError(mensaje) {
        this.tablaBody.innerHTML = `
            <tr>
                <td colspan="7" class="sin-resultados">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #ef4444; margin-bottom: 15px;"></i>
                    <h3 style="color: #475569; margin-bottom: 10px;">Error</h3>
                    <p style="color: #64748b;">${mensaje}</p>
                    <button onclick="administradorDashboard.cargarProductos()" class="boton-secundario" style="margin-top: 15px;">
                        <i class="fas fa-sync-alt"></i> Reintentar
                    </button>
                </td>
            </tr>
        `;
    }

    mostrarToast(mensaje, tipo = 'info') {
        this.toast.textContent = mensaje;
        this.toast.className = `toast mostrar ${tipo}`;
        
        setTimeout(() => {
            this.toast.classList.remove('mostrar');
        }, 4000);
    }

    formatearCategoria(categoria) {
        return categoria
            .split('-')
            .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1))
            .join(' ');
    }
}

// Inicializar el dashboard cuando se cargue el DOM
let administradorDashboard;
document.addEventListener('DOMContentLoaded', () => {
    administradorDashboard = new AdministradorDashboard();
});