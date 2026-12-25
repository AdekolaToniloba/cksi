// /volunteer → design-review/pages/volunteer.html with the live volunteer form (notice + form + done) in the sheet.
import { publicPageMetadata } from "@/lib/public-seo";
import { VolunteerPage } from "@/components/cksi/pages/volunteer";
import { VolunteerForm } from "@/components/volunteer/volunteer-form";

export const metadata = publicPageMetadata("/volunteer");

export default function Page() {
  return <VolunteerPage formSlot={<VolunteerForm />} />;
}
