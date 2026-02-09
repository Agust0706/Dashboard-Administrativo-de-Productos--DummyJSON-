document.addEventListener('DOMContentLoaded', function() {
    const contenidoDetalle = document.getElementById('contenido-detalle');
    const estadoCargando = document.getElementById('estado-cargando');
    const btnEditarProducto = document.getElementById('btn-editar-producto');
    
    const parametros = new URLSearchParams(window.location.search);
    const productoId = parametros.get('id');

    if (!productoId) {
        mostrarError('No se especificó un ID de producto');
        return;
    }

    cargarProducto(productoId);

    async function cargarProducto(id) {
        try {
            const respuesta = await fetch(`https://dummyjson.com/products/${id}`);
            if (!respuesta.ok) throw new Error('Producto no encontrado');
            
            const producto = await respuesta.json();
            mostrarProducto(producto);
            
            btnEditarProducto.href = `editar.html?id=${producto.id}`;
            
        } catch (error) {
            console.error('Error al cargar producto:', error);
            mostrarError('No se pudo cargar la información del producto');
        }
    }

    function mostrarProducto(producto) {
        estadoCargando.style.display = 'none';
        contenidoDetalle.style.display = 'block';

        document.getElementById('titulo-producto').textContent = producto.title;
        document.getElementById('id-producto').textContent = producto.id;
        document.getElementById('categoria-producto').textContent = formatearCategoria(producto.category);
        document.getElementById('marca-producto').textContent = producto.brand || 'No especificada';
        document.getElementById('descripcion-producto').textContent = producto.description || 'Sin descripción disponible.';

        const precioInfo = document.getElementById('precio-info');
        if (producto.discountPercentage) {
            const precioOriginal = producto.price;
            const precioDescuento = producto.price * (1 - producto.discountPercentage / 100);
            
            precioInfo.innerHTML = `
                <span class="precio-original">$${precioOriginal.toFixed(2)}</span>
                <span>$${precioDescuento.toFixed(2)}</span>
                <span class="descuento-badge">-${producto.discountPercentage}%</span>
            `;
        } else {
            precioInfo.textContent = `$${producto.price.toFixed(2)}`;
        }

        const stockInfo = document.getElementById('stock-info');
        let claseStock = 'stock-alto';
        let textoStock = 'En stock';
        
        if (producto.stock < 10) {
            claseStock = 'stock-bajo';
            textoStock = 'Últimas unidades';
        } else if (producto.stock < 50) {
            claseStock = 'stock-medio';
            textoStock = 'Stock limitado';
        }
        
        stockInfo.className = `stock-detalle ${claseStock}`;
        stockInfo.innerHTML = `<i class="fas fa-box"></i> ${producto.stock} unidades - ${textoStock}`;

        document.getElementById('valor-rating').textContent = producto.rating.toFixed(1);
        document.getElementById('estrellas-rating').innerHTML = generarEstrellas(producto.rating);
        
        const contadorRating = document.getElementById('contador-rating');
        if (producto.reviews && producto.reviews.length > 0) {
            contadorRating.textContent = `${producto.reviews.length} opiniones`;
        } else {
            contadorRating.textContent = 'Sin opiniones';
        }

        configurarImagenes(producto);
        mostrarEspecificaciones(producto);

        if (producto.reviews && producto.reviews.length > 0) {
            mostrarResenas(producto.reviews);
        }
    }

    function formatearCategoria(categoria) {
        return categoria
            .split('-')
            .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1))
            .join(' ');
    }

    function generarEstrellas(rating) {
        const estrellasLlenas = Math.floor(rating);
        const mediaEstrella = rating % 1 >= 0.5;
        const estrellasVacias = 5 - estrellasLlenas - (mediaEstrella ? 1 : 0);
        
        let htmlEstrellas = '';
        
        for (let i = 0; i < estrellasLlenas; i++) {
            htmlEstrellas += '<i class="fas fa-star"></i>';
        }
        
        if (mediaEstrella) {
            htmlEstrellas += '<i class="fas fa-star-half-alt"></i>';
        }
        
        for (let i = 0; i < estrellasVacias; i++) {
            htmlEstrellas += '<i class="far fa-star"></i>';
        }
        
        return htmlEstrellas;
    }

    function configurarImagenes(producto) {
        const imagenPrincipal = document.getElementById('imagen-principal');
        const galeriaImagenes = document.getElementById('galeria-imagenes');
        
        imagenPrincipal.src = producto.thumbnail || 'https://via.placeholder.com/400x400?text=Producto';
        imagenPrincipal.alt = producto.title;

        galeriaImagenes.innerHTML = '';

        const todasLasImagenes = [producto.thumbnail, ...(producto.images || [])].filter(img => img);
        
        todasLasImagenes.forEach((imagen, indice) => {
            const miniatura = document.createElement('img');
            miniatura.className = `imagen-miniatura ${indice === 0 ? 'activa' : ''}`;
            miniatura.src = imagen;
            miniatura.alt = `${producto.title} - Imagen ${indice + 1}`;
            miniatura.onerror = function() {
                this.style.display = 'none';
            };
            
            miniatura.addEventListener('click', () => {
                imagenPrincipal.src = imagen;
                
                document.querySelectorAll('.imagen-miniatura').forEach(img => {
                    img.classList.remove('activa');
                });
                miniatura.classList.add('activa');
            });
            
            galeriaImagenes.appendChild(miniatura);
        });
    }

    function mostrarEspecificaciones(producto) {
        const especificacionesGrid = document.getElementById('especificaciones-grid');
        
        const especificaciones = [
            { etiqueta: 'SKU', valor: producto.sku || 'No disponible' },
            { etiqueta: 'Peso', valor: producto.weight ? `${producto.weight} kg` : 'No disponible' },
            { etiqueta: 'Garantía', valor: producto.warrantyInformation || 'No disponible' },
            { etiqueta: 'Envío', valor: producto.shippingInformation || 'No disponible' },
            { etiqueta: 'Estado', valor: producto.availabilityStatus || 'No disponible' },
            { etiqueta: 'Política de devolución', valor: producto.returnPolicy || 'No disponible' },
            { etiqueta: 'Cantidad mínima', valor: producto.minimumOrderQuantity || 'No disponible' }
        ];

        if (producto.dimensions) {
            especificaciones.push({
                etiqueta: 'Dimensiones',
                valor: `${producto.dimensions.width} × ${producto.dimensions.height} × ${producto.dimensions.depth} cm`
            });
        }

        especificacionesGrid.innerHTML = '';

        especificaciones.forEach(especificacion => {
            const item = document.createElement('div');
            item.className = 'especificacion-item';
            item.innerHTML = `
                <span class="especificacion-label">${especificacion.etiqueta}</span>
                <span class="especificacion-valor">${especificacion.valor}</span>
            `;
            especificacionesGrid.appendChild(item);
        });
    }

    function mostrarResenas(resenas) {
        const seccionResenas = document.getElementById('seccion-resenas');
        const listaResenas = document.getElementById('lista-resenas');
        
        seccionResenas.style.display = 'block';
        listaResenas.innerHTML = '';
        
        resenas.forEach(resena => {
            const item = document.createElement('div');
            item.className = 'resena-item';
            
            const inicial = resena.reviewerName ? resena.reviewerName.charAt(0).toUpperCase() : '?';
            
            const fecha = resena.date ? new Date(resena.date).toLocaleDateString('es-ES', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            }) : 'Fecha no disponible';
            
            item.innerHTML = `
                <div class="resena-cabecera">
                    <div class="resena-usuario">
                        <div class="avatar-resena">${inicial}</div>
                        <div>
                            <div class="nombre-usuario">${resena.reviewerName || 'Usuario anónimo'}</div>
                            ${resena.reviewerEmail ? 
                                `<div class="email-usuario">${resena.reviewerEmail}</div>` : ''}
                        </div>
                    </div>
                    <div class="fecha-resena">${fecha}</div>
                </div>
                <div class="rating-detalle" style="margin-bottom: 10px; padding: 10px;">
                    <div class="estrellas">${generarEstrellas(resena.rating)}</div>
                    <span class="valor-rating">${resena.rating.toFixed(1)}</span>
                </div>
                <div class="resena-comentario">${resena.comment || 'Sin comentario'}</div>
            `;
            
            listaResenas.appendChild(item);
        });
    }

    function mostrarError(mensaje) {
        estadoCargando.innerHTML = `
            <i class="fas fa-exclamation-triangle" style="font-size: 3rem; color: #ef4444; margin-bottom: 15px;"></i>
            <h3 style="color: #475569; margin-bottom: 10px;">Error</h3>
            <p style="color: #64748b; margin-bottom: 20px;">${mensaje}</p>
            <a href="index.html" class="boton-volver" style="display: inline-flex;">
                <i class="fas fa-arrow-left"></i> Volver al Dashboard
            </a>
        `;
    }
});