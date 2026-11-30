export interface VentaDetalle {
    id?: number;
    producto?: number;
    producto_nombre?: string;
    cantidad?: number;
    precio_unitario?: number;
}

export interface Venta {
    id: number;
    fecha_creacion: string;
    cliente_nombre?: string;
    almacen_nombre?: string;
    metodo_pago_nombre?: string;
    creado_por_username?: string;
    total: number;
    detalles?: VentaDetalle[];
}
