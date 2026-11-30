import { Component, OnDestroy, OnInit } from '@angular/core';
import jsPDF from 'jspdf';
import { autoTable } from 'jspdf-autotable';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';

import { VentasService } from 'src/app/services/ventas/ventas.services';
import { Venta } from 'src/app/models/ventas/venta.model';
import { ReporteFila, ReporteResumen } from 'src/app/models/ventas/reporte.model';

@Component({
    selector: 'app-reportes',
    templateUrl: './reportes.component.html',
    styleUrls: ['./reportes.component.scss']
})
export class ReportesComponent implements OnInit, OnDestroy {
    public loading = false;
    public ventas: Venta[] = [];
    public ventasFiltradas: Venta[] = [];
    public filas: ReporteFila[] = [];

    public anios: number[] = [];
    public metodosPago: string[] = [];

    public anioSeleccionado: number | 'todos' = 'todos';
    public metodoSeleccionado = 'todos';
    public termino = '';

    public resumen: ReporteResumen = {
        totalVentas: 0,
        dineroIngresado: 0,
        ticketPromedio: 0,
        productosVendidos: 0
    };

    private subscriptions = new Subscription();

    constructor(private ventasService: VentasService, private toastr: ToastrService) {}

    ngOnInit(): void {
        this.cargarVentas();
    }

    public cargarVentas(): void {
        this.loading = true;
        this.subscriptions.add(
            this.ventasService.getVentas().subscribe({
                next: (res: any) => {
                    const ventas: Venta[] = Array.isArray(res)
                        ? res
                        : Array.isArray(res?.results)
                          ? res.results
                          : Array.isArray(res?.data)
                            ? res.data
                            : [];
                    this.ventas = ventas;
                    this.calcularCatalogos();
                    this.loading = false;
                    this.aplicarFiltros();
                },
                error: () => {
                    this.loading = false;
                    this.toastr.error('No se pudieron cargar las ventas para el reporte');
                }
            })
        );
    }

    private calcularCatalogos(): void {
        const anios = this.ventas
            .map((v) => new Date(v.fecha_creacion))
            .filter((f) => !isNaN(f.getTime()))
            .map((f) => f.getFullYear());

        this.anios = Array.from(new Set(anios)).sort((a, b) => b - a);

        const metodos = this.ventas.map((v) => v.metodo_pago_nombre || 'Sin método');
        this.metodosPago = Array.from(new Set(metodos)).sort((a, b) => a.localeCompare(b));
    }

    public aplicarFiltros(): void {
        let data = [...this.ventas];

        if (this.anioSeleccionado !== 'todos') {
            data = data.filter((v) => {
                const fecha = new Date(v.fecha_creacion);
                return !isNaN(fecha.getTime()) && fecha.getFullYear() === this.anioSeleccionado;
            });
        }

        if (this.metodoSeleccionado !== 'todos') {
            data = data.filter((v) => (v.metodo_pago_nombre || 'Sin método') === this.metodoSeleccionado);
        }

        const termino = this.termino.trim().toLowerCase();
        if (termino) {
            data = data.filter(
                (v) =>
                    String(v.id).includes(termino) ||
                    (v.cliente_nombre || '').toLowerCase().includes(termino) ||
                    (v.creado_por_username || '').toLowerCase().includes(termino) ||
                    (v.metodo_pago_nombre || '').toLowerCase().includes(termino) ||
                    (v.detalles || []).some((d) => (d.producto_nombre || '').toLowerCase().includes(termino))
            );
        }

        this.ventasFiltradas = data.sort(
            (a, b) => new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime()
        );

        this.filas = this.ventasFiltradas.map((v) => ({
            id: v.id,
            fecha: new Date(v.fecha_creacion).toLocaleString('es-BO'),
            cliente: v.cliente_nombre || 'Cliente General',
            metodoPago: v.metodo_pago_nombre || '—',
            cajero: v.creado_por_username || '—',
            productos:
                (v.detalles || []).map((d) => `${d.cantidad || 0}x ${d.producto_nombre || 'Producto'}`).join(', ') || '—',
            total: Number(v.total || 0)
        }));

        this.calcularResumen();
    }

    private calcularResumen(): void {
        const dinero = this.ventasFiltradas.reduce((sum, v) => sum + Number(v.total || 0), 0);
        const productos = this.ventasFiltradas.reduce(
            (sum, v) => sum + (v.detalles || []).reduce((s, d) => s + Number(d.cantidad || 0), 0),
            0
        );

        this.resumen = {
            totalVentas: this.ventasFiltradas.length,
            dineroIngresado: dinero,
            ticketPromedio: this.ventasFiltradas.length > 0 ? dinero / this.ventasFiltradas.length : 0,
            productosVendidos: productos
        };
    }

    public limpiarFiltros(): void {
        this.anioSeleccionado = 'todos';
        this.metodoSeleccionado = 'todos';
        this.termino = '';
        this.aplicarFiltros();
    }

    public exportarPDF(): void {
        if (this.filas.length === 0) {
            this.toastr.warning('No hay ventas para exportar con los filtros actuales');
            return;
        }

        const doc = new jsPDF({ orientation: 'landscape' });
        doc.setFontSize(16);
        doc.text('Reporte de Ventas', 14, 16);

        doc.setFontSize(9);
        doc.text(`Generado: ${new Date().toLocaleString('es-BO')}`, 14, 23);
        doc.text(
            `Año: ${this.anioSeleccionado === 'todos' ? 'Todos' : this.anioSeleccionado}   |   Método: ${
                this.metodoSeleccionado === 'todos' ? 'Todos' : this.metodoSeleccionado
            }   |   Búsqueda: ${this.termino || '—'}`,
            14,
            28
        );
        doc.text(
            `Ventas: ${this.resumen.totalVentas}   |   Dinero ingresado: Bs. ${this.resumen.dineroIngresado.toFixed(
                2
            )}   |   Ticket promedio: Bs. ${this.resumen.ticketPromedio.toFixed(2)}   |   Productos: ${
                this.resumen.productosVendidos
            }`,
            14,
            33
        );

        autoTable(doc, {
            startY: 38,
            head: [['Nro.', 'Fecha', 'Cliente', 'Método', 'Cajero', 'Productos', 'Total']],
            body: this.filas.map((f) => [
                f.id,
                f.fecha,
                f.cliente,
                f.metodoPago,
                f.cajero,
                f.productos,
                `Bs. ${f.total.toFixed(2)}`
            ]),
            styles: { fontSize: 8, cellPadding: 2 },
            headStyles: { fillColor: [24, 144, 255], textColor: 255 },
            columnStyles: { 6: { halign: 'right' } }
        });

        doc.save(`reporte-ventas-${new Date().toISOString().slice(0, 10)}.pdf`);
    }

    public exportarCSV(): void {
        if (this.filas.length === 0) {
            this.toastr.warning('No hay ventas para exportar con los filtros actuales');
            return;
        }

        const header = ['Nro.', 'Fecha', 'Cliente', 'Método', 'Cajero', 'Productos', 'Total'];
        const rows = this.filas.map((f) => [
            f.id,
            f.fecha,
            f.cliente,
            f.metodoPago,
            f.cajero,
            f.productos,
            f.total.toFixed(2)
        ]);

        const contenido = [header, ...rows].map((fila) => fila.map((v) => this.escaparCSV(v)).join(';')).join('\r\n');
        const blob = new Blob(['\ufeff' + contenido], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `reporte-ventas-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    }

    private escaparCSV(valor: unknown): string {
        const texto = String(valor ?? '').replace(/"/g, '""');
        return `"${texto}"`;
    }

    ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
    }
}
