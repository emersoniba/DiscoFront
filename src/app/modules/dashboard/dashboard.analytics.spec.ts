import { Venta } from 'src/app/models/ventas/venta.model';
import {
	agruparPorDia,
	calcularMetodosPago,
	calcularRanking,
	calcularResumen,
	calcularVariacion,
	calcularVentasRecientes,
	extraerVentas,
	filtrarVentasPorAnio,
	formatoBs,
	formatoBsCompacto,
	obtenerAnios
} from './dashboard.analytics';

function venta(parcial: Partial<Venta>): Venta {
	return {
		id: 1,
		fecha_creacion: '2026-11-30T20:00:00',
		total: 0,
		...parcial
	};
}

describe('dashboard.analytics', () => {
	it('formatea moneda con locale es-BO y espacio duro tras Bs.', () => {
		expect(formatoBs(1234.5)).toBe('Bs.\u00a01.234,50');
		expect(formatoBsCompacto(1500)).toBe('Bs.\u00a01,5 mil');
		expect(formatoBsCompacto(2500000)).toBe('Bs.\u00a02,5 M');
	});

	it('extrae ventas de las distintas formas de respuesta', () => {
		const lista = [venta({ id: 1 })];
		expect(extraerVentas(lista).length).toBe(1);
		expect(extraerVentas({ results: lista }).length).toBe(1);
		expect(extraerVentas({ data: lista }).length).toBe(1);
		expect(extraerVentas(null).length).toBe(0);
		expect(extraerVentas({ count: 1 }).length).toBe(0);
	});

	it('obtiene años únicos y filtra por año', () => {
		const ventas = [
			venta({ id: 1, fecha_creacion: '2025-01-10T20:00:00' }),
			venta({ id: 2, fecha_creacion: '2025-06-10T20:00:00' }),
			venta({ id: 3, fecha_creacion: '2026-02-10T20:00:00' })
		];

		expect(obtenerAnios(ventas)).toEqual([2026, 2025]);
		expect(filtrarVentasPorAnio(ventas, 2025).map((v) => v.id)).toEqual([1, 2]);
		expect(filtrarVentasPorAnio(ventas, 'todos').length).toBe(3);
	});

	it('calcula el resumen de ventas y productos', () => {
		const resumen = calcularResumen([
			venta({
				id: 1,
				total: 100,
				detalles: [
					{ producto_nombre: 'Cerveza', cantidad: 2, precio_unitario: 25 },
					{ producto_nombre: 'Agua', cantidad: 1, precio_unitario: 10 }
				]
			}),
			venta({
				id: 2,
				total: 50,
				detalles: [{ producto_nombre: 'Cerveza', cantidad: 1, precio_unitario: 25 }]
			})
		]);

		expect(resumen.dineroIngresado).toBe(150);
		expect(resumen.totalVentas).toBe(2);
		expect(resumen.ticketPromedio).toBe(75);
		expect(resumen.productosVendidos).toBe(4);
		expect(resumen.productosDistintos).toBe(2);
	});

	it('agrupa métodos de pago, ordena y asigna color por posición', () => {
		const ventas = [
			venta({ id: 1, total: 30, metodo_pago_nombre: 'Efectivo' }),
			venta({ id: 2, total: 70, metodo_pago_nombre: 'QR' }),
			venta({ id: 3, total: 50, metodo_pago_nombre: 'QR' })
		];

		const metodos = calcularMetodosPago(ventas, 150, ['#a', '#b']);

		expect(metodos.map((m) => m.nombre)).toEqual(['QR', 'Efectivo']);
		expect(metodos[0].monto).toBe(120);
		expect(metodos[0].porcentaje).toBe(80);
		expect(metodos[0].color).toBe('#a');
		expect(metodos[1].color).toBe('#b');
	});

	it('ordena el ranking por unidades y respeta el límite', () => {
		const ventas = [
			venta({
				id: 1,
				detalles: [
					{ producto_nombre: 'Cerveza', cantidad: 3, precio_unitario: 10 },
					{ producto_nombre: 'Agua', cantidad: 1, precio_unitario: 5 }
				]
			}),
			venta({
				id: 2,
				detalles: [{ producto_nombre: 'Cerveza', cantidad: 2, precio_unitario: 10 }]
			})
		];

		const ranking = calcularRanking(ventas, 1);

		expect(ranking.length).toBe(1);
		expect(ranking[0].nombre).toBe('Cerveza');
		expect(ranking[0].cantidad).toBe(5);
		expect(ranking[0].porcentaje).toBe(83.3);
	});

	it('completa con ceros los días sin ventas', () => {
		const ventas = [
			venta({ id: 1, total: 10, fecha_creacion: '2026-11-28T20:00:00' }),
			venta({ id: 2, total: 30, fecha_creacion: '2026-11-30T20:00:00' })
		];

		const dias = agruparPorDia(ventas, 3);

		expect(dias.map((d) => d.etiqueta)).toEqual(['28/11', '29/11', '30/11']);
		expect(dias.map((d) => d.monto)).toEqual([10, 0, 30]);
		expect(dias.map((d) => d.cantidadVentas)).toEqual([1, 0, 1]);
	});

	it('devuelve las ventas recientes ordenadas de más nueva a más antigua', () => {
		const recientes = calcularVentasRecientes(
			[venta({ id: 1, fecha_creacion: '2026-11-01T20:00:00' }), venta({ id: 2, fecha_creacion: '2026-11-30T20:00:00' })],
			2
		);

		expect(recientes.map((v) => v.id)).toEqual([2, 1]);
	});

	it('calcula la variación contra el año anterior', () => {
		const ventas = [
			venta({ id: 1, total: 100, fecha_creacion: '2025-06-01T20:00:00' }),
			venta({ id: 2, total: 150, fecha_creacion: '2026-06-01T20:00:00' })
		];

		expect(calcularVariacion(ventas, 'todos')).toBeNull();
		expect(calcularVariacion(ventas, 2026)).toEqual({ porcentaje: 50, anioAnterior: 2025 });
		expect(calcularVariacion(ventas, 2025)).toBeNull();
	});
});
