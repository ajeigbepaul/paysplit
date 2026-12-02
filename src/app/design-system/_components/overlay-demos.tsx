"use client";

import {
  ArrowSwapHorizontal,
  Category,
  Edit2,
  Eye,
  Home2,
  InfoCircle,
  LogoutCurve,
  Menu,
  More,
  Setting2,
  Trash,
  Wallet,
} from "iconsax-reactjs";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { AmountInput } from "@/components/ui/amount-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/toaster";
import { Tooltip } from "@/components/ui/tooltip";

const navItems = [
  { label: "Dashboard", icon: Home2 },
  { label: "Transactions", icon: ArrowSwapHorizontal },
  { label: "Destinations", icon: Wallet },
  { label: "Split Rules", icon: Category },
];

export function OverlayDemos() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog>
        <DialogTrigger asChild>
          <Button>Open dialog</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Wallet</DialogTitle>
            <DialogDescription>
              Set money aside for savings, bills or a goal. On phones this is a full-height sheet.
            </DialogDescription>
          </DialogHeader>
          <FormField label="Wallet name">
            <Input placeholder="e.g. Dec Trip Fund" />
          </FormField>
          <FormField label="Target amount (₦)" optional>
            <AmountInput placeholder="0.00" />
          </FormField>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <DialogClose asChild>
              <Button onClick={() => toast.success("Wallet created")}>Create wallet</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="secondary" leadingIcon={<Menu size={18} aria-hidden="true" />}>
            Open menu sheet
          </Button>
        </SheetTrigger>
        <SheetContent side="left">
          <SheetTitle>PaySplit</SheetTitle>
          <SheetDescription className="sr-only">Main navigation</SheetDescription>
          <nav aria-label="Main">
            <ul className="flex flex-col gap-1">
              {navItems.map(({ label, icon: Icon }, i) => (
                <li key={label}>
                  <a
                    href="#overlays"
                    aria-current={i === 0 ? "page" : undefined}
                    className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-md text-text hover:bg-ink-100 aria-[current=page]:bg-primary-50 aria-[current=page]:font-semibold aria-[current=page]:text-brand-strong"
                  >
                    <Icon size={20} aria-hidden="true" />
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </SheetContent>
      </Sheet>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="link" size="sm">
            View Account Details
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start">
          <p className="text-md font-semibold">Salary account</p>
          <dl className="mt-3 grid gap-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">Bank</dt>
              <dd>Providus Bank</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-text-muted">Account number</dt>
              <dd className="flex items-center gap-1 font-medium tabular-nums">
                9912345678
                <CopyButton value="9912345678" label="Copy account number" />
              </dd>
            </div>
          </dl>
        </PopoverContent>
      </Popover>

      <Tooltip content="Splits run automatically when your salary arrives.">
        <Button variant="ghost" size="icon" aria-label="How splits work">
          <InfoCircle size={20} aria-hidden="true" />
        </Button>
      </Tooltip>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Actions for Rent rule">
            <More size={20} aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Rent rule</DropdownMenuLabel>
          <DropdownMenuItem icon={<Eye size={18} />}>View</DropdownMenuItem>
          <DropdownMenuItem icon={<Edit2 size={18} />}>Edit</DropdownMenuItem>
          <DropdownMenuItem icon={<Setting2 size={18} />} disabled>
            Reconfigure (disabled)
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem destructive icon={<Trash size={18} />}>
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" leadingIcon={<LogoutCurve size={18} aria-hidden="true" />}>
            Sign out
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent icon={<LogoutCurve size={28} variant="Bulk" />}>
          <AlertDialogTitle>Sign out of PaySplit?</AlertDialogTitle>
          <AlertDialogDescription>
            You&apos;ll be signed out on every device. Your splits keep running.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => toast("Signed out (demo)")}>
              Sign out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Button variant="secondary" onClick={() => toast.success("Split rule activated")}>
        Success toast
      </Button>
      <Button
        variant="secondary"
        onClick={() =>
          toast.error("Couldn't reach the bank", {
            description: "Our banking partner is unavailable. Try again shortly.",
          })
        }
      >
        Error toast
      </Button>
    </div>
  );
}
