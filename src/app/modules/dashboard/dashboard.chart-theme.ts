import {
	ArcElement,
	BarController,
	BarElement,
	CategoryScale,
	Chart,
	DoughnutController,
	Filler,
	Legend,
	LineController,
	LineElement,
	LinearScale,
	PointElement,
	Tooltip
} from 'chart.js';

/** Paleta base alineada con el preset del tema (primario #1890ff). */
export const PALETA_GRAFICOS = ['#1890ff', '#13c2c2', '#52c41a', '#faad14', '#fa541c', '#722ed1', '#eb2f96', '#8c8c8c'];

export const COLORES_GRAFICOS = {
	primario: '#1890ff',
	primarioSuave: 'rgba(24, 144, 255, 0.14)',
	barra: 'rgba(24, 144, 255, 0.55)',
	barraDestacada: '#0050b3',
	exito: '#52c41a',
	peligro: '#ff4d4f',
	texto: '#6c757d',
	grid: 'rgba(0, 0, 0, 0.06)',
	superficie: '#ffffff',
	promedio: 'rgba(108, 117, 125, 0.65)',
	otros: '#8c8c8c'
};

let componentesRegistrados = false;

/**
 * Registra solo los controladores, elementos, escalas y plugins que usa el
 * Dashboard. Evita cargar `...registerables` completo en el bundle.
 */
export function registrarComponentesChartJs(): void {
	if (componentesRegistrados) {
		return;
	}

	Chart.register(
		ArcElement,
		BarController,
		BarElement,
		CategoryScale,
		DoughnutController,
		Filler,
		Legend,
		LineController,
		LineElement,
		LinearScale,
		PointElement,
		Tooltip
	);

	componentesRegistrados = true;
}

export function configurarTemaChartJs(): void {
	const familia = typeof document !== 'undefined' && document.body ? getComputedStyle(document.body).fontFamily : '';

	Chart.defaults.font.family = familia || "'Public Sans', Roboto, 'Helvetica Neue', Arial, sans-serif";
	Chart.defaults.font.size = 12;
	Chart.defaults.color = COLORES_GRAFICOS.texto;
	Chart.defaults.borderColor = COLORES_GRAFICOS.grid;

	Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(33, 37, 41, 0.94)';
	Chart.defaults.plugins.tooltip.padding = 10;
	Chart.defaults.plugins.tooltip.cornerRadius = 8;
	Chart.defaults.plugins.tooltip.boxPadding = 4;

	Chart.defaults.plugins.legend.labels.usePointStyle = true;
	Chart.defaults.plugins.legend.labels.boxWidth = 8;
	Chart.defaults.plugins.legend.labels.boxHeight = 8;
}
