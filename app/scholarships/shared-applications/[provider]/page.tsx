import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader, SiteFooter } from "@/components/merit/SiteChrome";
import { collectionStructuredData, pageMetadata, serializeJsonLd } from "@/lib/merit/seo";
import { FORMS_PATH } from "@/lib/merit/shared-forms";
import { forms, bySlug } from "../data";
import { AwardPicker } from "../Finder";
import styles from "../forms.module.css";

type Params = { params: Promise<{ provider: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => forms.map(form => ({provider: form.slug}));

function details(slug: string) {
  const form = bySlug.get(slug);
  if (!form) notFound();
  const title = /scholarships$/i.test(form.provider) ? form.provider : form.provider + " scholarships";
  const description = "Compare " + form.awards.length + " awards through " + form.provider +
    ". Check deadlines, eligibility, amounts and " + (form.mode === "single" ?
      "how to apply with one submission." : "what to submit separately after the shared form.");
  return {form, title, description};
}
export async function generateMetadata({params}: Params) {
  const {form, title, description} = details((await params).provider);
  return pageMetadata(form.path, title + " | Meritously", description);
}

export default async function FormPage({params}: Params) {
  const {form, title, description} = details((await params).provider);
  const schema = collectionStructuredData(form.path, title, description, form.awards,
    {name:"Shared applications", path:FORMS_PATH});
  const rows = form.awards.map(({id, slug, name, value, deadlineDate, eligibility, apply, deadline}) =>
    ({id, slug, name, value, deadlineDate, eligibility, apply, deadline}));
  return <div className="m-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: serializeJsonLd(schema)}} />
    <SiteHeader />
    <main className={"m-main m-wrap m-directory " + styles.wrap}>
      <nav className="m-crumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <Link href="/scholarships">Scholarships</Link> / <Link href={FORMS_PATH}>Shared applications</Link>
      </nav>
      <header className={styles.head}>
        <h1>{title}</h1>
        <p>{form.step}</p>
        <a className="lp-inline-link" href={form.source} target="_blank" rel="noopener noreferrer">Official application instructions ↗</a>
      </header>
      <AwardPicker rows={rows} />
    </main>
    <SiteFooter />
  </div>;
}
