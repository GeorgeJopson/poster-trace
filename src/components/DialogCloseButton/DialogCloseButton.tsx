"use client";

import IconButton from "@/components/IconButton";
import { icons } from "@/imageDetails";
import * as RadixDialog from "@radix-ui/react-dialog";

// Closes the dialog it's inside.
export default function DialogCloseButton() {
  return (
    <RadixDialog.Close asChild>
      <IconButton label="Close" iconSrc={icons.x.src} iconSize={22} />
    </RadixDialog.Close>
  );
}
