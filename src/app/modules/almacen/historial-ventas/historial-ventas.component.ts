import { Component, OnDestroy, OnInit } from '@angular/core';
import { ColDef, GridApi, GridOptions, GridReadyEvent, PaginationNumberFormatterParams } from 'ag-grid-community';
import { Subscription } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { MatDialog } from '@angular/material/dialog';
import Swal from 'sweetalert2';

import { localeEs } from 'src/app/app.locale.es.grid';
import { SwalAlertService } from 'src/app/utils/util.swal';
import { VentasService } from 'src/app/services/ventas/ventas.services';
import { RendererComponent } from '../bandejas/abrenderer/renderer.component';
import { VentaDetalleModalComponent } from './venta-detalle-modal/venta-detalle-modal.component';
import { MovimientoActionRendererComponent } from '../bandejas/movimiento-action-render/movimiento-action-render.component';
// Asegúrate de importar el Renderer que modificamos para mostrar el Ojito

@Component({
    selector: 'app-historial-ventas',
    templateUrl: './historial-ventas.component.html',
    styleUrls: ['./historial-ventas.component.scss']
})
export class HistorialVentasComponent implements OnInit, OnDestroy {
    public rowData: any[] = [];
    public loading = false;
    private gridApi!: GridApi;
    private subscriptions = new Subscription();

    public gridOptions: GridOptions = {
        reactiveCustomComponents: true,
        components: { actionCellRenderer: MovimientoActionRendererComponent },
        context: { componentParent: this },
        rowModelType: 'clientSide',
        defaultColDef: { sortable: true, resizable: true, filter: true, floatingFilter: true }
    };

    public localEs = localeEs;
    public paginationPageSize = 20;
    public paginationPageSizeSelector = [10, 20, 50, 100];
    public paginationNumberFormatter = (params: PaginationNumberFormatterParams) => params.value.toLocaleString();

    // DEFINICIÓN DE COLUMNAS
    columnDefs: ColDef[] = [
        { 
            field: 'opciones', 
            headerName: 'Opciones', 
            filter: false, 
            minWidth: 160, 
            maxWidth: 160, 
            cellRenderer: MovimientoActionRendererComponent,
            // Activamos el ojito
            cellRendererParams: { mostrarVer: true }, 
            pinned: 'left' 
        },
        { field: 'id', headerName: 'Nro. Venta', filter: 'agNumberColumnFilter', maxWidth: 130 },
        { 
            field: 'fecha_creacion', 
            headerName: 'Fecha', 
            filter: 'agDateColumnFilter', 
            minWidth: 160,
            valueFormatter: (params) => params.value ? new Date(params.value).toLocaleString() : ''
        },
        // Asumiendo que tu backend envía los nombres, si solo envía IDs cámbialo a 'cliente_id'
        { field: 'cliente_nombre', headerName: 'Cliente', filter: 'agTextColumnFilter', minWidth: 180 },
        { field: 'almacen_nombre', headerName: 'Barra / Almacén', filter: 'agTextColumnFilter', minWidth: 160 },
        { field: 'metodo_pago_nombre', headerName: 'Método de Pago', filter: 'agTextColumnFilter', minWidth: 150 },
        { field: 'creado_por_username', headerName: 'Cajero', filter: 'agTextColumnFilter', minWidth: 150 },
        { 
            field: 'total', 
            headerName: 'Total', 
            filter: 'agNumberColumnFilter', 
            minWidth: 130,
            cellRenderer: (params: any) => `<span class="text-success fw-bold fs-5">Bs. ${Number(params.value || 0).toFixed(2)}</span>`
        }
    ];

    constructor(
        private toastr: ToastrService,
        private ventasService: VentasService,
        public dialog: MatDialog,
        private alertService: SwalAlertService
    ) { }

    ngOnInit(): void {
        this.cargarVentas();
    }

    public cargarVentas(): void {
        this.loading = true;
        if (this.gridApi) this.gridApi.showLoadingOverlay();

        this.subscriptions.add(
            // Asume que tienes un método getVentas() en tu VentasService
            this.ventasService.getVentas().subscribe({
                next: (res: any) => {
                    this.rowData = res;
                    this.loading = false;
                    if (this.gridApi) this.gridApi.setGridOption('rowData', this.rowData);
                },
                error: (err: any) => {
                    this.loading = false;
                    this.toastr.error('Error al cargar el historial de ventas');
                }
            })
        );
    }

    // MANEJO DE LOS BOTONES DE LA TABLA
    public OnActionClick(event: any): void {
        const { action, data } = event;

        if (action?.toLowerCase() === 'view' || action?.toLowerCase() === 'ver') {
            // AQUI ABRIREMOS EL MODAL MÁS ADELANTE
            console.log("Abrir modal con los datos: ", data);
            
            this.dialog.open(VentaDetalleModalComponent, {
                width: '800px',
                data: data
            });
            
            return;
        }

        if (action?.toLowerCase() === 'delete') {
            this.anularVenta(data);
        }
    }

    public anularVenta(data: any): void {
        this.alertService.showConfirmationDialog(
            'Anular Venta',
            `¿Está seguro de anular la venta Nro ${data.id}? Esto revertirá el dinero y el stock.`
        ).then((result) => {
            if (result.isConfirmed) {
                Swal.fire({ title: 'Anulando...', didOpen: () => Swal.showLoading() });
                // Aquí va tu servicio de anulación
                setTimeout(() => {
                    Swal.close();
                    this.toastr.info('Función de anular en construcción');
                }, 1000);
            }
        });
    }

    onGridReady(params: GridReadyEvent): void {
        this.gridApi = params.api;
        if (this.loading) this.gridApi.showLoadingOverlay();
        setTimeout(() => this.gridApi.sizeColumnsToFit(), 100);
    }

    ngOnDestroy(): void {
        this.subscriptions.unsubscribe();
    }
}