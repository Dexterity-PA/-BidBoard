import React from "react";
import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { forms } from "@/app/scholarships/shared-applications/data";
import Index from "@/app/scholarships/shared-applications/page";
import Group, { generateMetadata } from "@/app/scholarships/shared-applications/[provider]/page";
import { formByAward } from "@/lib/merit/shared-forms";
import { SITE_URL } from "@/lib/merit/site";

vi.stubGlobal("React",React);
vi.mock("@/components/merit/SiteChrome", () => ({SiteHeader:()=>null, SiteFooter:()=>null}));

it("links every form and award in HTML with matching canonical URLs and schema", async () => {
  const index = renderToStaticMarkup(<Index />);
  expect(new Set(forms.map(f=>f.slug)).size).toBe(forms.length);
  expect(forms.flatMap(form=>form.ids)).toHaveLength(formByAward.size);
  for (const form of forms) {
    expect(index).toContain('href="'+form.path+'"');
    const props = {params:Promise.resolve({provider:form.slug})};
    const metadata = await generateMetadata(props);
    expect(metadata.alternates?.canonical).toBe(form.path);
    const html = renderToStaticMarkup(await Group(props));
    const schema = JSON.parse(html.match(/application\/ld\+json">([\s\S]*?)<\/script>/)![1]);
    const [collection, crumbs] = schema["@graph"];
    expect(collection.url).toBe(SITE_URL + form.path);
    expect(crumbs.itemListElement[2].item).toBe(SITE_URL + "/scholarships/shared-applications");
    const links = [...html.matchAll(/href="(\/scholarships\/[a-z]\d[^"]+)"/g)].map(m=>SITE_URL+m[1]);
    expect(links).toEqual(form.awards.map(a=>SITE_URL+"/scholarships/"+a.slug));
    expect(collection.mainEntity.itemListElement.map((item:{url:string})=>item.url)).toEqual(links);
  }
});
