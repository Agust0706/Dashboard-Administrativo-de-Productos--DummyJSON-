document.addEventListener('DOMContentLoaded', function() {
    const formulario = document.getElementById('formulario-producto');
    const mensajeExito = document.getElementById('mensaje-exito');
    const mensajeError = document.getElementById('mensaje-error');
    const selectCategoria = document.getElementById('categoria');
    const infoProducto = document.getElementById('info-producto');
    const infoId = document.getElementById('info-id');
    const infoEstado = document.getElementById('info-estado');
    const botonGuardar = formulario.querySelector('.boton-guardar-azul');
    
    let productoId = null;
    
    const parametros = new URLSearchParams(window.location.search);
    productoId = parametros.get('id');

    if (!productoId) {
        mostrarError('No se especificó un ID de producto');
        return;
    }

    cargarCategorias();
    cargarProducto(productoId);

    formulario.addEventListener('submit', function(evento) {
        evento.preventDefault();
        actualizarProducto();
    });

    async function cargarCategorias() {
        try {
            const respuesta = await fetch('https://dummyjson.com/products/categories');
            if (!respuesta.ok) throw new Error('Error al cargar categorías');
            
            const categorias = await respuesta.json();
            
            while (selectCategoria.options.length > 1) {
                selectCategoria.remove(1);
            }
            
            categorias.forEach(categoria => {
                const opcion = document.createElement('option');
                opcion.value = categoria.slug || categoria;
                opcion.textContent = formatearCategoria(categoria.name || categoria);
                selectCategoria.appendChild(opcion);
            });
            
        } catch (error) {
            console.error('Error al cargar categorías:', error);
            mostrarMensaje('Error al cargar categorías', 'error');
        }
    }

    async function cargarProducto(id) {
        try {
            const respuesta = await fetch(`https://dummyjson.com/products/${id}`);
            if (!respuesta.ok) throw new Error('Producto no encontrado');
            
            const producto = await respuesta.json();
            
            infoId.textContent = producto.id;
            infoEstado.textContent = producto.isDeleted ? 'Eliminado' : 'Activo';
            infoEstado.style.color = producto.isDeleted ? '#dc2626' : '#059669';
            
            document.getElementById('producto-id').value = producto.id;
            document.getElementById('titulo').value = producto.title || '';
            document.getElementById('precio').value = producto.price || '';
            document.getElementById('stock').value = producto.stock || '';
            document.getElementById('categoria').value = producto.category || '';
            document.getElementById('marca').value = producto.brand || '';
            document.getElementById('descripcion').value = producto.description || '';
            document.getElementById('imagen').value = producto.thumbnail || '';
            
        } catch (error) {
            console.error('Error al cargar producto:', error);
            mostrarError('No se pudo cargar el producto');
        }
    }

    async function actualizarProducto() {
        const id = document.getElementById('producto-id').value;
        const titulo = document.getElementById('titulo').value.trim();
        const precio = parseFloat(document.getElementById('precio').value);
        const stock = parseInt(document.getElementById('stock').value);
        const categoria = document.getElementById('categoria').value;
        const marca = document.getElementById('marca').value.trim();
        const descripcion = document.getElementById('descripcion').value.trim();
        const imagen = document.getElementById('imagen').value.trim();

        if (!titulo || isNaN(precio) || isNaN(stock) || !categoria || !descripcion) {
            mostrarMensaje('Por favor, complete todos los campos obligatorios (*)', 'error');
            return;
        }

        if (precio < 0 || stock < 0) {
            mostrarMensaje('El precio y el stock deben ser valores positivos', 'error');
            return;
        }

        const productoActualizado = {
            title: titulo,
            price: precio,
            stock: stock,
            category: categoria,
            description: descripcion
        };

        if (marca) productoActualizado.brand = marca;
        if (imagen) productoActualizado.thumbnail = imagen;

        try {
            const textoOriginal = botonGuardar.innerHTML;
            botonGuardar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
            botonGuardar.disabled = true;

            const respuesta = await fetch(`https://dummyjson.com/products/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(productoActualizado)
            });

            if (!respuesta.ok) throw new Error('Error al actualizar producto');

            const productoRespuesta = await respuesta.json();

            mostrarMensaje(`
                <strong><i class="fas fa-check-circle"></i> ¡Producto actualizado exitosamente!</strong>
                <p style="margin: 10px 0;">ID: ${productoRespuesta.id}</p>
                <p style="margin: 10px 0;">Nombre: ${productoRespuesta.title}</p>
                <p style="margin: 10px 0;">Precio: $${productoRespuesta.price.toFixed(2)}</p>
                <p style="margin: 10px 0; color: #065f46;">
                    <i class="fas fa-info-circle"></i> 
                    Nota: Al ser una API de prueba, los cambios no se guardan en el servidor, pero la simulación fue exitosa.
                </p>
            `, 'exito');

            infoEstado.textContent = 'Actualizado';
            infoEstado.style.color = '#3b82f6';

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 3000);

        } catch (error) {
            console.error('Error al actualizar producto:', error);
            mostrarMensaje(`Error al actualizar producto: ${error.message}`, 'error');
        } finally {
            botonGuardar.innerHTML = textoOriginal;
            botonGuardar.disabled = false;
        }
    }

    function formatearCategoria(categoria) {
        return categoria
            .split('-')
            .map(palabra => palabra.charAt(0).toUpperCase() + palabra.slice(1))
            .join(' ');
    }

    function mostrarError(mensaje) {
        infoProducto.innerHTML = `
            <p style="color: #dc2626;"><i class="fas fa-exclamation-circle"></i> ${mensaje}</p>
        `;
        formulario.style.display = 'none';
    }

    function mostrarMensaje(mensaje, tipo) {
        if (tipo === 'exito') {
            mensajeError.style.display = 'none';
            mensajeExito.style.display = 'block';
            mensajeExito.innerHTML = mensaje;
        } else {
            mensajeExito.style.display = 'none';
            mensajeError.style.display = 'block';
            mensajeError.innerHTML = `
                <strong><i class="fas fa-exclamation-circle"></i> ${mensaje}</strong>
            `;
        }
    }
});