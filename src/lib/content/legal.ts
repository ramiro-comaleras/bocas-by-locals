/**
 * Textos BASE de las páginas legales. NO son textos legales finales:
 * describen cómo funciona la plataforma según la especificación y dejan marcado
 * lo que falta. Todo debe revisarlo un abogado antes de salir en vivo.
 */

export const LEGAL_LAST_UPDATED = "2026-12-30";

const TERMS_ES = `**[REVISAR CON ABOGADO]** Este es un texto base. No es un documento legal definitivo.

## 1. Quiénes somos
Bocas by Locals es una plataforma operada por [DEFINIR: nombre legal de la LLC], una sociedad de responsabilidad limitada de Estados Unidos, con base operativa en Bocas del Toro, Panamá.

## 2. Qué hacemos
Bocas by Locals publica tours y experiencias de proveedores locales elegidos a mano y gestiona la reserva y el pago. Cada experiencia la presta el proveedor que figura en su ficha ("Organiza").

También publica restaurantes y les pasa los pedidos de mesa de los viajeros. La comida y el servicio los presta cada restaurante. [REVISAR CON ABOGADO]

## 3. Cómo funciona una reserva
- Elegís la experiencia, la fecha, el horario y la cantidad de personas, y pagás el total en línea.
- Tu reserva queda **pendiente de confirmación** hasta que el proveedor la confirma. Buscamos que eso pase en menos de 2 horas.
- Te avisamos por email cuando el proveedor confirma.
- Si el proveedor no puede, te ofrecemos otra opción o te devolvemos el dinero.

Pedir una mesa no tiene costo ni pago en línea. La mesa queda reservada recién cuando el restaurante la confirma, y te avisamos por email. Para eso compartimos tu nombre, tu contacto y tus notas con el restaurante. [REVISAR CON ABOGADO]

## 4. Precios y pagos
Los precios están en dólares estadounidenses (USD) e incluyen [DEFINIR: impuestos y cargos incluidos]. El pago se procesa con Stripe. Bocas by Locals no ve ni guarda los datos de tu tarjeta.

## 5. Cancelaciones y reembolsos
Se rigen por la [política de cancelación](/cancellation-policy) y por la política propia de cada experiencia, que figura en su ficha. [DEFINIR]

## 6. Responsabilidades del viajero
[COMPLETAR: puntualidad, estado de salud, uso de equipo de seguridad, menores de edad, conducta, etc.]

## 7. Responsabilidad
[REVISAR CON ABOGADO: alcance de la responsabilidad de la plataforma y de los proveedores, seguros, fuerza mayor y clima.]

## 8. Ley aplicable y jurisdicción
[DEFINIR]

## 9. Contacto
Escribinos por WhatsApp o por email (ver [Contacto](/contact)).`;

const TERMS_EN = `**[REVISAR CON ABOGADO]** This is a base text. It is not a final legal document.

## 1. Who we are
Bocas by Locals is a platform operated by [DEFINIR: legal name of the LLC], a United States limited liability company, operating in Bocas del Toro, Panama.

## 2. What we do
Bocas by Locals lists tours and experiences from hand-picked local providers and handles booking and payment. Each experience is delivered by the provider shown on its page ("Organized by").

It also lists restaurants and passes travelers' table requests on to them. Food and service are provided by each restaurant. [REVISAR CON ABOGADO]

## 3. How a booking works
- You choose the experience, date, time and number of people, and pay the full amount online.
- Your booking is **pending confirmation** until the provider confirms it. We aim for that to happen in under 2 hours.
- We email you when the provider confirms.
- If the provider can't make it, we offer you another option or refund your payment.

Requesting a table is free and involves no online payment. The table is only booked once the restaurant confirms it, and we email you when it does. To do that, we share your name, contact details and notes with the restaurant. [REVISAR CON ABOGADO]

## 4. Prices and payments
Prices are in US dollars (USD) and include [DEFINIR: taxes and fees included]. Payments are processed by Stripe. Bocas by Locals never sees or stores your card details.

## 5. Cancellations and refunds
Governed by our [cancellation policy](/cancellation-policy) and by each experience's own policy, shown on its page. [DEFINIR]

## 6. Traveler responsibilities
[COMPLETAR: punctuality, health, safety equipment, minors, conduct, etc.]

## 7. Liability
[REVISAR CON ABOGADO: scope of liability of the platform and the providers, insurance, force majeure and weather.]

## 8. Governing law and jurisdiction
[DEFINIR]

## 9. Contact
Write to us on WhatsApp or by email (see [Contact](/contact)).`;

const PRIVACY_ES = `**[REVISAR CON ABOGADO]** Este es un texto base. No es un documento legal definitivo.

## Qué datos pedimos
Cuando reservás: nombre, email, WhatsApp, dónde te alojás (opcional), notas (opcional), la experiencia, la fecha, el horario y la cantidad de personas. El pago lo procesa Stripe: no vemos ni guardamos los datos de tu tarjeta.

## Para qué los usamos
- Gestionar tu reserva y mandarte emails sobre ella (pago recibido, confirmación, recordatorio).
- Pasarle al proveedor de la experiencia o al restaurante los datos necesarios para atenderte (nombre, WhatsApp, fecha, horario, personas, dónde te alojás y notas).
- Responder tus consultas.

## Con quién los compartimos
Con el proveedor de la experiencia o el restaurante que reservaste y con los servicios que usamos para operar: Stripe (pagos), Supabase (base de datos), Resend (emails), Vercel (alojamiento del sitio) y, si corresponde, WhatsApp. [REVISAR CON ABOGADO: transferencias internacionales]

## Cookies
Usamos cookies necesarias: idioma elegido, origen de la visita (por ejemplo, si llegaste desde un QR de un hotel, durante 30 días) y la sesión del panel interno. [DEFINIR: herramientas de analítica, si se agregan]

## Cuánto tiempo los guardamos
[DEFINIR]

## Tus derechos
[REVISAR CON ABOGADO: acceso, corrección, eliminación y cómo pedirlos.]

## Contacto
Escribinos por WhatsApp o por email (ver [Contacto](/contact)).`;

const PRIVACY_EN = `**[REVISAR CON ABOGADO]** This is a base text. It is not a final legal document.

## What data we collect
When you book: name, email, WhatsApp, where you're staying (optional), notes (optional), the experience, date, time and number of people. Payments are processed by Stripe: we never see or store your card details.

## What we use it for
- Managing your booking and emailing you about it (payment received, confirmation, reminder).
- Sharing with the experience provider or restaurant what they need to host you (name, WhatsApp, date, time, people, where you're staying and notes).
- Answering your questions.

## Who we share it with
The provider of the experience or the restaurant you booked and the services we use to operate: Stripe (payments), Supabase (database), Resend (email), Vercel (website hosting) and, where applicable, WhatsApp. [REVISAR CON ABOGADO: international transfers]

## Cookies
We use necessary cookies: your chosen language, where your visit came from (for example a hotel QR code, for 30 days) and the internal admin session. [DEFINIR: analytics tools, if added]

## How long we keep it
[DEFINIR]

## Your rights
[REVISAR CON ABOGADO: access, correction, deletion and how to request them.]

## Contact
Write to us on WhatsApp or by email (see [Contact](/contact)).`;

const CANCELLATION_BASE_ES = `**[REVISAR CON ABOGADO]**

## Si el proveedor no puede
Si el proveedor no puede confirmar tu reserva, te ofrecemos otra opción o te devolvemos el 100 % de lo que pagaste.

## Política de cada experiencia
Cada experiencia puede tener su propia política de cancelación, que figura en su ficha antes de reservar.

## Política general`;

const CANCELLATION_BASE_EN = `**[REVISAR CON ABOGADO]**

## If the provider can't make it
If the provider can't confirm your booking, we offer you another option or refund 100% of what you paid.

## Each experience's policy
Each experience may have its own cancellation policy, shown on its page before you book.

## General policy`;

/** Los links internos del markdown llevan el idioma: "](/contact)" → "](/es/contact)". */
function withLocale(markdown: string, locale: string): string {
  return markdown.replace(/\]\(\/(?!\/)/g, `](/${locale}/`);
}

export function legalText(page: "terms" | "privacy", locale: string): string {
  const text = page === "terms" ? (locale === "es" ? TERMS_ES : TERMS_EN) : locale === "es" ? PRIVACY_ES : PRIVACY_EN;
  return withLocale(text, locale);
}

export function cancellationBase(locale: string): string {
  return locale === "es" ? CANCELLATION_BASE_ES : CANCELLATION_BASE_EN;
}
