import { Body, Container, Head, Hr, Html, Preview, Section, Text } from "@react-email/components";
import type { CSSProperties, ReactNode } from "react";

export const colors = {
  mar: "#0B3C49",
  arena: "#F6E7C8",
  arena50: "#FDF8EE",
  laguna: "#BFEDE7",
  turquesa: "#38C6B4",
  coral: "#FF8A5B",
  palmera: "#1F7A5C",
  terracota: "#A53D17",
};

export const styles = {
  h1: { color: colors.mar, fontSize: "26px", lineHeight: "1.2", fontWeight: 800, margin: "0 0 12px" } satisfies CSSProperties,
  p: { color: colors.mar, fontSize: "16px", lineHeight: "1.6", margin: "0 0 14px" } satisfies CSSProperties,
  small: { color: "#4B6B73", fontSize: "13px", lineHeight: "1.5", margin: "0" } satisfies CSSProperties,
  button: {
    backgroundColor: colors.coral,
    color: colors.mar,
    padding: "14px 24px",
    borderRadius: "999px",
    fontWeight: 700,
    fontSize: "16px",
    textDecoration: "none",
    display: "inline-block",
  } satisfies CSSProperties,
  buttonDark: {
    backgroundColor: colors.mar,
    color: "#FFFFFF",
    padding: "14px 24px",
    borderRadius: "999px",
    fontWeight: 700,
    fontSize: "16px",
    textDecoration: "none",
    display: "inline-block",
  } satisfies CSSProperties,
  card: { backgroundColor: colors.arena50, borderRadius: "20px", padding: "18px 20px", margin: "18px 0" } satisfies CSSProperties,
  label: { color: colors.terracota, fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", margin: "0" } satisfies CSSProperties,
  value: { color: colors.mar, fontSize: "16px", margin: "2px 0 12px", fontWeight: 600 } satisfies CSSProperties,
};

export function EmailLayout({ preview, lang, children, footer }: { preview: string; lang: string; children: ReactNode; footer: string }) {
  return (
    <Html lang={lang}>
      <Head>
        <meta name="color-scheme" content="light" />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#EEF6F5", margin: 0, padding: "24px 12px", fontFamily: "Inter, Helvetica, Arial, sans-serif" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", backgroundColor: "#FFFFFF", borderRadius: "24px", overflow: "hidden" }}>
          <Section style={{ backgroundColor: colors.mar, padding: "22px 28px" }}>
            <Text style={{ color: "#FFFFFF", fontSize: "20px", fontWeight: 800, margin: 0 }}>
              Bocas <span style={{ color: colors.laguna }}>by Locals</span>
            </Text>
          </Section>
          <Section style={{ padding: "28px 28px 8px" }}>{children}</Section>
          <Hr style={{ borderColor: "#E3ECEB", margin: "16px 28px" }} />
          <Section style={{ padding: "0 28px 26px" }}>
            <Text style={styles.small}>{footer}</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </>
  );
}
