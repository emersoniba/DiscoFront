import { Venta } from './venta.model';

export interface ReporteResumen {
    totalVentas: number;
    dineroIngresado: number;
    ticketPromedio: number;
    productosVendidos: number;
}

export interface ReporteFila {
    id: number;
    fecha: string;
    cliente: string;
    metodoPago: string;
    cajero: string;
    productos: string;
    total: number;
}

export interface ReporteFiltros {
    anio: number | 'todos';
    metodoPago: string;
    termino: string;
}

export type ReporteVenta = Venta;
