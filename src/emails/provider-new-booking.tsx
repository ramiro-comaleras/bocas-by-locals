import { Button, Heading, Section, Text } from "@react-email/components";
import { colors, EmailLayout, Field, styles } from "./layout";

/** Email al proveedor (en español) con los botones Confirmo / No puedo. */
export type ProviderNewBookingProps = {
  providerName: string;
  experienceTitle: string;
  dateLabel: string;
  timeLabel: string;
  people: number;
  code: string;
  customerName: string;
  customerWhatsapp: string;
  customerEmail: string;
  stayingAt?: string | null;
  notes?: string | null;
  providerAmountLabel: string;
  confirmUrl: string;
  declineUrl: string;
  deadlineLabel: string;
};

export function ProviderNewBookingEmail(props: ProviderNewBookingProps) {
  return (
    <EmailLayout
      preview={`Nueva reserva ${props.code}: ${props.experienceTitle}, ${props.dateLabel}`}
      lang="es"
      footer="Bocas by Locals · Este link es personal: no lo reenvíes. Vence en 48 horas y sirve una sola vez."
    >
      <Heading as="h1" style={styles.h1}>
        Nueva reserva pagada
      </Heading>
      <Text style={styles.p}>Hola {props.providerName}:</Text>
      <Text style={styles.p}>
        Entró una reserva <strong>ya pagada</strong>. Por favor confirmá si podés hacerla
        <strong> antes de las {props.deadlineLabel}</strong> (2 horas). El viajero no recibe la confirmación hasta que vos digas que sí.
      </Text>

      <Section style={{ margin: "18px 0 6px" }}>
        <Button href={props.confirmUrl} style={styles.button}>
          Confirmo
        </Button>
      </Section>
      <Section style={{ margin: "0 0 18px" }}>
        <Button
          href={props.declineUrl}
          style={{ ...styles.button, backgroundColor: "#FFFFFF", border: `2px solid ${colors.mar}`, color: colors.mar }}
        >
          No puedo
        </Button>
      </Section>

      <Section style={styles.card}>
        <Field label="Experiencia" value={props.experienceTitle} />
        <Field label="Fecha" value={props.dateLabel} />
        <Field label="Horario" value={props.timeLabel} />
        <Field label="Personas" value={String(props.people)} />
        <Field label="Código" value={props.code} />
        <Field label="A cobrar por vos" value={props.providerAmountLabel} />
      </Section>

      <Section style={styles.card}>
        <Field label="Viajero" value={props.customerName} />
        <Field label="WhatsApp" value={props.customerWhatsapp} />
        <Field label="Email" value={props.customerEmail} />
        {props.stayingAt ? <Field label="Se aloja en" value={props.stayingAt} /> : null}
        {props.notes ? <Field label="Notas" value={props.notes} /> : null}
      </Section>
    </EmailLayout>
  );
}
