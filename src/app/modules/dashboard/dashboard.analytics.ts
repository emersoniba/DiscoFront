import { Venta } from 'src/app/models/ventas/venta.model';
import {
	BebidaRanking,
	IngresoPorDia,
	MetodoPagoResumen,
	ResumenVentas,
	VariacionVentas,
	VentaReciente
} from 'src/app/models/ventas/dashboard.model';

const LOCALE = 'es-BO';

const formatoEntero = new Intl.NumberFormat(LOCALE);
const formatoDosDecimales = new Intl.NumberFormat(LOCALE, {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2
});
const formatoCompacto = new Intl.NumberFormat(LOCALE, {
	maximumFractionDigits: 1
});
const formatoPorcentaje = new Intl.NumberFormat(LOCALE, {
	minimumFractionDigits: 1,
	maximumFractionDigits: 1
});
const formatoDiaLargo = new Intl.DateTimeFormat(LOCALE, {
	weekday: 'short',
	day: '2-digit',
	month: 'short',
	year: 'numeric'
});
const formatoFechaHora = new Intl.DateTimeFormat(LOCALE, {
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
	hour: '2-digit',
	minute: '2-digit'
});
const formatoHora = new Intl.DateTimeFormat(LOCALE, {
	hour: '2-digit',
	minute: '2-digit'
});

export function formatoBs(valor: number): string {
	// Espacio duro: evita que "Bs." quede solo en una línea al ajustar el ancho.
	return `Bs.\u00A0${formatoDosDecimales.format(Number.isFinite(valor) ? valor : 0)}`;
}

export function formatoNumero(valor: number): string {
	return formatoEntero.format(Number.isFinite(valor) ? valor : 0);
}

export function pluralizar(cantidad: number, singular: string, plural: string): string {
	return `${formatoNumero(cantidad)} ${cantidad === 1 ? singular : plural}`;
}

export function formatoBsCompacto(valor: number): string {
	const numero = Number.isFinite(valor) ? valor : 0;
	const absoluto = Math.abs(numero);
	// `notation: 'compact'` de es-BO devuelve "K"; en Bolivia "mil" es más claro.
	if (absoluto >= 1000000) {
		return `Bs.\u00A0${formatoCompacto.format(numero / 1000000)} M`;
	}
	if (absoluto >= 1000) {
		return `Bs.\u00A0${formatoCompacto.format(numero / 1000)} mil`;
	}
	return `Bs.\u00A0${formatoEntero.format(numero)}`;
}

export function formatoPorcentajeDecimal(valor: number): string {
	return `${formatoPorcentaje.format(Number.isFinite(valor) ? valor : 0)}%`;
}

export function formatoHoraActualizacion(fecha: Date): string {
	return formatoHora.format(fecha);
}

export function truncarEtiqueta(texto: string, maximo = 20): string {
	if (!texto) {
		return '';
	}
	return texto.length > maximo ? `${texto.slice(0, maximo - 1).trimEnd()}…` : texto;
}

function parseFecha(valor?: string | null): Date | null {
	if (!valor) {
		return null;
	}
	// Las fechas sin hora se interpretan como UTC por el motor JS; forzamos hora local
	// para que el día no se desplace en zonas horarias negativas como Bolivia.
	const esSoloFecha = /^\d{4}-\d{2}-\d{2}$/.test(valor);
	const fecha = new Date(esSoloFecha ? `${valor}T00:00:00` : valor);
	return Number.isNaN(fecha.getTime()) ? null : fecha;
}

function claveDia(fecha: Date): string {
	const mes = String(fecha.getMonth() + 1).padStart(2, '0');
	const dia = String(fecha.getDate()).padStart(2, '0');
	return `${fecha.getFullYear()}-${mes}-${dia}`;
}

function inicioDia(fecha: Date): Date {
	return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
}

function sumarDias(fecha: Date, dias: number): Date {
	return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias);
}

export function extraerVentas(respuesta: unknown): Venta[] {
	if (Array.isArray(respuesta)) {
		return respuesta as Venta[];
	}
	if (respuesta && typeof respuesta === 'object') {
		const posible = respuesta as { results?: unknown; data?: unknown };
		if (Array.isArray(posible.results)) {
			return posible.results as Venta[];
		}
		if (Array.isArray(posible.data)) {
			return posible.data as Venta[];
		}
	}
	return [];
}

export function obtenerAnios(ventas: Venta[]): number[] {
	const anios = new Set<number>();
	ventas.forEach((venta) => {
		const fecha = parseFecha(venta.fecha_creacion);
		if (fecha) {
			anios.add(fecha.getFullYear());
		}
	});
	return Array.from(anios).sort((a, b) => b - a);
}

export function filtrarVentasPorAnio(ventas: Venta[], anio: number | 'todos'): Venta[] {
	if (anio === 'todos') {
		return ventas;
	}
	return ventas.filter((venta) => {
		const fecha = parseFecha(venta.fecha_creacion);
		return fecha?.getFullYear() === anio;
	});
}

export function calcularResumen(ventas: Venta[]): ResumenVentas {
	let dineroIngresado = 0;
	let productosVendidos = 0;
	const productos = new Set<string>();

	ventas.forEach((venta) => {
		dineroIngresado += Number(venta.total || 0);
		(venta.detalles || []).forEach((detalle) => {
			productosVendidos += Number(detalle.cantidad || 0);
			const nombre = (detalle.producto_nombre || '').trim();
			if (nombre) {
				productos.add(nombre);
			}
		});
	});

	const totalVentas = ventas.length;
	return {
		dineroIngresado,
		totalVentas,
		ticketPromedio: totalVentas > 0 ? dineroIngresado / totalVentas : 0,
		productosVendidos,
		productosDistintos: productos.size
	};
}

export function calcularMetodosPago(ventas: Venta[], total: number, paleta: string[]): MetodoPagoResumen[] {
	const mapa = new Map<string, { monto: number; cantidad: number }>();

	ventas.forEach((venta) => {
		const nombre = (venta.metodo_pago_nombre || 'Sin método').trim() || 'Sin método';
		const actual = mapa.get(nombre) || { monto: 0, cantidad: 0 };
		actual.monto += Number(venta.total || 0);
		actual.cantidad += 1;
		mapa.set(nombre, actual);
	});

	return Array.from(mapa.entries())
		.map(([nombre, data]) => {
			const porcentaje = total > 0 ? (data.monto / total) * 100 : 0;
			return {
				nombre,
				monto: data.monto,
				cantidad: data.cantidad,
				porcentaje,
				color: paleta[0],
				montoTexto: formatoBs(data.monto),
				cantidadTexto: formatoNumero(data.cantidad),
				porcentajeTexto: formatoPorcentajeDecimal(porcentaje)
			};
		})
		.sort((a, b) => b.monto - a.monto)
		.map((metodo, index) => ({
			...metodo,
			color: paleta[index % paleta.length]
		}));
}

export function calcularRanking(ventas: Venta[], limite = 8): BebidaRanking[] {
	const mapa = new Map<string, { cantidad: number; monto: number }>();
	let totalUnidades = 0;

	ventas.forEach((venta) => {
		(venta.detalles || []).forEach((detalle) => {
			const nombre = (detalle.producto_nombre || 'Producto').trim() || 'Producto';
			const cantidad = Number(detalle.cantidad || 0);
			const monto = cantidad * Number(detalle.precio_unitario || 0);
			const actual = mapa.get(nombre) || { cantidad: 0, monto: 0 };
			actual.cantidad += cantidad;
			actual.monto += monto;
			mapa.set(nombre, actual);
			totalUnidades += cantidad;
		});
	});

	return Array.from(mapa.entries())
		.map(([nombre, data]) => {
			const porcentaje = totalUnidades > 0 ? (data.cantidad / totalUnidades) * 100 : 0;
			return {
				nombre,
				cantidad: data.cantidad,
				monto: data.monto,
				porcentaje,
				cantidadTexto: formatoNumero(data.cantidad),
				montoTexto: formatoBs(data.monto),
				porcentajeTexto: formatoPorcentajeDecimal(porcentaje)
			};
		})
		.sort((a, b) => b.cantidad - a.cantidad || b.monto - a.monto)
		.slice(0, limite);
}

export function agruparPorDia(ventas: Venta[], dias = 14): IngresoPorDia[] {
	const porDia = new Map<string, { monto: number; cantidad: number }>();
	let fechaMaxima: Date | null = null;

	ventas.forEach((venta) => {
		const fecha = parseFecha(venta.fecha_creacion);
		if (!fecha) {
			return;
		}
		const dia = inicioDia(fecha);
		if (!fechaMaxima || dia.getTime() > fechaMaxima.getTime()) {
			fechaMaxima = dia;
		}
		const clave = claveDia(dia);
		const actual = porDia.get(clave) || { monto: 0, cantidad: 0 };
		actual.monto += Number(venta.total || 0);
		actual.cantidad += 1;
		porDia.set(clave, actual);
	});

	if (!fechaMaxima || porDia.size === 0) {
		return [];
	}

	const totalDias = Math.max(1, Math.floor(dias));
	const inicio = sumarDias(fechaMaxima, -(totalDias - 1));
	const resultado: IngresoPorDia[] = [];

	for (let indice = 0; indice < totalDias; indice++) {
		const fecha = sumarDias(inicio, indice);
		const clave = claveDia(fecha);
		const data = porDia.get(clave);
		const dia = String(fecha.getDate()).padStart(2, '0');
		const mes = String(fecha.getMonth() + 1).padStart(2, '0');

		resultado.push({
			etiqueta: `${dia}/${mes}`,
			etiquetaLarga: formatoDiaLargo.format(fecha),
			fecha: clave,
			monto: Number((data?.monto || 0).toFixed(2)),
			cantidadVentas: data?.cantidad || 0
		});
	}

	return resultado;
}

export function calcularVentasRecientes(ventas: Venta[], limite = 8): VentaReciente[] {
	return [...ventas]
		.map((venta) => ({ venta, fecha: parseFecha(venta.fecha_creacion) }))
		.sort((a, b) => (b.fecha?.getTime() || 0) - (a.fecha?.getTime() || 0))
		.slice(0, limite)
		.map(({ venta, fecha }) => ({
			id: venta.id,
			fechaTexto: fecha ? formatoFechaHora.format(fecha) : '—',
			cliente: venta.cliente_nombre || 'Cliente General',
			metodoPago: venta.metodo_pago_nombre || '—',
			cajero: venta.creado_por_username || '—',
			totalTexto: formatoBs(Number(venta.total || 0))
		}));
}

export function calcularVariacion(ventas: Venta[], anio: number | 'todos'): VariacionVentas | null {
	if (anio === 'todos') {
		return null;
	}

	let actual = 0;
	let anterior = 0;

	ventas.forEach((venta) => {
		const fecha = parseFecha(venta.fecha_creacion);
		if (!fecha) {
			return;
		}
		const anioVenta = fecha.getFullYear();
		if (anioVenta === anio) {
			actual += Number(venta.total || 0);
		} else if (anioVenta === anio - 1) {
			anterior += Number(venta.total || 0);
		}
	});

	if (anterior <= 0) {
		return null;
	}

	return {
		porcentaje: ((actual - anterior) / anterior) * 100,
		anioAnterior: anio - 1
	};
}
