export interface KpiCard {
	title: string;
	amount: string;
	subtitle: string;
	background: string;
	border: string;
	icon: string;
	color: string;
	trend?: 'up' | 'down' | 'flat';
	trendLabel?: string;
}

export interface MetodoPagoResumen {
	nombre: string;
	monto: number;
	cantidad: number;
	porcentaje: number;
	color: string;
	montoTexto: string;
	cantidadTexto: string;
	porcentajeTexto: string;
}

export interface BebidaRanking {
	nombre: string;
	cantidad: number;
	monto: number;
	porcentaje: number;
	cantidadTexto: string;
	montoTexto: string;
	porcentajeTexto: string;
}

export interface IngresoPorDia {
	etiqueta: string;
	etiquetaLarga: string;
	fecha: string;
	monto: number;
	cantidadVentas: number;
}

export interface VentaReciente {
	id: number;
	fechaTexto: string;
	cliente: string;
	metodoPago: string;
	cajero: string;
	totalTexto: string;
}

export interface ResumenVentas {
	dineroIngresado: number;
	totalVentas: number;
	ticketPromedio: number;
	productosVendidos: number;
	productosDistintos: number;
}

export interface VariacionVentas {
	porcentaje: number;
	anioAnterior: number;
}
