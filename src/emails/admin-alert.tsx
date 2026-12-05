import { Button, Heading, Section, Text } from "@react-email/components";
import { EmailLayout, Field, styles } from "./layout";

/** Alertas operativas para las admins (en español). */
export type AdminAlertProps = {
  title: string;
  intro: string;
  fields: { label: string; value: string }[];
  actionUrl: string;
  actionLabel: string;
  tone?: "info" | "warning";
};

export function AdminAlertEmail(props: AdminAlertProps) {
  return (
    <EmailLayout preview={props.title} lang="es" footer="Bocas by Locals · Alerta automática del panel de administración.">
      <Heading as="h1" style={{ ...styles.h1, color: props.tone === "warning" ? "#A53D17" : "#0B3C49" }}>
        {props.title}
      </Heading>
      <Text style={styles.p}>{props.intro}</Text>
      <Section style={styles.card}>
        {props.fields.map((field) => (
          <Field key={field.label} label={field.label} value={field.value} />
        ))}
      </Section>
      <Section style={{ margin: "18px 0" }}>
        <Button href={props.actionUrl} style={styles.buttonDark}>
          {props.actionLabel}
        </Button>
      </Section>
    </EmailLayout>
  );
}
