import type { Meta, StoryObj } from "@storybook/react-vite";
import { Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { screen } from "storybook/test";

import Button from "@french-tech-homies/design-system/components/Button";
import {
  GrowSurface,
  GrowTrigger,
  type GrowSurfacePlacement,
} from "@french-tech-homies/design-system/components/GrowSurface";
import { Radio, RadioGroup } from "@french-tech-homies/design-system/components/Radio";
import { TextField } from "@french-tech-homies/design-system/components/TextField";

import { arrived } from "../interactions/motion-reading";

/**
 * A surface a control grows into, where it stands: a form of one or two
 * fields, or a short confirmation. The page behind has no scrim and stays in
 * use. Each story here is open from the start: Escape, the cross or Cancel
 * folds it back, and a press on the control opens it again.
 *
 * A decision that cannot be taken back is a `ModalDialog`'s; what opens beside
 * a control that stays is a `Popover`'s.
 */
const meta = {
  title: "MD3/Containment/GrowSurface",
  component: GrowSurface,
  parameters: { layout: "fullscreen" },
  tags: ["autodocs"],
  args: { title: "Add a catalog" },
} satisfies Meta<typeof GrowSurface>;

export default meta;
type Story = StoryObj<typeof meta>;

const open: Story["play"] = async () => {
  await arrived(screen.findByRole("dialog"));
};

/** An extended FAB, whose row stays as the form's head. */
function AddACatalog({
  className,
  placement,
}: {
  className: string;
  placement: GrowSurfacePlacement;
}) {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <GrowTrigger isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button variant="fab" icon={Plus} className={className}>
        Add a catalog
      </Button>
      <GrowSurface title="Add a catalog" placement={placement} className="w-115">
        <form
          className="flex flex-col gap-4 pt-2"
          onSubmit={(event) => {
            event.preventDefault();
            setIsOpen(false);
          }}
        >
          <TextField label="Source" placeholder="owner/repo or a URL" />
          <RadioGroup label="Trust" defaultValue="unreviewed">
            <Radio value="official">Official</Radio>
            <Radio value="trusted">Trusted</Radio>
            <Radio value="unreviewed">Unreviewed</Radio>
          </RadioGroup>
          <div className="flex justify-end gap-2">
            <Button variant="text" slot="close">
              Cancel
            </Button>
            <Button type="submit">Add</Button>
          </div>
        </form>
      </GrowSurface>
    </GrowTrigger>
  );
}

const Page = ({ children }: { children: React.ReactNode }) => (
  <div className="relative flex min-h-136 flex-col gap-2 p-6">
    <p className="max-w-prose">
      The page behind is not covered: it can be read, scrolled and pressed while
      the form is open.
    </p>
    {children}
  </div>
);

/** An extended FAB grows into a form of two fields, up and towards the start,
 *  from the corner it stands in. */
export const ExtendedFabToForm: Story = {
  render: () => (
    <Page>
      <AddACatalog className="absolute end-6 bottom-6" placement="top end" />
    </Page>
  ),
  play: open,
};

/** An outlined button grows into its own question, on the card it is about. */
export const OutlinedButtonToConfirmation: Story = {
  render: () => (
    <Page>
      <div className="flex w-100 flex-col gap-4 rounded-shape-medium bg-surface-container-low p-4">
        <p className="text-title-medium font-title-medium">repolore</p>
        <p>1 plugin, read on 22 December</p>
        <div className="flex gap-2">
          <GrowTrigger defaultOpen>
            <Button variant="outlined">Remove</Button>
            <GrowSurface head="title" title="Remove repolore?" className="w-95">
              <p>
                Its plugin stays installed, with no catalog. Add the catalog
                again to get it back.
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <Button variant="text" slot="close">
                  Cancel
                </Button>
                <Button variant="text" color="error" slot="close">
                  Remove
                </Button>
              </div>
            </GrowSurface>
          </GrowTrigger>
          <Button variant="outlined">Read again</Button>
        </div>
      </div>
    </Page>
  ),
  play: open,
};

/** A FAB with an icon alone: the head's title fades in with the form. */
export const FabToForm: Story = {
  render: () => (
    <Page>
      <GrowTrigger defaultOpen>
        <Button
          variant="fab"
          icon={Pencil}
          aria-label="Write a note"
          className="self-start"
        />
        <GrowSurface title="Write a note" className="w-80">
          <div className="flex flex-col gap-4 pt-2">
            <TextField label="Note" />
            <Button slot="close" className="self-end">
              Save
            </Button>
          </div>
        </GrowSurface>
      </GrowTrigger>
    </Page>
  ),
  play: open,
};

/** In a window 360 px wide the surface keeps 16 px on each side. */
export const Narrow: Story = {
  globals: { viewport: { value: "narrow", isRotated: false } },
  parameters: {
    viewport: {
      options: {
        narrow: { name: "360 px", styles: { width: "360px", height: "720px" } },
      },
    },
  },
  render: () => (
    <Page>
      <AddACatalog className="absolute end-4 bottom-4" placement="top end" />
    </Page>
  ),
  play: open,
};
