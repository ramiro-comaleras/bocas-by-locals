import { Button, Heading, Link, Section, Text } from "@react-email/components";
import { EmailLayout, Field, styles } from "./layout";

/**
 * Emails al viajero (bilingües). Un solo componente con variantes para mantener el mismo estilo:
 *  - paid:        pago recibido, pendiente de confirmación
 *  - confirmed:   reserva confirmada (punto de encuentro, qué llevar, proveedor, WhatsApp)
 *  - reminder:    recordatorio del día anterior
 *  - unavailable: no disponible / reembolso
 */
export type CustomerEmailVariant = "paid" | "confirmed" | "reminder" | "unavailable";

export type CustomerEmailProps = {
  variant: CustomerEmailVariant;
  lang: string;
  copy: Record<string, string>;
  name: string;
  experienceTitle: string;
  dateLabel: string;
  timeLabel: string;
  people: number;
  totalLabel: string;
  code: string;
  providerName?: string;
  meetingPoint?: string;
  mapUrl?: string | null;
  whatToBring?: string[];
  whatsappUrl?: string | null;
  refundAmountLabel?: string;
};

export function CustomerEmail(props: CustomerEmailProps) {
  const { copy, variant } = props;
  const title = copy[`${variant}Title`];
  const body = variant === "unavailable" ? copy.unavailableBody.replace("{amount}", props.refundAmountLabel ?? props.totalLabel) : copy[`${variant}Body`];
  const showLogistics = variant === "confirmed" || variant === "reminder";

  return (
    <EmailLayout preview={title} lang={props.lang} footer={copy.footer}>
      <Heading as="h1" style={styles.h1}>
        {title}
      </Heading>
      <Text style={styles.p}>{copy.greeting.replace("{name}", props.name)}</Text>
      <Text style={styles.p}>{body}</Text>
      {variant === "paid" ? <Text style={{ ...styles.p, fontWeight: 700 }}>{copy.paidNote}</Text> : null}
      {variant === "unavailable" ? <Text style={styles.p}>{copy.unavailableAlt}</Text> : null}

      <Section style={styles.card}>
        <Text style={{ ...styles.p, fontWeight: 800, marginBottom: "10px" }}>{copy.summary}</Text>
        <Field label={copy.experience} value={props.experienceTitle} />
        <Field label={copy.date} value={props.dateLabel} />
        <Field label={copy.time} value={props.timeLabel} />
        <Field label={copy.people} value={String(props.people)} />
        <Field label={copy.total} value={props.totalLabel} />
        <Field label={copy.code} value={props.code} />
        {showLogistics && props.providerName ? <Field label={copy.provider} value={props.providerName} /> : null}
      </Section>

      {showLogistics && props.meetingPoint ? (
        <Section style={{ margin: "0 0 12px" }}>
          <Text style={styles.label}>{copy.meetingPoint}</Text>
          <Text style={styles.value}>{props.meetingPoint}</Text>
          {props.mapUrl ? (
            <Link href={props.mapUrl} style={{ color: "#1F7A5C", fontWeight: 700 }}>
              {copy.openMap}
            </Link>
          ) : null}
        </Section>
      ) : null}

      {showLogistics && props.whatToBring && props.whatToBring.length > 0 ? (
        <Section style={{ margin: "12px 0" }}>
          <Text style={styles.label}>{copy.whatToBring}</Text>
          {props.whatToBring.map((item) => (
            <Text key={item} style={{ ...styles.p, margin: "4px 0" }}>
              · {item}
            </Text>
          ))}
        </Section>
      ) : null}

      <Section style={{ margin: "20px 0 8px" }}>
        {props.whatsappUrl ? (
          <>
            <Text style={styles.p}>{copy.questions}</Text>
            <Button href={props.whatsappUrl} style={styles.buttonDark}>
              {copy.writeUs}
            </Button>
          </>
        ) : (
          <Text style={styles.p}>{copy.questionsNoNumber}</Text>
        )}
      </Section>
    </EmailLayout>
  );
}
