import { Component, Inject } from '@angular/core';
import { MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
    selector: 'app-venta-detalle-modal',
    templateUrl: './venta-detalle-modal.component.html'
})
export class VentaDetalleModalComponent {
    // Recibimos la fila completa de la venta (incluyendo el array "detalles")
    constructor(@Inject(MAT_DIALOG_DATA) public data: any) {}

    // Opcional: Una función rápida si en el futuro quieres mandar a imprimir
    public imprimirTicket(): void {
        window.print();
    }
}