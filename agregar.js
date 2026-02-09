document.addEventListener('DOMContentLoaded', function() {
    const formulario = document.getElementById('formulario-producto');
    const mensajeExito = document.getElementById('mensaje-exito');
    const mensajeError = document.getElementById('mensaje-error');
    const selectCategoria = document.getElementById('categoria');
    const botonGuardar = formulario.querySelector('.boton-guardar-verde');

    cargarCategorias();

    formulario.addEventListener('submit', function(evento) {
        evento.preventDefault();
        crearProducto();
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

    async function crearProducto() {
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

        const nuevoProducto = {
            title: titulo,
            price: precio,
            stock: stock,
            category: categoria,
            description: descripcion
        };

        if (marca) nuevoProducto.brand = marca;
        if (imagen) nuevoProducto.thumbnail = imagen;

        try {
            const textoOriginal = botonGuardar.innerHTML;
            botonGuardar.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Guardando...';
            botonGuardar.disabled = true;

            const respuesta = await fetch('https://dummyjson.com/products/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(nuevoProducto)
            });

            if (!respuesta.ok) throw new Error('Error al crear producto');

            const productoCreado = await respuesta.json();

            mostrarMensaje(`
                <strong><i class="fas fa-check-circle"></i> ¡Producto creado exitosamente!</strong>
                <p style="margin: 10px 0;">ID: ${productoCreado.id}</p>
                <p style="margin: 10px 0;">Nombre: ${productoCreado.title}</p>
                <p style="margin: 10px 0;">Precio: $${productoCreado.price.toFixed(2)}</p>
                <p style="margin: 10px 0; color: #065f46;">
                    <i class="fas fa-info-circle"></i> 
                    Nota: Al ser una API de prueba, los cambios no se guardan en el servidor, pero la simulación fue exitosa.
                </p>
            `, 'exito');

            formulario.reset();

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 3000);

        } catch (error) {
            console.error('Error al crear producto:', error);
            mostrarMensaje(`Error al crear producto: ${error.message}`, 'error');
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