import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';

import { TurnoService } from '../../core/services/turno.service';
import { ServicioService } from '../../core/services/servicio.service';
import { WhatsappService } from '../../core/services/whatsapp.service';
import { Turno } from '../../core/models/turno.model';

import { GestorServiciosComponent } from './gestor-servicios/gestor-servicios.component';
import { GestorHorariosComponent } from './gestor-horarios/gestor-horarios.component';

import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import {
  MatSnackBar,
  MatSnackBarModule
} from '@angular/material/snack-bar';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    MatSnackBarModule,
    GestorServiciosComponent,
    GestorHorariosComponent
  ],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent {

  private turnoService = inject(TurnoService);
  private servicioService = inject(ServicioService);
  private whatsappService = inject(WhatsappService);
  private snackBar = inject(MatSnackBar);

  /**
   * Turnos activos, del más próximo al más lejano.
   * Los atendidos pasan al historial y no se muestran acá.
   */
  turnos$ = this.turnoService.obtenerTurnos$().pipe(
    map(turnos =>
      turnos
        .filter(turno => turno.estado !== 'completado')
        .sort((a, b) =>
          (a.fecha + a.hora).localeCompare(b.fecha + b.hora)
        )
    )
  );

  /**
   * Confirma el turno y abre WhatsApp con el aviso listo para
   * enviar al cliente. La ventana se abre dentro del clic (antes
   * de esperar a Firestore) para que el navegador no la bloquee.
   */
  async confirmar(turno: Turno): Promise<void> {

    const ventana = window.open('', '_blank');

    if (ventana) {
      ventana.opener = null;
    }

    const confirmado = await this.cambiarEstado(turno, 'confirmado');

    if (!ventana) {
      return;
    }

    if (confirmado) {
      ventana.location.href = this.linkWhatsapp(turno);
    } else {
      ventana.close();
    }

  }

  linkWhatsapp(turno: Turno): string {

    return this.whatsappService.armarLink(turno);

  }

  async cancelar(turno: Turno): Promise<void> {

    await this.cambiarEstado(turno, 'cancelado');

  }

  /**
   * Marca el turno como atendido y guarda el precio vigente
   * del servicio. Ofrece "Deshacer" por si fue un error.
   */
  async atender(turno: Turno): Promise<void> {

    try {

      const servicios = await firstValueFrom(
        this.servicioService.obtenerServicios$()
      );

      const precio =
        servicios.find(s => s.nombre === turno.servicio)?.precio ?? 0;

      await this.turnoService.completarTurno(turno.id, precio);

      this.snackBar
        .open(
          'Turno marcado como atendido',
          'Deshacer',
          {
            duration: 6000,
            horizontalPosition: 'center',
            verticalPosition: 'bottom',
            panelClass: 'success-snackbar'
          }
        )
        .onAction()
        .subscribe(() => this.deshacerAtendido(turno));

    } catch (err: unknown) {

      console.error('Error al marcar como atendido:', err);

      this.mostrarMensaje(
        'Ocurrió un error al actualizar',
        'error-snackbar'
      );

    }

  }

  async eliminar(turno: Turno): Promise<void> {

    const confirmado = confirm(
      `¿Eliminar el turno de ${turno.nombre} (${turno.fecha} ${turno.hora})?`
    );

    if (!confirmado) {
      return;
    }

    try {

      await this.turnoService.eliminarTurno(
        turno.id,
        turno.fecha,
        turno.hora
      );

      this.mostrarMensaje('Turno eliminado');

    } catch (err: unknown) {

      console.error('Error al eliminar el turno:', err);

      this.mostrarMensaje(
        'Ocurrió un error al eliminar',
        'error-snackbar'
      );

    }

  }

  private async deshacerAtendido(turno: Turno): Promise<void> {

    try {

      // "turno" conserva el estado que tenía antes de atenderlo.
      await this.turnoService.deshacerCompletado(
        turno.id,
        turno.estado
      );

      this.mostrarMensaje('Se deshizo el cambio');

    } catch (err: unknown) {

      console.error('Error al deshacer:', err);

      this.mostrarMensaje(
        'No se pudo deshacer',
        'error-snackbar'
      );

    }

  }

  private async cambiarEstado(
    turno: Turno,
    estado: Turno['estado']
  ): Promise<boolean> {

    try {

      await this.turnoService.actualizarEstado(turno.id, estado);

      this.mostrarMensaje(`Turno ${estado}`);

      return true;

    } catch (err: unknown) {

      console.error('Error al actualizar el turno:', err);

      this.mostrarMensaje(
        'Ocurrió un error al actualizar',
        'error-snackbar'
      );

      return false;

    }

  }

  private mostrarMensaje(
    mensaje: string,
    panelClass = 'success-snackbar'
  ): void {

    this.snackBar.open(
      mensaje,
      'Cerrar',
      {
        duration: 3000,
        horizontalPosition: 'center',
        verticalPosition: 'bottom',
        panelClass
      }
    );

  }

}