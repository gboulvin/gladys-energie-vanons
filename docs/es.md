# Energie VanOns

Precios dinámicos de electricidad de su contrato Energie VanOns.

## Instalación

En Gladys, abra **Integraciones** y la tienda de integraciones externas. Busque **Energie VanOns**, haga clic en **Instalar** y espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración**. No hay cuenta ni clave de API: los precios horarios de mercado vienen de EnergyZero, el proveedor del contrato dinámico de Energie VanOns (solo Países Bajos, nube). Elija si los precios incluyen el IVA, los umbrales _barato_ y _caro_ en €/kWh y el intervalo de actualización (10 minutos por defecto). El botón **Probar el servicio de precios** comprueba la conexión.

## Uso

El dispositivo **Energie VanOns - electricity price** aparece en la pestaña de descubrimiento. Sus sensores dan el precio actual, el de la próxima hora y el promedio, mínimo y máximo del día, en €/kWh. El mercado publica los precios de mañana por la tarde.

## Escenas y paneles

- Disparador **Nivel de precio cambiado**: se activa cuando la hora actual pasa a barata, normal o cara (filtro por el nuevo nivel; variables `level` y `price`).
- Acción **Actualizar precios de electricidad**: consulta los precios ahora y devuelve `current_price`, `level` y `cheapest_hour`.
- Widget **Precios de electricidad**: precio actual y siguiente, nivel, hora más barata restante, curva de precios y botón de actualizar.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-energie-vanons/issues).
