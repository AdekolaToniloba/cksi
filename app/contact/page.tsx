// /contact → design-review/pages/contact.html with the live contact form (notice + form + done) in the sheet.
import { publicPageMetadata } from "@/lib/public-seo";
import { ContactPage } from "@/components/cksi/pages/contact";
import { ContactForm } from "@/components/contact/contact-form";

export const metadata = publicPageMetadata("/contact");

export default function Page() {
  return <ContactPage formSlot={<ContactForm />} />;
}
