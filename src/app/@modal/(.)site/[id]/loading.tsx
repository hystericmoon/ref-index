import { PressedPicture } from "./pressed-picture";
import { LogoLoader } from "@/components/motion";

/** Shown inside the panel while the site's details load: the picture that was just pressed, then the rest. */
export default function SiteSheetLoading() {
  return (
    <div role="status" aria-label="Loading site" className="grid gap-6 lg:grid-cols-[1.7fr_1fr]">
      <PressedPicture />
      <LogoLoader label="Loading" className="m-auto w-1/2 max-w-64" />
    </div>
  );
}
