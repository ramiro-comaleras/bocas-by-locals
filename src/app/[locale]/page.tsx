import { setRequestLocale } from "next-intl/server";

export const revalidate = 60;

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <div className="container-page py-32">Bocas by Locals</div>;
}
