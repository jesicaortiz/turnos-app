import {
  AbstractControl,
  ValidationErrors,
  ValidatorFn
} from '@angular/forms';

/**
 * Celular argentino sin 0 ni 15: código de área + número = 10 dígitos.
 *
 * - Buenos Aires: 11 + 8 dígitos
 * - Resto del país: código de área que empieza con 2 o 3 (2 a 4 dígitos)
 *   + número, hasta completar 10 dígitos
 */
export const REGEX_CELULAR_AR = /^(11\d{8}|[23]\d{9})$/;

/**
 * Deja solo los dígitos y quita los prefijos que el cliente
 * suele agregar: +54, 549 y el 0 inicial del código de área.
 */
export function normalizarCelularArgentino(
  valor: string | null | undefined
): string {

  let digitos = (valor ?? '').replace(/\D/g, '');

  if (digitos.startsWith('549')) {
    digitos = digitos.slice(3);
  } else if (digitos.startsWith('54')) {
    digitos = digitos.slice(2);
  }

  return digitos.replace(/^0+/, '');

}

export function celularArgentinoValidator(): ValidatorFn {

  return (control: AbstractControl): ValidationErrors | null => {

    const valor = control.value as string | null;

    // El campo vacío lo controla Validators.required.
    if (!valor) {
      return null;
    }

    const valido = REGEX_CELULAR_AR.test(
      normalizarCelularArgentino(valor)
    );

    return valido ? null : { celularInvalido: true };

  };

}