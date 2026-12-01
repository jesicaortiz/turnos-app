import { Injectable } from '@angular/core';

import { Turno } from '../models/turno.model';

@Injectable({
  providedIn: 'root'
})
export class WhatsappService {

  /** Número al que el cliente debe escribir para cancelar o consultar. */
  private readonly TELEFONO_CONTACTO = '3424479017';

  /**
   * Arma el link de WhatsApp con el número del cliente y el
   * mensaje de confirmación ya escrito.
   */
  armarLink(turno: Turno): string {

    const numero = this.normalizarTelefono(turno.telefono);

    const mensaje = this.armarMensaje(turno);

    return `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`;

  }

  /**
   * Convierte un celular argentino al formato internacional
   * que pide WhatsApp: 549 + código de área + número.
   *
   * Se espera que el cliente lo cargue con código de área,
   * sin 0 ni 15 (ej. 3425491346).
   */
  normalizarTelefono(telefono: string): string {

    const digitos = telefono
      .replace(/\D/g, '')
      .replace(/^0+/, '');

    if (digitos.startsWith('549')) {
      return digitos;
    }

    if (digitos.startsWith('54')) {
      return '549' + digitos.slice(2);
    }

    return '549' + digitos;

  }

  private armarMensaje(turno: Turno): string {

    const primerNombre = this.primerNombre(turno.nombre);

    return (
      `¡Hola, ${primerNombre}! ` +
      `Tu turno para el día ${this.fechaLarga(turno.fecha)}, ` +
      `con horario ${turno.hora} hs, ` +
      `para el servicio: ${turno.servicio}, ha sido confirmado.\n\n` +
      'Si necesitás cancelarlo, por favor comunicate por WhatsApp ' +
      `al número ${this.TELEFONO_CONTACTO}.`
    );

  }

  private primerNombre(nombre: string): string {

    const primero = nombre.trim().split(/\s+/)[0] ?? '';

    return primero.charAt(0).toUpperCase() + primero.slice(1);

  }

  /** 2026-11-16 -> "lunes, 16 de noviembre" (sin desfases de zona horaria). */
  private fechaLarga(fecha: string): string {

    const [anio, mes, dia] = fecha.split('-').map(Number);

    return new Date(anio, mes - 1, dia).toLocaleDateString(
      'es-AR',
      {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      }
    );

  }

}