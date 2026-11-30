// angular import
import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';

// project import
import { VentasService } from 'src/app/services/ventas/ventas.services';
import { Venta } from 'src/app/models/ventas/venta.model';
import { BebidaRanking, IngresoPorDia, KpiCard, MetodoPagoResumen, VentaReciente } from 'src/app/models/ventas/dashboard.model';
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
	formatoHoraActualizacion,
	formatoNumero,
	formatoPorcentajeDecimal,
	obtenerAnios,
	pluralizar,
	truncarEtiqueta
} from './dashboard.analytics';
import { COLORES_GRAFICOS, PALETA_GRAFICOS, configurarTemaChartJs, registrarComponentesChartJs } from './dashboard.chart-theme';

// third party
import { Chart } from 'chart.js';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';

@Component({
	selector: 'app-dashboard',
	templateUrl: './dashboard.component.html',
	styleUrls: ['./dashboard.component.scss']
})
export default class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
	@ViewChild('ingresosCanvas') ingresosCanvas?: ElementRef<HTMLCanvasElement>;
	@ViewChild('pagoCanvas') pagoCanvas?: ElementRef<HTMLCanvasElement>;
	@ViewChild('rankingCanvas') rankingCanvas?: ElementRef<HTMLCanvasElement>;

	public loading = true;
	public datosListos = false;
	public errorCarga = false;
	public sinVentas = false;

	public dineroIngresado = 0;
	public totalVentas = 0;
	public ticketPromedio = 0;
	public productosVendidos = 0;
	public productosDistintos = 0;
	public diasConVentas = 0;
	public promedioDiarioTexto = formatoBs(0);
	public ultimaActualizacion = '';
	public periodoLabel = 'Todos los años';

	public card: KpiCard[] = [];
	public metodosPago: MetodoPagoResumen[] = [];
	public metodosPagoGrafico: MetodoPagoResumen[] = [];
	public rankingBebidas: BebidaRanking[] = [];
	public ingresosPorDia: IngresoPorDia[] = [];
	public maxRanking = 1;
	public ventasRecientes: VentaReciente[] = [];

	public anios: number[] = [];
	public anioSeleccionado: number | 'todos' = 'todos';
	public skeletonCards = [1, 2, 3, 4];

	private todasLasVentas: Venta[] = [];
	private viewReady = false;
	private subscriptions = new Subscription();

	private ingresosChart?: Chart<'line'>;
	private pagoChart?: Chart<'doughnut'>;
	private rankingChart?: Chart<'bar'>;

	constructor(
		private ventasService: VentasService,
		private toastr: ToastrService,
		private cdr: ChangeDetectorRef
	) {}

	ngOnInit(): void {
		registrarComponentesChartJs();
		configurarTemaChartJs();
		this.cargarVentas();
	}

	ngAfterViewInit(): void {
		this.viewReady = true;
		if (this.datosListos) {
			this.renderizarGraficos();
		}
	}

	public recargar(): void {
		this.cargarVentas();
	}

	public onAnioChange(): void {
		this.aplicarFiltroAnio();
	}

	private cargarVentas(): void {
		this.loading = true;
		this.errorCarga = false;

		this.subscriptions.add(
			this.ventasService.getVentas().subscribe({
				next: (res: unknown) => {
					this.todasLasVentas = extraerVentas(res);
					this.anios = obtenerAnios(this.todasLasVentas);

					if (this.anioSeleccionado !== 'todos' && !this.anios.includes(this.anioSeleccionado)) {
						this.anioSeleccionado = 'todos';
					}

					this.loading = false;
					this.datosListos = true;
					this.ultimaActualizacion = formatoHoraActualizacion(new Date());
					this.aplicarFiltroAnio();
				},
				error: () => {
					this.loading = false;
					this.errorCarga = !this.datosListos;
					this.toastr.error('No se pudieron cargar las ventas para el dashboard');
					this.cdr.detectChanges();
				}
			})
		);
	}

	private aplicarFiltroAnio(): void {
		this.periodoLabel = this.anioSeleccionado === 'todos' ? 'Todos los años' : String(this.anioSeleccionado);
		const ventas = filtrarVentasPorAnio(this.todasLasVentas, this.anioSeleccionado);

		this.procesarVentas(ventas);
		this.datosListos = true;

		if (this.viewReady) {
			// Fuerza el refresco de los @ViewChild: si el bloque vacío ocultó los canvas,
			// las referencias antiguas apuntarían a elementos ya retirados del DOM.
			this.cdr.detectChanges();
			this.renderizarGraficos();
		}
	}

	private procesarVentas(ventas: Venta[]): void {
		const resumen = calcularResumen(ventas);

		this.dineroIngresado = resumen.dineroIngresado;
		this.totalVentas = resumen.totalVentas;
		this.ticketPromedio = resumen.ticketPromedio;
		this.productosVendidos = resumen.productosVendidos;
		this.productosDistintos = resumen.productosDistintos;
		this.sinVentas = resumen.totalVentas === 0;

		this.metodosPago = calcularMetodosPago(ventas, this.dineroIngresado, PALETA_GRAFICOS);
		this.metodosPagoGrafico = this.prepararMetodosGrafico(this.metodosPago);
		this.rankingBebidas = calcularRanking(ventas, 8);
		this.maxRanking = this.rankingBebidas[0]?.cantidad || 1;

		this.ingresosPorDia = agruparPorDia(ventas, 14);
		this.diasConVentas = this.ingresosPorDia.filter((dia) => dia.cantidadVentas > 0).length;
		this.promedioDiarioTexto = formatoBs(this.ingresosPorDia.length > 0 ? this.dineroIngresado / this.ingresosPorDia.length : 0);

		this.ventasRecientes = calcularVentasRecientes(ventas, 8);
		this.actualizarTarjetas();
	}

	private prepararMetodosGrafico(metodos: MetodoPagoResumen[]): MetodoPagoResumen[] {
		if (metodos.length <= 6) {
			return metodos;
		}

		const principales = metodos.slice(0, 5);
		const resto = metodos.slice(5);
		const monto = resto.reduce((sum, metodo) => sum + metodo.monto, 0);
		const cantidad = resto.reduce((sum, metodo) => sum + metodo.cantidad, 0);
		const porcentaje = resto.reduce((sum, metodo) => sum + metodo.porcentaje, 0);

		return [
			...principales,
			{
				nombre: 'Otros',
				monto,
				cantidad,
				porcentaje,
				color: COLORES_GRAFICOS.otros,
				montoTexto: formatoBs(monto),
				cantidadTexto: formatoNumero(cantidad),
				porcentajeTexto: formatoPorcentajeDecimal(porcentaje)
			}
		];
	}

	private actualizarTarjetas(): void {
		const metodoPrincipal = this.metodosPago[0];
		const variacion = calcularVariacion(this.todasLasVentas, this.anioSeleccionado);

		let trend: KpiCard['trend'];
		let trendLabel: string | undefined;

		if (variacion) {
			trend = variacion.porcentaje > 0.05 ? 'up' : variacion.porcentaje < -0.05 ? 'down' : 'flat';
			const signo = variacion.porcentaje > 0 ? '+' : '';
			trendLabel = `${signo}${formatoPorcentajeDecimal(variacion.porcentaje)} vs ${variacion.anioAnterior}`;
		}

		this.card = [
			{
				title: 'Ingresos',
				amount: formatoBs(this.dineroIngresado),
				subtitle: pluralizar(this.totalVentas, 'venta registrada', 'ventas registradas'),
				background: 'bg-light-success',
				border: 'border-success',
				icon: 'ti ti-cash',
				color: 'text-success',
				trend,
				trendLabel
			},
			{
				title: 'Ventas realizadas',
				amount: formatoNumero(this.totalVentas),
				subtitle: `Ticket promedio ${formatoBs(this.ticketPromedio)}`,
				background: 'bg-light-primary',
				border: 'border-primary',
				icon: 'ti ti-shopping-cart',
				color: 'text-primary'
			},
			{
				title: 'Unidades vendidas',
				amount: formatoNumero(this.productosVendidos),
				subtitle: pluralizar(this.productosDistintos, 'producto distinto', 'productos distintos'),
				background: 'bg-light-primary',
				border: 'border-primary',
				icon: 'ti ti-bottle',
				color: 'text-primary'
			},
			{
				title: 'Método principal',
				amount: metodoPrincipal ? formatoPorcentajeDecimal(metodoPrincipal.porcentaje) : '—',
				subtitle: metodoPrincipal
					? `${metodoPrincipal.nombre} · ${pluralizar(this.metodosPago.length, 'método', 'métodos')}`
					: 'Sin métodos registrados',
				background: 'bg-light-primary',
				border: 'border-primary',
				icon: 'ti ti-wallet',
				color: 'text-primary'
			}
		];
	}

	private renderizarGraficos(): void {
		if (!this.ingresosCanvas || !this.pagoCanvas || !this.rankingCanvas) {
			return;
		}

		this.renderizarIngresos();
		this.renderizarPagos();
		this.renderizarRanking();
	}

	private renderizarIngresos(): void {
		const canvas = this.ingresosCanvas?.nativeElement;
		if (!canvas) {
			return;
		}

		const labels = this.ingresosPorDia.map((dia) => dia.etiqueta);
		const montos = this.ingresosPorDia.map((dia) => dia.monto);
		const promedio = montos.length > 0 ? montos.reduce((sum, monto) => sum + monto, 0) / montos.length : 0;
		const promedioData = labels.map(() => Number(promedio.toFixed(2)));

		if (this.ingresosChart && this.ingresosChart.canvas !== canvas) {
			this.ingresosChart.destroy();
			this.ingresosChart = undefined;
		}

		if (this.ingresosChart) {
			this.ingresosChart.data.labels = labels;
			this.ingresosChart.data.datasets[0].data = montos;
			this.ingresosChart.data.datasets[1].data = promedioData;
			this.ingresosChart.update();
			return;
		}

		this.ingresosChart = new Chart<'line'>(canvas, {
			type: 'line',
			data: {
				labels,
				datasets: [
					{
						label: 'Ingresos',
						data: montos,
						borderColor: COLORES_GRAFICOS.primario,
						backgroundColor: COLORES_GRAFICOS.primarioSuave,
						fill: true,
						tension: 0.25,
						borderWidth: 2,
						pointRadius: 2,
						pointHoverRadius: 5,
						pointBackgroundColor: COLORES_GRAFICOS.primario,
						pointBorderColor: COLORES_GRAFICOS.superficie
					},
					{
						label: 'Promedio',
						data: promedioData,
						borderColor: COLORES_GRAFICOS.promedio,
						borderDash: [6, 4],
						borderWidth: 1.5,
						pointRadius: 0,
						pointHoverRadius: 0,
						fill: false,
						tension: 0
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				interaction: { mode: 'index', intersect: false },
				plugins: {
					legend: { display: false },
					tooltip: {
						filter: (item) => item.datasetIndex === 0,
						callbacks: {
							title: (items) => {
								const dia = this.ingresosPorDia[items[0]?.dataIndex ?? -1];
								return dia?.etiquetaLarga || '';
							},
							label: (item) => {
								const dia = this.ingresosPorDia[item.dataIndex];
								return [`Ingresos: ${formatoBs(dia?.monto || 0)}`, pluralizar(dia?.cantidadVentas || 0, 'venta', 'ventas')];
							}
						}
					}
				},
				scales: {
					x: {
						grid: { display: false },
						ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit: 7 }
					},
					y: {
						beginAtZero: true,
						grid: { color: COLORES_GRAFICOS.grid },
						border: { display: false },
						ticks: {
							callback: (value) => formatoBsCompacto(Number(value))
						}
					}
				}
			}
		});
	}

	private renderizarPagos(): void {
		const canvas = this.pagoCanvas?.nativeElement;
		if (!canvas) {
			return;
		}

		const labels = this.metodosPagoGrafico.map((metodo) => metodo.nombre);
		const montos = this.metodosPagoGrafico.map((metodo) => Number(metodo.monto.toFixed(2)));
		const colores = this.metodosPagoGrafico.map((metodo) => metodo.color);

		if (this.pagoChart && this.pagoChart.canvas !== canvas) {
			this.pagoChart.destroy();
			this.pagoChart = undefined;
		}

		if (this.pagoChart) {
			this.pagoChart.data.labels = labels;
			this.pagoChart.data.datasets[0].data = montos;
			this.pagoChart.data.datasets[0].backgroundColor = colores;
			this.pagoChart.update();
			return;
		}

		this.pagoChart = new Chart<'doughnut'>(canvas, {
			type: 'doughnut',
			data: {
				labels,
				datasets: [
					{
						data: montos,
						backgroundColor: colores,
						borderColor: COLORES_GRAFICOS.superficie,
						borderWidth: 2,
						hoverOffset: 4
					}
				]
			},
			options: {
				responsive: true,
				maintainAspectRatio: false,
				cutout: '70%',
				plugins: {
					legend: { display: false },
					tooltip: {
						callbacks: {
							label: (item) => {
								const metodo = this.metodosPagoGrafico[item.dataIndex];
								return `${item.label}: ${formatoBs(metodo?.monto || 0)} (${formatoPorcentajeDecimal(
									metodo?.porcentaje || 0
								)}) · ${pluralizar(metodo?.cantidad || 0, 'venta', 'ventas')}`;
							}
						}
					}
				}
			}
		});
	}

	private renderizarRanking(): void {
		const canvas = this.rankingCanvas?.nativeElement;
		if (!canvas) {
			return;
		}

		const labels = this.rankingBebidas.map((bebida) => truncarEtiqueta(bebida.nombre, 20));
		const cantidades = this.rankingBebidas.map((bebida) => bebida.cantidad);
		const colores = this.rankingBebidas.map((_, index) => (index === 0 ? COLORES_GRAFICOS.barraDestacada : COLORES_GRAFICOS.barra));

		if (this.rankingChart && this.rankingChart.canvas !== canvas) {
			this.rankingChart.destroy();
			this.rankingChart = undefined;
		}

		if (this.rankingChart) {
			this.rankingChart.data.labels = labels;
			this.rankingChart.data.datasets[0].data = cantidades;
			this.rankingChart.data.datasets[0].backgroundColor = colores;
			this.rankingChart.update();
			return;
		}

		this.rankingChart = new Chart<'bar'>(canvas, {
			type: 'bar',
			data: {
				labels,
				datasets: [
					{
						label: 'Unidades',
						data: cantidades,
						backgroundColor: colores,
						borderRadius: 4,
						borderSkipped: false,
						maxBarThickness: 24
					}
				]
			},
			options: {
				indexAxis: 'y',
				responsive: true,
				maintainAspectRatio: false,
				plugins: {
					legend: { display: false },
					tooltip: {
						callbacks: {
							title: (items) => {
								const bebida = this.rankingBebidas[items[0]?.dataIndex ?? -1];
								return bebida?.nombre || '';
							},
							label: (item) => {
								const bebida = this.rankingBebidas[item.dataIndex];
								return [
									pluralizar(bebida?.cantidad || 0, 'unidad', 'unidades'),
									`${formatoBs(bebida?.monto || 0)} en ventas`
								];
							}
						}
					}
				},
				scales: {
					x: {
						beginAtZero: true,
						grid: { color: COLORES_GRAFICOS.grid },
						border: { display: false },
						ticks: {
							precision: 0,
							callback: (value) => formatoNumero(Number(value))
						}
					},
					y: {
						grid: { display: false },
						ticks: { autoSkip: false, font: { size: 11 } }
					}
				}
			}
		});
	}

	private destruirGraficos(): void {
		this.ingresosChart?.destroy();
		this.pagoChart?.destroy();
		this.rankingChart?.destroy();
		this.ingresosChart = undefined;
		this.pagoChart = undefined;
		this.rankingChart = undefined;
	}

	ngOnDestroy(): void {
		this.subscriptions.unsubscribe();
		this.destruirGraficos();
	}
}
