import { Button, Heading, Section, Text } from "@react-email/components";
import { colors, EmailLayout, Field, styles } from "./layout";

/** Email simple y reutilizable: título, texto, botones y datos. Lo usan las reservas de restaurantes. */
export type NoticeEmailProps = {
  lang: string;
  title: string;
  paragraphs: string[];
  fields?: { label: string; value: string }[];
  actions?: { label: string; href: string; secondary?: boolean }[];
  footer: string;
};

const secondary = { ...styles.button, backgroundColor: "#FFFFFF", border: `2px solid ${colors.mar}`, color: colors.mar };

export function NoticeEmail({ lang, title, paragraphs, fields = [], actions = [], footer }: NoticeEmailProps) {
  return (
    <EmailLayout preview={title} lang={lang} footer={footer}>
      <Heading as="h1" style={styles.h1}>
        {title}
      </Heading>
      {paragraphs.map((text) => (
        <Text key={text} style={styles.p}>
          {text}
        </Text>
      ))}
      {actions.map((action) => (
        <Section key={action.href} style={{ margin: "0 0 12px" }}>
          <Button href={action.href} style={action.secondary ? secondary : styles.button}>
            {action.label}
          </Button>
        </Section>
      ))}
      {fields.length > 0 ? (
        <Section style={styles.card}>
          {fields.map((field) => (
            <Field key={field.label} label={field.label} value={field.value} />
          ))}
        </Section>
      ) : null}
    </EmailLayout>
  );
}
