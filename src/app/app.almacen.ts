import LoginComponent from './modules/authentication/login/login.component';

import { PerfilModalComponent } from './modules/perfil-modal/perfil-modal.component';
import { PersonalComponent } from './modules/almacen/personal/personal.component';
import { PersonalFormComponent } from './modules/almacen/personal/personal-form/personal-form.component';
import { MaterialComponent } from './modules/almacen/parametrizacion/material/material.component';
import { MaterialFormComponent } from './modules/almacen/parametrizacion/material/material-form/material-form.component';
import { MovimientoFormComponent } from './modules/almacen/parametrizacion/movimiento/movimiento-form/movimiento-form.component';
import { MovimientoComponent } from './modules/almacen/parametrizacion/movimiento/movimiento.component';
import { VentasComponent } from './modules/almacen/parametrizacion/ventas/ventas.component';
import { MovimientoDetalleModalComponent } from './modules/almacen/parametrizacion/movimiento/movimiento-detalle-modal/movimiento-detalle-modal.component';
import { HistorialVentasComponent } from './modules/almacen/historial-ventas/historial-ventas.component';
import { VentaDetalleModalComponent } from './modules/almacen/historial-ventas/venta-detalle-modal/venta-detalle-modal.component';
import { ReportesComponent } from './modules/almacen/reportes/reportes.component';
import DashboardComponent from './modules/dashboard/dashboard.component';

export const AppAlmacenConfig = [
    LoginComponent,
    PerfilModalComponent,
    //nuevos components
    PersonalComponent,
    PersonalFormComponent,
    MaterialComponent,
    MaterialFormComponent,
    MovimientoComponent,
    MovimientoFormComponent,
    VentasComponent,
    MovimientoDetalleModalComponent,
    HistorialVentasComponent,
    VentaDetalleModalComponent,
    ReportesComponent,
    DashboardComponent
]
