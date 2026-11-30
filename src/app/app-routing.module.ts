import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import LoginComponent from './modules/authentication/login/login.component';
import { AdminComponent } from './theme/layouts/admin/admin.component';
import { AuthGuard } from './modules/authentication/guard/auth.guard';
import { GuestGuard } from './modules/authentication/guard/guest.guard';
import { PersonalComponent } from './modules/almacen/personal/personal.component';
import { MaterialComponent } from './modules/almacen/parametrizacion/material/material.component';
import { MovimientoComponent } from './modules/almacen/parametrizacion/movimiento/movimiento.component';
import { VentasComponent } from './modules/almacen/parametrizacion/ventas/ventas.component';
import { HistorialVentasComponent } from './modules/almacen/historial-ventas/historial-ventas.component';
import { ReportesComponent } from './modules/almacen/reportes/reportes.component';
import DashboardComponent from './modules/dashboard/dashboard.component';

const routes: Routes = [
	{
		path: '',
		component: AdminComponent,
		canActivate: [AuthGuard],
		children: [
			{
				path: '',
				redirectTo: '/dashboard/default',
				pathMatch: 'full'
			},
			{
				path: 'dashboard/default',
				component: DashboardComponent,
				canActivate: [AuthGuard],
				//data: { roles: ['SuperAdmin', 'AdminTienda'] }
			},
			{
				path: 'usuario',
				component: PersonalComponent,
				canActivate: [AuthGuard],
				data: { roles: ['SuperAdmin', 'AdminTienda'] }
			},
			{
				path: 'material',
				component: MaterialComponent,
				canActivate: [AuthGuard],
				data: { roles: ['SuperAdmin', 'AdminTienda'] }
			},
			{
				path: 'movimientos',
				component: MovimientoComponent,
				canActivate: [AuthGuard],
				data: { roles: ['SuperAdmin', 'AdminTienda'] }
			},
			{
				path: 'ventas',
				component: VentasComponent,
				canActivate: [AuthGuard],
				data: { roles: ['SuperAdmin', 'AdminTienda', 'Cajero'] }
			},
			{
				path: 'historial-ventas',
				component: HistorialVentasComponent,
				canActivate: [AuthGuard],
				data: { roles: ['SuperAdmin', 'AdminTienda', 'Cajero'] }
			},
			{
				path: 'reportes',
				component: ReportesComponent,
				canActivate: [AuthGuard],
				data: { roles: ['SuperAdmin', 'AdminTienda', 'Cajero'] }
			}
		]
	},
	{
		path: 'login',
		component: LoginComponent,
		canActivate: [GuestGuard]
	}
];

@NgModule({
	imports: [RouterModule.forRoot(routes)],
	exports: [RouterModule]
})
export class AppRoutingModule { }